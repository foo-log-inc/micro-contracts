import type { Field, HandlerPlan } from './handlerPlan.js';
import { identifier, planRoutes } from '../generated/routing/index.js';

// サービスの引数には、フックが既に検査して引き渡した値も含める。
// 抽出・変換は行わず、検査の済んだ各入力をメソッドの位置引数へ結び付ける。
export function handlerBindings(plan: HandlerPlan, lang: 'python' | 'php', reserved: readonly string[]) {
  const style = lang === 'python' ? 'snake' : 'camel';
  const key = (name: string) => lang === 'php' ? name.toLowerCase() : name;
  function unique(name: string, used: Set<string>) {
    const base = identifier(name, style, reserved);
    let candidate = base;
    for (let i = 2; used.has(key(candidate)); i++) candidate = base + '_' + i;
    used.add(key(candidate));
    return candidate;
  }
  function fields(parameters: Field[]) {
    const used = new Set(['self', 'request', 'body', 'params', 'next', 'this']);
    return parameters.map(f => ({
      ...f, argument: unique(f.parameter.name, used),
      pair: f.optional && f.nullable, maybe: f.optional || f.nullable,
    }));
  }
  const names = new Set<string>();
  const hooks = plan.hooks.map(h => ({ ...h, method: unique(h.name, names), fields: fields(h.parameters) }));
  const byKey = new Map(hooks.map(h => [h.key, h]));
  const serviceNames = new Set<string>();
  const services = new Map<string, { name: string; variable: string; methods: Set<string> }>();
  const operations = plan.operations.map(operation => {
    const { route, parameters } = operation;
    let service = services.get(route.service);
    if (!service) {
      service = { name: route.service, variable: unique(route.service, serviceNames), methods: new Set() };
      services.set(route.service, service);
    }
    const chain = route.overlays.map(key => byKey.get(key)!);
    const forwarded = chain.flatMap(h => h.parameters.filter(p => p.parameter.in !== 'header'));
    const args = new Map<string, Field>();
    for (const field of [...parameters, ...forwarded]) args.set(field.parameter.in + ':' + field.parameter.name, field);
    return {
      ...operation, path: route.path, method: route.method, chain,
      variable: service.variable, member: unique(route.serviceMethod, service.methods),
      fields: fields([...args.values()]),
    };
  });
  const imports = new Map<string, string>();
  for (const op of operations) {
    if (op.body?.module) imports.set(op.body.module, op.body.name);
    for (const f of op.fields) if (f.type.module) imports.set(f.type.module, f.type.name);
  }
  for (const h of hooks) for (const f of h.fields) if (f.type.module) imports.set(f.type.module, f.type.name);
  return {
    hooks,
    services: [...services.values()].map(({ name, variable }) => ({
      name, variable, interface: identifier(variable, 'pascal') + 'Handler',
      operations: operations.filter(op => op.route.service === name),
    })),
    routes: planRoutes(operations).map(entry => entry.route),
    imports: Array.from(imports, ([module, name]) => ({ module, name })),
  };
}
