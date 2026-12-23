import type { HandlerPlan, Field, TypeRef } from "./handlerPlan.js";
import { identifier } from '../generated/routing/index.js';
export function typedGoHelpers(reserved: readonly string[]) {
  const exported = (s: string) => {
    const name = identifier(s, 'pascal', reserved);
    return /^\p{Lu}/u.test(name) ? name : 'X' + name;
  };
  // 同じ Go 識別子になる別の名前は、宣言と参照で同じ接尾辞を使う。
  function names() {
    const used = new Set<string>();
    return (raw: string) => {
      const base = exported(raw);
      let name = base;
      for (let i = 2; used.has(name); i++) name = base + i;
      used.add(name);
      return name;
    };
  }

  function goTypedOperations(plan: HandlerPlan) {
    const modules = new Map<string, TypeRef>();
    function native(ref: TypeRef) {
      if (ref.module) modules.set(ref.module, ref);
      return ref.name;
    }
    function fields(params: Field[]) {
      const next = names();
      return params.map(({ parameter, type, optional, nullable }) => {
        const base = native(type);
        const array = base.startsWith('[]');
        const pair = optional && nullable;
        const pointer = optional || nullable;
        // 範囲が証明済みでも指数表記の整数変換は必要。範囲判定の省略は BC 生成側が担う。
        const typedInteger = base === "int64";
        return { ...parameter, parameter, typedInteger, nameGo: next(parameter.in + '-' + parameter.name),
          element: array ? base.slice(2) : base, array, pair, pointer, module: type.module,
          type: pair ? 'Field[' + base + ']' : pointer ? '*' + base : base };
      });
    }
    const serviceName = names(), typeName = names(), hookName = names();
    const services = new Map<string, { name: string; method: ReturnType<typeof names>; methods: { name: string; input: string }[] }>();
    const hooks = new Map<string, { name: string; original: string; fields: ReturnType<typeof fields> }>();
    const hookTypes = new Map(plan.hooks.map(h => [h.key, h]));
    const operations = plan.operations.map(({route, parameters, body}, ordinal) => {
      let service = services.get(route.service);
      if (!service) {
        service = { name: serviceName(route.service), method: names(), methods: [] };
        services.set(route.service, service);
      }
      const method = service.method(route.serviceMethod);
      const input = typeName(route.operationId) + 'Input';
      service.methods.push({ name: method, input });
      const all = [...parameters];
      const steps = route.overlays.map((key) => {
        const hook = hookTypes.get(key)!;
        let spec = hooks.get(key);
        if (!spec) {
          spec = { name: hookName(hook.name), original: hook.name, fields: fields(hook.parameters) };
          hooks.set(key, spec);
        }
        for (const f of hook.parameters) {
          const p = f.parameter;
          if (p.in !== 'header' && !all.some(q => q.parameter.in === p.in && q.parameter.name === p.name)) all.push(f);
        }
        return { ...spec, key };
      });
      const inputs = fields(all);
      return { route, index: ordinal, input, method,
        service: service.name, fields: inputs, steps, remaining: inputs.slice(0, parameters.length),
        bodyType: body ? native(body) : 'any', bodyModule: body?.module,
        bodyArray: body?.name.startsWith('[]'), bodyItem: body?.name.slice(2),
        validate: !!route.body || parameters.length > 0 };
    });
    return { operations, services: [...services.values()], hooks: [...hooks.values()],
      modules: [...modules.values()], hasBody: operations.some(o => o.route.body),
      hasInput: operations.some(o => o.validate || o.steps.some(s => s.fields.length)) };
  }
  return { goTypedOperations };
}
