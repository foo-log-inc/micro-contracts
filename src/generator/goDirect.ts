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

export function goDirect(context: ContextV1, reserved: readonly string[]) {
  const methods = names([]);
  const hooks = names([]);
  const overlays = new Map(context.overlays.map(o => [o.key, {
    ...o, method: hooks(identifier(o.name, 'pascal', reserved).replace(/^_/, 'Hook')),
  }]));
  const operations = new Map(context.routes.map(route => {
    const local = names(['w', 'r', 'svc', 'hooks', 'body', 'query', 'result', 'err', 'input', 'http', 'json', 'io']);
    const fields = new Map<string, ReturnType<typeof field>>();
    function field(p: ParameterV1) {
      return { ...p, variable: local(identifier(p.name, 'camel', reserved).replace(/^_$/, 'value')) };
    }
    const steps = route.overlays.map(key => {
      const hook = overlays.get(key)!;
      const parameters = hook.parameters.map(p => {
        const value = field(p);
        fields.set(p.in + ':' + p.name, value);
        return value;
      });
      return { method: hook.method, parameters };
    });
    const inputs = route.parameters.filter(p => !fields.has(p.in + ':' + p.name)).map(field);
    const args = [...inputs, ...Array.from(fields.values()).filter(p => p.in !== 'header')];
    const method = methods(identifier(route.serviceMethod || route.operationId, 'pascal', reserved).replace(/^_/, 'Operation'));
    return [route, { method, steps, inputs, args }];
  }));
  const routes = planRoutes(context.routes).map(row => ({ ...row, ...operations.get(row.route)! }));
  return { routes, hooks: [...overlays.values()], matches: routes.some(r => r.group !== null) };
}
