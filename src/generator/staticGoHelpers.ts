import type { HandlerPlan, Field, TypeRef } from "./handlerPlan.js";
import { identifier } from '../generated/routing/index.js';
import type { StaticPlan } from './staticServer.js';

type Node = StaticPlan['nodes'][number];

// 深さと引数の個数は異なる。照合に成功した枝だけが出現順の欄へ書き込む。
function goStaticNodes(plan: StaticPlan) {
  const slots = new Map(plan.methods.map(m => [m.root, 0]));
  const nodes = plan.nodes.map(node => {
    const slot = slots.get(node.id)!;
    for (const edge of node.fixed) slots.set(edge.next, slot);
    const groups: { edges: Node['params']; tied: boolean }[] = [];
    for (const edge of node.params) {
      slots.set(edge.next, slot + 1);
      const group = groups.at(-1);
      const prev = group?.edges[0];
      if (prev && group && prev.prefix.length === edge.prefix.length && prev.suffix.length === edge.suffix.length) {
        group.edges.push(edge);
        group.tied = true;
      } else {
        groups.push({ edges: [edge], tied: false });
      }
    }
    return { ...node, slot, groups, branches: node.fixed.length + node.params.length };
  });
  // % を含む固定区間は必ず復号後に木で照合する。
  const methods = plan.methods.map(m => ({ ...m, exact: m.exact.filter(e => !e.path.includes('%')) }));
  return { nodes, methods, size: plan.operations.reduce((n, op) => Math.max(n, op.captures.length), 0) };
}

export function staticGoHelpers(reserved: readonly string[]) {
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

  function goStaticOperations(plan: HandlerPlan, tree?: StaticPlan) {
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
    const hooks = new Map<string, { name: string; original: string; fields: ReturnType<typeof fields>; after: boolean; result?: string; uses: string[] }>();
    const hookTypes = new Map(plan.hooks.map(h => [h.key, h]));
    const routes = new Map(tree?.operations.map(o => [o.route.operationId, o]));
    const operations = plan.operations.map(({route, parameters, body}, ordinal) => {
      const op = routes.get(route.operationId);
      let service = services.get(route.service);
      if (!service) {
        service = { name: serviceName(route.service), method: names(), methods: [] };
        services.set(route.service, service);
      }
      const method = service.method(route.serviceMethod);
      const input = typeName(route.operationId) + 'Input';
      service.methods.push({ name: method, input });
      const provided = new Map<string, { name: string; type: string; variable: string }>();
      const valueName = names();
      const all = [...parameters];
      const steps = route.overlays.map((key, i) => {
        const hook = hookTypes.get(key)!;
        const step = op?.hooks[i];
        const uses = (step?.uses ?? []).map(k => provided.get(k)!);
        const result = hook.provides && native(hook.provides);
        const signature = JSON.stringify([key, uses.map(u => u.type)]);
        let spec = hooks.get(signature);
        if (!spec) {
          spec = { name: hookName(hook.name), original: hook.name, fields: fields(hook.parameters),
            after: step?.after ?? false, result, uses: uses.map(u => u.type) };
          hooks.set(signature, spec);
        }
        const variable = 'provided' + i;
        if (result) provided.set(key, { name: valueName(hook.name), type: result, variable });
        for (const f of hook.parameters) {
          const p = f.parameter;
          if (p.in !== 'header' && !all.some(q => q.parameter.in === p.in && q.parameter.name === p.name)) all.push(f);
        }
        return { ...spec, key, variable, uses };
      });
      const inputs = fields(all);
      return { route, index: op?.index ?? ordinal, captures: op?.captures, input, method,
        service: service.name, fields: inputs, steps, remaining: inputs.slice(0, parameters.length),
        bodyType: body ? native(body) : 'any', bodyModule: body?.module,
        bodyArray: body?.name.startsWith('[]'), bodyItem: body?.name.slice(2),
        provided: [...provided.values()], validate: !!route.body || parameters.length > 0 };
    });
    return { operations, services: [...services.values()], hooks: [...hooks.values()],
      modules: [...modules.values()], hasBody: operations.some(o => o.route.body),
      hasInput: operations.some(o => o.validate || o.steps.some(s => s.fields.length)) };
  }
  return { goStaticOperations, goStaticNodes };
}
