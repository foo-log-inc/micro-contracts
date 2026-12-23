import type { ParameterV1, RouteV1, SchemaV1 } from '../generated/composition/types.js';
import { presetHelpers } from './presetHelpers.js';

import type { StaticPlan } from "./staticServer.js";
type Operation = StaticPlan["operations"][number];
type Hook = Operation["hooks"][number];
type Edge = StaticPlan["nodes"][number]["params"][number];
const quote = (text: string) => JSON.stringify(text);

function schemaType(schema: SchemaV1): string {
  if (typeof schema.$ref === 'string') return 'Schemas[' + quote(schema.$ref.split('/').at(-1)!) + ']';
  if ('const' in schema) return JSON.stringify(schema.const);
  if (Array.isArray(schema.enum)) return schema.enum.map(v => JSON.stringify(v)).join(' | ') || 'never';
  if (Array.isArray(schema.type)) return schema.type.map(type => schemaType({ ...schema, type })).join(' | ');
  for (const key of ['allOf', 'oneOf', 'anyOf']) {
    const list = schema[key];
    if (Array.isArray(list)) return '(' + list.map(schemaType).join(key === 'allOf' ? ' & ' : ' | ') + ')';
  }
  switch (schema.type) {
    case 'integer': case 'number': return 'number';
    case 'string': case 'boolean': case 'null': return schema.type;
    case 'array': return 'Array<' + schemaType((schema.items ?? {}) as SchemaV1) + '>';
    case 'object': {
      if (!schema.properties) return 'Record<string, unknown>';
      const required = new Set(schema.required as string[] | undefined);
      return '{ ' + Object.entries(schema.properties).map(([name, value]) =>
        quote(name) + (required.has(name) ? ': ' : '?: ') + schemaType(value as SchemaV1)).join('; ') + ' }';
    }
    default: return 'unknown';
  }
}

function inputType(fields: ParameterV1[]) {
  return '{ ' + [...new Set(fields.map(p => p.in))].map(location => {
    const group = fields.filter(p => p.in === location);
    const optional = group.some(p => p.required || p.hasDefault) ? '' : '?';
    return location + optional + ': { ' + group.map(p => quote(p.name) +
      (p.required || p.hasDefault ? ': ' : '?: ') + schemaType(p.schema)).join('; ') + ' }';
  }).join('; ') + ' }';
}

function source(route: RouteV1, p: ParameterV1) {
  switch (p.in) {
    case 'header': return 'req.headers[' + quote(p.name.toLowerCase()) + ']';
    case 'cookie': return 'cookie(req, ' + quote(p.name) + ')';
    case 'query': return 'search[' + quote(p.name) + ']';
    case 'path': {
      const parts = route.path.slice(1).split('/');
      const marker = '{' + p.name + '}';
      const depth = parts.findIndex(text => text.includes(marker));
      if (depth < 0) throw new Error('Unknown path parameter: ' + p.name);
      const [prefix, suffix] = parts[depth].split(marker);
      const value = 'segments[' + depth + ']';
      return prefix || suffix ? value + '.slice(' + prefix.length + (suffix ? ', -' + suffix.length : '') + ')' : value;
    }
  }
}

function readFields(route: RouteV1, fields: ParameterV1[]) {
  return fields.map((p, i) => {
    const raw = 'raw' + i;
    const value = p.in === 'query' && p.kind === 'array' && !p.effectiveExplode
      ? "typeof " + raw + " === 'string' ? " + raw + ".split(',') : " + raw : raw;
    const nullable = p.nullable && p.kind !== 'string' ? raw + " === '' ? null : " : '';
    const converted = nullable + 'coerce(' + [quote(p.kind), quote(p.itemKind), raw + ' !== undefined',
      value, p.hasDefault, JSON.stringify(p.defaultValue)].join(', ') + ')';
    const group = '(params.' + p.in + ' ??= {})';
    const assign = p.name === '__proto__'
      ? 'Object.defineProperty(' + group + ', "__proto__", { value: ' + converted + ', enumerable: true, writable: true, configurable: true })'
      : group + '[' + quote(p.name) + '] = ' + converted;
    return 'const ' + raw + ' = ' + source(route, p) + ';\n    ' +
      (p.hasDefault ? '' : 'if (' + raw + ' !== undefined) ') + assign + ';';
  }).join('\n    ');
}

function provided(hooks: Hook[], type: boolean) {
  return '{ ' + hooks.flatMap((h, i) => h.provides
    ? [(type ? quote(h.name) : '[' + quote(h.name) + ']') + ': ' + (type ? schemaType(h.provides) : 'step' + i + '.value')]
    : []).join(', ') + ' }';
}

export function staticTsHelpers(reserved: readonly string[]) {
  const { remainingParameters } = presetHelpers(reserved);
  return {
    tsSchema: schemaType,
    tsReverse: (hooks: Hook[]) => hooks.map((h,i) => ({ ...h, i })).reverse(),
    tsServices: (ops: Operation[]): { name: string; methods: Operation[] }[] => [...new Set(ops.map(o => o.route.service))].map(name => ({ name, methods: ops.filter(o => o.route.service === name) })),
    tsGet: (method: string) => method === "GET",
    tsInput: inputType,
    tsProvided: (hooks: Hook[]) => provided(hooks, true),
    tsValues: (hooks: Hook[]) => provided(hooks, false),
    tsHooks: (operations: Operation[]) => [...new Map(operations.flatMap(op =>
      op.hooks.map(h => [h.key, { ...h, dependencies: op.hooks.filter(d => h.uses.includes(d.key)) }] as const))).values()],
    tsOperations: (operations: Operation[]) => operations.map(op => {
      const fields = remainingParameters(op.route, op.hooks);
      return {
        ...op,
        search: [...fields, ...op.hooks.flatMap(h => h.parameters)].some(p => p.in === 'query'),
        fields: readFields(op.route, fields),
        stages: op.hooks.map((h, i) => ({
          ...h, i, fields: readFields(op.route, h.parameters),
          dependencies: provided(op.hooks.slice(0, i).map(d => h.uses.includes(d.key) ? d : { ...d, provides: undefined }), false),
        })),
      };
    }),
    tsGroups(edges: Edge[]) {
      const groups = new Map<string, Edge[]>();
      for (const edge of edges) {
        const key = edge.prefix.length + ':' + edge.suffix.length;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(edge);
      }
      return [...groups.values()].map(group => ({
        tied: group.length > 1,
        edges: group.map(e => ({ ...e, min: e.prefix.length + e.suffix.length })),
      }));
    },
  };
}
