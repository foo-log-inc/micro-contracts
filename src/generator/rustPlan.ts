import type { HandlerPlan, TypeRef } from './handlerPlan.js';
import type { planInputValidation } from "./preset.js";
import type { inputDeclarations } from "./inputDeclarations.js";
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
  const plan = context as ContextV1 & Partial<ReturnType<typeof planInputValidation>> & { inputs?: ReturnType<typeof inputDeclarations>; objects?: Map<string, unknown>; handlerPlan?: HandlerPlan; handlerMode?: string };
  const checks = new Map(plan.requests?.map(r => [r.op, r.bodies]));
  const operations = planRoutes(context.routes).map(({ route }) => {
    const ordered = route.overlays.map(key => byKey.get(key)!);
    const path = Array.from(route.path.matchAll(/\{([^{}]+)\}/g), m => m[1]);
    const used = new Set(["app", "outcome", "completed", "hook", "params", "input", "bytes", "handlers", "headers", "req", "body", "media", "path", "content_type", "invalid", "integer", "query", "key", "value", "raw", "v"]);
    const params = remaining(route, context.overlays).map(field);
    for (const f of [...params, ...ordered.flatMap(h => h.fields)]) {
      if (f.in === 'query') used.add('query_' + f.id).add('duplicate_' + f.id);
      if (f.in === 'cookie') used.add('cookie_' + f.id);
    }
    const capture = (f: ReturnType<typeof field>) => {
      const local = plan.fieldChecks && 'handlerMode' in context ? 'arg_' + f.id : method(f.name, used);
      const input = plan.inputs?.[f.id];
      const emit = plan.fieldChecks?.[f.id].emit;
      const native = !f.nullable && f.kind !== "array" && f.raw !== "Value";
      return { ...f, local, directPath: f.in === 'path' && path.length === 1 && f.required, capture: path.indexOf(f.name), input, native,
        fallback: input?.fallback === undefined ? undefined : JSON.stringify(input.fallback),
        check: emit?.("v", "return invalid();", native ? f.kind : undefined),
      };
    };
    const own = params.map(capture);
    const chain = ordered.map(h => ({ ...h, fields: h.fields.map(capture) }));
    const hookFields = chain.flatMap(h => h.fields);
    const fields = [...hookFields, ...own];
    // 本文を読む間に Request の可変借用をまたがない。
    const split = 'staticPlan' in context && context.staticPlan && route.body;
    const collect = (args: typeof fields) => ({
      query: args.filter(f => f.in === 'query'), cookie: args.filter(f => f.in === 'cookie'),
    });
    const forwarded = new Map<string, ReturnType<typeof field>>();
    for (const h of chain) for (const f of h.fields) {
      if (f.in !== 'header') forwarded.set(f.in + ':' + f.name, f);
    }
    return { route, fn: method(route.operationId), chain, own, fields,
      args: [...own, ...forwarded.values()], object: plan.objects?.get(route.operationId),
      bodies: checks.get(route.operationId)?.map(b => ({ media: b.media,
        check: plan.objects?.has(route.operationId) ? '' : b.emit("v", "return invalid();") })),
      hasPath: path.length > 0, single: path.length === 1,
      ...collect(split ? hookFields : fields), afterBody: split ? collect(own) : undefined,
      request: !!route.body || fields.some(f => f.in !== 'path'),
    };
  });
  const fields = operations.flatMap(op => op.fields);
  function hasInteger(type?: TypeRef): boolean {
    if (!type) return false;
    return type.name === 'i64' || hasInteger(type.inner) || hasInteger(type.element) || !!type.members?.some(m => hasInteger(m.type));
  }
  const integer = fields.some(f => f.raw === 'i64' || f.raw === 'Vec<i64>') ||
    (plan.handlerMode === 'typed' && plan.handlerPlan?.operations.some(op => !plan.objects?.has(op.route.operationId) && hasInteger(op.body)));
  const textInteger = fields.some(f => f.native && f.raw === 'i64');
  const value = integer || fields.some(f => !f.native);
  return { operations, hooks, integer, textInteger, value, suffix: context.routes.some(r => /}[^/]/.test(r.path)) };
}
