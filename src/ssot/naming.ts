/**
 * The naming rules of the TypeScript that micro-contracts generates: the type names of an operation, the key of a
 * service, the stem of the type names of an overlay, a property key and the text of a comment. This is the one place
 * of each rule: the generators (types.ts, validators.ts, the service interfaces, the overlay interfaces, the deps/
 * re-exports) and the helpers of the templates (src/ssot/helpers.ts) all read it, so that none of them names a type
 * that is never generated.
 */
import type { OperationObject, ParameterObject, ReferenceObject, ResolvedOperation, SchemaObject } from '../types.js';
import { getRefName, isReference, isTsIdentifier } from '../types.js';

/**
 * Generate a valid TypeScript identifier from service and method
 * e.g., "User" + "getSchema" -> "User_getSchema"
 */
function getOperationTypeName(operation: OperationObject): string {
  const service = operation['x-micro-contracts-service'] as string | undefined;
  const method = operation['x-micro-contracts-method'] as string | undefined;

  if (service && method) {
    // Use x-micro-contracts-service + _ + x-micro-contracts-method for type name
    return `${service}_${method}`;
  }

  // Fallback: sanitize operationId (replace dots with underscores, etc.)
  if (operation.operationId) {
    return operation.operationId.replace(/[^a-zA-Z0-9]/g, '_');
  }

  return 'Unknown';
}

/** The request locations whose parameters are validated, and the suffix of each one's schema. */
const PARAMETER_SCHEMA_SUFFIXES = {
  path: 'PathParams', query: 'QueryParams', header: 'HeaderParams', cookie: 'CookieParams',
} as const;

/**
 * The parameters an operation's Params type is made of: path, query and
 * cookie. Headers are validated but left out of the service's input.
 */
export function paramsTypeMembers(resolved: ResolvedOperation): ParameterObject[] {
  return resolved.parameters.filter(p => p.in === 'query' || p.in === 'path' || p.in === 'cookie');
}

/**
 * The type names generated for one operation.
 *
 * The single definition of what an operation contributes to types.ts: the
 * emitter below, validators.ts and the deps/ re-exports all read it, so none
 * of them can name a type that is never generated.
 */
export function operationTypeNames(operation: OperationObject, resolved: ResolvedOperation): {
  base: string;
  input: string;
  params?: string;
  /** The validation schema of the parameters of each request location that has any */
  parameterSchemas: Partial<Record<keyof typeof PARAMETER_SCHEMA_SUFFIXES, string>>;
  /**
   * The input a client calls the operation with, where it differs from the
   * service's: the input with its cookie parameters optional, since the
   * browser sends cookies and a client does not.
   */
  clientInput?: { name: string; cookies: string[] };
  /** The request body's type: its schema's, which validators.ts validates it with */
  body?: string;
  /**
   * For a form body with files: the type the service receives the form as,
   * each file as its bytes (`Uint8Array`) where the schema has a binary string
   */
  form?: string;
  /** The success response's JSON body type; absent when the response has none or streams */
  response?: string;
  /** For a success response that streams, the type of one event */
  event?: string;
  /** The body type of every other response with a body generated code carries */
  otherResponses: Array<{ statusCode: string; type: string }>;
  /** The inline schemas named after the operation, with their names */
  inline: Array<{ name: string; schema: SchemaObject }>;
} {
  const base = getOperationTypeName(operation);
  const params = paramsTypeMembers(resolved).length > 0 ? `${base}Params` : undefined;

  const parameterSchemas: Partial<Record<keyof typeof PARAMETER_SCHEMA_SUFFIXES, string>> = {};
  for (const [location, suffix] of Object.entries(PARAMETER_SCHEMA_SUFFIXES) as Array<[keyof typeof PARAMETER_SCHEMA_SUFFIXES, string]>) {
    if (resolved.parameters.some(p => p.in === location)) parameterSchemas[location] = `${base}${suffix}`;
  }

  const inline: Array<{ name: string; schema: SchemaObject }> = [];
  // A $ref schema is its component's type; an inline one, of any shape, is
  // generated under the operation's name.
  const nameSchema = (schema: SchemaObject | ReferenceObject | undefined, inlineName: string): string | undefined => {
    if (!schema) return undefined;
    if (isReference(schema)) return getRefName(schema.$ref);
    inline.push({ name: inlineName, schema });
    return inlineName;
  };

  const body = nameSchema(resolved.body?.schema, `${base}Body`);
  const form = resolved.body?.kind === 'form' && resolved.body.files.length > 0 ? `${base}Form` : undefined;
  const success = resolved.success.body;
  const response = nameSchema(success?.kind === 'json' ? success.schema : undefined, `${base}Response`);
  const event = nameSchema(success?.kind === 'stream' ? success.event : undefined, `${base}Event`);
  // Another response's inline body is named by its status: <base>404Response,
  // <base>4XXResponse, <base>DefaultResponse.
  const otherResponses = resolved.otherResponses.flatMap(({ statusCode, body: responseBody }) => {
    const suffix = statusCode === 'default' ? 'Default' : statusCode;
    const type = nameSchema(responseBody?.schema, `${base}${suffix}Response`);
    return type ? [{ statusCode, type }] : [];
  });

  const cookies = resolved.parameters.filter(p => p.in === 'cookie').map(p => p.name);
  const clientInput = cookies.length > 0 ? { name: `${base}ClientInput`, cookies } : undefined;

  return { base, input: `${base}Input`, params, parameterSchemas, clientInput, body, form, response, event, otherResponses, inline };
}

/**
 * The key a service has in ServiceRegistry, which routes reach it by: its
 * name without a "Service" suffix, starting in lower case.
 * e.g., "Account" -> "account", "UserService" -> "user"
 */
export function serviceKey(serviceName: string): string {
  // Remove "Service" suffix if present
  const baseName = serviceName.replace(/Service$/, '');
  // Convert to camelCase (first letter lowercase)
  return baseName.charAt(0).toLowerCase() + baseName.slice(1);
}

/**
 * The stem of the type names generated for an overlay (and its marker): the
 * name's words — the runs of characters an identifier can hold — each
 * capitalized and joined. 'tenant-isolation' -> 'TenantIsolation',
 * 'requireAuth' -> 'RequireAuth'.
 *
 * The one place an overlay name becomes part of a type name: the overlay
 * interfaces and the templates (through the `overlayTypeName` helper) both
 * use it, so a template names exactly the types generated.
 */
export function overlayTypeName(name: string): string {
  const stem = name
    .split(/[^A-Za-z0-9_$]+/)
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');
  return /^[0-9]/.test(stem) ? `_${stem}` : stem;
}

/**
 * Render a name as a TypeScript property key. Schema property names (and
 * overlay names) are arbitrary strings, so names that are not identifiers
 * are emitted as quoted keys.
 */
export function formatPropertyKey(name: string): string {
  return isTsIdentifier(name) ? name : literalType(name);
}

/**
 * Text from the spec (a description, a summary) as the text of a generated
 * comment: a `*` followed by `/` would close the comment there, so the `/`
 * is escaped (`src/**\/*.ts` reads the same in an editor's hover).
 */
export function commentText(text: string): string {
  return text.replace(/\*\//g, '*\\/');
}

/** A JSON value as the TypeScript literal type admitting exactly that value. */
export function literalType(value: unknown): string {
  if (typeof value === 'string') {
    return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  }
  return JSON.stringify(value);
}

/** The stem of the type names generated for the overlays a marker selects: 'x-middleware' -> 'Middleware'. */
export function markerTypeName(marker: string): string {
  // A marker like 'x-middleware' names its types without the 'x-' prefix
  return overlayTypeName(marker.replace(/^x-/, ''));
}

/** The TypeScript type of a parameter's value, by the type of its schema. */
export function parameterTsType(param: ParameterObject): string {
  if (!param.schema) return 'unknown';
  
  const schema = param.schema as { type?: string; format?: string };
  switch (schema.type) {
    case 'string':
      return 'string';
    case 'integer':
    case 'number':
      return 'number';
    case 'boolean':
      return 'boolean';
    case 'array':
      return 'unknown[]';
    default:
      return 'unknown';
  }
}
