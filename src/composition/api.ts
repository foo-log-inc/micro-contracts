import type { HttpMethod, OperationObject, ResolvedOperation, MediaTypeObject, OpenAPISpec, ParameterObject } from '../types.js';
import type { SchemaObject, ReferenceObject, OpenAPIType } from '../types.js';
import { isReference, parseComponentRef, resolveOperation } from '../types.js';
import { operationKey, type ExtensionInfo } from '../generator/overlayProcessor.js';
import { ApiParameter } from '../generated/composition/micro.parameter@1.0.0.js';
import { ApiOperation } from '../generated/composition/micro.operation@1.0.0.js';
import { ModuleDependenciesInput } from '../generated/composition/micro.dependencies@1.0.0.js';
import type { SchemaV1, ContextV1, ContentV1, ParameterV1, RouteV1 } from '../generated/composition/types.js';
import { normalizeSchema } from './schema.js';
import { commonContext, methods } from './common.js';

export function validateDependsOn(declared: string[], configured: string[], moduleName: string) {
  const errors = ModuleDependenciesInput.errors({ declared, configured, moduleName });
  return { valid: errors.length === 0, errors };
}

type Schema = SchemaObject | ReferenceObject;

// 同時に適用される制約は共通部分を取り、選択肢は宣言順を保つ。
function inputTypes(root: Schema, schemas: Record<string, SchemaV1>) {
  type Types = { types?: OpenAPIType[]; itemTypes?: OpenAPIType[] };
  function intersect(a?: OpenAPIType[], b?: OpenAPIType[]) {
    if (!a || !b) return a ?? b;
    return a.flatMap(t => {
      if (b.includes(t) || (t === 'integer' && b.includes('number'))) return [t];
      return t === 'number' && b.includes('integer') ? ['integer' as const] : [];
    });
  }
  const seen = new Map<Schema, Types>();
  function visit(node: Schema): Types {
    const known = seen.get(node);
    if (known) return known;
    const result: Types = {};
    seen.set(node, result);
    function combine(other: Types) {
      result.types = intersect(result.types, other.types);
      result.itemTypes = intersect(result.itemTypes, other.itemTypes);
    }
    if (isReference(node)) {
      const ref = parseComponentRef(node.$ref);
      if (ref?.section === 'schemas' && ref.name && Object.hasOwn(schemas, ref.name)) {
        combine(visit(schemas[ref.name] as Schema));
      }
    }
    const schema = node as SchemaObject;
    if (schema.type) combine({ types: Array.isArray(schema.type) ? schema.type : [schema.type] });
    if (schema.items) combine({ itemTypes: visit(schema.items).types });
    schema.allOf?.forEach(branch => combine(visit(branch)));
    for (const branches of [schema.anyOf, schema.oneOf]) {
      if (!branches) continue;
      const choices = branches.map(visit);
      const union = (key: keyof Types) => {
        const values = new Set<OpenAPIType>();
        for (const choice of choices) {
          if (key === 'itemTypes' && choice.types && !choice.types.includes('array')) continue;
          const types = choice[key];
          if (!types) return undefined;
          for (const type of types) values.add(type);
        }
        return values.size ? [...values] : undefined;
      };
      combine({ types: union('types'), itemTypes: union('itemTypes') });
    }
    return result;
  }
  const { types = [], itemTypes = [] } = visit(root);
  return { types, itemTypes };
}

function content(media: Record<string, MediaTypeObject> = {}): ContentV1 {
  return Object.entries(media).map(([mediaType, entry]) => ({
    mediaType,
    ...(entry.schema && { schema: normalizeSchema(entry.schema) }),
    ...(entry['x-stream-event'] && { streamEvent: normalizeSchema(entry['x-stream-event']) }),
  }));
}

/** lint と overlay 適用後の文書を受け取る。適用対象は合成結果だけから引く。 */
export function projectApi(spec: OpenAPISpec, moduleName: string, extensions?: ReadonlyMap<string, ExtensionInfo>, byLocation = false): ContextV1 {
  const common = commonContext(spec, moduleName);
  const schemas = Object.fromEntries(Object.entries(common.schemas).map(([name, schema]) => [name, normalizeSchema(schema)]));
  function parameter(p: ParameterObject): ParameterV1 {
    const schema = normalizeSchema(p.schema ?? {}) as Schema;
    return ApiParameter.project({ name: p.name, in: p.in, required: p.required, style: p.style,
      explode: p.explode, ...inputTypes(schema, schemas),
      hasDefault: Object.hasOwn(p.schema ?? {}, 'default'), defaultValue: ((p.schema as SchemaObject | undefined)?.default ?? null) as ApiParameter['defaultValue'],
      schema }) as ParameterV1;
  }
  const overlays: ContextV1['overlays'] = [];
  const byOperation = new Map<string, string[]>();
  for (const [key, info] of extensions ?? []) {
    overlays.push({ key, name: info.name,
      ...(info.after !== undefined && { after: info.after }),
      ...(info.provides && { provides: info.provides }),
      ...(info.uses && { uses: info.uses }),
      parameters: (info.parametersByLocation ?? info.injectedParameters).map(parameter) });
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
  }, byLocation);
  return { ...common, schemas, routes, services, overlays };
}

/** 既存テンプレートと preset で対象操作・引数の解決・service の順序を共有する。 */
export function collectApiRoutes<T>(spec: OpenAPISpec, project: (route: {
  path: string; method: HttpMethod; operation: OperationObject; service: string; serviceMethod: string; resolved: ResolvedOperation;
}) => T, byLocation = false) {
  const routes: T[] = [];
  const byService = new Map<string, Set<string>>();
  for (const [path, item] of Object.entries(spec.paths)) {
    for (const method of methods) {
      const op = item[method];
      const service = op?.['x-micro-contracts-service'];
      const serviceMethod = op?.['x-micro-contracts-method'];
      if (!op || !service || !serviceMethod) continue;
      routes.push(project({ path, method, operation: op, service, serviceMethod, resolved: resolveOperation(spec, path, method, byLocation) }));
      const group = byService.get(service);
      if (group) group.add(serviceMethod);
      else byService.set(service, new Set([serviceMethod]));
    }
  }
  const services = Array.from(byService, ([name, values]) => ({ name, methods: [...values] }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { routes, services };
}
