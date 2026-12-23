import type { HttpMethod, OperationObject, ResolvedOperation, MediaTypeObject, OpenAPISpec, ParameterObject } from '../types.js';
import type { SchemaObject, ReferenceObject, OpenAPIType } from '../types.js';
import { isReference, parseComponentRef, resolveOperation } from '../types.js';
import { operationKey, type ExtensionInfo } from '../generator/overlayProcessor.js';
import { ApiParameter } from '../generated/composition/micro.parameter@1.0.0.js';
import { ApiOperation } from '../generated/composition/micro.operation@1.0.0.js';
import { ModuleDependenciesInput } from '../generated/composition/micro.dependencies@1.0.0.js';
import type { ContextV1, ContentV1, ParameterV1, RouteV1 } from '../generated/composition/types.js';
import { commonContext, methods, schemaValue } from './common.js';

export function validateDependsOn(declared: string[], configured: string[], moduleName: string) {
  const errors = ModuleDependenciesInput.errors({ declared, configured, moduleName });
  return { valid: errors.length === 0, errors };
}

type Schema = SchemaObject | ReferenceObject;

// 変換に必要な型だけを取り出す。検査用 schema の参照と制約はそのまま残す。
function inputTypes(roots: Schema[], spec: OpenAPISpec, items?: Schema[]): OpenAPIType[] {
  let types: OpenAPIType[] | undefined;
  const seen = new Set<Schema>();
  function visit(node: Schema) {
    if (seen.has(node)) return;
    seen.add(node);
    if (isReference(node)) {
      const ref = parseComponentRef(node.$ref);
      if (ref?.section === 'schemas' && ref.name && Object.hasOwn(spec.components?.schemas ?? {}, ref.name)) {
        visit(spec.components!.schemas![ref.name]);
      }
    }
    const schema = node as SchemaObject;
    if (schema.type) {
      const local = Array.isArray(schema.type) ? [...schema.type] : [schema.type];
      if (schema.nullable && !local.includes('null')) local.push('null');
      if (!types) types = local;
      else types = types.flatMap(t => {
        if (local.includes(t) || (t === 'integer' && local.includes('number'))) return [t];
        return t === 'number' && local.includes('integer') ? ['integer' as const] : [];
      });
    }
    if (schema.items) items?.push(schema.items);
    schema.allOf?.forEach(visit);
  }
  roots.forEach(visit);
  return types ?? [];
}

function content(media: Record<string, MediaTypeObject> = {}): ContentV1 {
  return Object.entries(media).map(([mediaType, entry]) => ({
    mediaType,
    ...(entry.schema && { schema: schemaValue(entry.schema) }),
    ...(entry['x-stream-event'] && { streamEvent: schemaValue(entry['x-stream-event']) }),
  }));
}

/** lint と overlay 適用後の文書を受け取る。適用対象は合成結果だけから引く。 */
export function projectApi(spec: OpenAPISpec, moduleName: string, extensions?: ReadonlyMap<string, ExtensionInfo>): ContextV1 {
  function parameter(p: ParameterObject): ParameterV1 {
    const schema = schemaValue(p.schema ?? {}) as Schema;
    const items: Schema[] = [];
    const types = inputTypes([schema], spec, items);
    return ApiParameter.project({ name: p.name, in: p.in, required: p.required, style: p.style,
      explode: p.explode, types, itemTypes: items.length ? inputTypes(items, spec) : [],
      hasDefault: Object.hasOwn(p.schema ?? {}, 'default'), defaultValue: ((p.schema as SchemaObject | undefined)?.default ?? null) as ApiParameter['defaultValue'],
      schema }) as ParameterV1;
  }
  const overlays: ContextV1['overlays'] = [];
  const byOperation = new Map<string, string[]>();
  for (const [key, info] of extensions ?? []) {
    overlays.push({ key, name: info.name, parameters: (info.parametersByLocation ?? info.injectedParameters).map(parameter) });
    for (const op of info.appliesTo) {
      const keys = byOperation.get(op);
      if (keys) keys.push(key);
      else byOperation.set(op, [key]);
    }
  }
  const { routes, services } = collectApiRoutes(spec, ({ path, method, operation: op, service, serviceMethod, resolved }) => {
    const { defaultId, parameters, requestBody, responses } = resolved;
    return ApiOperation.project({
      path, verb: method, id: op.operationId, fallback: defaultId, service, method: serviceMethod,
      published: op['x-micro-contracts-published'], parameters: parameters.map(parameter),
      required: requestBody?.required, body: requestBody && content(requestBody.content),
      responses: Object.entries(responses).map(([status, response]) => ({ status, media: content(response.content) })),
      overlays: byOperation.get(operationKey(path, method)) ?? [],
    }) as RouteV1;
  });
  return { ...commonContext(spec, moduleName), routes, services, overlays };
}

/** 既存テンプレートと preset で対象操作・引数の解決・service の順序を共有する。 */
export function collectApiRoutes<T>(spec: OpenAPISpec, project: (route: {
  path: string; method: HttpMethod; operation: OperationObject; service: string; serviceMethod: string; resolved: ResolvedOperation;
}) => T) {
  const routes: T[] = [];
  const byService = new Map<string, Set<string>>();
  for (const [path, item] of Object.entries(spec.paths)) {
    for (const method of methods) {
      const op = item[method];
      const service = op?.['x-micro-contracts-service'];
      const serviceMethod = op?.['x-micro-contracts-method'];
      if (!op || !service || !serviceMethod) continue;
      routes.push(project({ path, method, operation: op, service, serviceMethod, resolved: resolveOperation(spec, path, method) }));
      const group = byService.get(service);
      if (group) group.add(serviceMethod);
      else byService.set(service, new Set([serviceMethod]));
    }
  }
  const services = Array.from(byService, ([name, values]) => ({ name, methods: [...values] }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { routes, services };
}
