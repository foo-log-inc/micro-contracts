/**
 * Template Processor
 * 
 * Provides Handlebars template loading and processing for code generation.
 * Supports custom templates for server routes, frontend clients, etc.
 */

import fs from 'fs';
import path from 'path';
import Handlebars from 'handlebars';
import { presetHelpers } from './presetHelpers.js';
import { overlaySchema, rangedBody } from './schemaGenerator.js';
import type { OpenAPISpec, ParameterObject, ScreenEventDefinition, InlineEventDefinition, StreamFormat } from '../types.js';
import { operationKey, overlayTypeName } from './overlayProcessor.js';
import type { ExtensionInfo } from './overlayProcessor.js';
import { getRefName, isTsIdentifier } from "../types.js";
import { projectScreen } from "../composition/screen.js";
import { collectApiRoutes } from "../composition/api.js";
import { commentText, literalType, operationTypeNames } from './typeGenerator.js';
import { serviceKey as serviceKeyOf } from './serviceGenerator.js';

// =============================================================================
// Types
// =============================================================================

export interface TemplateContext {
  /** Module name */
  moduleName: string;
  /** OpenAPI spec (possibly transformed) */
  spec: OpenAPISpec;
  /** OpenAPI title */
  title: string;
  /** OpenAPI version */
  version: string;
  /** Base URL derived from OpenAPI servers[0].url */
  baseUrl: string;
  /** Extension information from overlays */
  extensionInfo: ExtensionInfo[];
  /** Applied overlays */
  appliedOverlays: string[];
  /** Path to services object (e.g., 'fastify.services.core') */
  servicesPath: string;
  /** Contract package import path */
  contractPackage: string;
  /** Routes extracted from spec */
  routes: RouteContext[];
  /** Services grouped from routes (with methods list) */
  services: ServiceContext[];
  /** Service API types for import (e.g., ['UserServiceApi', 'OrderServiceApi']) */
  serviceTypes: string[];
  /** Schema types needed for import */
  schemaTypes: string[];
  /** All schema names */
  schemaNames: string[];
  /** Unique overlays with their parameters (for overlay adapter generation) */
  uniqueOverlays: UniqueOverlayContext[];
  /** Some route reads the request's cookies: for a cookie parameter, or for its overlays */
  readsCookies: boolean;
  /** Fastify 用。既存の利用者テンプレートの readsCookies は維持する。 */
  hasEmptyOverlayInput?: boolean;
  hasOverlayInput?: boolean;
  fastifyReadsCookies?: boolean;
  fastifyValidatesInRoute?: boolean;
  /** Some route's success response streams (see RouteContext.stream) */
  streams: boolean;
  /** Some route's request body is a form (see RouteContext.form) */
  forms: boolean;
  /** Some route has a query parameter */
  hasQueryParams: boolean;
  /** Some route validates a part of the request Fastify does not: cookies, a form, or a body the contract does not require */
  validatesInRoute: boolean;
  /** Screen contexts extracted from screen spec (populated when screen mode is enabled) */
  screens: ScreenContext[];
}

/**
 * Pre-parsed screen context from OpenAPI screen specification.
 * Populated when module has `screen: true` in config.
 */
export interface ScreenContext {
  /** Route path (e.g., '/home') */
  route: string;
  /** Stable constant name (e.g., 'HOME') from x-screen-const */
  screenConst: string;
  /** Traceability ID (e.g., 'SCR-001') from x-screen-id */
  screenId: string;
  /** Generated symbol name (e.g., 'HomePage') from x-screen-name */
  screenName: string;
  /** OpenAPI operationId (e.g., 'renderHomePage') */
  operationId: string;
  /** Whether back navigation is supported (from x-back-navigation) */
  supportsBack: boolean;
  /** ViewModel schema name (from 200 response $ref or x-view-model) */
  viewModelSchema: string;
  /** Forward navigation targets (from response links) */
  links: ScreenLink[];
  /**
   * Analytics event declarations (from x-events)
   * @deprecated Use screenEvent / links[].event / actions[].event instead
   */
  events: ScreenEventDefinition[];
  /** Whether the screen requires authentication: its security, or else the document's, admits no anonymous request */
  requiresAuth: boolean;
  /** Inline event on the GET operation (screen_view) */
  screenEvent?: InlineEventDefinition;
  /** Mutation operations (post/put/patch/delete) with optional inline events */
  actions: ScreenAction[];
  /** Interaction bindings with optional inline events */
  interactions: ScreenInteraction[];
  /** Path parameters of this screen's route */
  pathParams: string[];
}

export interface ScreenLink {
  /** Link key name (e.g., 'goToSettings') */
  name: string;
  /** Target route path */
  targetRoute: string;
  /** Target operationId */
  targetOperationId: string;
  /** Inline event fired on navigation via this link */
  event?: InlineEventDefinition;
}

/** Mutation operation (post/put/patch/delete) on a screen's path */
export interface ScreenAction {
  /** HTTP method (post, put, patch, delete) */
  method: string;
  operationId: string;
  summary: string;
  schemaRef: string;
  event?: InlineEventDefinition;
}

/** In-page interaction binding from x-interactions */
export interface ScreenInteraction {
  name: string;
  description: string;
  event?: InlineEventDefinition;
  /** Project-specific fields passed through from YAML */
  extras: Record<string, unknown>;
}

interface UniqueOverlayContext {
  name: string;
  schema?: object;
  params: ExtensionParameterContext[];
}

interface RouteContext {
  path: string;
  /** The path in the syntax of Fastify's router */
  fastifyPath: string;
  /**
   * The names fastifyPath gives the path parameters, for a path with a parameter whose own
   * name the router would misread: a route gives req.params the names back before validation
   */
  pathParamAliases?: Array<{ name: string; alias: string }>;
  /** URL for a client, to be placed in a template literal: each parameter encoded from `params` */
  clientUrlPattern: string;
  method: string;
  /** HTTP method in uppercase */
  httpMethod: string;
  operationId: string;
  service: string;
  serviceKey: string;
  serviceMethod: string;
  summary?: string;
  tags: string[];
  isPublished: boolean;
  /** Extensions applied to this route */
  extensions: RouteExtension[];
  /** Query parameters; `explode` tells whether a list is sent as one entry per item */
  queryParams: Array<ParameterContext & { explode: boolean }>;
  /** Path parameters */
  pathParams: ParameterContext[];
  /** Cookie parameters */
  cookieParams: ParameterContext[];
  /**
   * The validation schema of the path, query, header and cookie parameters,
   * for each location the operation has parameters in. A header schema names
   * headers in lower case and is not registered: a route gives it inline.
   */
  parameterSchemas: { path?: string; query?: string; header?: string; cookie?: string };
  /** A JSON request body: its schema, which is also its type, and the schema it is validated by (its own when the range of an integer is added) */
  requestBody?: {
    schemaName: string;
    validatorName: string;
    required: boolean;
  };
  /**
   * A form request body (`multipart/form-data`): the schema it is validated
   * with, the type the service receives it as, and its file properties
   * (`many` for a list of files). A route reads the parts with readForm; a
   * client sends each property as a part, a file's bytes as a file.
   */
  form?: {
    schemaName: string;
    type: string;
    required: boolean;
    files: Array<{ name: string; many: boolean }>;
  };
  /** Every declared response, by status code */
  responses: ResponseContext[];
  /**
   * The schemas a route serializes its responses with: the success response's
   * body under successStatus, and every other declared response's body under
   * its status code — a range in the form Fastify reads it (`4xx`), or
   * `default`. Only bodies generated code carries have one.
   */
  responseSchemas: Array<{ status: string; schemaName: string }>;
  /** Type name base for this route (e.g., 'User_getUsers') */
  typeNameBase: string;
  /** The status code a successful call is answered with (200 for a `2XX` or `default` response) */
  successStatus: number;
  /** The success response's JSON body type, or 'void' when it has none — or streams (see stream) */
  responseType: string;
  /**
   * For an operation whose success response streams: how it sends its events.
   * The service returns `AsyncIterable<eventType>`; each event is sent as a
   * frame of `format` (`sse`: `event: <name>` and `data: <json>`; `ndjson`:
   * one JSON value per line) under `mediaType`, its `discriminator` property
   * naming it.
   */
  stream?: { format: StreamFormat; mediaType: string; eventType: string; discriminator: string };
  /** Request body type (if exists) */
  requestType?: string;
  /** Params type (path + query combined, if exists) */
  paramsType?: string;
  /** Unified input type (e.g., User_getUsersInput) */
  inputType: string;
  /** The input a client calls the operation with: inputType, with its cookie parameters optional */
  clientInputType: string;
  /** URL for a client, to be placed in a template literal: each parameter encoded from `input` */
  clientUrlPatternInput: string;
  /** Parameters injected by extensions for this route */
  extensionParams: ExtensionParameterContext[];
}

interface RouteExtension {
  /** Marker the overlay target selected on; absent for `$.paths[*][*]` */
  marker?: string;
  value: string;
}

interface ExtensionParameterContext {
  extensionName: string;
  name: string;
  /** The property of the overlay adapter's request the parameter is read from */
  location: 'headers' | 'query' | 'params' | 'cookies';
  tsType: string;
  required: boolean;
}

/** The request property each OpenAPI parameter location (`in`) is read from. */
const REQUEST_LOCATIONS: Record<ParameterObject['in'], ExtensionParameterContext['location']> = {
  header: 'headers',
  query: 'query',
  path: 'params',
  cookie: 'cookies',
};

interface ParameterContext {
  name: string;
  required: boolean;
  schemaName?: string;
}

interface ResponseContext {
  /** The response's key under `responses`: a status code, a range or `default` */
  statusCode: string;
  /** The type of its body, when generated code carries the body */
  schemaName?: string;
}

interface ServiceContext {
  name: string;
  key: string;
  methods: string[];
}

// =============================================================================
// Template Processor
// =============================================================================

/** Outputs in a markup language, where a template's values are text to escape */
const MARKUP_OUTPUT = /\.(html?|xhtml|xml|svg)$/i;

/**
 * Load and compile a template. `{{value}}` writes the value as it is, except in
 * a markup `output` (.html, .xml, .svg), where it is escaped as HTML.
 */
export function loadTemplate(templatePath: string, output = '', prelude = ''): Handlebars.TemplateDelegate {
  if (!fs.existsSync(templatePath)) {
    throw new Error(`Template not found: ${templatePath}`);
  }
  
  const content = fs.readFileSync(templatePath, 'utf-8');
  return Handlebars.compile(prelude + content, { noEscape: !MARKUP_OUTPUT.test(output) });
}

/**
 * Build template context from spec and overlay result
 */
export function buildTemplateContext(
  spec: OpenAPISpec,
  moduleName: string,
  options: {
    servicesPath?: string;
    contractPackage?: string;
    extensionInfo?: Map<string, ExtensionInfo>;
    appliedOverlays?: string[];
    screen?: boolean;
  } = {}
): TemplateContext {
  const servicesPath = options.servicesPath || `fastify.services.${moduleName}`;
  const contractPackage = options.contractPackage || `@project/contract/${moduleName}`;
  const extensionInfo = options.extensionInfo 
    ? Array.from(options.extensionInfo.values())
    : [];
  const appliedOverlays = options.appliedOverlays || [];
  
  const { routes, services: groups } = extractRoutes(spec, extensionInfo);
  const services = groups.map(({ name, methods }) => ({ name, key: serviceKeyOf(name), methods }));
  const schemaNames = Object.keys(spec.components?.schemas || {});
  
  // Extract base URL from OpenAPI servers
  const baseUrl = extractBaseUrl(spec);
  
  // Extract service types for imports (e.g., 'UserServiceApi')
  const serviceTypes = services.map(s => `${s.name}ServiceApi`);
  
  // Extract schema types needed for imports
  const schemaTypes = extractSchemaTypes(routes);

  // Extract unique overlays with their parameters (deduplicated)
  const uniqueOverlays = extractUniqueOverlays(routes);
  for (const overlay of uniqueOverlays) {
    const params = extensionInfo.find(info => info.name === overlay.name)?.injectedParameters;
    if (params?.length) overlay.schema = overlaySchema(params, spec);
  }

  // Extract screen contexts when screen mode is enabled
  const screens = options.screen ? projectScreen(spec, moduleName).screens : [];

  return {
    moduleName,
    spec,
    title: spec.info.title,
    version: spec.info.version,
    baseUrl,
    extensionInfo,
    appliedOverlays,
    servicesPath,
    contractPackage,
    routes,
    services,
    serviceTypes,
    schemaTypes,
    schemaNames,
    uniqueOverlays,
    hasEmptyOverlayInput: routes.some(r => r.extensions.length && !r.extensionParams.length),
    hasOverlayInput: routes.some(r => r.extensionParams.length),
    fastifyReadsCookies: routes.some(r => r.cookieParams.length || r.extensionParams.length),
    fastifyValidatesInRoute: routes.some(r => r.extensionParams.length || r.parameterSchemas.cookie || r.form || r.requestBody?.required === false),
    readsCookies: routes.some(r => r.cookieParams.length > 0 || r.extensions.length > 0),
    streams: routes.some(r => r.stream),
    forms: routes.some(r => r.form),
    hasQueryParams: routes.some(r => r.queryParams.length > 0),
    validatesInRoute: extensionInfo.length > 0 || routes.some(r => r.parameterSchemas.cookie || r.form || r.requestBody?.required === false),
    screens,
  };
}

/**
 * Extract unique overlays from routes (deduplicated by overlay name)
 */
function extractUniqueOverlays(routes: RouteContext[]): UniqueOverlayContext[] {
  const overlayMap = new Map<string, ExtensionParameterContext[]>();

  for (const route of routes) {
    for (const ext of route.extensions) {
      if (!overlayMap.has(ext.value)) {
        // Find params for this overlay
        const params = route.extensionParams.filter(p => p.extensionName === ext.value);
        overlayMap.set(ext.value, params);
      }
    }
  }

  return Array.from(overlayMap.entries()).map(([name, params]) => ({ name, params }));
}

/**
 * Extract base URL from OpenAPI servers field
 * Returns path portion only (e.g., '/api' from 'http://localhost:3000/api')
 */
function extractBaseUrl(spec: OpenAPISpec): string {
  const servers = spec.servers;
  if (!servers || servers.length === 0) {
    return '';
  }
  
  const serverUrl = servers[0].url;
  try {
    // Try to parse as full URL
    const url = new URL(serverUrl);
    // Return pathname, removing trailing slash
    return url.pathname.replace(/\/$/, '');
  } catch {
    // If not a valid URL, assume it's already a path
    return serverUrl.replace(/\/$/, '');
  }
}

/**
 * Extract all schema types needed for client imports
 */
function extractSchemaTypes(routes: RouteContext[]): string[] {
  const types = new Set<string>();
  types.add('ProblemDetails'); // Always needed for error handling
  
  for (const route of routes) {
    if (route.requestBody?.schemaName) {
      types.add(route.requestBody.schemaName);
    }
    for (const resp of route.responses) {
      if (resp.schemaName) {
        types.add(resp.schemaName);
      }
    }
    // Add params type (path + query parameters) for templates that need it
    if (route.paramsType) {
      types.add(route.paramsType);
    }
    // Add unified input type (for service-aligned templates), and the client's
    types.add(route.inputType);
    types.add(route.clientInputType);
    if (route.stream) types.add(route.stream.eventType);
  }
  
  return Array.from(types).sort();
}

/**
 * Process template with context
 */
export function processTemplate(
  template: Handlebars.TemplateDelegate,
  context: TemplateContext
): string {
  return template(context);
}

/**
 * Render a configured template. The only path from a configured template to
 * generated content: a template that cannot be found, parsed or rendered is an
 * error, never a silent substitution.
 *
 * `label` names what is being generated, for the error message. `output` is the file
 * the content is for: what decides how values are written (see loadTemplate).
 */
export function renderTemplate(
  templatePath: string,
  context: TemplateContext | Record<string, unknown>,
  label: string,
  output?: string,
  reserved?: readonly string[],
  extraHelpers?: Record<string, Handlebars.HelperDelegate>,
  prelude?: string,
): string {
  let template: Handlebars.TemplateDelegate;
  try {
    template = loadTemplate(path.resolve(templatePath), output, prelude);
  } catch (error) {
    throw new Error(
      `Cannot load template '${templatePath}' for ${label}: ` +
      (error instanceof Error ? error.message : String(error))
    );
  }

  try {
    return reserved ? template(context, { helpers: { ...presetHelpers(reserved), ...extraHelpers, fastifyPath: toFastifyPath } }) : template(context);
  } catch (error) {
    throw new Error(
      `Cannot render template '${templatePath}' for ${label}: ` +
      (error instanceof Error ? error.message : String(error))
    );
  }
}

// =============================================================================
// Route Extraction
// =============================================================================

/** The parts of an OpenAPI path in order: literal text at even places, parameter names at odd ones */
function pathParts(apiPath: string): string[] {
  return apiPath.split(/\{([^}]+)\}/);
}

/**
 * A path in the syntax of Fastify's router (find-my-way).
 *
 * A `:` of the path itself is doubled. A parameter that is a whole segment is
 * `:name`; one beside other text takes a pattern, which also tells the router
 * where the name ends, and matches as the Lambda handler does: as much as it
 * can. A name holding a character of the router's syntax cannot be written, so
 * the parameters of such a path are named by their place.
 */
function toFastifyPath(apiPath: string): { path: string; aliases?: Array<{ name: string; alias: string }> } {
  const parts = pathParts(apiPath);
  const names = parts.filter((_, index) => index % 2 === 1);
  const aliases = names.some(name => /[-.:()?*]/.test(name))
    ? names.map((name, index) => ({ name, alias: `p${index}` }))
    : undefined;

  const path = parts.map((part, index) => {
    if (index % 2 === 0) return part.replace(/:/g, '::');
    const name = aliases?.[(index - 1) / 2].alias ?? part;
    const wholeSegment = parts[index - 1].endsWith('/') && /^(\/|$)/.test(parts[index + 1]);
    return wholeSegment ? `:${name}` : `:${name}(.+)`;
  }).join('');
  return { path, aliases };
}

/** The path of a request, as the text of a template literal: each parameter one encoded segment, read from `object` */
// @implements FR-120
function toUrlPattern(apiPath: string, object: string): string {
  return apiPath.split('/').map(segment => {
    const parts = pathParts(segment);
    const pattern = parts.map((part, index) => index % 2 === 0
      ? part.replace(/[`\\]|\$\{/g, '\\$&')
      : `\${encodeURIComponent(String(${propertyAccess(object, part)}))}`
    ).join('');
    // 固定部分がドット以外の文字を含む区間は、値にかかわらず正規化されない。
    const fixed = parts.filter((_, i) => i % 2 === 0).join('');
    if (parts.length === 1 || !/^(?:\.|%2e){0,2}$/i.test(fixed)) return pattern;
    const label = literalType('Path parameter ' + parts.filter((_, i) => i % 2 === 1).join(', ') + ': ');
    return `\${((value = '') => { if (/^(?:\\.|%2e){1,2}$/i.test(value)) throw new Error(${label} + JSON.stringify(value) + ' would change the URL path'); return value; })(\`${pattern}\`)}`;
  }).join('/');
}

/** A property of an object, in TypeScript: `input.id`, or `input['user-id']` for a name that is no identifier */
function propertyAccess(object: string, name: string): string {
  return isTsIdentifier(name) ? `${object}.${name}` : `${object}[${literalType(name)}]`;
}

function extractRoutes(
  spec: OpenAPISpec,
  extensionInfo: ExtensionInfo[]
) {
  return collectApiRoutes<RouteContext>(spec, ({ path: apiPath, method, operation, service, serviceMethod, resolved }) => {
    const operationId = operation.operationId || resolved.defaultId;
    const typeNames = operationTypeNames(operation, resolved);
    const typeNameBase = typeNames.base;
    const { path: fastifyPath, aliases: pathParamAliases } = toFastifyPath(apiPath);
    const serviceKey = serviceKeyOf(service);

    // Extract extensions and their parameters
    const extensions: RouteExtension[] = [];
    const extensionParams: ExtensionParameterContext[] = [];

    const opKey = operationKey(apiPath, method);

    for (const info of extensionInfo) {
      // The overlay target already selected the operations this overlay covers.
      // Reading that back beats re-deriving it from the operation's marker,
      // which saw nothing whenever the overlay's name was not the marker's
      // value — and nothing at all for `$.paths[*][*]`, which has no marker.
      if (!info.appliesTo.has(opKey)) continue;

      extensions.push({
        marker: info.marker,
        value: info.name,
      });

      // Add parameters injected by this extension
      for (const param of info.injectedParameters) {
        // A parameter is read from where it is declared, or not at all:
        // reading it from anywhere else lets a client supply it there.
        if (!Object.hasOwn(REQUEST_LOCATIONS, param.in)) {
          throw new Error(
            `Overlay '${info.name}' injects parameter '${param.name}' in '${param.in}', ` +
            `which is not a request location (${Object.keys(REQUEST_LOCATIONS).join(', ')}).`
          );
        }
        extensionParams.push({
          extensionName: info.name,
          name: param.name,
          location: REQUEST_LOCATIONS[param.in],
          tsType: parameterToTsType(param),
          required: param.required || false,
        });
      }
    }

    // Extract parameters
    const queryParams = resolved.parameters
      .filter(p => p.in === 'query')
      .map(p => ({ name: p.name, required: p.required || false, explode: p.explode !== false }));
    const pathParams = resolved.parameters
      .filter(p => p.in === 'path')
      .map(p => ({ name: p.name, required: true }));
    const cookieParams = resolved.parameters
      .filter(p => p.in === 'cookie')
      .map(p => ({ name: p.name, required: p.required || false }));

    // Extract request body, under the names types.ts and validators.ts give it
    let requestBody: RouteContext['requestBody'];
    let form: RouteContext['form'];
    if (resolved.requestBody && resolved.body && typeNames.body) {
      const required = resolved.requestBody.required || false;
      if (resolved.body.kind === 'form') {
        form = {
          schemaName: typeNames.body,
          type: typeNames.form ?? typeNames.body,
          required,
          files: resolved.body.files.map(({ name, many }) => ({ name, many })),
        };
      } else {
        requestBody = { schemaName: typeNames.body, validatorName: rangedBody(spec, resolved, typeNames)?.name ?? typeNames.body, required };
      }
    }

    // Extract responses, each body under the name types.ts gives it
    const bodyTypes = new Map(typeNames.otherResponses.map(r => [r.statusCode, r.type]));
    if (typeNames.response) bodyTypes.set(resolved.success.statusCode, typeNames.response);
    const responses: ResponseContext[] = Object.keys(resolved.responses).map(statusCode => {
      const schemaName = bodyTypes.get(statusCode);
      return schemaName ? { statusCode, schemaName } : { statusCode };
    });
    const responseSchemas = responses.flatMap(({ statusCode, schemaName }) => schemaName
      ? [{
          status: statusCode === resolved.success.statusCode
            ? String(resolved.success.status)
            : statusCode.toLowerCase(),
          schemaName,
        }]
      : []);

    // Client URL pattern: /users/{id} -> /users/${encodeURIComponent(String(params.id))}
    const clientUrlPattern = toUrlPattern(apiPath, 'params');
    // The same, over the input object
    const clientUrlPatternInput = toUrlPattern(apiPath, 'input');

    // Calculate type names
    const responseType = typeNames.response ?? 'void';
    const requestType = requestBody?.schemaName;
    // Params type combines both path and query parameters
    const paramsType = typeNames.params;
    // Unified input type name (matches contract service API)
    const inputType = typeNames.input;

    return {
      path: apiPath,
      fastifyPath,
      pathParamAliases,
      clientUrlPattern,
      clientUrlPatternInput,
      method,
      httpMethod: method.toUpperCase(),
      operationId,
      service,
      serviceKey,
      serviceMethod,
      summary: operation.summary,
      tags: operation.tags || [],
      isPublished: operation['x-micro-contracts-published'] === true,
      extensions,
      extensionParams,
      queryParams,
      pathParams,
      cookieParams,
      parameterSchemas: typeNames.parameterSchemas,
      requestBody,
      form,
      responses,
      responseSchemas,
      typeNameBase,
      successStatus: resolved.success.status,
      stream: resolved.success.body?.kind === 'stream' && typeNames.event
        ? {
            format: resolved.success.body.format,
            mediaType: resolved.success.body.mediaType,
            eventType: typeNames.event,
            discriminator: resolved.success.body.discriminator,
          }
        : undefined,
      responseType,
      requestType,
      paramsType,
      inputType,
      clientInputType: typeNames.clientInput?.name ?? typeNames.input,
    };
  });
}

/**
 * Convert OpenAPI parameter to TypeScript type
 */
function parameterToTsType(param: ParameterObject): string {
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

// =============================================================================
// Register Handlebars Helpers
// =============================================================================

// Comparison helpers
Handlebars.registerHelper('eq', (a, b) => a === b);
Handlebars.registerHelper('ne', (a, b) => a !== b);
Handlebars.registerHelper('gt', (a, b) => a > b);
Handlebars.registerHelper('gte', (a, b) => a >= b);
Handlebars.registerHelper('lt', (a, b) => a < b);
Handlebars.registerHelper('lte', (a, b) => a <= b);
Handlebars.registerHelper('and', function(...args) {
  args.pop();  // Handlebars options object
  return args.every(Boolean);
});
Handlebars.registerHelper('or', function(...args) {
  args.pop();  // Handlebars options object
  return args.some(Boolean);
});

// Array/Object helpers
Handlebars.registerHelper('length', (arr) => arr?.length || 0);
Handlebars.registerHelper('first', (arr) => arr?.[0]);
Handlebars.registerHelper('last', (arr) => arr?.[arr?.length - 1]);
Handlebars.registerHelper('join', (arr, sep) => arr?.join(typeof sep === 'string' ? sep : ', ') || '');
Handlebars.registerHelper('includes', (arr, val) => arr?.includes(val));
Handlebars.registerHelper('keys', (obj) => Object.keys(obj || {}));
Handlebars.registerHelper('values', (obj) => Object.values(obj || {}));

// String helpers
// Text from the spec inside a generated comment: {{comment summary}}
// @implements FR-802
Handlebars.registerHelper('comment', (str) => (typeof str === 'string' ? commentText(str) : str));
// A value from the spec as a TypeScript literal, quotes included: fastify.get({{literal path}}, ...)
Handlebars.registerHelper('literal', (value) => literalType(value));
// A property in TypeScript, whatever its name: {{property "input" name}}
Handlebars.registerHelper('property', (object: string, name: string) => propertyAccess(object, name));
Handlebars.registerHelper('uppercase', (str) => str?.toUpperCase());
Handlebars.registerHelper('lowercase', (str) => str?.toLowerCase());
Handlebars.registerHelper('capitalize', (str) => str?.charAt(0).toUpperCase() + str?.slice(1));
function joinedName(value: string, upper: boolean): string {
  const name = (value ?? '').replace(/[._-]+([^._-]?)/g, (_, next: string) => next.toUpperCase());
  const first = name.charAt(0);
  return (upper ? first.toUpperCase() : first.toLowerCase()) + name.slice(1);
}
Handlebars.registerHelper('camelCase', (name: string) => joinedName(name, false));
Handlebars.registerHelper('pascalCase', (name: string) => joinedName(name, true));
Handlebars.registerHelper('kebabCase', (str) => {
  return str?.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
});
Handlebars.registerHelper('snakeCase', (str: string) => {
  return str?.replace(/([a-z])([A-Z])/g, '$1_$2').replace(/-/g, '_').toLowerCase();
});

// Overlay helper: the stem of the type names generated for an overlay
// (`{{overlayTypeName name}}OverlayInput`)
Handlebars.registerHelper('overlayTypeName', (name: string) => overlayTypeName(name));

// Ref helper: the component name of a reference; no reference, no name
Handlebars.registerHelper('refName', (ref: string) => {
  return typeof ref === 'string' && ref ? getRefName(ref) : '';
});

// JSON helper
Handlebars.registerHelper('json', (obj) => JSON.stringify(obj, null, 2));

// Screen event helpers
Handlebars.registerHelper('hasEvent', (ctx) =>
  !!(ctx?.screenEvent || ctx?.links?.some((l: ScreenLink) => l.event) ||
     ctx?.actions?.some((a: ScreenAction) => a.event) ||
     ctx?.interactions?.some((i: ScreenInteraction) => i.event))
);

Handlebars.registerHelper('eventParamsSignature', (params) => {
  if (!params) return '';
  return Object.entries(params)
    .map(([k, v]) => `${k}: ${v === 'integer' ? 'number' : v}`)
    .join(', ');
});

// Conditional block helpers
Handlebars.registerHelper('ifCond', function(this: unknown, v1, operator, v2, options) {
  switch (operator) {
    case '==': return v1 == v2 ? (options as Handlebars.HelperOptions).fn(this) : (options as Handlebars.HelperOptions).inverse(this);
    case '===': return v1 === v2 ? (options as Handlebars.HelperOptions).fn(this) : (options as Handlebars.HelperOptions).inverse(this);
    case '!=': return v1 != v2 ? (options as Handlebars.HelperOptions).fn(this) : (options as Handlebars.HelperOptions).inverse(this);
    case '!==': return v1 !== v2 ? (options as Handlebars.HelperOptions).fn(this) : (options as Handlebars.HelperOptions).inverse(this);
    case '<': return v1 < v2 ? (options as Handlebars.HelperOptions).fn(this) : (options as Handlebars.HelperOptions).inverse(this);
    case '<=': return v1 <= v2 ? (options as Handlebars.HelperOptions).fn(this) : (options as Handlebars.HelperOptions).inverse(this);
    case '>': return v1 > v2 ? (options as Handlebars.HelperOptions).fn(this) : (options as Handlebars.HelperOptions).inverse(this);
    case '>=': return v1 >= v2 ? (options as Handlebars.HelperOptions).fn(this) : (options as Handlebars.HelperOptions).inverse(this);
    default: return (options as Handlebars.HelperOptions).inverse(this);
  }
});
