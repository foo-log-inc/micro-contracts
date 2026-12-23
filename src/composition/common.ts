import type { OpenAPISpec, SchemaObject, ReferenceObject } from '../types.js';
import type { CommonContextV1, SchemaV1 } from '../generated/composition/types.js';

export { methods } from '../generated/composition/tables.js';

// 参照は保持し、型や制約を上書きしない単一の allOf だけを外す。
export function schemaValue(schema: SchemaObject | ReferenceObject): SchemaV1 {
  if ('allOf' in schema && schema.allOf?.length === 1) {
    const { allOf: [inner], ...outer } = schema;
    const keys = Object.keys(outer);
    if (inner && typeof inner === 'object' && !keys.some(k =>
      ['$ref', 'type', 'enum', 'const', 'oneOf', 'anyOf'].includes(k) || Object.hasOwn(inner, k))) {
      return { ...inner, ...outer };
    }
  }
  return schema as SchemaV1;
}

export function commonContext(spec: OpenAPISpec, moduleName: string): CommonContextV1 {
  return { contextVersion: 1, moduleName, schemas: (spec.components?.schemas ?? {}) as CommonContextV1['schemas'] };
}
