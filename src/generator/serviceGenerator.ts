/**
 * Service interface generator from OpenAPI specification
 * 
 * Generates TypeScript interfaces grouped by x-micro-contracts-service extension.
 * Supports a custom Handlebars template for the service interfaces.
 */

import type { 
  OpenAPISpec, 
  OperationObject,
  ParameterObject,
  ServiceInfo,
  ServiceMethodInfo,
  HttpMethod,
} from '../types.js';
import { resolveOperations, type ResolvedOperations } from '../ssot/index.js';
import { operationTypeNames, serviceKey } from '../ssot/naming.js';
import { renderOutputs, renderTemplateFile } from '../ssot/write.js';

interface ServiceGeneratorOptions {
  /** Only include public endpoints (x-public: true) */
  publicOnly?: boolean;
  /** Path to custom Handlebars template for service interface generation */
  serviceTemplate?: string;
}

/**
 * Context passed to custom service interface templates (per-service)
 */
interface ServiceTemplateContext {
  serviceName: string;
  interfaceName: string;
  methods: ServiceMethodTemplateContext[];
  imports: string[];
  spec: OpenAPISpec;
}

interface ServiceMethodTemplateContext {
  name: string;
  inputType: string;
  returnType: string;
  returnTypeStr: string;
  httpMethod: string;
  path: string;
  isPublished: boolean;
  parameters: ParameterObject[];
  requestBodySchema?: string;
  extensions: Record<string, unknown>;
}

/**
 * Generate service interface files: each service by its Renderer Contract (renderers/service-api.renderer.yaml, or
 * the custom template, its values not escaped), and the index (renderers/services-index.renderer.yaml).
 * Returns a map of service name to generated content
 */
export async function generateServiceInterfaces(
  spec: OpenAPISpec,
  options: ServiceGeneratorOptions = {}
): Promise<Map<string, string>> {
  const { publicOnly = false, serviceTemplate } = options;
  
  const services = await extractServiceInfo(spec, publicOnly);
  const result = new Map<string, string>();

  const contents = serviceTemplate
    ? await renderTemplateFile(serviceTemplate, services.map(service => serviceTemplateContext(service, spec)), false, {
        missing: () => `Service template not found: ${serviceTemplate}`,
        failed: (message) => message,
      })
    : await renderOutputs('renderers/service-api.renderer.yaml', services.map(service => ({
        name: service.name,
        imports: collectImportsForService(service),
        methods: service.methods.map(({ name, httpMethod, path, isPublished, inputType, returnType }) => ({ name, httpMethod, path, isPublished, inputType, returnType })),
      })));
  services.forEach((service, index) => result.set(service.name, contents[index]!));
  
  // Generate index.ts
  const [indexContent] = await renderOutputs('renderers/services-index.renderer.yaml', [
    { services: services.map(service => ({ name: service.name, key: serviceKey(service.name) })) },
  ]);
  result.set('index', indexContent!);
  
  return result;
}

/**
 * Extract service information from OpenAPI spec
 */
async function extractServiceInfo(spec: OpenAPISpec, publicOnly: boolean): Promise<ServiceInfo[]> {
  const servicesMap = new Map<string, ServiceMethodInfo[]>();
  const operations = resolveOperations(spec);
  
  for (const [path, pathItem] of Object.entries(spec.paths)) {
    for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
      const operation = pathItem[method];
      if (!operation) continue;
      
      // Canonical extension names only
      const service = operation['x-micro-contracts-service'];
      const serviceMethod = operation['x-micro-contracts-method'];
      const isPublished = operation['x-micro-contracts-published'] === true;
      
      if (!service || !serviceMethod) continue;
      if (publicOnly && !isPublished) continue;
      
      const methodInfo = await extractMethodInfo(path, method, operation, operations);
      if (!methodInfo) continue;
      
      if (!servicesMap.has(service)) {
        servicesMap.set(service, []);
      }
      servicesMap.get(service)!.push(methodInfo);
    }
  }
  
  return Array.from(servicesMap.entries())
    .map(([name, methods]) => ({ name, methods }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Extract method information from operation
 */
async function extractMethodInfo(
  path: string,
  httpMethod: HttpMethod,
  operation: OperationObject,
  operations: ResolvedOperations
): Promise<ServiceMethodInfo | null> {
  // Canonical extension names only
  const serviceMethod = operation['x-micro-contracts-method'];
  if (!serviceMethod) return null;
  
  const operationId = operation.operationId || serviceMethod;
  const isPublished = operation['x-micro-contracts-published'] === true;
  const resolved = await operations.get(path, httpMethod);
  const typeNames = operationTypeNames(operation, resolved);

  // Collect all x-* extensions from the operation
  const extensions: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(operation as unknown as Record<string, unknown>)) {
    if (key.startsWith('x-')) {
      extensions[key] = value;
    }
  }
  
  return {
    name: serviceMethod,
    operationId,
    httpMethod,
    path,
    isPublished,
    responseType: typeNames.event ?? typeNames.response ?? 'void',
    returnType: typeNames.event ? `AsyncIterable<${typeNames.event}>` : `Promise<${typeNames.response ?? 'void'}>`,
    inputType: typeNames.input,
    paramsType: typeNames.params,
    parameters: resolved.parameters,
    requestBodySchema: typeNames.body,
    extensions,
  };
}

/**
 * The context of the custom service interface template for one service
 */
function serviceTemplateContext(
  service: ServiceInfo,
  spec: OpenAPISpec
): ServiceTemplateContext {
  const imports = collectImportsForService(service);
  
  const methods: ServiceMethodTemplateContext[] = service.methods.map(method => {
    const inputType = method.inputType;
    const returnType = method.responseType;
    const returnTypeStr = method.returnType;
    
    return {
      name: method.name,
      inputType,
      returnType,
      returnTypeStr,
      httpMethod: method.httpMethod.toUpperCase(),
      path: method.path,
      isPublished: method.isPublished,
      parameters: method.parameters,
      requestBodySchema: method.requestBodySchema,
      extensions: method.extensions,
    };
  });
  
  return {
    serviceName: service.name,
    interfaceName: `${service.name}ServiceApi`,
    methods,
    imports,
    spec,
  };
}

/**
 * Collect import type names needed for a service
 */
function collectImportsForService(service: ServiceInfo): string[] {
  const types = new Set<string>();
  for (const method of service.methods) {
    types.add(method.inputType);
    if (method.responseType !== 'void') {
      types.add(method.responseType);
    }
  }
  return Array.from(types).sort();
}

