import type { ContextV1, RouteV1 } from '../generated/composition/types.js';
import { planRoutes } from '../generated/routing/index.js';

type Overlay = ContextV1['overlays'][number];
type Hook = Overlay & { after: boolean; uses: string[] };
interface Operation {
  index: number;
  priority: number;
  route: RouteV1;
  captures: string[];
  hooks: Hook[];
}
interface Method {
  method: string;
  root: number;
  exact: { path: string; operation: number }[];
}
interface Node {
  id: number;
  depth: number;
  fixed: { text: string; next: number }[];
  params: { prefix: string; suffix: string; next: number }[];
  operation?: number;
}
export interface StaticPlan {
  bodyLimit: number;
  operations: Operation[];
  methods: Method[];
  nodes: Node[];
}

// @implements FR-705
function resolveHooks(route: RouteV1, overlays: Map<string, Overlay>): Hook[] {
  const providers = new Map<string, string>();
  return route.overlays.map(key => {
    const hook = overlays.get(key);
    if (!hook) throw new Error(`${route.operationId}: unknown overlay ${key}`);
    const uses = (hook.uses ?? []).map(name => {
      const provider = providers.get(name);
      if (!provider) throw new Error(`${route.operationId}: ${key} uses ${name} without a preceding provider`);
      return provider;
    });
    if (hook.provides) {
      if (providers.has(hook.name)) throw new Error(`${route.operationId}: duplicate provider ${hook.name}`);
      providers.set(hook.name, key);
    }
    return { ...hook, after: hook.after ?? false, uses };
  });
}

// planRoutes の順で挿入する。引数名は枝で共有せず、選択した操作の captures で復元する。
// @implements FR-701, FR-704
export function planStaticServer(context: ContextV1, bodyLimit: number): StaticPlan {
  const overlays = new Map(context.overlays.map(o => [o.key, o]));
  const methods = new Map<string, Method>();
  const nodes: Node[] = [];
  const children: Map<string, number>[] = [];
  function add(depth: number) {
    const id = nodes.length;
    nodes.push({ id, depth, fixed: [], params: [] });
    children.push(new Map());
    return id;
  }
  const operations = planRoutes(context.routes).map(({ route, priority }) => {
    if (route.responses.some(r => r.content.some(c => c.streamEvent)) || route.body?.content.some(c => c.streamEvent)) {
      throw new Error(`${route.operationId}: static server does not support streamEvent`);
    }
    if (route.body?.content.some(c => c.mediaType === 'multipart/form-data')) {
      throw new Error(`${route.operationId}: static server does not support multipart/form-data`);
    }
    const method = route.method.toUpperCase();
    let tree = methods.get(method);
    if (!tree) {
      tree = { method, root: add(0), exact: [] };
      methods.set(method, tree);
    }
    let node = nodes[tree.root];
    const captures: string[] = [];
    for (const text of route.path.slice(1).split('/')) {
      const [prefix, name, suffix, extra] = text.split(/\{([^{}]+)\}/);
      if (extra !== undefined) throw new Error(`${route.path}: multiple parameters in one segment`);
      if (name) captures.push(name);
      const shape = name ? prefix + '{}' + suffix : text;
      let next = children[node.id].get(shape);
      if (next === undefined) {
        next = add(node.depth + 1);
        children[node.id].set(shape, next);
        if (name) node.params.push({ prefix, suffix, next });
        else node.fixed.push({ text, next });
      }
      node = nodes[next];
    }
    node.operation ??= priority;
    if (!captures.length) tree.exact.push({ path: route.path, operation: priority });
    return { index: priority, priority, route, captures, hooks: resolveHooks(route, overlays) };
  });
  return { bodyLimit, operations, methods: [...methods.values()], nodes };
}
