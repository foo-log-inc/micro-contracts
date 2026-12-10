/**
 * The naming rules of the code that micro-contracts generates: the type names of an operation, the key of a service,
 * the paths of a route, the status a route serializes a response under, the stem of the type names of an overlay, a
 * property key, the text of a comment and the component a reference names. This is the one place of each rule. It is a
 * module of the TypeScript of micro-contracts (the generators and the helpers of the templates, src/ssot/helpers.ts,
 * import it) and the Leaf MicroNaming of the Contracts (contracts/ssot.config.yaml: the operation templateContext of
 * micro.template calls it), so that both apply the same rules. As a Leaf source, it imports nothing but the
 * authoring entry of ssot-contracts.
 */
import { leaf } from 'ssot-contracts/bc-authoring';

/**
 * True when `name` can be emitted verbatim as a TypeScript identifier.
 * Names that fail this must be quoted (property keys) or rejected (type names).
 */
export function isTsIdentifier(name: string): boolean {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name);
}

/** A value that is a reference: an object with a `$ref` member. */
export function isReference(obj: unknown): obj is { $ref: string } {
  return typeof obj === 'object' && obj !== null && '$ref' in obj;
}

/**
 * The component name a local reference points at:
 * "#/components/schemas/EntryListResponse" -> "EntryListResponse".
 *
 * Anything else has no such name. A reference into another file is resolved
 * when the spec is loaded (see loadOpenAPISpec); reading the name off its end
 * would bind it to whatever this spec defines under that name.
 */
export function getRefName(ref: string): string {
  const parsed = parseComponentRef(ref);
  if (parsed?.name === undefined) {
    throw new Error(
      `$ref '${ref}' does not point at a component of this spec ('#/components/<section>/<name>').`
    );
  }
  return parsed.name;
}

/** The sections of the Components Object (OpenAPI 3.0, and pathItems from 3.1) */
const COMPONENT_SECTIONS: ReadonlySet<string> = new Set([
  'schemas', 'responses', 'parameters', 'examples', 'requestBodies',
  'headers', 'securitySchemes', 'links', 'callbacks', 'pathItems',
]);

/**
 * Parse a reference to a component of this spec, "#/components/<section>/<name>",
 * into its parts: the single reading of a component reference, whatever the
 * section (schemas, responses, headers, examples, links and the rest).
 *
 * A reference into a section that does not go on to one name (".../homeView/",
 * ".../homeView/extra", or nothing after the section) names no component: it
 * comes back with its section and no `name`, so that a reader of that section
 * rejects it rather than taking it for a reference somewhere else.
 *
 * The section is one the Components Object defines, or an extension (`x-`).
 * Any other key is no section, and names no component: every reader indexes
 * `components` by the section it reads here, and a key such as `__proto__`
 * would index the object's prototype instead.
 */
export function parseComponentRef(ref: string): { section: string; name?: string } | null {
  const match = ref.match(/^#\/components\/([^/]+)(?:\/(.*))?$/);
  if (!match) return null;
  const [, section, rest] = match;
  if (!COMPONENT_SECTIONS.has(section!) && !section!.startsWith('x-')) return null;
  return rest && !rest.includes('/') ? { section: section!, name: rest } : { section: section! };
}

/** The request locations whose parameters are validated, and the suffix of each one's schema. */
const PARAMETER_SCHEMA_SUFFIXES = {
  path: 'PathParams', query: 'QueryParams', header: 'HeaderParams', cookie: 'CookieParams',
} as const;

type ParameterLocation = keyof typeof PARAMETER_SCHEMA_SUFFIXES;

/** An operation as its type names read it: the service and method it belongs to, and its operationId. */
interface NamedOperation {
  'x-micro-contracts-service'?: unknown;
  'x-micro-contracts-method'?: unknown;
  operationId?: string;
}

/** A parameter as the type names read it. */
interface NamedParameter {
  in: string;
  name: string;
}

/**
 * An operation as its type names read it, resolved (resolvedOperations): its parameters, its request body, the body
 * of its success response and those of its other responses, each schema a reference or an inline schema `S`.
 */
interface NamedResolved<P extends NamedParameter, S> {
  parameters: P[];
  body?: { kind: string; schema?: S | { $ref: string }; files?: unknown[] };
  success: { body?: { kind: string; schema?: S | { $ref: string }; event?: S | { $ref: string } } };
  otherResponses: Array<{ statusCode: string; body?: { schema?: S | { $ref: string } } }>;
}

/**
 * The parameters an operation's Params type is made of: path, query and
 * cookie. Headers are validated but left out of the service's input.
 */
export function paramsTypeMembers<P extends NamedParameter>(resolved: { parameters: P[] }): P[] {
  return resolved.parameters.filter(p => p.in === 'query' || p.in === 'path' || p.in === 'cookie');
}

/**
 * A schema of an operation as its type name reads it: the $ref of a reference (the component it names is the type),
 * or null for an inline schema (named after the operation).
 */
type SchemaRef = string | null;

/** What an operation's type names are made from (the input of typeNames and of the Leaf MicroNaming.typeNames). */
export interface OperationShape {
  service: string | null;
  method: string | null;
  operationId: string | null;
  parameters: NamedParameter[];
  /** The request body's schema (SchemaRef), and whether it is a form with files; null for no body */
  body: { ref: SchemaRef; formWithFiles: boolean } | null;
  /** The success response's JSON body (SchemaRef); null when it has none or streams */
  response: { ref: SchemaRef } | null;
  /** The event of a success response that streams (SchemaRef) */
  event: { ref: SchemaRef } | null;
  /** Every other response with a body generated code carries, by status, and its schema (SchemaRef) */
  otherResponses: { statusCode: string; ref: SchemaRef }[];
}

/** The type names generated for one operation (typeNames). */
export interface OperationNames {
  base: string;
  input: string;
  params: string | null;
  /** The validation schema of the parameters of each request location that has any */
  parameterSchemas: { path: string | null; query: string | null; header: string | null; cookie: string | null };
  /**
   * The input a client calls the operation with, where it differs from the
   * service's: the input with its cookie parameters optional, since the
   * browser sends cookies and a client does not.
   */
  clientInput: string | null;
  /** The names of the cookie parameters, which the client input makes optional */
  cookies: string[];
  /** The request body| null;
  /** The request body's type: its schema's, which validators.ts validates it with */
  body: string | null;
  /**
   * For a form body with files: the type the service receives the form as,
   * each file as its bytes (`Uint8Array`) where the schema has a binary string
   */
  form: string | null;
  /** The success response's JSON body type; null when the response has none or streams */
  response: string | null;
  /** For a success response that streams, the type of one event */
  event: string | null;
  /** The type of the body of every other response with a body generated code carries, by its status */
  otherTypes: { [statusCode: string]: string };
}

/**
 * Generate a valid TypeScript identifier from service and method
 * e.g., "User" + "getSchema" -> "User_getSchema"
 */
function operationBaseName(operation: OperationShape): string {
  if (operation.service && operation.method) {
    // Use x-micro-contracts-service + _ + x-micro-contracts-method for type name
    return `${operation.service}_${operation.method}`;
  }

  // Fallback: sanitize operationId (replace dots with underscores, etc.)
  if (operation.operationId) {
    return operation.operationId.replace(/[^a-zA-Z0-9]/g, '_');
  }

  return 'Unknown';
}

/**
 * The type names generated for one operation, from what they are made of.
 *
 * The single definition of what an operation contributes to types.ts: the
 * emitter, validators.ts, the deps/ re-exports and the templates all read it,
 * so none of them can name a type that is never generated.
 */
function typeNames(operation: OperationShape): OperationNames {
  const base = operationBaseName(operation);
  const params = paramsTypeMembers(operation).length > 0 ? `${base}Params` : null;

  const parameterSchemas: OperationNames['parameterSchemas'] = { path: null, query: null, header: null, cookie: null };
  for (const [location, suffix] of Object.entries(PARAMETER_SCHEMA_SUFFIXES) as Array<[ParameterLocation, string]>) {
    if (operation.parameters.some(p => p.in === location)) parameterSchemas[location] = `${base}${suffix}`;
  }

  // A $ref schema is its component's type; an inline one, of any shape, is
  // generated under the operation's name.
  const nameSchema = (ref: SchemaRef, inlineName: string): string => (ref === null ? inlineName : getRefName(ref));

  const body = operation.body ? nameSchema(operation.body.ref, `${base}Body`) : null;
  const form = operation.body?.formWithFiles ? `${base}Form` : null;
  const response = operation.response ? nameSchema(operation.response.ref, `${base}Response`) : null;
  const event = operation.event ? nameSchema(operation.event.ref, `${base}Event`) : null;
  // Another response's inline body is named by its status: <base>404Response,
  // <base>4XXResponse, <base>DefaultResponse.
  const otherTypes = Object.fromEntries(operation.otherResponses.map(({ statusCode, ref }) => {
    const suffix = statusCode === 'default' ? 'Default' : statusCode;
    return nameSchema(ref, `${base}${suffix}Response`);
  }).map((type, index) => [operation.otherResponses[index]!.statusCode, type]));

  const cookies = operation.parameters.filter(p => p.in === 'cookie').map(p => p.name);
  const clientInput = cookies.length > 0 ? `${base}ClientInput` : null;

  return { base, input: `${base}Input`, params, parameterSchemas, clientInput, cookies, body, form, response, event, otherTypes };
}

/**
 * The type names generated for one operation, read from the operation and its
 * resolution (resolvedOperations): typeNames, with the inline schemas named
 * after the operation and their names.
 */
export function operationTypeNames<P extends NamedParameter, S>(operation: NamedOperation, resolved: NamedResolved<P, S>): {
  base: string;
  input: string;
  params?: string;
  parameterSchemas: Partial<Record<ParameterLocation, string>>;
  clientInput?: { name: string; cookies: string[] };
  body?: string;
  form?: string;
  response?: string;
  event?: string;
  otherResponses: { statusCode: string; type: string }[];
  /** The inline schemas named after the operation, with their names */
  inline: Array<{ name: string; schema: S }>;
} {
  // A schema as its type name reads it: its $ref, or null for an inline schema.
  const refOf = (schema: S | { $ref: string }): SchemaRef => (isReference(schema) ? schema.$ref : null);
  const success = resolved.success.body;
  const responseSchema = success?.kind === 'json' ? success.schema : undefined;
  const eventSchema = success?.kind === 'stream' ? success.event : undefined;
  const others = resolved.otherResponses.flatMap(({ statusCode, body }) => (body?.schema ? [{ statusCode, schema: body.schema }] : []));
  const names = typeNames({
    service: typeof operation['x-micro-contracts-service'] === 'string' ? operation['x-micro-contracts-service'] : null,
    method: typeof operation['x-micro-contracts-method'] === 'string' ? operation['x-micro-contracts-method'] : null,
    operationId: operation.operationId ?? null,
    parameters: resolved.parameters,
    body: resolved.body?.schema ? { ref: refOf(resolved.body.schema), formWithFiles: resolved.body.kind === 'form' && (resolved.body.files ?? []).length > 0 } : null,
    response: responseSchema ? { ref: refOf(responseSchema) } : null,
    event: eventSchema ? { ref: refOf(eventSchema) } : null,
    otherResponses: others.map(({ statusCode, schema }) => ({ statusCode, ref: refOf(schema) })),
  });
  // The inline schemas, in the order they are named: the body, the response, the event, the other responses.
  const inline: Array<{ name: string; schema: S }> = [];
  const named: Array<[string | null, S | { $ref: string } | undefined]> = [
    [names.body, resolved.body?.schema],
    [names.response, responseSchema],
    [names.event, eventSchema],
    ...others.map(({ statusCode, schema }): [string, S | { $ref: string }] => [names.otherTypes[statusCode]!, schema]),
  ];
  for (const [name, schema] of named) {
    if (name !== null && schema !== undefined && !isReference(schema)) inline.push({ name, schema });
  }
  return {
    base: names.base,
    input: names.input,
    ...(names.params === null ? {} : { params: names.params }),
    parameterSchemas: Object.fromEntries(Object.entries(names.parameterSchemas).filter(([, name]) => name !== null)) as Partial<Record<ParameterLocation, string>>,
    ...(names.clientInput === null ? {} : { clientInput: { name: names.clientInput, cookies: names.cookies } }),
    ...(names.body === null ? {} : { body: names.body }),
    ...(names.form === null ? {} : { form: names.form }),
    ...(names.response === null ? {} : { response: names.response }),
    ...(names.event === null ? {} : { event: names.event }),
    otherResponses: others.map(({ statusCode }) => ({ statusCode, type: names.otherTypes[statusCode]! })),
    inline,
  };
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

/** The paths of a route of the path `apiPath` and the method `method` in the generated code. */
export interface RoutePatterns {
  /** The path as Fastify reads it: /users/{id} -> /users/:id */
  fastifyPath: string;
  /** The URL of a client: /users/{id} -> /users/${params.id} */
  clientUrlPattern: string;
  /** The URL of a client from its input object: /users/{id} -> /users/${input.id} */
  clientUrlPatternInput: string;
  /** The operationId of an operation that declares none: the method and the letters and digits of its path */
  defaultOperationId: string;
}

/** The paths of the route of the path `apiPath` and the method `method` (RoutePatterns). */
export function routePatterns(apiPath: string, method: string): RoutePatterns {
  return {
    fastifyPath: apiPath.replace(/\{([^}]+)\}/g, ':$1'),
    clientUrlPattern: apiPath.replace(/\{([^}]+)\}/g, '${params.$1}'),
    clientUrlPatternInput: apiPath.replace(/\{([^}]+)\}/g, '${input.$1}'),
    defaultOperationId: `${method}${apiPath.replace(/[^a-zA-Z0-9]/g, '')}`,
  };
}

/** The names of the path parameters of a route, in its order: /users/{id} -> ['id']. */
export function routePathParams(route: string): string[] {
  return [...route.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!);
}

/**
 * The status a route serializes a response that is not its success response under: the response's key, a range as
 * Fastify reads it (`4XX` -> `4xx`).
 */
export function responseStatusKey(statusCode: string): string {
  return statusCode.toLowerCase();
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

/** The stem of the type names generated for the overlays a marker selects: 'x-middleware' -> 'Middleware'. */
export function markerTypeName(marker: string): string {
  // A marker like 'x-middleware' names its types without the 'x-' prefix
  return overlayTypeName(marker.replace(/^x-/, ''));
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

/** The TypeScript type of a parameter's value, by the type of its schema. */
export function parameterTsType(param: { schema?: unknown }): string {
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

/** The naming rules that the operations of the Contracts call: the Leaf MicroNaming (contracts/ssot.config.yaml). */
export class MicroNaming {
  /** The type names generated for one operation (typeNames). */
  @leaf static typeNames(operation: OperationShape): OperationNames {
    return typeNames(operation);
  }

  /** The paths of a route (routePatterns). */
  @leaf static routePatterns(path: string, method: string): RoutePatterns {
    return routePatterns(path, method);
  }

  /** The key a service has in ServiceRegistry (serviceKey). */
  @leaf static serviceKey(service: string): string {
    return serviceKey(service);
  }

  /** The status a route serializes a response under (responseStatusKey). */
  @leaf static statusKey(statusCode: string): string {
    return responseStatusKey(statusCode);
  }

  /** The names of the path parameters of a route (routePathParams). */
  @leaf static pathParams(route: string): string[] {
    return routePathParams(route);
  }

  /** The component a reference names (getRefName). */
  @leaf static refName(reference: string): string {
    return getRefName(reference);
  }
}
