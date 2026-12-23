import { phpPreset } from './phpPreset.js';
import { goDirect } from "./goDirect.js";
import { rustPlan } from "./rustPlan.js";
import { lowestSuccess } from "../types.js";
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
  if (typeof value === "number") return (Number.isSafeInteger(value) ? "int64(" : "float64(") + value + ")";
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
    rustPlan: (context: ContextV1) => rustPlan(context, reserved, paramIndex, remainingParameters),
    paramIndex,
    successStatus: (responses: RouteV1["responses"]) => lowestSuccess(responses.map(r => r.status)) ?? "200",
    identifier: (name: string, style: 'camel' | 'pascal' | 'snake') => identifier(name, style, reserved),
    remainingParameters,
    hasPathParameter: (fields: ParameterV1[]) => fields.some(p => p.in === 'path'),
    forwardedLocations: (fields: ParameterV1[]) => [...new Set(fields.map(p => p.in).filter(loc => loc !== 'header'))],
    tsFields: (fields: ParameterV1[], context: ParameterContext) => fields.map(p => {
      const name = JSON.stringify(p.name);
      const raw = p.in === 'header' ? 'req.headers[' + JSON.stringify(p.name.toLowerCase()) + ']'
        : p.in === 'cookie' ? 'http.cookie(req, ' + name + ')'
        : p.in === 'query' ? '(req.query as Record<string, unknown>)[' + name + ']'
        : '(req.params as Record<string, string>)[aliases[' + name + '] ?? ' + name + ']';
      return { id: paramIndex(p, context), location: p.in, name: p.name, raw };
    }),
    hasDefault: (schema: object) => Object.hasOwn(schema, 'default'),
    hasPathSuffix: (routes: RouteV1[]) => routes.some(r => /}[^/]/.test(r.path)),
    goDirect: (context: ContextV1) => goDirect(context, reserved, paramIndex),
    goPathNames: (path: string) => Array.from(path.matchAll(variable), m => m[1]),
    goPattern: (path: string) => '^' + path.split(variable).map((part, i) =>
      i % 2 ? '([^/]+)' : part.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&')).join('') + '$',
    goValue,
    phpPreset: (root: Parameters<typeof phpPreset>[0]) => phpPreset(root, reserved, paramIndex, phpString),
    phpString,
    phpValue,
  };
}
