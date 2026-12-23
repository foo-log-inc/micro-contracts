import type { ContextV1, ParameterV1 } from '../generated/composition/types.js';
import { identifier, planRoutes } from '../generated/routing/index.js';

import type { planInputValidation } from "./preset.js";
import type { inputDeclarations } from "./inputDeclarations.js";

type PhpContext = ContextV1 & Partial<ReturnType<typeof planInputValidation>> & {
  inputs?: ReturnType<typeof inputDeclarations>;
};
const invalid = "return $response->withStatus(400);";

function typeOf(p: ParameterV1) {
  const type = p.schema.type;
  const kind = Array.isArray(type) ? type.filter(t => t !== 'null').join('|') : type;
  const scalar = kind === 'integer' || kind === 'number' ? 'int|float'
    : kind === 'boolean' ? 'bool' : kind === 'string' || kind === 'array' ? kind : 'mixed';
  return scalar !== 'mixed' && (!p.required || p.nullable) ? scalar + '|null' : scalar;
}

// 操作・フックごとに宣言順の引数を決める。フックで取得した値は同じ局所変数で引き渡す。
export function phpPreset(root: PhpContext, reserved: readonly string[],
  index: (p: ParameterV1, c: ContextV1) => number, quote: (s: string) => string) {
  const camel = (s: string) => identifier(s, 'camel', reserved);
  const pascal = (s: string) => identifier(s, 'pascal', reserved);
  const overlays = new Map(root.overlays.map(o => [o.key, o]));
  const requests = new Map(root.requests?.map(r => [r.op, r]));
  const services = root.services.map(s => ({ name: camel(s.name), type: pascal(s.name) + 'Service', methods: new Map<string, string>() }));
  const byService = new Map(root.services.map((s, i) => [s.name, services[i]]));
  const hooks = new Map<string, string>();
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
      return { ...p, variable, type: typeOf(p), source, existing, check, input, firstQuery,
        optional: !p.required && !p.hasDefault, path: p.in === "path" };
    });
    const signature = (args: ReturnType<typeof fields>) => args.map(a => a.type + ' ' + a.variable).join(', ');
    const chain = route.overlays.map(key => {
      const overlay = overlays.get(key)!;
      const args = fields(overlay.parameters);
      const method = camel(overlay.name);
      hooks.set(method, signature(args));
      return { method, args, call: args.map(a => a.variable).join(', ') };
    });
    const args = fields(route.parameters.filter(p => p.in !== 'header' || !taken.has('header:' + p.name)));
    const service = byService.get(route.service)!;
    const method = camel(route.serviceMethod);
    const call = args.map(a => a.variable);
    const decl = args.map(a => a.type + ' ' + a.variable);
    if (route.body) {
      call.push('$body');
      decl.push('mixed $body');
    }
    service.methods.set(method, decl.join(', '));
    const bodies = requests.get(route.operationId)?.bodies.map(b => ({ media: b.media, check: b.emit("$body", invalid) }));
    return { ...route, service: service.name, methodName: method, chain, args, call: call.join(', '), bodies,
      pathArgs: route.parameters.some(p => p.in === 'path') };
  });
  const methods = (items: Map<string,string>) => Array.from(items, ([name, args]) => ({ name, args }));
  return { routes, hooks: methods(hooks), services: services.map(s => ({ ...s, methods: methods(s.methods) })) };
}
