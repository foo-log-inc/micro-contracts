import type { planInputValidation } from "./preset.js";
import type { inputDeclarations } from "./inputDeclarations.js";
import type { ContextV1, ParameterV1 } from '../generated/composition/types.js';
import { identifier, planRoutes } from '../generated/routing/index.js';

// 宣言名を優先し、識別子への変換で衝突した場合だけ区別する。
function names(initial: readonly string[]) {
  const used = new Set(initial);
  return (base: string) => {
    let name = base;
    for (let i = 2; used.has(name); i++) name = base + i;
    used.add(name);
    return name;
  };
}

const invalid = 'w.WriteHeader(http.StatusBadRequest); return';

function parameter(p: ParameterV1) {
  const scalar = ({ integer: 'int64', number: 'float64', boolean: 'bool', string: 'string' } as Record<string, string>)[p.kind];
  const native = scalar && !p.nullable ? scalar : undefined;
  const optional = !p.required && !p.hasDefault;
  // nullable の nil と欄の欠落は区別する。複合型は復号した値をそのまま渡す。
  const type = (optional ? '*' : '') + (native ?? (p.kind === 'array' && !p.nullable ? '[]any' : 'any'));
  return { ...p, native, optional, type };
}

export function goDirect(context: ContextV1, reserved: readonly string[],
  index: (p: ParameterV1, c: ContextV1) => number) {
  const plan = context as ContextV1 & Partial<ReturnType<typeof planInputValidation>> & {
    inputs?: ReturnType<typeof inputDeclarations>;
  };
  const bodies = new Map(plan.requests?.map(r => [r.op, r.bodies]));
  const methods = names([]);
  const hooks = names([]);
  const overlays = new Map(context.overlays.map(o => [o.key, {
    ...o, original: o.parameters, method: hooks(identifier(o.name, 'pascal', reserved).replace(/^_/, 'Hook')),
    parameters: o.parameters.map(parameter),
  }]));
  const operations = new Map(context.routes.map(route => {
    const local = names(['w', 'r', 'svc', 'hooks', 'body', 'query', 'result', 'err', 'input', 'http', 'json', 'io',
      'raw', 'value', 'hookValue', 'ok', 'item', 'i', 'media', 'data', 'decoder', 'strings', 'math', 'any', 'nil', 'len', 'make',
      'int64', 'float64', 'string', 'bool', 'true', 'false', 'utf8', 'strconv', 'maps', 'cookie', 'numberInput', 'integerInput', 'nonFinite', 'regexp']);
    let query = false;
    function field(p: ParameterV1) {
      const id = index(p, context);
      const input = plan.inputs?.[id];
      const variable = local(identifier(p.name, 'camel', reserved).replace(/^_$/, 'valueArg'));
      const firstQuery = p.in === 'query' && !query;
      if (firstQuery) query = true;
      const f = parameter(p);
      const source = p.in === "path" ? "r.PathValue(" + JSON.stringify(p.name) + ")" : p.in === "cookie" ? "raw.Value" : "raw[0]";
      const check = plan.fieldChecks?.[id].emit;
      const value = f.optional ? '(*' + variable + ')' : variable;
      return { ...f, variable, rawName: local(variable + 'Raw'), firstQuery, input, source,
        check: check?.(value, invalid, f.native || (p.kind === 'array' && !p.nullable) ? p.kind : undefined),
        array: p.kind === 'array',
      };
    }
    const fields = new Map<string, ReturnType<typeof field>>();
    const steps = route.overlays.map(key => {
      const hook = overlays.get(key)!;
      const parameters = hook.original.map(p => {
        const value = field(p);
        fields.set(p.in + ':' + p.name, value);
        const hookArg = value.optional && p.in !== "header" ? local(value.variable + "Hook") : undefined;
        return { ...value, hookArg };
      });
      return { method: hook.method, parameters };
    });
    const inputs = route.parameters.filter(p => !fields.has(p.in + ':' + p.name)).map(field);
    const forwarded = Array.from(fields.values()).filter(p => p.in !== 'header');
    const method = methods(identifier(route.serviceMethod || route.operationId, 'pascal', reserved).replace(/^_/, 'Operation'));
    return [route, { method, steps, inputs, args: [...inputs, ...forwarded],
      shared: forwarded.filter(p => p.array),
      bodies: bodies.get(route.operationId)?.map(b => ({ media: b.media, check: b.emit('body', invalid) })) }];
  }));
  const routes = planRoutes(context.routes).map(row => ({ ...row, ...operations.get(row.route)! }));
  const fields = routes.flatMap(r => [...r.inputs, ...r.steps.flatMap(h => h.parameters)]);
  const body = routes.some(r => r.route.body);
  return { routes, hooks: [...overlays.values()], matches: routes.some(r => r.group !== null), body,
    input: body || fields.some(f => f.input && f.input.conversion !== 'identity'),
    split: fields.some(f => f.input?.split) };
}
