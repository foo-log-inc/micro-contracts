/**
 * OpenAPI specification types for code generation
 */

export interface OpenAPISpec {
  openapi: string;
  info: {
    title: string;
    version: string;
    description?: string;
    'x-micro-contracts-depend-on'?: string[];  // Module-level dependencies
  };
  servers?: Array<{
    url: string;
    description?: string;
  }>;
  paths: Record<string, PathItem>;
  components?: {
    schemas?: Record<string, SchemaObject>;
    responses?: Record<string, ResponseObject>;
    parameters?: Record<string, ParameterObject>;
    requestBodies?: Record<string, RequestBodyObject>;
    'x-event-defs'?: Record<string, { name?: string; type?: string; params?: Record<string, string> }>;
  };
  tags?: Array<{
    name: string;
    description?: string;
  }>;
}

export interface PathItem {
  get?: OperationObject;
  post?: OperationObject;
  put?: OperationObject;
  patch?: OperationObject;
  delete?: OperationObject;
  parameters?: Array<ParameterObject | ReferenceObject>;
}

/** The keys of a path item that hold an operation. */
export type HttpMethod = Exclude<keyof PathItem, 'parameters'>;

export interface OperationObject {
  operationId?: string;
  summary?: string;
  description?: string;
  tags?: string[];
  parameters?: Array<ParameterObject | ReferenceObject>;
  requestBody?: RequestBodyObject | ReferenceObject;
  responses: Record<string, ResponseObject | ReferenceObject>;
  security?: Array<Record<string, string[]>>;
  // Custom extensions (canonical names)
  'x-micro-contracts-service'?: string;
  'x-micro-contracts-method'?: string;
  'x-micro-contracts-published'?: boolean;  // Include in contract-published (default: false)
  'x-micro-contracts-non-exportable'?: boolean;  // Must not be reachable from a published endpoint
  'x-micro-contracts-depend-on'?: string[];  // Operation-level dependencies
  // Security extensions
  'x-auth'?: 'required' | 'optional' | 'none';
  'x-authz'?: string[];
  'x-middleware'?: string[];
  // Screen spec extensions
  'x-screen-const'?: string;
  'x-screen-id'?: string;
  'x-screen-name'?: string;
  'x-back-navigation'?: boolean;
  /** @deprecated Use inline x-event instead. Will be removed in v0.15. */
  'x-events'?: ScreenEventDefinition[];
  'x-event'?: string | InlineEventRaw;
  'x-interactions'?: InteractionDefinitionRaw[];
  'x-view-model'?: string;
  'x-view-props'?: string;
}

/**
 * Screen analytics event definition (used in x-events)
 * @deprecated Use InlineEventDefinition with inline x-event instead
 */
export interface ScreenEventDefinition {
  /** Event name (e.g., 'home_view') */
  name: string;
  /** Event type (e.g., 'screen_view', 'user_action') */
  type: string;
  /**
   * Generated method name (e.g., 'trackView')
   * @deprecated Will be removed in v0.15
   */
  method?: string;
  /** Event parameters with their types */
  params?: Record<string, string>;
}

/**
 * Inline event declaration (placed on get, links, actions, interactions).
 * `type` is auto-inferred from placement if omitted in YAML.
 */
export interface InlineEventDefinition {
  /** Event name (e.g., 'home_view') */
  name: string;
  /** Event type — resolved from placement or explicit override */
  type: string;
  /** Event parameters (auto-derived for get/links, or explicit) */
  params?: Record<string, string>;
}

/**
 * Raw x-event value as it appears in OpenAPI YAML ($ref not yet resolved).
 */
export type InlineEventRaw =
  | string
  | { name: string; type?: string; params?: Record<string, string> }
  | { $ref: string };

/**
 * Raw x-interactions entry as it appears in OpenAPI YAML.
 * `name` is required. All other fields are optional.
 * Projects may add custom fields which are passed through to templates.
 */
export interface InteractionDefinitionRaw {
  name: string;
  description?: string;
  'x-event'?: string | InlineEventRaw;
  [key: string]: unknown;
}

export interface ParameterObject {
  name: string;
  in: 'query' | 'path' | 'header' | 'cookie';
  description?: string;
  required?: boolean;
  schema?: SchemaObject | ReferenceObject;
}

export interface RequestBodyObject {
  description?: string;
  required?: boolean;
  content: Record<string, MediaTypeObject>;
}

export interface ResponseObject {
  description: string;
  content?: Record<string, MediaTypeObject>;
  links?: Record<string, LinkObject>;
}

/**
 * OpenAPI Link Object (used for screen navigation targets)
 */
export interface LinkObject {
  operationId?: string;
  description?: string;
  'x-event'?: string | InlineEventRaw;
}

export interface MediaTypeObject {
  schema?: SchemaObject | ReferenceObject;
  /** For a stream (`text/event-stream`, `application/x-ndjson`), the schema of one event */
  'x-stream-event'?: SchemaObject | ReferenceObject;
}

export interface ReferenceObject {
  $ref: string;
}

/** Primitive OpenAPI type names */
export type OpenAPIType = 'string' | 'number' | 'integer' | 'boolean' | 'array' | 'object' | 'null';

/**
 * A schema: JSON Schema (2020-12 for OpenAPI 3.1, the OpenAPI 3.0 subset
 * otherwise) plus OpenAPI's own keywords.
 */
export interface SchemaObject {
  /** OpenAPI 3.0: single type string. OpenAPI 3.1: may be an array (e.g. ['string', 'null']) */
  type?: OpenAPIType | OpenAPIType[];
  format?: string;
  title?: string;
  description?: string;
  enum?: Array<string | number | boolean | null>;
  const?: unknown;
  default?: unknown;
  /** OpenAPI 3.0: widens `type` to admit null */
  nullable?: boolean;
  deprecated?: boolean;
  readOnly?: boolean;
  writeOnly?: boolean;

  // Numbers
  multipleOf?: number;
  minimum?: number;
  maximum?: number;
  /** A number (JSON Schema), or OpenAPI 3.0's flag making `minimum` exclusive */
  exclusiveMinimum?: number | boolean;
  /** A number (JSON Schema), or OpenAPI 3.0's flag making `maximum` exclusive */
  exclusiveMaximum?: number | boolean;

  // Strings
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  /** How the string encodes its content: `binary` (its characters are octets), `base64`, ... */
  contentEncoding?: string;
  /** The media type of the string's content */
  contentMediaType?: string;

  // Arrays
  items?: SchemaObject | ReferenceObject;
  prefixItems?: Array<SchemaObject | ReferenceObject>;
  contains?: SchemaObject | ReferenceObject;
  minContains?: number;
  maxContains?: number;
  minItems?: number;
  maxItems?: number;
  uniqueItems?: boolean;

  // Objects
  properties?: Record<string, SchemaObject | ReferenceObject>;
  patternProperties?: Record<string, SchemaObject | ReferenceObject>;
  additionalProperties?: boolean | SchemaObject | ReferenceObject;
  propertyNames?: SchemaObject | ReferenceObject;
  required?: string[];
  dependentRequired?: Record<string, string[]>;
  dependentSchemas?: Record<string, SchemaObject | ReferenceObject>;
  minProperties?: number;
  maxProperties?: number;

  // Composition
  oneOf?: Array<SchemaObject | ReferenceObject>;
  anyOf?: Array<SchemaObject | ReferenceObject>;
  allOf?: Array<SchemaObject | ReferenceObject>;
  not?: SchemaObject | ReferenceObject;
  if?: SchemaObject | ReferenceObject;
  then?: SchemaObject | ReferenceObject;
  else?: SchemaObject | ReferenceObject;

  // OpenAPI annotations
  example?: unknown;
  examples?: unknown;
  discriminator?: { propertyName: string; mapping?: Record<string, string> };
  xml?: Record<string, unknown>;
  externalDocs?: { url: string; description?: string };

  // Custom extensions
  'x-private'?: boolean;  // Mark as private (not allowed in public endpoints)
  'x-micro-contracts-non-exportable'?: boolean;  // Must not be reachable from a published endpoint
  [extension: `x-${string}`]: unknown;
}

// =============================================================================
// Multi-Module Configuration
// =============================================================================

// The configuration types are generated from the Contracts of contracts/ (micro.config, micro.module): the
// Contract is what loadConfig checks a configuration against, so its type and its check cannot disagree.
export type {
  MultiModuleConfig,
  ModuleDefaults,
  ModuleConfig,
  OverlayConfig,
  OutputConfig,
  OutputsConfig,
  ServerConfig,
  ModuleServerConfig,
  FrontendConfig,
  ModuleFrontendConfig,
  ContractConfig,
  ContractPublicConfig,
} from './generated/contract-types.js';
import type { MultiModuleConfig } from './generated/contract-types.js';
export { validateConfigKeys, resolveModuleConfig } from './ssot/index.js';

/**
 * Dependency reference format: {module}.{service}.{method}
 */
export interface DependencyRef {
  module: string;
  service: string;
  method: string;
  raw: string;  // Original string
}

/**
 * Parse dependency reference string
 */
function parseDependencyRef(ref: string): DependencyRef | null {
  const parts = ref.split('.');
  if (parts.length !== 3) return null;
  return {
    module: parts[0],
    service: parts[1],
    method: parts[2],
    raw: ref,
  };
}

/**
 * Collected dependencies from OpenAPI spec
 */
export interface ModuleDependencies {
  /** Module-level dependencies (from info.x-micro-contracts-depend-on) */
  moduleLevelDeps: DependencyRef[];
  /** Operation-level dependencies */
  operationLevelDeps: Map<string, DependencyRef[]>;  // operationId -> deps
  /** All unique dependencies */
  allDeps: DependencyRef[];
}

/**
 * Resolved output configuration
 */
export interface ResolvedOutputConfig {
  /** Output ID */
  id: string;
  /** Output file/directory path (placeholders expanded) */
  output: string;
  /** Template file path (resolved) */
  template: string;
  /** Don't overwrite if file exists */
  overwrite: boolean;
  /** Condition for generation */
  condition: 'hasPublicEndpoints' | 'hasOverlays' | 'always';
  /** Enabled */
  enabled: boolean;
  /** Template-specific configuration */
  config: Record<string, unknown>;
}

/**
 * Resolved configuration for a single module (after applying defaults)
 */
export interface ResolvedModuleConfig {
  /** Module name */
  name: string;
  /** Path to OpenAPI spec file */
  openapi: string;
  /** Screen spec mode enabled */
  screen: boolean;
  /** Contract output directory */
  contractOutput: string;
  /** Public contract output directory */
  contractPublicOutput: string;
  /** Custom Handlebars template for service interface generation */
  serviceTemplate?: string;
  /** Server config (null if disabled) - legacy */
  server: {
    /** Output file path for the generated routes */
    output: string;
    servicesPath: string;
    template?: string;
  } | null;
  /** Frontend config (null if disabled) - legacy */
  frontend: {
    /** Output directory holding the client and service re-export files */
    output: string;
    client: string;
    service: string;
    template?: string;
  } | null;
  /** Overlay files to apply (in order) */
  overlays: string[];
  /** Overlay collision policy */
  overlayCollision: 'error' | 'warn' | 'last-wins';
  /** Resolved outputs (new flexible system) */
  outputs: ResolvedOutputConfig[];
  /** Config-level dependencies (for validation) */
  dependsOn?: string[];
}

// =============================================================================
// Legacy Single-Module Configuration (deprecated)
// =============================================================================

/**
 * Legacy single-module config
 * @deprecated Use MultiModuleConfig instead
 */
export interface GeneratorConfig {
  /** Module name for service access */
  moduleName?: string;

  /** Contract package output config */
  contract?: {
    /** Output directory for contract package */
    output: string;
    /** Path to OpenAPI spec (relative to module directory) */
    openapi?: string;
  };

  /** Public contract extraction config */
  contractPublic?: {
    /** Output directory for public contract */
    output: string;
  };

  /** Server output config */
  server?: {
    /** Output directory */
    output: string;
    /** Routes file name */
    routes?: string;
  };

  /** Frontend output config */
  frontend?: {
    /** Output directory */
    output: string;
    /** Client file name */
    client?: string;
    /** Shared client path (for contract-published) */
    shared?: string;
  };

  /** Documentation config */
  docs?: {
    /** Enable documentation generation */
    enabled?: boolean;
    /** Template for redoc */
    template?: string;
  };

  // Legacy config (for backward compatibility)
  /** @deprecated Use contract.openapi instead */
  input?: string;
  /** @deprecated Use server.output instead */
  output?: string;
  /** @deprecated */
  generateTypes?: boolean;
  /** @deprecated */
  generateSchemas?: boolean;
  /** @deprecated */
  generateRoutes?: boolean;
}

// =============================================================================
// Config Utilities
// =============================================================================

/**
 * Check if config is multi-module format
 */
export function isMultiModuleConfig(config: unknown): config is MultiModuleConfig {
  return typeof config === 'object' && config !== null && 'modules' in config;
}

// Route info extracted from OpenAPI
// Service info for interface generation
export interface ServiceInfo {
  name: string;
  methods: ServiceMethodInfo[];
}

export interface ServiceMethodInfo {
  name: string;
  operationId: string;
  httpMethod: string;
  path: string;
  isPublished: boolean;
  /** Success response body type, or event type for a stream (see operationTypeNames), or 'void' */
  responseType: string;
  /** What the method returns: `Promise<responseType>`, or `AsyncIterable<responseType>` for a stream */
  returnType: string;
  /** Input type (see operationTypeNames) */
  inputType: string;
  /** Params type (path + query combined; see operationTypeNames) */
  paramsType?: string;
  /** All parameters (path, query, header) from the operation */
  parameters: ParameterObject[];
  /** Request body type (see operationTypeNames) */
  requestBodySchema?: string;
  /** All x-* extension properties from the operation */
  extensions: Record<string, unknown>;
}

// Lint result
export interface LintError {
  type: 'error' | 'warning';
  code: string;
  message: string;
  path?: string;
  location?: string;
}

// Helper to check if object is a reference
export function isReference(obj: unknown): obj is ReferenceObject {
  return typeof obj === 'object' && obj !== null && '$ref' in obj;
}

/**
 * True when `name` can be emitted verbatim as a TypeScript identifier.
 * Names that fail this must be quoted (property keys) or rejected (type names).
 */
export function isTsIdentifier(name: string): boolean {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name);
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

/**
 * Extract dependencies from OpenAPI spec
 */
export function extractDependencies(spec: OpenAPISpec): ModuleDependencies {
  const moduleLevelDeps: DependencyRef[] = [];
  const operationLevelDeps = new Map<string, DependencyRef[]>();
  const allDepsSet = new Set<string>();
  
  // Module-level dependencies
  const moduleDepRefs = spec.info['x-micro-contracts-depend-on'] || [];
  for (const ref of moduleDepRefs) {
    const parsed = parseDependencyRef(ref);
    if (parsed) {
      moduleLevelDeps.push(parsed);
      allDepsSet.add(ref);
    }
  }
  
  // Operation-level dependencies
  for (const [, pathItem] of Object.entries(spec.paths)) {
    for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
      const operation = pathItem[method];
      if (!operation) continue;
      
      const opId = operation.operationId || '';
      const opDepRefs = operation['x-micro-contracts-depend-on'] || [];
      
      if (opDepRefs.length > 0) {
        const parsedDeps: DependencyRef[] = [];
        for (const ref of opDepRefs) {
          const parsed = parseDependencyRef(ref);
          if (parsed) {
            parsedDeps.push(parsed);
            allDepsSet.add(ref);
          }
        }
        if (parsedDeps.length > 0) {
          operationLevelDeps.set(opId, parsedDeps);
        }
      }
    }
  }
  
  // All unique deps
  const allDeps: DependencyRef[] = [];
  for (const ref of allDepsSet) {
    const parsed = parseDependencyRef(ref);
    if (parsed) allDeps.push(parsed);
  }
  
  return { moduleLevelDeps, operationLevelDeps, allDeps };
}

/**
 * Walk a schema graph, visiting the schema and every subschema reachable from
 * it: properties, array items, additionalProperties, allOf/oneOf/anyOf members,
 * and the targets of $ref.
 *
 * The single traversal of the schema graph. Everything that asks a question
 * about "this schema and everything it pulls in" goes through here, so a branch
 * can never be reachable for one question and invisible to another — which is
 * how an x-private schema behind additionalProperties reached the published
 * contract while passing the x-private check.
 *
 * `visit` receives each resolved (non-reference) schema and, when the schema
 * was reached through a $ref, its component name. Returning false from `visit`
 * stops the walk.
 */
function walkSchemaGraph(
  schema: SchemaObject | ReferenceObject,
  spec: OpenAPISpec,
  visit: (schema: SchemaObject, refName?: string) => boolean | void,
  visited = new Set<string>()
): boolean {
  let refName: string | undefined;
  let resolved: SchemaObject | undefined;

  if (isReference(schema)) {
    refName = getRefName(schema.$ref);
    if (visited.has(refName)) return true;
    visited.add(refName);
    resolved = spec.components?.schemas?.[refName];
    if (!resolved) return true;
  } else {
    resolved = schema;
  }

  if (visit(resolved, refName) === false) return false;

  if (resolved.properties) {
    for (const propSchema of Object.values(resolved.properties)) {
      if (!walkSchemaGraph(propSchema, spec, visit, visited)) return false;
    }
  }

  if (resolved.items) {
    if (!walkSchemaGraph(resolved.items, spec, visit, visited)) return false;
  }

  if (resolved.additionalProperties && typeof resolved.additionalProperties !== 'boolean') {
    if (!walkSchemaGraph(resolved.additionalProperties, spec, visit, visited)) return false;
  }

  for (const composite of [resolved.allOf, resolved.oneOf, resolved.anyOf]) {
    if (composite) {
      for (const member of composite) {
        if (!walkSchemaGraph(member, spec, visit, visited)) return false;
      }
    }
  }

  return true;
}

// Check if a schema contains x-private properties
export function hasPrivateProperties(
  schema: SchemaObject | ReferenceObject,
  spec: OpenAPISpec
): boolean {
  let found = false;
  walkSchemaGraph(schema, spec, (node) => {
    if (node['x-private']) {
      found = true;
      return false;
    }
  });
  return found;
}

/**
 * Every component reachable from `root`, as "<section>/<name>".
 *
 * Walks arbitrary spec JSON, following $ref across component sections and
 * expanding each referenced component in turn: a response pulls in its schema,
 * a requestBody pulls in its schema, and so on.
 *
 * The single answer to "what does this reach". Filtering the published contract
 * and checking it for private data both consume it, so a component cannot be
 * copied into the public surface while being invisible to the checks — which is
 * how a private schema behind an error response and behind a $ref requestBody
 * reached contract-published.
 */
export function collectReachableComponents(
  root: unknown,
  spec: OpenAPISpec,
  reached = new Set<string>()
): Set<string> {
  const pending: unknown[] = [root];

  while (pending.length > 0) {
    const node = pending.pop();
    if (!node || typeof node !== 'object') continue;

    if (Array.isArray(node)) {
      pending.push(...node);
      continue;
    }

    const record = node as Record<string, unknown>;

    if (typeof record.$ref === 'string') {
      const parsed = parseComponentRef(record.$ref);
      if (parsed?.name !== undefined && !reached.has(`${parsed.section}/${parsed.name}`)) {
        reached.add(`${parsed.section}/${parsed.name}`);
        const target = (spec.components as Record<string, Record<string, unknown>> | undefined)
          ?.[parsed.section]?.[parsed.name];
        if (target) pending.push(target);
      }
    }

    pending.push(...Object.values(record));
  }

  return reached;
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
  if (!COMPONENT_SECTIONS.has(section) && !section.startsWith('x-')) return null;
  return rest && !rest.includes('/') ? { section, name: rest } : { section };
}

/** How a stream response frames its events: server-sent events, or one JSON value per line. */
export type StreamFormat = 'sse' | 'ndjson';

/** A request or response body that is one JSON value. */
interface JsonBody {
  kind: 'json';
  mediaType: string;
  /** The body's schema: `{}` (any value) when the contract gives none */
  schema: SchemaObject | ReferenceObject;
}

/** A property of a form sent as files: one file, or (`many`) a list of them. */
interface FormFile {
  name: string;
  many: boolean;
}

/**
 * A request body that is a form (`multipart/form-data`): the properties of an
 * object schema, each one part. A property that is a binary string is a file,
 * carried as its bytes; any other is a field, carried as its text.
 */
interface FormBody {
  kind: 'form';
  mediaType: string;
  /** The form's schema, as the contract gives it */
  schema: SchemaObject | ReferenceObject;
  /** The form's schema, its $ref resolved: an object of properties */
  object: SchemaObject;
  /** The properties sent as files, in declaration order */
  files: FormFile[];
}

/** A response body that is a stream of JSON events. */
interface StreamBody {
  kind: 'stream';
  format: StreamFormat;
  mediaType: string;
  /** The schema of one event (`x-stream-event`) */
  event: SchemaObject | ReferenceObject;
  /** The event property naming each event's type: its discriminator, an SSE event name */
  discriminator: string;
}

/** A request or response body, in a media type generated code carries. */
type OperationBody = JsonBody | FormBody | StreamBody;

/** A request body, in a media type generated code carries: one JSON value, or a form. */
type RequestBody = JsonBody | FormBody;

/** A response an operation declares. */
interface DeclaredResponse {
  /** Its key under `responses`: a status code, a range (`4XX`) or `default` */
  statusCode: string;
  body?: JsonBody;
}

/** The response an operation answers a successful call with: one JSON value, or a stream. */
interface SuccessResponse {
  /** Its key under `responses`: a 2xx status code, the `2XX` range or `default` */
  statusCode: string;
  /** The status code it is sent with: the code itself, or 200 for `2XX` and `default` */
  status: number;
  body?: OperationBody;
}

/**
 * What an operation takes and returns, with every $ref into
 * components.parameters, components.requestBodies and components.responses
 * resolved: the operation resolvedOperations of micro.openapi decides it
 * (contracts/micro-openapi.contract.yaml), and resolveOperations
 * (src/ssot/operations.ts) gives it with the values of the document. Every
 * generator and check reads an operation through it.
 */
export interface ResolvedOperation {
  /**
   * The path item's parameters and the operation's own, an operation parameter
   * replacing the path item's parameter of the same name and location.
   */
  parameters: ParameterObject[];
  requestBody?: RequestBodyObject;
  responses: Record<string, ResponseObject>;
  /** The request body, as generated code carries it: one JSON value, or a form */
  body?: RequestBody;
  /** The response a successful call returns */
  success: SuccessResponse;
  /**
   * Every other response, in declaration order. Its body is given when it is
   * one JSON value; a response that documents an error may declare any other
   * media type besides.
   */
  otherResponses: DeclaredResponse[];
}

// Collect all schemas referenced by a schema
export function collectReferencedSchemas(
  schema: SchemaObject | ReferenceObject,
  spec: OpenAPISpec,
  result = new Set<string>()
): Set<string> {
  walkSchemaGraph(schema, spec, (_node, refName) => {
    if (refName) result.add(refName);
  });
  return result;
}