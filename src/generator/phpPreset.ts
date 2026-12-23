import type { ContextV1, ParameterV1 } from '../generated/composition/types.js';
import { identifier, planRoutes } from '../generated/routing/index.js';

import type { planInputValidation } from "./preset.js";
import type { Field, HandlerPlan } from './handlerPlan.js';
import { bodyIntegers } from './handlerTypes.js';
import { canonicalMedia, type inputDeclarations } from "./inputDeclarations.js";

type PhpContext = ContextV1 & Partial<ReturnType<typeof planInputValidation>> & {
  inputs?: ReturnType<typeof inputDeclarations>;
  handlerPlan?: HandlerPlan;
};
const invalid = "return $response->withStatus(400);";

function signatureType(type: string, optional: boolean, body = false) {
  const nullable = optional || type.endsWith('|null');
  type = type.replace(/\|null$/, '');
  const base = type.startsWith('object{') ? 'object' : type.startsWith('list<') ? 'array'
    : (!body && type === 'int') || type === 'float' ? 'int|float' : type;
  return nullable && base !== 'mixed' ? base + '|null' : base;
}

// 操作・フックごとに宣言順の引数を決める。フックで取得した値は同じ局所変数で引き渡す。
export function phpPreset(root: PhpContext, reserved: readonly string[],
  index: (p: ParameterV1, c: ContextV1) => number, quote: (s: string) => string) {
  const camel = (s: string) => identifier(s, 'camel', reserved);
  const pascal = (s: string) => identifier(s, 'pascal', reserved);
  const overlays = new Map(root.handlerPlan!.hooks.map(o => [o.key, o]));
  const requests = new Map(root.requests?.map(r => [r.op, r]));
  type Method = { args: string; bodyDoc?: string };
  const services = root.services.map(s => ({ name: camel(s.name), type: pascal(s.name) + 'Service', methods: new Map<string, Method>() }));
  const byService = new Map(root.services.map((s, i) => [s.name, services[i]]));
  const hooks = new Map<string, Method>();
  const operations = new Map(root.handlerPlan!.operations.map(op => [op.route, op]));
  const routes = planRoutes(root.routes).map(({ route }) => {
    const used = new Set(['request', 'response', 'args', 'services', 'hooks', 'result', 'body', 'media', 'raw', 'query', 'i', 'item', 'this', 'GLOBALS']);
    const taken = new Map<string, string>();
    let readQuery = false;
    const fields = (params: Field[]) => params.map(({ parameter: p, type, optional, nullable }) => {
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
      // PSR-7 の getHeaderLine の戻り値は string。経路引数は middleware で差し替えられる。
      const string = p.in === 'header' && input?.conversion === 'identity' && !input.array && !input.emptyAsNull && !p.hasDefault;
      const check = existing ? undefined : root.fieldChecks?.[id].emit(variable, invalid, string ? 'string' : undefined);
      return { ...p, variable, type: signatureType(type.name, optional || nullable), source, existing, check, input, firstQuery,
        optional, path: p.in === "path" };
    });
    const signature = (args: ReturnType<typeof fields>) => args.map(a => a.type + ' ' + a.variable).join(', ');
    const operation = operations.get(route)!;
    const chain = route.overlays.map(key => {
      const overlay = overlays.get(key)!;
      const args = fields(overlay.parameters);
      const method = camel(overlay.name);
      hooks.set(method, { args: signature(args) });
      return { method, args, call: args.map(a => a.variable).join(', ') };
    });
    const args = fields(operation.parameters);
    const service = byService.get(route.service)!;
    const method = camel(route.serviceMethod);
    const call = args.map(a => a.variable);
    const decl = args.map(a => a.type + ' ' + a.variable);
    let bodyDoc: string | undefined;
    if (route.body) {
      call.push('$body');
      const type = operation.body?.name ?? 'mixed';
      const optional = !route.body.required;
      decl.push(signatureType(type, optional, true) + ' $body');
      if (type.startsWith('object{') || type.startsWith('list<')) {
        bodyDoc = type.replaceAll('*/', '* /') + (optional && !type.endsWith('|null') ? '|null' : '');
      }
    }
    service.methods.set(method, { args: decl.join(', '), bodyDoc });
    const bodies = requests.get(route.operationId)?.bodies.map((b, i) => ({
      media: b.media, check: b.emit("$body", invalid),
      integers: bodyIntegers(route.body!.content[i].schema ?? {}, root.schemas, quote),
    }));
    const normalize = bodies?.filter(b => canonicalMedia(b.media)).map(b => '$media !== ' + quote(b.media)).join(' && ');
    return { ...route, normalize, service: service.name, methodName: method, chain, args, call: call.join(', '), bodies,
      pathArgs: route.parameters.some(p => p.in === 'path') };
  });
  const methods = (items: Map<string, Method>) => Array.from(items, ([name, method]) => ({ name, ...method }));
  return { routes, hooks: methods(hooks), services: services.map(s => ({ ...s, methods: methods(s.methods) })) };
}
