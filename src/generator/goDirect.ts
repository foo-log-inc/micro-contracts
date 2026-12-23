import { bodyMedia } from '../generated/input/ts/input.js';
import type { HandlerPlan, TypeRef } from './handlerPlan.js';
import type { directObject } from './staticRustHelpers.js';
import { goBody } from './goBody.js';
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

function parameter(p: ParameterV1, ref?: TypeRef) {
  const optional = !p.required && !p.hasDefault;
  const base = ref && !ref.json ? ref.name : p.kind === 'array' ? '[]ssotcheck.WireValue' : 'ssotcheck.WireValue';
  const native = !p.nullable && ['int64', 'float64', 'string', 'bool'].includes(base) ? base : undefined;
  const type = (optional ? '*' : '') + (p.nullable ? '*' : '') + base;
  const scalar = ref?.element?.name ?? base;
  const convert = scalar === 'int64' ? 'integerInput' : scalar === 'float64' ? 'numberInput'
    : scalar === 'ssotcheck.WireValue' ? 'input.Wire' : undefined;
  return { ...p, native, optional, type, base, scalar, convert };
}

export function goDirect(context: ContextV1, reserved: readonly string[],
  index: (p: ParameterV1, c: ContextV1) => number) {
  const plan = context as ContextV1 & Partial<ReturnType<typeof planInputValidation>> & {
    handlerPlan?: HandlerPlan;
    objects?: Map<string, ReturnType<typeof directObject>>;
    inputs?: ReturnType<typeof inputDeclarations>;
  };
  const types = new Map<ParameterV1, TypeRef>();
  const bodyTypes = new Map(plan.handlerPlan?.operations.map(op => [op.route, op.body]));
  for (const group of [...(plan.handlerPlan?.operations ?? []), ...(plan.handlerPlan?.hooks ?? [])]) {
    for (const field of group.parameters) types.set(field.parameter, field.type);
  }
  const bodies = new Map(plan.requests?.map(r => [r.op, r.bodies]));
  const methods = names([]);
  const hooks = names([]);
  const overlays = new Map(context.overlays.map(o => [o.key, {
    ...o, original: o.parameters, method: hooks(identifier(o.name, 'pascal', reserved).replace(/^_/, 'Hook')),
    parameters: o.parameters.map(p => parameter(p, types.get(p))),
  }]));
  const operations = new Map(context.routes.map(route => {
    const local = names(['w', 'r', 'svc', 'hooks', 'body', 'query', 'result', 'err', 'input', 'http', 'json', 'io',
      'contentType', 'readRequestBody', 'present', 'converted', 'list', 'typed', 'status', 'parsed', 'ssotcheck', 'raw', 'value', 'hookValue', 'hookCopy', 'ok', 'item', 'i', 'media', 'data', 'decoder', 'strings', 'math', 'any', 'nil', 'len', 'make',
      'int64', 'float64', 'string', 'bool', 'true', 'false', 'utf8', 'strconv', 'maps', 'cookie', 'numberInput', 'integerInput', 'nonFinite', 'regexp']);
    let query = false;
    function field(p: ParameterV1, hook = false) {
      const id = index(p, context);
      const input = plan.inputs?.[id];
      const variable = local(identifier(p.name, 'camel', reserved).replace(/^_$/, 'valueArg'));
      const firstQuery = p.in === 'query' && !query;
      if (firstQuery) query = true;
      const f = parameter(p, types.get(p));
      const source = p.in === "path" ? "r.PathValue(" + JSON.stringify(p.name) + ")" : p.in === "cookie" ? "raw.Value" : "raw[0]";
      const check = plan.fieldChecks?.[id].emit;
      // スライスの長さは共有しない。要素型だけで保証できる場合は再走査しない。
      const items = p.schema.items;
      const simple = ['string', 'bool', 'int64'].includes(f.scalar) &&
        Object.keys(p.schema).every(k => ['type', 'items', 'nullable'].includes(k)) &&
        items && typeof items === 'object' && Object.keys(items).every(k => k === 'type');
      const value = f.optional ? '(*' + variable + ')' : variable;
      return { ...f, variable, singleRequired: !f.optional && !p.hasDefault && p.kind !== 'array' && (p.in === 'query' || p.in === 'header'), rawName: local(variable + 'Raw'), firstQuery, input, source,
        check: check?.(f.native ? value : 'value', invalid, f.native ? p.kind : undefined),
        array: p.kind === 'array',
        shared: hook && !simple && p.kind === 'array' && p.in !== 'header' ? local(variable + 'Items') : undefined,
        sharedExpr: p.nullable ? '(*' + value + ')' : value,
        present: [f.optional && variable + ' != nil', p.nullable && value + ' != nil'].filter(Boolean).join(' && '),
      };
    }
    const fields = new Map<string, ReturnType<typeof field>>();
    const steps = route.overlays.map(key => {
      const hook = overlays.get(key)!;
      const parameters = hook.original.map(p => {
        const value = field(p, true);
        fields.set(p.in + ':' + p.name, value);
        const hookArg = (value.optional || value.nullable) && p.in !== "header" ? local(value.variable + "Hook") : undefined;
        return { ...value, hookArg };
      });
      return { method: hook.method, parameters };
    });
    const inputs = route.parameters.filter(p => !fields.has(p.in + ':' + p.name)).map(p => field(p));
    const forwarded = Array.from(fields.values()).filter(p => p.in !== 'header');
    const method = methods(identifier(route.serviceMethod || route.operationId, 'pascal', reserved).replace(/^_/, 'Operation'));
    const declared = bodyTypes.get(route);
    const content = route.body?.content;
    const json = content?.length === 1 && bodyMedia(true, content[0].mediaType).decoder === 'json';
    // 本文全体の型が定まらない場合は従来の any と float64 を保つ。
    const typed = json && !declared?.json && declared;
    const request = bodies.get(route.operationId);
    const decode = typed && request ? goBody(method, typed, request[0].emit, plan.objects?.get(route.operationId)) : undefined;
    const bodyType = typed ? (route.body?.required ? '' : '*') + typed.name : 'any';
    return [route, { method, bodyType, decode, steps, inputs, args: [...inputs, ...forwarded],
      shared: forwarded.filter(f => f.shared && f.check),
      exactMedia: route.body?.content.map(c => c.mediaType).filter(m => /^[a-z0-9!#$%&'*+.^_`|~-]+\/[a-z0-9!#$%&'*+.^_`|~-]+$/.test(m)),
      bodies: typed ? undefined : request?.map(b => ({ media: b.media, check: b.emit('body', invalid) })) }];
  }));
  const routes = planRoutes(context.routes).map(row => ({ ...row, ...operations.get(row.route)! }));
  const fields = routes.flatMap(r => [...r.inputs, ...r.steps.flatMap(h => h.parameters)]);
  const body = routes.some(r => r.route.body);
  const routeTypes = [...fields.map(f => f.type), ...routes.map(r => r.bodyType)];
  const allTypes = [...routeTypes, ...[...overlays.values()].flatMap(h => h.parameters.map(f => f.type))];
  const modules = [...new Set(allTypes.flatMap(name => name.match(/field\d+(?=\.)/g) ?? []))];
  const wire = allTypes.some(t => t.includes('ssotcheck.'));
  const usesWire = routeTypes.some(t => t.includes('ssotcheck.'));
  return { routes, modules, wire, routeWire: usesWire || routes.some(r => r.decode?.generic.includes('ssotcheck.') || r.decode?.fast.includes('ssotcheck.')),
    typed: routes.some(r => r.decode), fast: routes.some(r => r.decode?.fast),
    hooks: [...overlays.values()], matches: routes.some(r => r.group !== null), body,
    input: body || usesWire || fields.some(f => f.input && f.input.conversion !== 'identity'),
    split: fields.some(f => f.input?.split) };
}
