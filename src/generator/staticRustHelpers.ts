import type { SchemaV1 } from '../generated/composition/types.js';
import { identifier } from '../generated/routing/index.js';
import type { StaticPlan } from './staticServer.js';
import { presetHelpers } from './presetHelpers.js';
type Edge = StaticPlan['nodes'][number]['params'][number];
type Operation = StaticPlan['operations'][number];

// planRoutes の比較が同順位になる兄弟だけをまとめる。木の順序は変えない。
function rustBranches(edges: Edge[]) {
  const groups: Edge[][] = [];
  for (const edge of edges) {
    const prev = groups.at(-1)?.[0];
    if (!prev || prev.prefix.length !== edge.prefix.length || prev.suffix.length !== edge.suffix.length) {
      groups.push([]);
    }
    groups.at(-1)!.push(edge);
  }
  return groups.map(edges => ({ edges, tied: edges.length > 1 }));
}

function rustType(schema: SchemaV1): string {
  switch (schema.type) {
    case 'string': return 'String';
    case 'integer': return 'i64';
    case 'number': return 'f64';
    case 'boolean': return 'bool';
    case 'array': return 'Vec<' + rustType((schema.items ?? {}) as SchemaV1) + '>';
    default: return 'Value';
  }
}

export function staticRustHelpers(reserved: readonly string[]) {
  const { remainingParameters } = presetHelpers(reserved);
  const snake = (name: string) => identifier(name, 'snake', reserved);
  function rustOperations(operations: Operation[]) {
    const services = new Map<string, number>();
    return operations.map(op => {
      const { route } = op;
      if (!services.has(route.service)) services.set(route.service, services.size);
      const service = 'Service' + identifier(route.service, 'pascal', reserved) + services.get(route.service);
      const hooks = op.hooks.map((hook, i) => ({
        ...hook, slot: i, field: snake(hook.name), fn: snake(hook.name) + '_' + op.index + '_' + i,
        result: hook.provides ? rustType(hook.provides) : '()',
        sources: hook.uses.map(key => op.hooks.findIndex(h => h.key === key)),
      }));
      const parameters = [...hooks.flatMap(h => h.parameters), ...remainingParameters(route, op.hooks)];
      const names = (location: string) => [...new Set(parameters.filter(p => p.in === location).map(p => p.name))];
      const fields = remainingParameters(route, op.hooks).map(p => {
        const base = rustType({ ...p.schema, type: p.kind, items: { type: p.itemKind } });
        const optional = !p.required && !p.hasDefault;
        const inner = p.nullable ? 'Option<' + base + '>' : base;
        return { ...p, optional, field: p.in + '_' + snake(p.name), type: optional ? 'Option<' + inner + '>' : inner };
      });
      return { ...op, queries: names('query'), cookies: names('cookie'), service, fn: snake(route.serviceMethod) + '_' + op.index, fields, hooks,
        provided: hooks.filter(h => h.provides), afters: hooks.filter(h => h.after).reverse() };
    });
  }
  function rustServices(operations: Operation[]) {
    const services = new Map<string, ReturnType<typeof rustOperations>>();
    for (const op of rustOperations(operations)) {
      if (!services.has(op.service)) services.set(op.service, []);
      services.get(op.service)!.push(op);
    }
    return Array.from(services, ([name, members]) => ({ name, members }));
  }
  return { rustPosition: (names: string[], name: string) => names.indexOf(name), rustBranches, rustOperations, rustServices };
}
