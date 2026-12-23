/**
 * Which keywords of a schema hold schemas: the one list every rewriting of a
 * schema goes by.
 */

import type { ReferenceObject, SchemaObject } from '../types.js';

/** Keywords whose value is a schema (or, for `items`, a list of them). */
const SCHEMA_KEYWORDS = new Set([
  'items', 'additionalItems', 'additionalProperties', 'not', 'contains', 'propertyNames',
  'if', 'then', 'else', 'unevaluatedItems', 'unevaluatedProperties', 'contentSchema',
]);

/** Keywords whose value is a list of schemas. */
const SCHEMA_LIST_KEYWORDS = new Set(['allOf', 'oneOf', 'anyOf', 'prefixItems']);

/** Keywords whose value maps names to schemas. */
const SCHEMA_MAP_KEYWORDS = new Set(['properties', 'patternProperties', 'dependentSchemas', '$defs', 'definitions']);

/** A keyword's value with `rewrite` applied to each schema it holds (a boolean schema stays), or the value itself when it holds none. */
export function rewriteSubschemas(
  keyword: string,
  value: unknown,
  rewrite: (schema: SchemaObject | ReferenceObject) => unknown
): unknown {
  const one = (schema: unknown) => (typeof schema === 'boolean' ? schema : rewrite(schema as SchemaObject | ReferenceObject));

  if (SCHEMA_MAP_KEYWORDS.has(keyword)) {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([name, schema]) => [name, one(schema)]));
  }
  if (SCHEMA_KEYWORDS.has(keyword) || SCHEMA_LIST_KEYWORDS.has(keyword)) {
    return Array.isArray(value) ? value.map(one) : one(value);
  }
  return value;
}

/** 子 schema を処理した後のコピーに OpenAPI 3.0 の境界値と null 許可を反映する。 */
export function normalizeOpenApiConstraints(result: Record<string, unknown>): Record<string, unknown> {
  for (const [flag, bound] of [['exclusiveMinimum', 'minimum'], ['exclusiveMaximum', 'maximum']] as const) {
    const value = result[flag];
    if (typeof value !== 'boolean') continue;
    delete result[flag];
    if (value && result[bound] !== undefined) {
      result[flag] = result[bound];
      delete result[bound];
    }
  }
  if (result.nullable !== true) {
    delete result.nullable;
    return result;
  }
  // Ajv の型変換より先に null を判定し、参照先や各枝の制約を非 null の値だけに適用する。
  if (result.type === undefined || result.$ref || result.allOf || result.oneOf || result.anyOf) {
    delete result.nullable;
    return { anyOf: [{ type: 'null' }, result] };
  }
  return result;
}
