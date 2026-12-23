import type { ContextV1, ParameterV1, RouteV1 } from '../generated/composition/types.js';
import { identifier, planRoutes } from '../generated/routing/index.js';

// 引数と検査の対応を生成時に解決する。合成型のうち単一の型で表せない値は JSON のまま渡す。
function scalar(kind: string) {
  switch (kind) {
    case 'integer': return 'i64';
    case 'number': return 'f64';
    case 'boolean': return 'bool';
    case 'string': return 'String';
    default: return 'Value';
  }
}

export function rustPlan(context: ContextV1, reserved: readonly string[],
  index: (p: ParameterV1, c: ContextV1) => number,
  remaining: (r: RouteV1, o: ContextV1['overlays']) => ParameterV1[]) {
  const names = new Set<string>();
  function method(name: string, used = names) {
    const stem = identifier(name, 'snake', reserved);
    let unique = stem;
    for (let n = 2; used.has(unique); n++) unique = stem + '_' + n;
    used.add(unique);
    return unique;
  }
  function field(p: ParameterV1) {
    const id = index(p, context);
    const raw = p.kind === 'array' ? 'Vec<' + scalar(p.itemKind) + '>' : scalar(p.kind);
    const nullable = p.nullable && raw !== 'Value';
    const value = nullable ? 'Option<' + raw + '>' : raw;
    const required = p.required || p.hasDefault;
    return { ...p, id, local: identifier(p.name, "snake", reserved), raw, nullable, required, type: required ? value : 'Option<' + value + '>' };
  }
  const hooks = context.overlays.map(o => {
    const used = new Set<string>();
    return {
    key: o.key, fn: method('before_' + o.name), fields: o.parameters.map(p => ({ ...field(p), local: method(p.name, used) })),
    };
  });
  const byKey = new Map(hooks.map(h => [h.key, h]));
  const requests = (context as ContextV1 & { requests: {op: string; bodies: {name: string; media: string}[]}[] }).requests;
  const checks = new Map(requests.map(r => [r.op, r.bodies]));
  const operations = planRoutes(context.routes).map(({ route }) => {
    const ordered = route.overlays.map(key => byKey.get(key)!);
    const path = Array.from(route.path.matchAll(/\{([^{}]+)\}/g), m => m[1]);
    const used = new Set(["handlers", "req", "body", "media", "path", "content_type"]);
    const capture = (f: ReturnType<typeof field>) => ({ ...f, local: method(f.name, used), capture: path.indexOf(f.name) });
    const own = remaining(route, context.overlays).map(field).map(capture);
    const chain = ordered.map(h => ({ ...h, fields: h.fields.map(capture) }));
    const fields = [...chain.flatMap(h => h.fields), ...own];
    const forwarded = new Map<string, ReturnType<typeof field>>();
    for (const h of chain) for (const f of h.fields) {
      if (f.in !== 'header') forwarded.set(f.in + ':' + f.name, f);
    }
    return { route, fn: method(route.operationId), chain, own, fields,
      args: [...own, ...forwarded.values()], bodies: checks.get(route.operationId),
      hasPath: path.length > 0, single: path.length === 1,
      query: fields.filter(f => f.in === 'query'), cookie: fields.filter(f => f.in === 'cookie'),
      request: !!route.body || fields.some(f => f.in !== 'path'),
    };
  });
  return { operations, hooks, suffix: context.routes.some(r => /}[^/]/.test(r.path)) };
}
