import type { RouteV1, SchemaV1 } from '../generated/composition/types.js';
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
export function staticRustUsage(plan: StaticPlan, hasTypes: boolean) {
  const params = plan.operations.flatMap(({ route, hooks }) =>
    [...route.parameters, ...hooks.flatMap(h => h.parameters)]);
  const kinds = new Set(params.map(p => p.kind === 'array' ? p.itemKind : p.kind));
  const number = kinds.has('integer') || kinds.has('number');
  const boolean = kinds.has('boolean');
  const text = number || boolean;
  const body = plan.operations.some(op => op.route.body);
  return {
    number, boolean, text, body, wire: text || hasTypes,
    arrayHeader: params.some(p => p.in === 'header' && p.kind === 'array'),
    cookie: params.some(p => p.in === 'cookie'),
    after: plan.operations.some(op => op.hooks.some(h => h.after)),
    captures: plan.operations.some(op => op.captures.length > 0),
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
          parameters: hook.parameters.map(f => f.parameter), fields: fields(hook.parameters).map((f, i) => ({ ...f, arg: args?.chain[slot].fields[i] })),
          result: hook.provides ? typeName(hook.provides) : '()', after: step?.after,
          sources: (step?.uses ?? []).map(source => route.overlays.indexOf(source)) };
      });
      const parameters = spec.parameters.map(f => f.parameter);
      const body = spec.body && typeName(spec.body);
      return { index, route, captures: planned?.captures, parameters, service, fn: snake(route.serviceMethod) + '_' + index,
        bodyRef: spec.body, fields: fields(spec.parameters).map((f, i) => ({ ...f, arg: args?.own[i] })), bodyType: route.body?.required ? body : 'Option<' + body + '>',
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
    return !!type?.rest || !!type?.members?.some(m => needsWire(m.type));
  }
  const rustHasRest = ({ handlerPlan }: RenderContext) => handlerPlan.operations.some(op => needsWire(op.body));
  const rustNeedsValue = ({ handlerPlan }: RenderContext) =>
    handlerPlan.operations.some(op => op.body?.json || needsWire(op.body) || op.parameters.some(f => f.type.json)) ||
    handlerPlan.hooks.some(h => h.provides?.json || h.parameters.some(f => f.type.json));
  return { rustHasRest, rustNeedsValue, rustBody, rustBranches, rustOperations, rustServices };
}

// 検査済みの本文から ssot の構造体へ移す。schema を実行時に解釈しない。
function rustBody(type: TypeRef, value: string): string {
  if (type.json) return value;
  if (!type.members) return 'serde_json::from_value(' + value + ')?';
  const members = type.members.map(m => {
    const read = 'object.remove(' + JSON.stringify(m.name) + ')';
    const inner = rustBody(m.type, 'item');
    const mapped = m.nullable ? 'if item.is_null() { None } else { Some(' + inner + ') }' : inner;
    const expr = m.optional ? 'match ' + read + ' { Some(item) => Some(' + mapped + '), None => None }'
      : '{ let item = ' + read + '.unwrap(); ' + mapped + ' }';
    return m.field + ': ' + expr;
  });
  if (type.rest) members.push(type.rest + ': object.into_iter().map(|(k,v)| (k, wire_value(v))).collect()');
  return '{ let Value::Object(mut object) = ' + value + ' else { unreachable!() }; '
    + type.name + ' { ' + members.join(', ') + ' } }';
}

// オブジェクト全体の制約がある場合は、元の schema の検査を維持する。
export function directObject(route: RouteV1, type: TypeRef | undefined,
  emit: Parameters<typeof planInputValidation>[2]) {
  const schema = route.body?.content[0]?.schema;
  if (!type?.members || schema?.type !== 'object' || !schema.properties ||
      Object.keys(schema).some(k => !['type', 'required', 'properties', 'additionalProperties', 'description', 'title'].includes(k)) ||
      typeof schema.additionalProperties === 'object') return;
  const props = schema.properties as Record<string, SchemaV1>;
  const required = new Set(schema.required as string[] | undefined);
  if ([...required].some(name => !Object.hasOwn(props, name)) || type.members.some(m =>
    m.optional || m.nullable || !required.has(m.name) ||
    !['string', 'integer', 'number', 'boolean'].includes(props[m.name].type as string) ||
    JSON.stringify(props[m.name]).includes('"$ref"'))) return;
  const fields = type.members.map((m, i) => {
    const knownType = props[m.name].type as string;
    return { ...m, kind: knownType, check: emit(props[m.name], {
      lang: 'rust', value: 'v', invalid: 'return invalid();', prefix: 'member' + i, knownType,
    }) };
  });
  return { fields, rest: type.rest, name: type.name };
}
