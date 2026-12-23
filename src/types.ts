import type { ApiExtensions, ScreenExtensions, InlineEventRaw } from "./generated/composition/types.js";
export type { ScreenEventDefinition, InlineEventRaw, InteractionDefinitionRaw } from "./generated/composition/types.js";
import { configKeys as CONFIG_KEYS } from "./generated/composition/tables.js";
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
  /** Requests the API itself sends (OpenAPI 3.1): no code is generated for them */
  webhooks?: Record<string, PathItem>;
  /** What an operation that declares no security of its own requires */
  security?: Array<Record<string, string[]>>;
  components?: {
    schemas?: Record<string, SchemaObject>;
    responses?: Record<string, ResponseObject>;
    parameters?: Record<string, ParameterObject>;
    requestBodies?: Record<string, RequestBodyObject>;
    pathItems?: Record<string, PathItem | ReferenceObject>;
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

export interface OperationObject extends ApiExtensions, ScreenExtensions {
  operationId?: string;
  summary?: string;
  description?: string;
  tags?: string[];
  parameters?: Array<ParameterObject | ReferenceObject>;
  requestBody?: RequestBodyObject | ReferenceObject;
  responses: Record<string, ResponseObject | ReferenceObject>;
  security?: Array<Record<string, string[]>>;
  // Security extensions
  'x-auth'?: 'required' | 'optional' | 'none';
  'x-authz'?: string[];
  'x-middleware'?: string[];
}

export { operationExtensions as MICRO_CONTRACTS_OPERATION_EXTENSIONS } from "./generated/composition/tables.js";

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

export interface ParameterObject {
  name: string;
  in: 'query' | 'path' | 'header' | 'cookie';
  description?: string;
  required?: boolean;
  /** Whether a list is sent as one entry per item (the default in a query) or as one value */
  style?: string;
  explode?: boolean;
  schema?: SchemaObject | ReferenceObject;
  /** A parameter declared by media type; generated code does not take one (see `resolveParameter`) */
  content?: Record<string, MediaTypeObject>;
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
  'x-event'?: InlineEventRaw;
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

/**
 * Root configuration file structure
 */
export interface MultiModuleConfig {
  /** Default settings for all modules */
  defaults?: ModuleDefaults;

  /** Module definitions */
  modules: Record<string, ModuleConfig>;
}

/**
 * Default settings applied to all modules (can be overridden per module)
 */
export interface ModuleDefaults {
  /** Contract package output config */
  contract?: {
    /** Output directory (supports {module} placeholder) */
    output: string;
    /** Path to custom Handlebars template for service interface generation */
    serviceTemplate?: string;
  };

  /** Public contract extraction config */
  contractPublic?: {
    /** Output directory (supports {module} placeholder) */
    output: string;
  };

  /** Server output config (legacy) */
  server?: ServerConfig;

  /** Frontend output config (legacy) */
  frontend?: FrontendConfig;

  /** Overlay configuration */
  overlays?: OverlayConfig;

  /** Flexible output configuration */
  outputs?: Record<string, OutputConfig>;
}

/**
 * Overlay configuration
 */
export interface OverlayConfig {
  /** Shared overlays applied to all modules */
  shared?: string[];
  /** Collision policy: error | warn | last-wins */
  collision?: 'error' | 'warn' | 'last-wins';
}

type PresetServer =
  | { preset?: Preset; server?: undefined }
  | { preset?: "rust"; server: "static" };

/**
 * Output configuration for flexible template-based generation
 */
export type OutputConfig = PresetServer & {
  /** Output file/directory path (supports {module} placeholder) */
  output: string;
  /** Template file path (relative to spec/) */
  template?: string;
  /** Don't overwrite if file exists */
  overwrite?: boolean;
  /** Condition for generating this output */
  condition?: 'hasPublicEndpoints' | 'hasOverlays' | 'always';
  /** Enable/disable this output */
  enabled?: boolean;
  /** Template-specific configuration */
  config?: Record<string, unknown>;
}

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
 * Per-module configuration
 */
export interface ModuleConfig {
  /** Path to OpenAPI spec file (required) */
  openapi: string;

  /** Enable screen spec mode (parses x-screen-* extensions into ScreenContext) */
  screen?: boolean;

  /** Override contract output */
  contract?: {
    output?: string;
    /** Path to custom Handlebars template for service interface generation */
    serviceTemplate?: string;
  };

  /** Override public contract output */
  contractPublic?: {
    output?: string;
  };

  /** Override server config (legacy) */
  server?: ServerConfig & {
    /** Disable server generation for this module */
    enabled?: boolean;
  };

  /** Override frontend config (legacy) */
  frontend?: FrontendConfig & {
    /** Disable frontend generation for this module */
    enabled?: boolean;
  };

  /** Module-specific overlays */
  overlays?: string[];

  /** Module-specific output overrides */
  outputs?: Record<string, Partial<OutputConfig> & { enabled?: boolean }>;

  /** Explicit dependencies (must be subset of OpenAPI x-micro-contracts-depend-on) */
  dependsOn?: string[];
}

/**
 * Server generation config
 */
export interface ServerConfig {
  /** Output file path for the generated routes (supports {module} placeholder) */
  output?: string;
  /** Path to the Handlebars template rendering the routes file */
  template?: string;
  /** Path to services object in Fastify (supports {module} placeholder) */
  servicesPath?: string;
}

/**
 * Frontend generation config
 */
export interface FrontendConfig {
  /** Output directory (supports {module} placeholder) */
  output?: string;
  /** Path to the Handlebars template rendering the client file */
  template?: string;
  /** Client file name */
  client?: string;
  /** Service re-exports file name */
  service?: string;
}

/**
 * Resolved output configuration
 */
export type ResolvedOutputConfig = PresetServer & {
  part?: "routes" | "overlay" | "validators";
  /** 個別テンプレートを含む Rust preset では全出力で従来の入力 API を共有する。 */
  fullRustInput?: boolean;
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

/**
 * The modules of a config that `names` selects, in the config's order; every
 * module without `names`. A name the config does not define is an error: the
 * command would otherwise answer for a module it never read.
 */
export function selectModules(config: MultiModuleConfig, names?: string[] | null): Array<[string, ModuleConfig]> {
  const defined = Object.keys(config.modules);
  const unknown = (names ?? []).filter(name => !defined.includes(name));
  if (unknown.length > 0) {
    throw new Error(
      `Unknown ${unknown.length === 1 ? 'module' : 'modules'}: ${unknown.map(name => `'${name}'`).join(', ')}. ` +
      `Defined in the config: ${defined.join(', ') || '(none)'}.`
    );
  }
  return Object.entries(config.modules).filter(([name]) => !names || names.includes(name));
}

// =============================================================================
// Config Validation
// =============================================================================

/**
 * Allowed keys per config object, mirroring the interfaces above.
 *
 * A key absent here is rejected, so a key added to an interface without being
 * added here fails loudly on first use instead of being silently ignored —
 * which is how `server.template` went unnoticed.
 *
 * `'*'` means "any key, each value validated against the given spec"
 * (used for the `modules` and `outputs` records).
 */
type KeySpec = { [key: string]: KeySpec | null };

/** Keys removed from the config format, with the replacement to use instead. */
const REMOVED_KEYS: Record<string, string> = {
  'defaults.docs': 'documentation generation was removed; run @redocly/cli against the generated spec',
  'defaults.spectral': 'declare a lint command (e.g. npx @redocly/cli lint {files}) under checks in guardrails.yaml',
  'defaults.sharedModuleName': 'never had an effect',
  'spec': 'never had an effect; module spec paths come from modules.<name>.openapi',
  'defaults.templates': 'use defaults.server.template / defaults.frontend.template / defaults.contract.serviceTemplate',
  'defaults.server.routes': 'the file name is part of server.output (e.g. server/src/{module}/routes.generated.ts)',
  'defaults.frontend.shared': 'no longer generated; declare an entry under outputs instead',
};

function collectUnknownKeys(value: unknown, spec: KeySpec, trail: string, found: string[]): void {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return;

  const wildcard = spec['*'];
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    const keyPath = trail ? `${trail}.${key}` : key;

    if (wildcard !== undefined) {
      if (wildcard) collectUnknownKeys(child, wildcard, keyPath, found);
      continue;
    }

    if (!(key in spec)) {
      // Report against the shape, not the module name, so `modules.a.templates`
      // and `defaults.templates` share one migration hint.
      const shapePath = trail.replace(/^modules\.[^.]+/, 'defaults');
      const hint = REMOVED_KEYS[shapePath ? `${shapePath}.${key}` : key]
        ?? REMOVED_KEYS[`defaults.${key}`];
      found.push(`${keyPath}${hint ? ` (${hint})` : ''}`);
      continue;
    }

    const childSpec = spec[key];
    if (childSpec) collectUnknownKeys(child, childSpec, keyPath, found);
  }
}

/**
 * Reject unknown config keys. A mistyped or removed key must fail loudly:
 * silently ignoring it looks like the setting was honored.
 */
// @implements FR-401
export function validateConfigKeys(config: unknown): void {
  const unknown: string[] = [];
  collectUnknownKeys(config, CONFIG_KEYS, '', unknown);

  if (unknown.length > 0) {
    throw new Error(
      `Unknown configuration ${unknown.length === 1 ? 'key' : 'keys'}:\n` +
      unknown.map(k => `  - ${k}`).join('\n')
    );
  }
}

/**
 * Expand placeholders in a string
 */
export function expandPlaceholders(template: string, moduleName: string): string {
  const pascalCase = moduleName.charAt(0).toUpperCase() + moduleName.slice(1);
  const upperSnake = moduleName.toUpperCase().replace(/-/g, '_');
  
  return template
    .replace(/\{module\}/g, moduleName)
    .replace(/\{Module\}/g, pascalCase)
    .replace(/\{MODULE\}/g, upperSnake);
}

/**
 * Resolve outputs configuration
 */
type Preset = "go" | "python" | "php" | "rust" | "ts";
const extensions = { go: "go", python: "py", php: "php", rust: "rs", ts: "ts" };

function resolveOutputs(
  moduleName: string,
  moduleConfig: ModuleConfig,
  defaults: ModuleDefaults
): ResolvedOutputConfig[] {
  const expand = (s: string) => expandPlaceholders(s, moduleName);
  const resolvedOutputs: ResolvedOutputConfig[] = [];
  
  // Merge default outputs with module overrides
  const defaultOutputs = defaults.outputs || {};
  const moduleOutputs = moduleConfig.outputs || {};
  
  const allOutputIds = new Set([
    ...Object.keys(defaultOutputs),
    ...Object.keys(moduleOutputs),
  ]);
  
  const children = new Set<string>();
  for (const id of allOutputIds) {
    if (moduleOutputs[id]?.preset ?? defaultOutputs[id]?.preset) {
      for (const part of ["routes", "overlay", "validators"]) children.add(id + "." + part);
    }
  }
  for (const id of allOutputIds) {
    if (children.has(id)) continue;
    const defaultConfig = defaultOutputs[id];
    const moduleOverride = moduleOutputs[id];
    
    // Skip if explicitly disabled
    if (moduleOverride?.enabled === false) continue;

    const output = expand(moduleOverride?.output ?? defaultConfig?.output ?? '');
    const preset = moduleOverride?.preset ?? defaultConfig?.preset;
    const server = moduleOverride?.server ?? defaultConfig?.server;
    const config = { ...defaultConfig?.config, ...moduleOverride?.config };
    function checkServer(key: string, variant: unknown, settings: Record<string, unknown>) {
      if (variant !== undefined && (variant !== "static" || preset !== "rust")) {
        throw new Error(`outputs.${key}.server requires static and a rust preset`);
      }
      if (Object.hasOwn(settings, 'handler') && preset && settings.handler !== 'typed' && settings.handler !== 'adapter') {
        throw new Error(`outputs.${key}.config.handler must be typed or adapter`);
      }
      // @implements FR-706
      if (Object.hasOwn(settings, 'bodyLimit') && (!variant || !Number.isInteger(settings.bodyLimit) || Number(settings.bodyLimit) < 1)) {
        throw new Error(`outputs.${key}.config.bodyLimit requires server: static and a positive integer`);
      }
    }
    checkServer(id, server, config);
    if (preset) {
      if (!Object.hasOwn(extensions, preset) || !output) throw new Error("Invalid preset or output for " + id);
      const parts = ["routes", "overlay", "validators"] as const;
      const fullRustInput = preset === "rust" && !server && parts.some(part => {
        const key = id + "." + part;
        return moduleOutputs[key]?.template ?? defaultOutputs[key]?.template;
      });
      for (const part of parts) {
        const key = id + "." + part;
        const base = { ...defaultConfig, ...moduleOverride };
        const child = { ...defaultOutputs[key], ...moduleOutputs[key] };
        const variant = child.server ?? server;
        const settings = { ...(variant ? { bodyLimit: 1048576, handler: 'typed', ...config } : base.config), ...child.config };
        if (child.server !== undefined || child.config) checkServer(key, variant, settings);
        const name = preset === "php" && part === "validators" ? "Validators" : part;
        resolvedOutputs.push({
          ...(fullRustInput && !variant ? { fullRustInput } : {}),
          id: key, part, template: child.template ?? "",
          output: child.output ? expand(child.output) : output + "/" + name + "." + extensions[preset],
          overwrite: child.overwrite ?? base.overwrite ?? true,
          condition: child.condition ?? base.condition ?? "always",
          enabled: child.enabled ?? base.enabled ?? true,
          ...(variant ? { preset: "rust" as const, server: variant } : { preset }),
          config: settings,
        });
      }
      continue;
    }
    const template = moduleOverride?.template ?? defaultConfig?.template ?? '';

    // An output that resolves to no file or no template generates nothing:
    // say so instead of skipping it silently.
    if (!output || !template) {
      const missing = [!output && 'output', !template && 'template'].filter(Boolean).join(' and ');
      throw new Error(
        `outputs.${id} for module '${moduleName}' is missing ${missing}. ` +
        `Set it under defaults.outputs.${id} or modules.${moduleName}.outputs.${id}, ` +
        `or disable it with enabled: false.`
      );
    }

    resolvedOutputs.push({
      id,
      output,
      template,
      overwrite: moduleOverride?.overwrite ?? defaultConfig?.overwrite ?? true,
      condition: moduleOverride?.condition ?? defaultConfig?.condition ?? 'always',
      enabled: moduleOverride?.enabled ?? defaultConfig?.enabled ?? true,
      config: {
        ...(defaultConfig?.config || {}),
        ...(moduleOverride?.config || {}),
      },
    });
  }
  
  return resolvedOutputs;
}

/**
 * Resolve module config by applying defaults and expanding placeholders
 */
export function resolveModuleConfig(
  moduleName: string,
  moduleConfig: ModuleConfig,
  defaults: ModuleDefaults = {}
): ResolvedModuleConfig {
  const expand = (s: string) => expandPlaceholders(s, moduleName);
  
  // Contract output
  const contractOutput = expand(
    moduleConfig.contract?.output ?? 
    defaults.contract?.output ?? 
    `packages/contract/${moduleName}`
  );
  
  // Public contract output
  const contractPublicOutput = expand(
    moduleConfig.contractPublic?.output ?? 
    defaults.contractPublic?.output ?? 
    `packages/contract-published/${moduleName}`
  );
  
  // Service template (module overrides defaults)
  const serviceTemplate = moduleConfig.contract?.serviceTemplate ?? defaults.contract?.serviceTemplate;
  
  // Server config (legacy). Only generated when the section is declared:
  // an undeclared section must not demand a template.
  const serverEnabled =
    (moduleConfig.server !== undefined || defaults.server !== undefined) &&
    moduleConfig.server?.enabled !== false;
  const server = serverEnabled ? {
    output: expand(
      moduleConfig.server?.output ??
      defaults.server?.output ??
      `server/src/${moduleName}/routes.generated.ts`
    ),
    template: moduleConfig.server?.template ?? defaults.server?.template,
    servicesPath: expand(
      moduleConfig.server?.servicesPath ??
      defaults.server?.servicesPath ??
      `fastify.services.${moduleName}`
    ),
  } : null;
  
  // Frontend config (legacy). Declared-only, as with server above.
  const frontendEnabled =
    (moduleConfig.frontend !== undefined || defaults.frontend !== undefined) &&
    moduleConfig.frontend?.enabled !== false;
  const frontendDefaults = defaults.frontend;
  const frontendOverride = moduleConfig.frontend;

  const frontend = frontendEnabled ? {
    output: expand(
      frontendOverride?.output ??
      frontendDefaults?.output ??
      `frontend/src/${moduleName}`
    ),
    template: frontendOverride?.template ?? frontendDefaults?.template,
    client: frontendOverride?.client ?? frontendDefaults?.client ?? 'api.generated.ts',
    service: frontendOverride?.service ?? frontendDefaults?.service ?? 'service.generated.ts',
  } : null;

  // Overlays (shared + module-specific)
  // @implements FR-213
  const overlays: string[] = [
    ...(defaults.overlays?.shared || []),
    ...(moduleConfig.overlays || []),
  ];
  
  const overlayCollision = defaults.overlays?.collision || 'error';

  // New outputs system
  const outputs = resolveOutputs(moduleName, moduleConfig, defaults);
  
  return {
    name: moduleName,
    openapi: moduleConfig.openapi,
    screen: moduleConfig.screen === true,
    contractOutput,
    contractPublicOutput,
    serviceTemplate,
    server,
    frontend,
    overlays,
    overlayCollision,
    outputs,
    dependsOn: moduleConfig.dependsOn,
  };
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
 *
 * `visit` sees each definition (excluding literal data), with the component that holds it (none for
 * what `root` holds itself), so a check of what is published reads exactly that.
 */
// @implements FR-302
export function collectReachableComponents(
  root: unknown,
  spec: OpenAPISpec,
  visit: (node: Record<string, unknown>, component?: string) => void = () => {}
): Set<string> {
  const reached = new Set<string>();
  type Position = 'object' | 'schema' | 'map' | 'schemas' | 'examples' | 'example';
  const pending: Array<{ node: unknown; component?: string; at: Position }> = [{ node: root, at: 'object' }];

  for (let next = pending.pop(); next !== undefined; next = pending.pop()) {
    const { node, component, at } = next;
    if (!node || typeof node !== 'object') continue;

    if (!Array.isArray(node)) {
      const record = node as Record<string, unknown>;
      visit(record, component);

      if (typeof record.$ref === 'string') {
        const parsed = parseComponentRef(record.$ref);
        const pointer = parsed?.name === undefined ? undefined : `${parsed.section}/${parsed.name}`;
        if (pointer !== undefined && !reached.has(pointer)) {
          reached.add(pointer);
          const section = parsed!.section;
          const target = ownComponent(spec, section, parsed!.name!);
          pending.push({ node: target, component: pointer,
            at: section === 'schemas' ? 'schema' : section === 'examples' ? 'example' : 'object' });
        }
      }
    }

    // 名前の表では example や default も名前。未知のキーワードの下も従来どおり辿る。
    for (const [key, value] of Object.entries(node)) {
      if (value === null || typeof value !== 'object') continue;
      let child: Position = 'object';
      if (at === 'schemas') child = 'schema';
      else if (at === 'examples') child = 'example';
      else if (at === 'example' && key === 'value') continue;
      else if (at === 'schema') {
        if (SCHEMA_DATA.has(key)) continue;
        child = SCHEMA_MAPS.has(key) ? 'schemas' : 'schema';
      } else if (at === 'object') {
        if (key === 'example') continue;
        if (key === 'schema' || key === 'x-stream-event') child = 'schema';
        else if (key === 'examples') child = 'examples';
        else if (OPENAPI_MAPS.has(key)) child = 'map';
      }
      pending.push({ node: value, component, at: child });
    }
  }

  return reached;
}

const SCHEMA_DATA = new Set(['example', 'examples', 'default', 'enum', 'const']);
const SCHEMA_MAPS = new Set(['properties', 'patternProperties', 'dependentSchemas', 'dependencies', '$defs', 'definitions']);
const OPENAPI_MAPS = new Set(['headers', 'callbacks', 'responses', 'content', 'links', 'encoding']);

function ownComponent(spec: OpenAPISpec, section: string, name: string): unknown {
  const components = (spec.components as Record<string, Record<string, unknown>> | undefined)?.[section];
  return components && Object.hasOwn(components, name) ? components[name] : undefined;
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

/**
 * The component `value` stands for: itself, or what its $ref (and any $ref
 * that component holds in turn) points at in `section`.
 *
 * A reference that points elsewhere or at nothing is an error, never skipped:
 * a skipped parameter, body or response silently vanishes from every artifact.
 */
// @implements FR-210
export function resolveComponent<T extends object>(
  value: T | ReferenceObject,
  section: string,
  spec: OpenAPISpec,
  location: string
): T {
  const seen = new Set<string>();
  let current: unknown = value;

  while (isReference(current)) {
    const ref = current.$ref;
    if (typeof ref !== 'string') throw new Error(`$ref ${JSON.stringify(ref)} at ${location} must be a string.`);
    const parsed = parseComponentRef(ref);
    if (parsed?.name === undefined || parsed.section !== section) {
      throw new Error(`$ref '${ref}' at ${location} must point at #/components/${section}/<name>.`);
    }
    if (seen.has(ref)) {
      throw new Error(`$ref '${ref}' at ${location} refers back to itself.`);
    }
    seen.add(ref);

    const target = ownComponent(spec, section, parsed.name);
    if (target === undefined) {
      throw new Error(`$ref '${ref}' at ${location} does not resolve: components.${section} has no '${parsed.name}'.`);
    }
    current = target;
  }

  if (current == null) throw new Error(`Missing ${section} entry at ${location}.`);
  return current as T;
}

/**
 * A parameter, with its $ref resolved. The one place a parameter is read from
 * the contract, so a parameter declared by `content` (not by `schema`) is an
 * error here for every artifact: generated code would pass its text through
 * undecoded and unchecked.
 */
// @implements FR-205
export function resolveParameter(
  param: ParameterObject | ReferenceObject,
  spec: OpenAPISpec,
  location: string
): ParameterObject {
  const resolved = resolveComponent<ParameterObject>(param, 'parameters', spec, location);
  if (resolved.content !== undefined) {
    throw new Error(
      `${location}: parameter '${resolved.name}' (in: ${resolved.in}) declares content, which is not supported. ` +
      `Declare its type with schema instead.`
    );
  }
  return resolved;
}

/** How a stream response frames its events: server-sent events, or one JSON value per line. */
export type StreamFormat = 'sse' | 'ndjson';

/**
 * The media types generated code carries a body in, and what each one is: a
 * JSON value, a form of fields and files, or a stream of JSON events in a
 * framing. A body declared in any other media type is an error: generated
 * code would drop it.
 */
const BODY_MEDIA_TYPES: Readonly<Record<string, { kind: 'json' } | { kind: 'form' } | { kind: 'stream'; format: StreamFormat }>> = {
  'application/json': { kind: 'json' },
  'multipart/form-data': { kind: 'form' },
  'text/event-stream': { kind: 'stream', format: 'sse' },
  'application/x-ndjson': { kind: 'stream', format: 'ndjson' },
  'application/jsonl': { kind: 'stream', format: 'ndjson' },
};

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
 * resolved.
 */
export interface ResolvedOperation {
  /** What names the operation where it declares no operationId: its method and path */
  defaultId: string;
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

/** The media types in `content` that carry a body of one of these kinds. */
function carriedMediaTypes(
  content: Record<string, MediaTypeObject> | undefined,
  kinds: ReadonlyArray<OperationBody['kind']>
): string[] {
  return Object.keys(content ?? {}).filter(m => Object.hasOwn(BODY_MEDIA_TYPES, m) && kinds.includes(BODY_MEDIA_TYPES[m].kind));
}

/** The JSON body `content` declares, if it declares one. */
function jsonBody(content: Record<string, MediaTypeObject> | undefined): JsonBody | undefined {
  const [mediaType] = carriedMediaTypes(content, ['json']);
  return mediaType === undefined ? undefined : { kind: 'json', mediaType, schema: content![mediaType]?.schema ?? {} };
}

/**
 * A stream body: its events' schema (`x-stream-event`) and the property that
 * names each event's type, both of which a stream cannot be generated without.
 */
// @implements FR-207
function streamBody(
  mediaType: string,
  format: StreamFormat,
  media: MediaTypeObject,
  spec: OpenAPISpec,
  location: string
): StreamBody {
  const event = media['x-stream-event'];
  if (event === undefined) {
    throw new Error(
      `${location} declares '${mediaType}' without x-stream-event. ` +
      `Declare the schema of one event under x-stream-event.`
    );
  }
  const discriminator = resolveComponent<SchemaObject>(event, 'schemas', spec, `${location} x-stream-event`)
    .discriminator?.propertyName;
  if (!discriminator) {
    throw new Error(
      `${location} declares stream events without a discriminator. Declare the events as a oneOf ` +
      `with discriminator.propertyName, the property whose value names each event's type.`
    );
  }
  return { kind: 'stream', format, mediaType, event, discriminator };
}

/** The types a form field's text is read as. */
const FIELD_TYPES: ReadonlySet<string> = new Set(['string', 'number', 'integer', 'boolean']);

/**
 * Whether a schema is a string whose characters are octets: `format: binary`
 * (OpenAPI 3.0), `contentEncoding: binary`, or a `contentMediaType` without
 * an encoding (OpenAPI 3.1). In a form, such a property is a file.
 */
function isBinaryString(schema: SchemaObject): boolean {
  const types = [schema.type ?? []].flat();
  return types.length === 1 && types[0] === 'string' && !schema.nullable && (
    schema.format === 'binary' ||
    schema.contentEncoding === 'binary' ||
    (schema.contentMediaType !== undefined && schema.contentEncoding === undefined)
  );
}

/**
 * Whether a schema is a value a form field's text carries: a string, number,
 * integer or boolean — by its type, or by the values of its enum or const.
 */
function isFieldValue(schema: SchemaObject): boolean {
  if (schema.properties || schema.allOf || schema.oneOf || schema.anyOf || schema.nullable) return false;
  const types = [schema.type ?? []].flat();
  if (types.length > 0) return types.every(type => FIELD_TYPES.has(type));
  const values = schema.const !== undefined ? [schema.const] : schema.enum ?? [];
  return values.length > 0 && values.every(value => ['string', 'number', 'boolean'].includes(typeof value));
}

/**
 * What a form property is sent as: a file or a field, one or (`many`) a list
 * of them; none when it is neither.
 */
function formPart(
  property: SchemaObject | ReferenceObject,
  spec: OpenAPISpec,
  location: string
): { file: boolean; many: boolean } | undefined {
  const schema = resolveComponent<SchemaObject>(property, 'schemas', spec, location);
  if (isBinaryString(schema)) return { file: true, many: false };
  if (isFieldValue(schema)) return { file: false, many: false };

  const types = [schema.type ?? []].flat();
  if (types.length === 1 && types[0] === 'array' && schema.items && !schema.nullable) {
    const item = resolveComponent<SchemaObject>(schema.items, 'schemas', spec, `${location} items`);
    if (isBinaryString(item)) return { file: true, many: true };
    if (isFieldValue(item)) return { file: false, many: true };
  }
  return undefined;
}

/**
 * A form body: the properties of its object schema, each one part. A schema
 * that is not an object of properties, or a property that is neither a field
 * nor a file, is an error: generated code could not carry it.
 */
// @implements FR-115
function formBody(
  mediaType: string,
  media: MediaTypeObject,
  spec: OpenAPISpec,
  location: string
): FormBody {
  const schema = media.schema;
  const form = schema === undefined
    ? undefined
    : resolveComponent<SchemaObject>(schema, 'schemas', spec, `${location} schema`);
  if (
    schema === undefined ||
    form?.properties === undefined || form.allOf || form.oneOf || form.anyOf || form.nullable ||
    [form.type ?? []].flat().some(type => type !== 'object')
  ) {
    throw new Error(
      `${location} declares '${mediaType}' without an object schema of properties. ` +
      `Declare each part of the form as a property of an object schema.`
    );
  }

  const files: FormFile[] = [];
  for (const [name, property] of Object.entries(form.properties)) {
    const part = formPart(property, spec, `${location} property '${name}'`);
    if (part === undefined) {
      throw new Error(
        `${location} '${mediaType}' property '${name}' is neither a field (a string, number, integer or ` +
        `boolean, or a list of them) nor a file (a binary string, or a list of them), which generated code ` +
        `cannot carry. Declare it as one of them.`
      );
    }
    if (part.file) files.push({ name, many: part.many });
  }
  return { kind: 'form', mediaType, schema, object: form, files };
}

/**
 * The body `content` declares, as generated code carries it; none when it
 * declares no media type. Generated code reads a request body and returns a
 * success response, so a media type it cannot carry there is an error, never
 * skipped: a skipped body vanishes from every artifact. A request body is one
 * JSON value or a form; a success response is one JSON value or a stream.
 */
function readBody(
  content: Record<string, MediaTypeObject> | undefined, kinds: readonly ['json', 'form'], spec: OpenAPISpec, location: string
): RequestBody | undefined;
function readBody(
  content: Record<string, MediaTypeObject> | undefined, kinds: ReadonlyArray<OperationBody['kind']>, spec: OpenAPISpec, location: string
): OperationBody | undefined;
function readBody(
  content: Record<string, MediaTypeObject> | undefined,
  kinds: ReadonlyArray<OperationBody['kind']>,
  spec: OpenAPISpec,
  location: string
): OperationBody | undefined {
  const carried = carriedMediaTypes(content, kinds);
  const uncarried = Object.keys(content ?? {}).filter(m => !carried.includes(m));
  if (uncarried.length > 0) {
    const supported = Object.keys(BODY_MEDIA_TYPES).filter(m => kinds.includes(BODY_MEDIA_TYPES[m].kind));
    throw new Error(
      `${location} declares ${uncarried.map(m => `'${m}'`).join(', ')}, which generated code cannot carry. ` +
      `Remove ${uncarried.length === 1 ? 'it' : 'them'}` +
      `${carried.length > 0 ? '' : `, and declare the body as ${supported.length === 1 ? supported[0] : `one of ${supported.join(', ')}`}`}.`
    );
  }
  if (carried.length > 1) {
    throw new Error(
      `${location} declares ${carried.map(m => `'${m}'`).join(', ')}: generated code carries one body. ` +
      `Keep one of them.`
    );
  }

  const [mediaType] = carried;
  if (mediaType === undefined) return undefined;
  if (content![mediaType] == null) throw new Error(`Missing media type '${mediaType}' at ${location}.`);
  const carriedAs = BODY_MEDIA_TYPES[mediaType];
  switch (carriedAs.kind) {
    case 'json':
      return jsonBody(content);
    case 'form':
      return formBody(mediaType, content![mediaType], spec, location);
    case 'stream':
      return streamBody(mediaType, carriedAs.format, content![mediaType], spec, location);
  }
}

/** Statuses whose response carries no content (RFC 9110). */
const NO_CONTENT_STATUSES = new Set([204, 205]);

export function lowestSuccess(codes: string[]): string | undefined {
  return codes.filter(code => /^2[0-9][0-9]$/.test(code)).sort()[0];
}

/**
 * The response a successful call returns: the lowest 2xx status code the
 * operation declares, or else its `2XX` range, or else `default` — which
 * covers every status code the operation does not declare. A generated route
 * answers with one status and a service returns one value, so this is the one
 * response both are generated for.
 */
// @implements FR-206
function selectSuccessResponse(
  responses: Record<string, ResponseObject>,
  spec: OpenAPISpec,
  location: string
): SuccessResponse {
  const lowest = lowestSuccess(Object.keys(responses));
  const statusCode = lowest ?? ['2XX', 'default'].find(key => key in responses);
  if (statusCode === undefined) {
    throw new Error(
      `${location} declares no success response. Declare the response a successful call returns ` +
      `under a 2xx status code (or the 2XX range, or default).`
    );
  }

  const status = statusCode === lowest ? Number(statusCode) : 200;
  const body = readBody(responses[statusCode].content, ['json', 'stream'], spec, `${location} response ${statusCode}`);
  if (body && NO_CONTENT_STATUSES.has(status)) {
    throw new Error(
      `${location} response ${statusCode} declares content, which a ${status} response cannot carry. ` +
      `Remove the content, or declare the response under a status that carries one (such as 200).`
    );
  }
  return { statusCode, status, body };
}

/**
 * The single answer to "what does this operation take and return".
 *
 * Every generator and check reads parameters, request bodies and responses
 * through here, so a parameter declared on the path item or a response held in
 * components cannot reach one artifact while missing from another — and the
 * request body and success response each artifact is generated for are the
 * same ones.
 */
// @implements FR-204
export function resolveOperation(
  spec: OpenAPISpec,
  apiPath: string,
  method: HttpMethod
): ResolvedOperation {
  const pathItem = spec.paths[apiPath];
  const operation = pathItem?.[method];
  if (!operation) {
    throw new Error(`No ${method.toUpperCase()} operation at ${apiPath}.`);
  }
  const location = `${method.toUpperCase()} ${apiPath}`;

  const parameters: ParameterObject[] = [];
  for (const declared of [pathItem.parameters, operation.parameters]) {
    const seen = new Set<string>();
    for (const entry of declared ?? []) {
      const param = resolveParameter(entry, spec, location);
      const key = `${param.in} ${param.name}`;
      if (seen.has(key)) {
        throw new Error(`Parameter '${param.name}' (in: ${param.in}) is declared twice at ${location}.`);
      }
      seen.add(key);

      const replaced = parameters.findIndex(p => p.name === param.name && p.in === param.in);
      if (replaced >= 0) {
        parameters[replaced] = param;
      } else {
        parameters.push(param);
      }
    }
  }

  // The service's input holds the path, query and cookie parameters by name (headers are left out)
  const inputs = new Map<string, ParameterObject['in']>();
  for (const { name, in: at } of parameters.filter(p => p.in !== 'header')) {
    const other = inputs.get(name);
    if (other !== undefined) {
      throw new Error(
        `Parameter '${name}' is declared both in ${other} and in ${at} at ${location}, and the service's input ` +
        `holds one value under the name. Rename one of them.`
      );
    }
    inputs.set(name, at);
  }

  const requestBody = operation.requestBody
    ? resolveComponent<RequestBodyObject>(operation.requestBody, 'requestBodies', spec, `${location} requestBody`)
    : undefined;

  const responses: Record<string, ResponseObject> = {};
  for (const [statusCode, response] of Object.entries(operation.responses ?? {})) {
    responses[statusCode] = resolveComponent<ResponseObject>(
      response, 'responses', spec, `${location} response ${statusCode}`
    );
  }

  const success = selectSuccessResponse(responses, spec, location);
  return {
    defaultId: `${method}${apiPath.replace(/[^a-zA-Z0-9]/g, '')}`,
    parameters,
    requestBody,
    responses,
    body: readBody(requestBody?.content, ['json', 'form'] as const, spec, `${location} requestBody`),
    success,
    otherResponses: Object.entries(responses)
      .filter(([statusCode]) => statusCode !== success.statusCode)
      .map(([statusCode, response]) => ({ statusCode, body: jsonBody(response.content) })),
  };
}

// Collect all schemas referenced by a schema
export function collectReferencedSchemas(
  schema: SchemaObject | ReferenceObject,
  spec: OpenAPISpec,
  result = new Set<string>()
): Set<string> {
  for (const pointer of collectReachableComponents(schema, spec)) {
    if (pointer.startsWith('schemas/')) result.add(pointer.slice('schemas/'.length));
  }
  return result;
}
