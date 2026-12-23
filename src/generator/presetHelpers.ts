import { lowestSuccess } from "../types.js";
import type { ContextV1, ParameterV1, RouteV1 } from '../generated/composition/types.js';
import { identifier, planRoutes } from '../generated/routing/index.js';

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
    successStatus: (responses: RouteV1["responses"]) => lowestSuccess(responses.map(r => r.status)) ?? "200",
    identifier: (name: string, style: 'camel' | 'pascal' | 'snake') => identifier(name, style, reserved),
    remainingParameters,
    forwardedLocations: (fields: ParameterV1[]) => [...new Set(fields.map(p => p.in).filter(loc => loc !== 'header'))],
    tsFields: (fields: ParameterV1[]) => fields.map(({ name, in: location, kind, itemKind, nullable,
      effectiveExplode, hasDefault, defaultValue }) =>
      ({ name, in: location, kind, itemKind, nullable, effectiveExplode, hasDefault, defaultValue })),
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
