import type { SchemaV1 } from '../generated/composition/types.js';
import { normalizeOpenApiConstraints, rewriteSubschemas } from '../generator/subschemas.js';

// 注釈・既定値・enum の中身やプロパティ名はデータとして保持する。
export function mapSchema(schema: object, project: (node: SchemaV1) => SchemaV1): SchemaV1 {
  return project(Object.fromEntries(Object.entries(schema).map(([key, value]) =>
    [key, rewriteSubschemas(key, value, child => mapSchema(child, project))])));
}

export function normalizeSchema(schema: object): SchemaV1 {
  return mapSchema(schema, node => {
    const result = normalizeOpenApiConstraints(node);
    if (result.nullable === true) {
      delete result.nullable;
      const types = Array.isArray(result.type) ? result.type : [result.type];
      result.type = types.includes('null') ? types : [...types, 'null'];
    }
    return result;
  });
}
