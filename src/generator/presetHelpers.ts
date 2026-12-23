import { isTsIdentifier, lowestSuccess } from "../types.js";
import type { ContextV1, ParameterV1, RouteV1 } from '../generated/composition/types.js';
import { identifier, planRoutes } from '../generated/routing/index.js';

type ParameterContext = Pick<ContextV1, 'overlays' | 'routes'>;

// 描画中は context の宣言順を固定する。経路の優先順や呼び出し側の言語に依存させない。
const indices = new WeakMap<ParameterContext, Map<ParameterV1, number>>();

export function paramIndex(parameter: ParameterV1, context: ParameterContext): number {
  let index = indices.get(context);
  if (!index) {
    index = new Map();
    for (const group of [context.overlays, context.routes]) {
      for (const { parameters } of group) {
        for (const p of parameters) {
          if (!index.has(p)) index.set(p, index.size);
        }
      }
    }
    indices.set(context, index);
  }
  const id = index.get(parameter);
  if (id === undefined) throw new Error("描画対象の context にない引数です");
  return id;
}

function remainingParameters(route: RouteV1, overlays: ContextV1['overlays']) {
  if (!route.overlays.length) return route.parameters;
  const injected = overlays.filter(o => route.overlays.includes(o.key)).flatMap(o => o.parameters);
  return route.parameters.filter(p => !injected.some(q => p.in === q.in && p.name === q.name));
}

function phpString(value: string) {
  return "'" + value.replace(/['\\]/g, "\\$&") + "'";
}

function phpValue(value: unknown): string {
  if (typeof value === 'string') return phpString(value);
  if (Array.isArray(value)) return '[' + value.map(phpValue).join(', ') + ']';
  if (value && typeof value === 'object') {
    return '[' + Object.entries(value).map(([k, v]) => phpString(k) + ' => ' + phpValue(v)).join(', ') + ']';
  }
  return JSON.stringify(value);
}

function goValue(value: unknown): string {
  if (value === null) return 'nil';
  if (Array.isArray(value)) return '[]any{' + value.map(goValue).join(', ') + '}';
  if (typeof value === 'object') {
    return 'map[string]any{' + Object.entries(value).map(([k, v]) => JSON.stringify(k) + ': ' + goValue(v)).join(', ') + '}';
  }
  return JSON.stringify(value);
}

const variable = /\{([^{}]+)\}/g;

export function presetHelpers(reserved: readonly string[]) {
  return {
    planRoutes,
    paramIndex,
    successStatus: (responses: RouteV1["responses"]) => lowestSuccess(responses.map(r => r.status)) ?? "200",
    identifier: (name: string, style: 'camel' | 'pascal' | 'snake') => identifier(name, style, reserved),
    remainingParameters,
    hasPathParameter: (fields: ParameterV1[]) => fields.some(p => p.in === 'path'),
    forwardedLocations: (fields: ParameterV1[]) => [...new Set(fields.map(p => p.in).filter(loc => loc !== 'header'))],
    tsPlan: (context: TsContext) => tsPlan(context, reserved),
    tsRaw,
    hasDefault: (schema: object) => Object.hasOwn(schema, 'default'),
    hasPathSuffix: (routes: RouteV1[]) => routes.some(r => /}[^/]/.test(r.path)),
    goPathNames: (path: string) => Array.from(path.matchAll(variable), m => m[1]),
    goPattern: (path: string) => '^' + path.split(variable).map((part, i) =>
      i % 2 ? '([^/]+)' : part.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&')).join('') + '$',
    goValue,
    phpString,
    phpValue,
  };
}

type TsCheck = { emit(value: string, invalid: string): string };
const invalid = "throw Object.assign(new Error('Invalid input'), { statusCode: 400 });";

type TsContext = ParameterContext & {
  requests: { op: string; bodies: (TsCheck & { media: string })[] }[];
  fieldChecks: TsCheck[];
};

function tsRaw(p: ParameterV1, path: { aliases?: { name: string; alias: string }[] }) {
  if (p.in === 'cookie') return 'http.cookie(req, ' + JSON.stringify(p.name) + ')';
  const name = p.in === 'path' ? path.aliases?.find(a => a.name === p.name)?.alias ?? p.name
    : p.in === 'header' ? p.name.toLowerCase() : p.name;
  const from = p.in === 'header' ? 'req.headers'
    : p.in === 'path' ? '(req.params as Record<string, string>)' : '(req.query as Record<string, unknown>)';
  return from + (isTsIdentifier(name) ? '.' + name : '[' + JSON.stringify(name) + ']');
}

function tsPlan(context: TsContext, reserved: readonly string[]) {
  const requests = new Map(context.requests.map(r => [r.op, r]));
  const blocked = [...reserved, 'req', 'reply', 'body', 'media', 'services', 'handlers', 'input', 'http', 'checks', 'undefined', 'eval', 'arguments'];
  function fields(parameters: ParameterV1[], used = new Set<string>()) {
    return parameters.map(p => {
      const id = paramIndex(p, context);
      const base = isTsIdentifier(p.name) && !blocked.includes(p.name) ? p.name : identifier(p.name, 'camel', blocked);
      let local = base;
      while (used.has(local)) local += '_';
      used.add(local);
      const kind = p.kind === 'array' ? p.itemKind : p.kind;
      const scalar = kind === 'integer' || kind === 'number' ? 'number'
        : kind === 'boolean' || kind === 'string' ? kind : 'unknown';
      const type = (p.kind === 'array' ? 'Array<' + scalar + '>' : scalar)
        + (p.nullable ? ' | null' : '') + (p.required || p.hasDefault ? '' : ' | undefined');
      return { p, id, local, type, check: context.fieldChecks[id].emit(local, invalid) };
    });
  }
  const hooks = context.overlays.map(o => ({ ...o, fields: fields(o.parameters) }));
  const byKey = new Map(hooks.map(h => [h.key, h]));
  const groups = new Map<string, { method: string; signature: string }[]>();
  const routes = planRoutes(context.routes).map(({ route }) => {
    const used = new Set<string>();
    const args = fields(remainingParameters(route, context.overlays), used);
    const injected = new Map<string, typeof args[number]>();
    const overlays = route.overlays.map(key => {
      const hook = byKey.get(key)!;
      const params = fields(hook.parameters, used);
      for (const field of params) if (field.p.in !== 'header') injected.set(field.p.in + ':' + field.p.name, field);
      return { ...hook, fields: params };
    });
    const forwarded = [...injected.values()];
    const all = [...args, ...forwarded];
    const signature = all.map(f => f.local + ': ' + f.type);
    const values = all.map(f => f.local);
    if (route.body) {
      signature.push('body: unknown');
      values.push('req.body');
    }
    const methods = groups.get(route.service) ?? [];
    methods.push({ method: route.serviceMethod, signature: signature.join(', ') });
    groups.set(route.service, methods);
    return { route, args, overlays, forwarded, values: values.join(', '), bodies: requests.get(route.operationId)!.bodies.map(b => ({ media: b.media, check: b.emit("body", invalid) })) };
  });
  return { hooks, routes, services: Array.from(groups, ([name, methods]) => ({ name, methods })) };
}
