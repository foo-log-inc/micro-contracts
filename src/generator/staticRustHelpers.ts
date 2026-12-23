import type { ContextV1, RouteV1, SchemaV1 } from '../generated/composition/types.js';
import type { rustPlan } from './rustPlan.js';
import type { planInputValidation } from './preset.js';
import type { HandlerPlan, Field, TypeRef } from './handlerPlan.js';
import { identifier, planRoutes } from '../generated/routing/index.js';
import type { StaticPlan } from './staticServer.js';
type Edge = StaticPlan['nodes'][number]['params'][number];

// planRoutes の比較が同順位になる兄弟だけをまとめる。木の順序は変えない。
function rustBranches(edges: Edge[]) {
  const groups: Edge[][] = [];
  for (const edge of edges) {
    const prev = groups.at(-1)?.[0];
    if (!prev || prev.prefix.length !== edge.prefix.length || prev.suffix.length !== edge.suffix.length) {
      groups.push([]);
    }
    groups.at(-1)!.push(edge);
  }
  return groups.map(edges => ({ edges, tied: edges.length > 1 }));
}

// フックでのみ参照する引数と配列の要素型も変換の対象にする。
export function rustUsage(context: ContextV1) {
  const used = new Set(context.routes.flatMap(route => route.overlays));
  const hooks = context.overlays.filter(h => used.has(h.key));
  const params = [...context.routes, ...hooks].flatMap(group => group.parameters);
  const kinds = new Set(params.map(p => p.kind === 'array' ? p.itemKind : p.kind));
  const number = kinds.has('integer') || kinds.has('number');
  const boolean = kinds.has('boolean');
  const text = number || boolean;
  const body = context.routes.some(route => route.body);
  return {
    number, boolean, text, body,
    arrayHeader: params.some(p => p.in === 'header' && p.kind === 'array'),
    cookie: params.some(p => p.in === 'cookie'),
    after: hooks.some(h => h.after),
    validate: body || params.length > 0,
  };
}

type RenderContext = { direct?: ReturnType<typeof rustPlan>; staticPlan?: StaticPlan; handlerPlan: HandlerPlan };

export function staticRustHelpers(reserved: readonly string[]) {
  const snake = (name: string) => identifier(name, 'snake', reserved);
  const typeName = (type: TypeRef) => type.json ? 'Value' : type.name;
  function fields(params: Field[]) {
    const used = new Set<string>();
    return params.map(({ parameter, type, optional, nullable }) => {
      const base = parameter.in + '_' + snake(parameter.name);
      let field = base;
      for (let i = 1; used.has(field); i++) field = base + '_' + i;
      used.add(field);
      const value = nullable ? 'Option<' + typeName(type) + '>' : typeName(type);
      return { ...parameter, parameter, field, optional, ref: type, type: optional ? 'Option<' + value + '>' : value };
    });
  }

  function rustOperations({ staticPlan, handlerPlan, direct }: RenderContext) {
    const services = new Map<string, number>();
    const byRoute = new Map(handlerPlan.operations.map(op => [op.route, op]));
    const byKey = new Map(handlerPlan.hooks.map((hook, id) => [hook.key, { ...hook, id }]));
    const ordered = staticPlan?.operations ?? planRoutes(handlerPlan.operations.map(op => op.route));
    return ordered.map(({ route, priority: index }) => {
      const spec = byRoute.get(route)!;
      const args = direct?.operations[index];
      if (!services.has(route.service)) services.set(route.service, services.size);
      const service = 'Service' + identifier(route.service, 'pascal', reserved) + services.get(route.service);
      const planned = staticPlan?.operations[index];
      const hooks = route.overlays.map((key, slot) => {
        const hook = byKey.get(key)!;
        const step = planned?.hooks[slot];
        return { ...hook, slot, field: snake(hook.name), fn: snake(hook.name) + '_' + index + '_' + slot,
          parameters: hook.parameters.map(f => f.parameter), fields: fields(hook.parameters).map((f, i) => ({
            ...f, arg: args?.chain[slot].fields[i],
            clone: f.in !== 'header' && !['i64', 'f64', 'bool'].includes(f.ref.name),
          })),
          result: hook.provides ? typeName(hook.provides) : '()', after: step?.after,
          sources: (step?.uses ?? []).map(source => route.overlays.indexOf(source)) };
      });
      const parameters = spec.parameters.map(f => f.parameter);
      const body = spec.body && typeName(spec.body);
      return { index, route, captures: planned?.captures, parameters, service, fn: snake(route.serviceMethod) + '_' + index,
        bodyRef: spec.body, fields: fields(spec.parameters).map((f, i) => ({ ...f, arg: args?.args[i] })), bodyType: route.body?.required ? body : 'Option<' + body + '>',
        args, hooks,
        provided: hooks.filter(h => h.provides), afters: hooks.filter(h => h.after).reverse() };
    });
  }
  function rustServices(context: RenderContext) {
    const services = new Map<string, ReturnType<typeof rustOperations>>();
    for (const op of rustOperations(context)) {
      if (!services.has(op.service)) services.set(op.service, []);
      services.get(op.service)!.push(op);
    }
    return Array.from(services, ([name, members]) => ({ name, members }));
  }
  function needsWire(type?: TypeRef): boolean {
    return (!!type?.inner && needsWire(type.inner)) || !!type?.wire || !!type?.rest || (!!type?.element && needsWire(type.element)) || !!type?.members?.some(m => needsWire(m.type));
  }
  const rustHasRest = ({ handlerPlan }: RenderContext) =>
    [...handlerPlan.operations, ...handlerPlan.hooks].some(op => needsWire('body' in op ? op.body : undefined) || op.parameters.some(f => needsWire(f.type)));
  const rustNeedsValue = (context: RenderContext) =>
    rustHasRest(context) ||
    context.handlerPlan.operations.some(op => op.body?.json || op.parameters.some(f => f.type.json)) ||
    context.handlerPlan.hooks.some(h => h.provides?.json || h.parameters.some(f => f.type.json));
  const rustBorrow = (name: string) => name === "String" ? "&str" :
    name.startsWith("Vec<") ? "&[" + name.slice(4, -1) + "]" : "&" + name;
  return { rustBorrow, rustHasRest, rustNeedsValue, rustBody, rustBranches, rustOperations, rustServices };
}

function customBody(type: TypeRef): boolean {
  return type.name === 'i64' || type.name === 'f64' || !!type.wire || !!type.members || (!!type.inner && customBody(type.inner)) || (!!type.element && customBody(type.element));
}

// 検査済みの本文から ssot の構造体へ移す。schema を実行時に解釈しない。
// 型と検査がずれて移せない時は panic でなくエラーを返す（500）。f64 に直せない数は 400。
const mismatch = 'return Err("request body does not match its type".into())';
function rustBody(type: TypeRef, value: string): string {
  if (type.json) return value;
  if (type.name === 'i64') return 'match integer(' + value + ') { Some(n) => n, None => return invalid() }';
  if (type.name === 'f64') return 'match ' + value + '.as_f64() { Some(n) => n, None => return invalid() }';
  if (type.inner) return 'if ' + value + '.is_null() { None } else { Some(' + rustBody(type.inner, value) + ') }';
  if (type.wire) return 'match wire_value(' + value + ') { Some(w) => w, None => return invalid() }';
  if (type.element && customBody(type.element)) {
    const inner = rustBody(type.element, 'item');
    return '{ let Value::Array(items) = ' + value + ' else { ' + mismatch + ' }; '
      + 'let mut values = Vec::with_capacity(items.len()); for item in items { values.push(' + inner + '); } values }';
  }
  if (!type.members) return 'serde_json::from_value(' + value + ')?';
  const members = type.members.map(m => {
    const read = 'object.remove(' + JSON.stringify(m.name) + ')';
    const inner = rustBody(m.type, 'item');
    const mapped = m.nullable ? 'if item.is_null() { None } else { Some(' + inner + ') }' : inner;
    const expr = m.optional ? 'match ' + read + ' { Some(item) => Some(' + mapped + '), None => None }'
      : 'match ' + read + ' { Some(item) => { ' + mapped + ' } None => { ' + mismatch + ' } }';
    return m.field + ': ' + expr;
  });
  if (type.rest) {
    const extra = type.optionalRest ? 'Some(w)' : 'w';
    members.push(type.rest + ': { let mut rest = std::collections::BTreeMap::new(); for (k, v) in object { '
      + 'let Some(w) = wire_value(v) else { return invalid(); }; rest.insert(k, ' + extra + '); } rest }');
  }
  return '{ let Value::Object(mut object) = ' + value + ' else { ' + mismatch + ' }; '
    + type.name + ' { ' + members.join(', ') + ' } }';
}

// オブジェクト全体の制約がある場合は、元の schema の検査を維持する。
export function directObject(route: RouteV1, type: TypeRef | undefined,
  emit: Parameters<typeof planInputValidation>[2], lang: 'rust' | 'go' = 'rust') {
  const schema = route.body?.content[0]?.schema;
  if (!type?.members || schema?.type !== 'object' || !schema.properties ||
      Object.keys(schema).some(k => !['type', 'required', 'properties', 'additionalProperties', 'description', 'title'].includes(k)) ||
      typeof schema.additionalProperties === 'object') return;
  const props = schema.properties as Record<string, SchemaV1>;
  const required = new Set(schema.required as string[] | undefined);
  if ([...required].some(name => !Object.hasOwn(props, name)) || type.members.some(m =>
    (lang === 'go' && !/^[a-zA-Z0-9_]+$/.test(m.name)) || m.optional || m.nullable || !required.has(m.name) ||
    !['string', 'integer', 'number', 'boolean'].includes(props[m.name].type as string) ||
    JSON.stringify(props[m.name]).includes('"$ref"'))) return;
  const fields = type.members.map((m, i) => {
    const knownType = props[m.name].type as string;
    return { ...m, kind: knownType, check: emit(props[m.name], {
      lang, value: 'v', invalid: lang === 'go' ? 'return result, false' : 'return invalid();', prefix: 'member' + i, knownType,
    }) };
  });
  return { fields, rest: type.rest, optionalRest: type.optionalRest, name: type.name };
}
