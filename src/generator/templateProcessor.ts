/**
 * Template Processor
 * 
 * Builds the context of the templates a project configures (server routes, frontend clients, outputs) and renders
 * them.
 * Supports custom templates for server routes, frontend clients, etc.
 */

import type { OpenAPISpec, ResolvedOperation, ScreenEventDefinition, InlineEventDefinition, InteractionDefinitionRaw, StreamFormat } from '../types.js';
import type { ExtensionInfo } from './overlayProcessor.js';
import { isReference, getRefName, parseComponentRef } from '../types.js';
import { resolveOperations, type ResolvedOperations } from '../ssot/index.js';
import { parameterTsType } from '../ssot/naming.js';
import { operationOfKey } from './overlayProcessor.js';
import { templateOperations, type TemplateOverlay } from '../ssot/template.js';
import { renderTemplateFile } from '../ssot/write.js';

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
  /** Some route's success response streams (see RouteContext.stream) */
  streams: boolean;
  /** Some route's request body is a form (see RouteContext.form) */
  forms: boolean;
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
  /** Whether the screen requires authentication (has non-empty security) */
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
  params: ExtensionParameterContext[];
}

interface RouteContext {
  path: string;
  fastifyPath: string;
  /** URL pattern for client (with ${params.xxx} template syntax) */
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
  /** Query parameters */
  queryParams: ParameterContext[];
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
  /** A JSON request body: its schema, which is also its type */
  requestBody?: {
    schemaName: string;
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
  /** URL pattern for client using input object (with ${input.xxx} template syntax) */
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

/**
 * Build template context from spec and overlay result
 */
export async function buildTemplateContext(
  spec: OpenAPISpec,
  moduleName: string,
  options: {
    servicesPath?: string;
    contractPackage?: string;
    extensionInfo?: Map<string, ExtensionInfo>;
    appliedOverlays?: string[];
    screen?: boolean;
  } = {}
): Promise<TemplateContext> {
  const servicesPath = options.servicesPath || `fastify.services.${moduleName}`;
  const contractPackage = options.contractPackage || `@project/contract/${moduleName}`;
  const extensionInfo = options.extensionInfo 
    ? Array.from(options.extensionInfo.values())
    : [];
  const appliedOverlays = options.appliedOverlays || [];
  
  // What the templates read of the operations: the operation templateContext of micro.template (src/ssot/template.ts),
  // with the overlays laid over the document, each injected parameter with the TypeScript type of its value.
  const overlays: TemplateOverlay[] = extensionInfo.map((info) => ({
    name: info.name,
    ...(info.marker === undefined ? {} : { marker: info.marker }),
    appliesTo: [...info.appliesTo].map(operationOfKey),
    parameters: info.injectedParameters.map((param) => ({ name: param.name, in: param.in, tsType: parameterTsType(param), required: Boolean(param.required) })),
  }));
  const context = await templateOperations<Pick<TemplateContext, 'routes' | 'services' | 'serviceTypes' | 'schemaTypes' | 'schemaNames' | 'uniqueOverlays' | 'readsCookies' | 'streams' | 'forms' | 'baseUrl'>>(spec, overlays);

  // Extract screen contexts when screen mode is enabled
  const screens = options.screen ? await extractScreens(spec, resolveOperations(spec)) : [];

  return {
    moduleName,
    spec,
    title: spec.info.title,
    version: spec.info.version,
    baseUrl: context.baseUrl,
    extensionInfo,
    appliedOverlays,
    servicesPath,
    contractPackage,
    routes: context.routes,
    services: context.services,
    serviceTypes: context.serviceTypes,
    schemaTypes: context.schemaTypes,
    schemaNames: context.schemaNames,
    uniqueOverlays: context.uniqueOverlays,
    readsCookies: context.readsCookies,
    streams: context.streams,
    forms: context.forms,
    screens,
  };
}

/**
 * Render a configured template (renderers of src/ssot/write.ts: the Handlebars
 * Engine of ssot-contracts, its values escaped as HTML, with the helpers of
 * src/ssot/helpers.ts). The only path from a configured template to generated
 * content: a template that cannot be found, parsed or rendered is an error,
 * never a silent substitution.
 *
 * `label` names what is being generated, for the error message.
 */
export async function renderTemplate(
  templatePath: string,
  context: TemplateContext | Record<string, unknown>,
  label: string
): Promise<string> {
  const [content] = await renderTemplateFile(templatePath, [context], true, {
    missing: (file) => `Cannot load template '${templatePath}' for ${label}: Template not found: ${file}`,
    failed: (message) => `Cannot render template '${templatePath}' for ${label}: ${message}`,
  });
  return content!;
}




// =============================================================================
// Screen Extraction
// =============================================================================

/**
 * Build an operationId → route path lookup from spec paths
 */
function buildOperationRouteMap(spec: OpenAPISpec): Map<string, string> {
  const map = new Map<string, string>();
  for (const [apiPath, pathItem] of Object.entries(spec.paths)) {
    for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
      const operation = pathItem[method];
      if (operation?.operationId) {
        map.set(operation.operationId, apiPath);
      }
    }
  }
  return map;
}

/**
 * Extract {param} segments from a route path.
 */
function extractPathParams(route: string): string[] {
  const matches = route.matchAll(/\{(\w+)\}/g);
  return [...matches].map(m => m[1]);
}

/**
 * Resolve raw x-event (string | object | $ref) into InlineEventDefinition.
 */
function resolveInlineEvent(
  raw: string | Record<string, unknown> | undefined,
  eventDefs: Record<string, Record<string, unknown>>,
  defaultType: string,
): InlineEventDefinition | undefined {
  if (raw == null) return undefined;

  if (typeof raw === 'string') {
    return { name: raw, type: defaultType };
  }

  if (typeof raw === 'object' && '$ref' in raw && typeof raw.$ref === 'string') {
    const ref = raw.$ref;
    const parsed = parseComponentRef(ref);
    if (parsed?.section !== 'x-event-defs') {
      return { name: ref, type: defaultType };
    }
    const defName = parsed.name;
    const resolved = defName === undefined ? undefined : eventDefs[defName];
    if (defName === undefined || !resolved) {
      // Using the ref name as the event name would turn a typo into an event.
      throw new Error(
        `x-event references '${ref}' but components.x-event-defs has no ` +
        `${defName === undefined ? 'entry by that reference' : `'${defName}'`}. ` +
        `Defined: ${Object.keys(eventDefs).join(', ') || '(none)'}.`
      );
    }
    return {
      name: (resolved.name as string) ?? defName,
      type: (resolved.type as string) ?? defaultType,
      params: resolved.params as Record<string, string> | undefined,
    };
  }

  return {
    name: (raw.name as string) ?? '',
    type: (raw.type as string) ?? defaultType,
    params: raw.params as Record<string, string> | undefined,
  };
}

/**
 * Auto-derive params from path parameters when no explicit params are set.
 * Only applies to 'get' (screen path params) and 'link' (target route params).
 */
function deriveEventParams(
  event: InlineEventDefinition,
  placement: 'get' | 'link',
  context: { routePath: string; targetRoute?: string },
): InlineEventDefinition {
  if (event.params) return event;

  const route = placement === 'get' ? context.routePath : context.targetRoute;
  if (route) {
    const params = extractPathParams(route);
    if (params.length > 0) {
      event.params = Object.fromEntries(params.map(p => [p, 'string']));
    }
  }
  return event;
}

/**
 * Extract schema $ref name from a mutation operation's request body.
 */
function extractSchemaRef(resolved: ResolvedOperation): string {
  const schema = resolved.body?.schema;
  return schema && isReference(schema) ? getRefName(schema.$ref) : '';
}

/**
 * Extract screen contexts from OpenAPI spec.
 * Parses GET operations that have x-screen-id into ScreenContext objects.
 */
async function extractScreens(spec: OpenAPISpec, operations: ResolvedOperations): Promise<ScreenContext[]> {
  const screens: ScreenContext[] = [];
  const operationRouteMap = buildOperationRouteMap(spec);
  const components = (spec.components ?? {}) as Record<string, unknown>;
  const eventDefs = (components['x-event-defs'] ?? {}) as Record<string, Record<string, unknown>>;

  for (const [apiPath, pathItem] of Object.entries(spec.paths)) {
    const operation = pathItem.get;
    if (!operation) continue;

    const screenId = operation['x-screen-id'];
    if (!screenId) continue;

    const screenConst = operation['x-screen-const'] || '';
    const screenName = operation['x-screen-name'] || '';
    const operationId = operation.operationId || '';
    const supportsBack = operation['x-back-navigation'] === true;

    // Legacy x-events (backward compat)
    const legacyEvents = operation['x-events'] || [];

    // Inline x-event on GET (screen_view)
    let screenEvent = resolveInlineEvent(
      operation['x-event'] as string | Record<string, unknown> | undefined,
      eventDefs,
      'screen_view',
    );
    if (screenEvent) {
      deriveEventParams(screenEvent, 'get', { routePath: apiPath });
    }

    const requiresAuth = Array.isArray(operation.security)
      ? operation.security.length > 0 && operation.security.some(s => Object.keys(s).length > 0)
      : false;

    const resolvedGet = await operations.get(apiPath, 'get');
    const response200 = resolvedGet.responses['200'];

    // A declared 200 is always the success response (the lowest 2xx code)
    let viewModelSchema = operation['x-view-model'] || '';
    const getBody = resolvedGet.success.body;
    if (!viewModelSchema && resolvedGet.success.statusCode === '200' && getBody?.kind === 'json') {
      const schema = getBody.schema;
      if (schema && isReference(schema)) {
        viewModelSchema = getRefName(schema.$ref);
      }
    }

    // Navigation links from 200 response (with optional inline x-event)
    const links: ScreenLink[] = [];
    if (response200) {
      const responseLinks = response200.links;
      if (responseLinks) {
        for (const [linkName, linkObj] of Object.entries(responseLinks)) {
          if (linkObj.operationId) {
            const targetRoute = operationRouteMap.get(linkObj.operationId) || '';
            let linkEvent = resolveInlineEvent(
              linkObj['x-event'] as string | Record<string, unknown> | undefined,
              eventDefs,
              'user_action',
            );
            if (linkEvent) {
              deriveEventParams(linkEvent, 'link', { routePath: apiPath, targetRoute });
            }
            links.push({
              name: linkName,
              targetRoute,
              targetOperationId: linkObj.operationId,
              event: linkEvent,
            });
          }
        }
      }
    }

    // Mutation operations (post/put/patch/delete)
    const actions: ScreenAction[] = [];
    const mutationMethods = ['post', 'put', 'patch', 'delete'] as const;
    for (const method of mutationMethods) {
      const mutationOp = pathItem[method];
      if (!mutationOp) continue;
      const actionEvent = resolveInlineEvent(
        mutationOp['x-event'] as string | Record<string, unknown> | undefined,
        eventDefs,
        'user_action',
      );
      actions.push({
        method,
        operationId: mutationOp.operationId ?? '',
        summary: mutationOp.summary ?? '',
        schemaRef: extractSchemaRef(await operations.get(apiPath, method)),
        event: actionEvent,
      });
    }

    // x-interactions
    const rawInteractions = (operation['x-interactions'] ?? []) as InteractionDefinitionRaw[];
    const interactions: ScreenInteraction[] = rawInteractions.map(i => {
      const { name, description, 'x-event': rawEvent, ...extras } = i;
      return {
        name: name ?? '',
        description: description ?? '',
        event: resolveInlineEvent(
          rawEvent as string | Record<string, unknown> | undefined,
          eventDefs,
          'user_action',
        ),
        extras,
      };
    });

    screens.push({
      route: apiPath,
      screenConst,
      screenId,
      screenName,
      operationId,
      supportsBack,
      viewModelSchema,
      links,
      events: legacyEvents,
      screenEvent,
      actions,
      interactions,
      pathParams: extractPathParams(apiPath),
      requiresAuth,
    });
  }

  return screens;
}

