import type { OpenAPISpec, SchemaObject, ReferenceObject } from '../types.js';
import type { CommonContextV1, SchemaV1 } from '../generated/composition/types.js';

export const methods = ['get', 'post', 'put', 'patch', 'delete'] as const;

// 参照先は展開しない。再帰や共有を保ったまま元の JSON オブジェクトを渡す。
export function schemaValue(schema: SchemaObject | ReferenceObject): SchemaV1 {
  return schema as SchemaV1;
}

export function commonContext(spec: OpenAPISpec, moduleName: string): CommonContextV1 {
  return { contextVersion: 1, moduleName, schemas: (spec.components?.schemas ?? {}) as CommonContextV1['schemas'] };
}
