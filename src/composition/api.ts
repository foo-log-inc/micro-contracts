import type { HttpMethod, OperationObject, ResolvedOperation, MediaTypeObject, OpenAPISpec, ParameterObject } from '../types.js';
import { resolveOperation } from '../types.js';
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

function parameter(p: ParameterObject): ParameterV1 {
  return ApiParameter.project({ name: p.name, in: p.in, required: p.required,
    explode: p.explode, schema: p.schema ?? {} }) as ParameterV1;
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
