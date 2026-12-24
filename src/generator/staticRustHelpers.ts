import type { ContextV1, RouteV1, SchemaV1 } from '../generated/composition/types.js';
import type { rustPlan } from './rustPlan.js';
import type { planInputValidation } from './preset.js';
import type { HandlerPlan, Field, TypeRef } from './handlerPlan.js';
import { identifier, planRoutes } from '../generated/routing/index.js';
import { rustResponses } from './responseWriters/rust.js';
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
  // std の型は完全な経路で書く（利用者の型の別名が同じ名前を持てる）。
  const option = (name: string) => 'std::option::Option<' + name + '>';
  const qualify = (text: string) => text.replace(/(?<![:\w])(Option|Vec|String)(?!\w)/g, name =>
    ({ Option: 'std::option::Option', Vec: 'std::vec::Vec', String: 'std::string::String' })[name]!);
  // 利用者の名前を持つ型は、overlay の別名（rustAliases）で書く。
  const rustName = (type: TypeRef): string => type.public && type.internal ? type.public
    : type.inner ? option(rustName(type.inner)) : type.element ? 'std::vec::Vec<' + rustName(type.element) + '>'
    : type.json ? 'serde_json::Value' : qualify(type.name);
  const responses = new WeakMap<HandlerPlan, ReturnType<typeof rustResponses>>();
  function responsesOf({ handlerPlan: plan, staticPlan }: RenderContext) {
    let built = responses.get(plan);
    // 利用者の型の別名と重ならないように、status の型は完全な経路で書く。
    if (!built) responses.set(plan, built = rustResponses(plan.operations, rustName, snake, staticPlan ? 'hyper::StatusCode' : 'axum::http::StatusCode'));
    return built;
  }
  function fields(params: Field[]) {
    const used = new Set<string>();
    return params.map(({ parameter, type, optional, nullable }) => {
      const base = parameter.in + '_' + snake(parameter.name);
      let field = base;
      for (let i = 1; used.has(field); i++) field = base + '_' + i;
      used.add(field);
      const value = nullable ? option(rustName(type)) : rustName(type);
      return { ...parameter, parameter, field, optional, ref: type, type: optional ? option(value) : value };
    });
  }

  function rustOperations({ staticPlan, handlerPlan, direct }: RenderContext) {
    const byRoute = new Map(handlerPlan.operations.map(op => [op.route, op]));
    const byKey = new Map(handlerPlan.hooks.map((hook, id) => [hook.key, { ...hook, id }]));
    const ordered = staticPlan?.operations ?? planRoutes(handlerPlan.operations.map(op => op.route));
    const answers = responsesOf({ handlerPlan, staticPlan }).byRoute;
    return ordered.map(({ route, priority: index }) => {
      const spec = byRoute.get(route)!;
      const args = direct?.operations[index];
      const service = identifier(route.service, 'pascal', reserved);
      const planned = staticPlan?.operations[index];
      const hooks = route.overlays.map((key, slot) => {
        const hook = byKey.get(key)!;
        const step = planned?.hooks[slot];
        return { ...hook, slot, field: snake(hook.name), fn: snake(spec.name + hook.typeName), typeName: spec.hooks[slot].name,
          parameters: hook.parameters.map(f => f.parameter), fields: fields(hook.parameters).map((f, i) => ({
            ...f, arg: args?.chain[slot].fields[i],
            clone: f.in !== 'header' && !['i64', 'f64', 'bool'].includes(f.ref.name),
          })),
          result: hook.provides ? rustName(hook.provides) : '()', after: step?.after,
          sources: (step?.uses ?? []).map(source => route.overlays.indexOf(source)) };
      });
      const parameters = spec.parameters.map(f => f.parameter);
      const body = spec.body && rustName(spec.body);
      return { index, route, captures: planned?.captures, parameters, service, name: spec.name, fn: snake(spec.name),
        fields: fields(spec.parameters).map((f, i) => ({ ...f, arg: args?.args[i] })), bodyType: route.body?.required ? body : option(body!),
        args, hooks, response: answers.get(route)!,
        provided: hooks.filter(h => h.provides), afters: hooks.filter(h => h.after).reverse() };
    });
  }
  function rustServices(context: RenderContext) {
    const services = new Map<string, { service: string; members: ReturnType<typeof rustOperations> }>();
    for (const op of rustOperations(context)) {
      const found = services.get(op.service);
      if (!found) services.set(op.service, { service: op.route.service, members: [op] });
      else if (found.service !== op.route.service) {
        throw new Error(`The services '${found.service}' and '${op.route.service}' both name the trait '${op.service}'. Rename one of them.`);
      } else found.members.push(op);
    }
    return Array.from(services, ([name, { members }]) => ({ name, members }));
  }
  // 利用者の名前の型。構造体は pub use、ほかは pub type で公開する。
  const rustAliases = ({ handlerPlan }: RenderContext) => handlerPlan.types.filter(t => t.internal)
    .map(t => !t.members ? 'pub type ' + t.public + ' = ' + qualify(t.internal!) + ';'
      : 'pub use ' + t.internal + (t.internal!.endsWith('::' + t.public) ? '' : ' as ' + t.public) + ';');
  const rustWriters = (context: RenderContext) => responsesOf(context).declarations;
  function needsWire(type?: TypeRef): boolean {
    return (!!type?.inner && needsWire(type.inner)) || !!type?.wire || (!!type?.rest && !type.restType?.name) || (!!type?.restType && needsWire(type.restType)) || (!!type?.element && needsWire(type.element)) || !!type?.members?.some(m => needsWire(m.type));
  }
  const rustHasRest = ({ handlerPlan }: RenderContext) =>
    [...handlerPlan.operations, ...handlerPlan.hooks].some(op => needsWire('body' in op ? op.body : undefined) || op.parameters.some(f => needsWire(f.type)));
  const rustBorrow = (name: string) => name === 'std::string::String' ? '&str' :
    name.startsWith('std::vec::Vec<') ? '&[' + name.slice('std::vec::Vec<'.length, -1) + ']' : '&' + name;
  return { rustAliases, rustBorrow, rustHasRest, rustBranches, rustOperations, rustServices, rustWriters };
}

type BodyCheck = ReturnType<typeof planInputValidation>['requests'][number]['bodies'][number]['emit'];
const composite = new Set(['allOf', 'anyOf', 'oneOf', 'not', 'if']);
const structural = new Set(['type', 'properties', 'required', 'additionalProperties', 'items',
  '$defs', 'title', 'description', 'default', 'examples', 'deprecated', 'readOnly', 'writeOnly']);

// 参照と整数範囲を解決した検査計画から、型を組み立てる位置に検査を出す。
// 部分木全体を必要とする制約だけは、その部分木の所有権を移す前に検査する。
export function rustBody(root: TypeRef, emit: BodyCheck): string {
  const defs = emit.resolved.$defs as Record<string,SchemaV1> | undefined;
  let seq = 0;
  function check(schema: SchemaV1, known?: string) {
    const code = emit('v', 'return invalid();', known, schema, '_part' + seq++);
    return code ? 'let v = ' + (known === 'string' ? 'decoded.as_str()' : known ? 'decoded' : '&item') + '; ' + code : '';
  }
  function build(t: TypeRef, schema?: SchemaV1): string {
    if (schema && typeof schema.$ref === 'string' && /^#\/\$defs\/[^/]+$/.test(schema.$ref) &&
        Object.keys(schema).every(key => key === '$ref' || key === '$defs')) {
      const name = schema.$ref.slice(8).replaceAll('~1', '/').replaceAll('~0', '~');
      schema = defs?.[name] ?? schema;
    }
    const container = t.members || t.element || t.inner;
    if (schema && (t.wire || t.json || schema.$ref || !schema.type ||
        Object.keys(schema).some(k => composite.has(k)) || (container &&
        (Object.keys(schema).some(k => !structural.has(k)) || typeof schema.additionalProperties === 'object' ||
         (schema.required as string[] | undefined)?.some(key => !Object.hasOwn(schema.properties ?? {},key)))))) {
      const validation = check(defs ? { ...schema, $defs: defs } : schema);
      return '{ ' + validation + ' ' + build(t) + ' }';
    }
    if (t.json) return 'item';
    if (t.wire) return 'match wire_value(item) { Some(w) => w, None => return invalid() }';
    if (t.inner) return 'if item.is_null() { None } else { Some(' + build(t.inner,schema) + ') }';
    if (t.element) {
      const inner = build(t.element, schema?.items as SchemaV1 | undefined);
      return '{ let Value::Array(items) = item else { return invalid(); }; '
        + 'let mut values = Vec::with_capacity(items.len()); for item in items { values.push(' + inner + '); } values }';
    }
    if (!t.members) {
      const kind = t.name === 'i64' ? 'integer' : t.name === 'f64' ? 'number' : t.name === 'String' ? 'string' : 'boolean';
      const take = kind === 'integer' ? 'Some(decoded) = integer(item)' : kind === 'number' ? 'Some(decoded) = item.as_f64()'
        : kind === 'string' ? 'Value::String(decoded) = item' : 'Value::Bool(decoded) = item';
      const validation = schema ? check({ ...schema, type: kind }, kind) : '';
      return '{ let ' + take + ' else { return invalid(); }; ' + validation + ' decoded }';
    }
    const properties = schema?.properties as Record<string,SchemaV1> | undefined;
    const locals = t.members.map((_, i) => 'let mut field_' + i + ' = None;');
    const arms = t.members.map((m, i) => {
      const type = m.nullable ? { name: 'Option<' + m.type.name + '>', json: false, inner: m.type } : m.type;
      const mapped = build(type, properties?.[m.name]);
      return JSON.stringify(m.name) + ' => field_' + i + ' = Some(' + mapped + '),';
    });
    const members = t.members.map((m, i) => m.field + ': ' + (m.presence ? 'field_' + i
        + '.map_or(crate::input::json::Nullable::Missing, |v| v.map_or(crate::input::json::Nullable::Null, crate::input::json::Nullable::Value))'
      : m.optional ? 'field_' + i : 'match field_' + i + ' { Some(value) => value, None => return invalid() }'));
    if (t.rest) {
      locals.push('let ' + (schema?.additionalProperties === false ? '' : 'mut ') + 'rest = std::collections::BTreeMap::new();');
      members.push(t.rest + ': rest');
    }
    const typed = t.restType?.name ? t.restType : undefined;
    if (typed && schema?.additionalProperties !== false) {
      arms.push('_ => { rest.insert(key, ' + build(typed, schema?.additionalProperties as SchemaV1 | undefined) + '); }');
    } else if (t.rest && schema?.additionalProperties !== false) {
      arms.push('_ => { let Some(w) = wire_value(item) else { return invalid(); }; rest.insert(key, '
        + (t.optionalRest ? 'Some(w)' : 'w') + '); }');
    } else arms.push('_ => return invalid(),');
    return '{ let Value::Object(object) = item else { return invalid(); }; ' + locals.join(' ')
      + ' for (key, item) in object { match key.as_str() { ' + arms.join(' ') + ' } } '
      + t.name + ' { ' + members.join(', ') + ' } }';
  }
  return build(root,emit.resolved);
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
