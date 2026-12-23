import type { OpenAPISpec } from '../types.js';
import type { CommonContextV1 } from '../generated/composition/types.js';

export { methods } from '../generated/composition/tables.js';

export function commonContext(spec: OpenAPISpec, moduleName: string): CommonContextV1 {
  return { contextVersion: 1, moduleName, schemas: (spec.components?.schemas ?? {}) as CommonContextV1['schemas'] };
}
