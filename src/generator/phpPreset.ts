import type { ContextV1, ParameterV1 } from '../generated/composition/types.js';
import { identifier, planRoutes } from '../generated/routing/index.js';

import type { planInputValidation } from "./preset.js";
import type { HandlerPlan } from './handlerPlan.js';
import { canonicalMedia, type inputDeclarations } from "./inputDeclarations.js";

type PhpContext = ContextV1 & Partial<ReturnType<typeof planInputValidation>> & {
  inputs?: ReturnType<typeof inputDeclarations>;
  handlerPlan?: HandlerPlan;
};
const invalid = "return $response->withStatus(400);";

function signatureType(type: string, optional: boolean) {
  const nullable = optional || type.endsWith('|null');
  type = type.replace(/\|null$/, '');
  const base = type.startsWith('object{') ? 'object' : type.startsWith('list<') ? 'array'
    : type === 'int' || type === 'float' ? 'int|float' : type;
  return nullable && base !== 'mixed' ? base + '|null' : base;
}

// 操作・フックごとに宣言順の引数を決める。フックで取得した値は同じ局所変数で引き渡す。
export function phpPreset(root: PhpContext, reserved: readonly string[],
  index: (p: ParameterV1, c: ContextV1) => number, quote: (s: string) => string) {
  const camel = (s: string) => identifier(s, 'camel', reserved);
  const pascal = (s: string) => identifier(s, 'pascal', reserved);
  const overlays = new Map(root.overlays.map(o => [o.key, o]));
  const requests = new Map(root.requests?.map(r => [r.op, r]));
  type Method = { args: string; bodyDoc?: string };
  const services = root.services.map(s => ({ name: camel(s.name), type: pascal(s.name) + 'Service', methods: new Map<string, Method>() }));
  const byService = new Map(root.services.map((s, i) => [s.name, services[i]]));
  const hooks = new Map<string, Method>();
  const parameters = new Map<ParameterV1,string>();
  const bodyTypes = new Map(root.handlerPlan?.operations.map(op => [op.route, op.body]));
  for (const op of [...root.handlerPlan?.operations ?? [], ...root.handlerPlan?.hooks ?? []])
    for (const field of op.parameters)
      parameters.set(field.parameter, signatureType(field.type.name, field.optional || field.nullable));
  const routes = planRoutes(root.routes).map(({ route }) => {
    const used = new Set(['request', 'response', 'args', 'services', 'hooks', 'result', 'body', 'media', 'raw', 'query', 'i', 'item', 'this', 'GLOBALS']);
    const taken = new Map<string, string>();
    let readQuery = false;
    const fields = (params: ParameterV1[]) => params.map(p => {
      const id = index(p, root);
      const key = p.in + ':' + p.name;
      const existing = taken.get(key);
      let name = camel(p.name);
      if (used.has(name)) name = p.in + pascal(p.name);
      while (used.has(name)) name += '_';
      used.add(name);
      const variable = existing ?? '$' + name;
      taken.set(key, variable);
      const k = quote(p.name);
      const source = p.in === 'path' ? '$args[' + k + ']'
        : p.in === 'query' ? '$query[' + k + '] ?? null'
        : p.in === 'header' ? '$request->hasHeader(' + k + ') ? $request->getHeaderLine(' + k + ') : null'
        : '$request->getCookieParams()[' + k + '] ?? null';
      const firstQuery = !existing && p.in === "query" && !readQuery;
      if (firstQuery) readQuery = true;
      const input = root.inputs?.[id];
      const check = existing ? undefined : root.fieldChecks?.[id].emit(variable, invalid);
      return { ...p, variable, type: parameters.get(p) ?? 'mixed', source, existing, check, input, firstQuery,
        optional: !p.required && !p.hasDefault, path: p.in === "path" };
    });
    const signature = (args: ReturnType<typeof fields>) => args.map(a => a.type + ' ' + a.variable).join(', ');
    const forwarded = new Map<string, ReturnType<typeof fields>[number]>();
    const chain = route.overlays.map(key => {
      const overlay = overlays.get(key)!;
      const args = fields(overlay.parameters);
      for (const arg of args) if (arg.in !== 'header') forwarded.set(arg.in + ':' + arg.name, arg);
      const method = camel(overlay.name);
      hooks.set(method, { args: signature(args) });
      return { method, args, call: args.map(a => a.variable).join(', ') };
    });
    const args = fields(route.parameters.filter(p => !taken.has(p.in + ':' + p.name)));
    const serviceArgs = [...args, ...forwarded.values()];
    const service = byService.get(route.service)!;
    const method = camel(route.serviceMethod);
    const call = serviceArgs.map(a => a.variable);
    const decl = serviceArgs.map(a => a.type + ' ' + a.variable);
    let bodyDoc: string | undefined;
    if (route.body) {
      call.push('$body');
      const type = bodyTypes.get(route)?.name ?? 'mixed';
      const optional = !route.body.required;
      decl.push(signatureType(type, optional) + ' $body');
      if (type.startsWith('object{') || type.startsWith('list<')) {
        bodyDoc = type.replaceAll('*/', '* /') + (optional && !type.endsWith('|null') ? '|null' : '');
      }
    }
    service.methods.set(method, { args: decl.join(', '), bodyDoc });
    const bodies = requests.get(route.operationId)?.bodies.map(b => ({ media: b.media, check: b.emit("$body", invalid) }));
    const normalize = bodies?.filter(b => canonicalMedia(b.media)).map(b => '$media !== ' + quote(b.media)).join(' && ');
    return { ...route, normalize, service: service.name, methodName: method, chain, args, call: call.join(', '), bodies,
      pathArgs: route.parameters.some(p => p.in === 'path') };
  });
  const methods = (items: Map<string, Method>) => Array.from(items, ([name, method]) => ({ name, ...method }));
  return { routes, hooks: methods(hooks), services: services.map(s => ({ ...s, methods: methods(s.methods) })) };
}
