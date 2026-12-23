/**
 * JSON Schema generator from OpenAPI schemas
 * Generates Fastify-compatible JSON Schema objects
 */

import type { 
  OpenAPISpec, 
  SchemaObject, 
  ReferenceObject,
  ParameterObject,
} from '../types.js';
import { getRefName, isReference } from '../types.js';
import { normalizeOpenApiConstraints, rewriteSubschemas } from './subschemas.js';
import { commentText, generatedOperations } from './typeGenerator.js';
import { integerRange, resolveInputSchema, type ComponentRefs } from './integerRange.js';

/**
 * Generate JSON Schema TypeScript file from OpenAPI spec
 */
export function generateSchemas(spec: OpenAPISpec): string {
  const lines: string[] = [];
  const registration: string[] = [];
  
  lines.push('/**');
  lines.push(' * Auto-generated JSON Schemas from OpenAPI specification');
  lines.push(` * Generated from: ${commentText(`${spec.info.title} v${spec.info.version}`)}`);
  lines.push(' * DO NOT EDIT MANUALLY');
  lines.push(' */');
  lines.push('');

  // Generate schemas from components/schemas
  if (spec.components?.schemas) {
    for (const [name, schema] of Object.entries(spec.components.schemas)) {
      lines.push(generateSchemaExport(name, schema, spec));
      registration.push(`  ${name},`);
      lines.push('');
    }
  }

  // Generate the parameter, inline request body and inline response schemas of operations
  const opSchemas = operationSchemas(spec);
  if (opSchemas.length > 0) {
    lines.push('// Operation parameter, request body and response schemas');
    for (const { name, schema, registered, query, scope, ranged } of opSchemas) {
      lines.push(ranged ? `export const ${name} = ${jsonLiteral(name, ranged)} as const;` : generateSchemaExport(name, schema, spec, scope));
      if (query && schema.properties && Object.hasOwn(schema.properties, '__proto__')) {
        // Fastify の登録時の複製で __proto__ が設定子として扱われる。公開する定義はそのまま残す。
        const { ['__proto__']: field, ...properties } = schema.properties;
        if (schema.required?.includes('__proto__') || Object.hasOwn(field, 'default')) {
          throw new Error(`${name}: query の __proto__ は Ajv で必須判定と既定値の適用ができません`);
        }
        const registrationSchema = { ...schema, properties, patternProperties: { '^__proto__$': field } };
        registration.push(`  ${schemaLiteral(name, registrationSchema, spec, scope)},`);
      } else if (registered) registration.push(`  ${name},`);
      lines.push('');
    }
  }

  // Export all schema names for registration
  lines.push('');
  lines.push('// All schemas for registration');
  lines.push('export const allSchemas = [');
  if (registration.length) lines.push(registration.join('\n'));
  lines.push('] as const;');

  return lines.join('\n');
}

/**
 * Generate a single schema export
 */
function generateSchemaExport(
  name: string,
  schema: SchemaObject | ReferenceObject,
  spec: OpenAPISpec,
  scope?: RequestScope
): string {
  return `export const ${name} = ${schemaLiteral(name, schema, spec, scope)} as const;`;
}

/** What of a request a schema validates: its parameters or its body */
type RequestScope = 'parameter' | 'body';

/** Shared components as a converted schema names them (`Name#`) */
function registeredRefs(spec: OpenAPISpec): ComponentRefs {
  return {
    parse: ref => ref.endsWith('#') && !ref.startsWith('#')
      ? { name: ref.slice(0, -1), segment: ref.slice(0, -1).replaceAll('~', '~0').replaceAll('/', '~1'), rest: '' }
      : undefined,
    component: name => Object.hasOwn(spec.components?.schemas ?? {}, name)
      ? convertSchemaValue(spec.components!.schemas![name], spec)
      : undefined,
  };
}

/**
 * The range of the integers of a request, added to the converted schema. A
 * schema without an integer to add it to stays as it is. A response's schema
 * is never given one.
 */
function withRange(converted: Record<string, unknown>, spec: OpenAPISpec, scope: RequestScope) {
  const { resolved, ranged } = resolveInputSchema(registeredRefs(spec), converted, integerRange('ts', scope));
  return ranged > 0 ? resolved : undefined;
}

function schemaLiteral(name: string, schema: SchemaObject | ReferenceObject, spec: OpenAPISpec, scope?: RequestScope): string {
  const converted = convertSchemaValue(schema, spec);
  return jsonLiteral(name, (scope && withRange(converted, spec, scope)) || converted);
}

function jsonLiteral(name: string, converted: Record<string, unknown>): string {
  const jsonSchema = { $id: name, ...converted };
  return JSON.stringify(jsonSchema, null, 2)
    // オブジェクトリテラルでも通常の自前のキーとして保持する。
    .replace(/^( +)"__proto__":/gm, '$1["__proto__"]:')
    .split('\n')
    .map((line, i) => i === 0 ? line : '  ' + line)
    .join('\n');
}

/**
 * Keywords a validator leaves out. None of them takes part in validation:
 *
 * - OpenAPI annotations that are not JSON Schema, or are shaped differently
 *   from the JSON Schema keyword of the same name. Ajv — strict, as Fastify
 *   runs it — refuses a schema carrying one.
 * - `$id` and `$schema`: the generator names every schema itself (the name
 *   routes reference it by), and Fastify's Ajv decides the dialect. An author's
 *   `$id` would replace that name and a `$schema` Ajv does not hold would stop
 *   Fastify from starting.
 */
const EXCLUDED_KEYWORDS = new Set(['example', 'examples', 'xml', 'externalDocs', 'discriminator', '$id', '$schema']);

/**
 * Convert an OpenAPI schema to the JSON Schema Fastify validates (Ajv) and
 * serializes (fast-json-stringify) with.
 *
 * Every keyword is kept as written, so whatever the contract constrains, the
 * validator constrains. Only what JSON Schema spells differently is
 * translated: `$ref`, `nullable`, the boolean `exclusiveMinimum` /
 * `exclusiveMaximum` of OpenAPI 3.0, and the schemas nested in other keywords.
 * Extensions (`x-*`) and the keywords above are left out.
 */
function convertSchemaValue(
  schema: SchemaObject | ReferenceObject,
  spec: OpenAPISpec
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  // A reference may carry schema keywords beside it (OpenAPI 3.1).
  const node = schema as SchemaObject & Partial<ReferenceObject>;

  for (const [keyword, value] of Object.entries(node)) {
    if (keyword.startsWith('x-') || EXCLUDED_KEYWORDS.has(keyword)) continue;

    if (keyword === '$ref') {
      result.$ref = `${getRefName(value as string)}#`;
    } else {
      result[keyword] = rewriteSubschemas(keyword, value, s => convertSchemaValue(s, spec));
    }
  }

  return normalizeOpenApiConstraints(result);
}

interface OperationSchema {
  name: string;
  schema: SchemaObject;
  registered: boolean;
  query?: boolean;
  /** For a request's schema: what it validates, which is what takes the range of an integer */
  scope?: RequestScope;
  /** For the body a $ref names: the schema with the range, which the body is validated by */
  ranged?: Record<string, unknown>;
}

/**
 * The schemas operations need beyond components.schemas:
 *
 * - `<base>PathParams`, `<base>QueryParams`, `<base>HeaderParams` and
 *   `<base>CookieParams`, one per request location, which is how a route
 *   validates them (Fastify's `schema.params`, `schema.querystring` and
 *   `schema.headers`; cookies, which Fastify does not parse, by the route
 *   itself). A single schema holding them all validates no location: its
 *   required path parameters would be demanded of the query.
 * - an inline request body and every inline response body, under the names
 *   types.ts gives them.
 *
 * A header schema names its headers in lower case, as a request delivers
 * them (header names are case-insensitive). It is not `registered` in
 * allSchemas: a route gives it inline, since Fastify warns on a referenced
 * headers schema and, for one with its own `$id`, validates against the
 * registered copy.
 */
function operationSchemas(spec: OpenAPISpec): OperationSchema[] {
  const schemas: OperationSchema[] = [];

  for (const { resolved, names } of generatedOperations(spec)) {
    for (const [location, name] of Object.entries(names.parameterSchemas)) {
      const params = resolved.parameters.filter(p => p.in === location);
      if (location === 'header') {
        schemas.push({ name, schema: parametersSchema(params.map(p => ({ ...p, name: p.name.toLowerCase() })), spec), registered: false, scope: 'parameter' });
      } else {
        schemas.push({ name, schema: parametersSchema(params, spec, location === 'path'), registered: true, query: location === 'query', scope: 'parameter' });
      }
    }

    for (const { name, schema } of names.inline) {
      schemas.push({ name, schema, registered: true, ...(name === names.body && { scope: 'body' as const }) });
    }

    const body = rangedBody(spec, resolved, names);
    if (body) schemas.push({ name: body.name, schema: {}, registered: true, ranged: body.schema });
  }

  return schemas;
}

/**
 * A request body a $ref names is validated by the component's schema, which a
 * response may share. When the body has an integer to give a range, the body
 * is validated by a schema of its own, with the component carried in it.
 */
export function rangedBody(
  spec: OpenAPISpec,
  resolved: ReturnType<typeof generatedOperations>[number]['resolved'],
  names: { base: string; body?: string },
): { name: string; schema: Record<string, unknown> } | undefined {
  const body = resolved.body;
  if (body?.kind !== 'json' || !isReference(body.schema) || names.body === undefined) return undefined;
  const schema = withRange(convertSchemaValue(body.schema, spec), spec, 'body');
  return schema && { name: `${names.base}Body`, schema };
}

/** 各 overlay に渡す引数だけを、通常の route と同じ規則で検証する。 */
export function overlaySchema(params: ParameterObject[], spec: OpenAPISpec): object {
  const converted = convertSchemaValue(parametersSchema(params, spec), spec);
  return withRange(converted, spec, 'parameter') ?? converted;
}

/** The object schema the parameters of one request location form. */
function parametersSchema(params: ParameterObject[], spec: OpenAPISpec, path = false): SchemaObject {
  const required = params.filter(p => p.required).map(p => p.name);
  return {
    type: 'object',
    properties: Object.fromEntries(params.map(p => [p.name, path ? nonEmpty(p.schema ?? { type: 'string' }, spec) : p.schema ?? { type: 'string' }])),
    ...(required.length > 0 ? { required } : {}),
  };
}

/**
 * A path parameter that is text must not be empty: the router matches an empty
 * segment, and the service would be called with ''. A number or a boolean is
 * not coerced from '' by the validator, so it is left as it is.
 * The string check comes first: a later one would turn a value the schema coerced to a number back into text.
 */
function nonEmpty(schema: SchemaObject | ReferenceObject, spec: OpenAPISpec): SchemaObject | ReferenceObject {
  if (!isText(schema, spec, 0)) return schema;
  return !isReference(schema) && [schema.type].flat().includes('string')
    ? { ...schema, minLength: Math.max(schema.minLength ?? 0, 1) }
    : { allOf: [{ type: 'string', minLength: 1 }, schema] };
}

function isText(schema: SchemaObject | ReferenceObject, spec: OpenAPISpec, depth: number): boolean {
  if (isReference(schema)) {
    const target = spec.components?.schemas?.[getRefName(schema.$ref)];
    return target === undefined || depth > 8 || isText(target, spec, depth + 1);
  }
  if (schema.enum !== undefined || schema.const !== undefined) return false;
  const types = [schema.type].flat();
  return types[0] === undefined || types.includes('string');
}
