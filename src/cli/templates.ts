/**
 * Starter Templates for micro-contracts init command
 *
 * These templates are created in spec/default/templates/ and can be customized.
 * examples/spec/default/templates/ holds exactly these files, as init writes
 * them: the example project is generated and type-checked with them.
 */

// @implements FR-108, FR-109, FR-114, FR-116, FR-117, FR-118, FR-119
const STARTER_FASTIFY_ROUTES_TEMPLATE = `/**
 * Auto-generated Fastify routes
 * Generated from: {{comment spec.info.title}} v{{comment spec.info.version}}
 * DO NOT EDIT MANUALLY
 */

import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { allSchemas } from '{{contractPackage}}/schemas/index.js';
import * as types from '{{contractPackage}}/schemas/types.js';
{{!-- A header schema is given inline: Fastify matches header names case-insensitively only in an inline schema --}}
import { {{#each routes}}{{#if parameterSchemas.header}}{{parameterSchemas.header}}, {{/if}}{{/each~}} } from '{{contractPackage}}/schemas/validators.js';
{{#if extensionInfo.length}}
import { runOverlays, type HttpRequest } from './overlayAdapter.generated.js';
{{/if}}
{{#if streams}}
import { Readable } from 'node:stream';
import { encodeStream } from '{{contractPackage}}/streams/index.js';
{{/if}}
{{#if forms}}
import type { Multipart } from '@fastify/multipart';
import { readForm, type FormPart } from '{{contractPackage}}/forms/index.js';
{{/if}}
{{#if fastifyReadsCookies}}
import { parseCookies } from '{{contractPackage}}/http/index.js';
{{/if}}
{{#if forms}}

/** An error answered with 413 */
function tooLarge(message: string): Error {
  return Object.assign(new Error(message), { statusCode: 413 });
}

/** A form's parts as readForm reads them: a field's value, a file's bytes in full */
async function* formParts(parts: AsyncIterable<Multipart>): AsyncGenerator<FormPart> {
  for await (const part of parts) {
    if (part.type === 'file') {
      const file = await part.toBuffer();
      {{!-- With throwFileSizeLimit off, @fastify/multipart cuts a file at its limit instead of refusing it --}}
      if (part.file.truncated) throw tooLarge(\`body/\${part.fieldname} exceeds the file size limit\`);
      yield { name: part.fieldname, file };
    } else {
      if (part.fieldnameTruncated || part.valueTruncated) throw tooLarge(\`body/\${part.fieldname} exceeds the field size limit\`);
      yield { name: part.fieldname, value: part.value };
    }
  }
}
{{/if}}
{{#if fastifyValidatesInRoute}}

/** Refuse a part of the request its schema does not admit, as Fastify refuses the parts it validates itself */
function validatePart(req: FastifyRequest, schema: object, data: unknown, part: 'body' | 'cookies' | 'overlay'): void {
  const check = req.compileValidationSchema(schema);
  if (check(data)) return;
  throw Object.assign(
    new Error((check.errors ?? []).map(e => \`\${part}\${e.instancePath} \${e.message}\`).join(', ')),
    { statusCode: 400, code: 'FST_ERR_VALIDATION', validation: check.errors, validationContext: part },
  );
}
{{/if}}
{{#if extensionInfo.length}}

{{#if hasEmptyOverlayInput}}
/** 引数のないフックは要求の値を読まない。フックに渡す入力は呼び出しごとに作る。 */
const emptyOverlayRequest: HttpRequest = {
  headers: {}, params: {}, query: {}, cookies: new Map(), body: undefined,
};
{{/if}}
{{#if hasOverlayInput}}
/** The request as the overlays read it */
function toHttpRequest(req: FastifyRequest, cookies: ReadonlyMap<string, string>): HttpRequest {
  return {
    headers: req.headers as Record<string, string | string[] | undefined>,
    params: req.params as Record<string, string>,
    query: req.query as Record<string, unknown>,
    cookies,
    body: undefined,
    validate: (schema, input) => validatePart(req, schema, input, 'overlay'),
  };
}

{{/if}}
/** Answer with an overlay's refusal */
function sendError(reply: FastifyReply, error: types.ProblemDetails): FastifyReply {
  return reply.status(error.status).send(error);
}
{{/if}}

export async function registerRoutes(fastify: FastifyInstance): Promise<void> {
{{#if forms}}
  if (!fastify.hasContentTypeParser('multipart/form-data')) {
    throw new Error('These routes read multipart/form-data bodies with @fastify/multipart: register it before them');
  }

{{/if}}
  // A component referenced from a shared file is a schema of every module that
  // references it: the first module registers it, and a module defining a
  // different schema under the same id is an error.
  for (const schema of allSchemas) {
    const registered = fastify.getSchema(schema.$id);
    if (registered === undefined) {
      fastify.addSchema(schema);
    } else if (JSON.stringify(registered) !== JSON.stringify(schema)) {
      throw new Error(\`Schema '\${schema.$id}' is already registered with a different definition\`);
    }
  }

  const { {{#each services}}{{key}}{{#unless @last}}, {{/unless}}{{/each}} } = {{servicesPath}};
{{#if extensionInfo.length}}
  const handlers = fastify.overlayHandlers;
{{/if}}

{{#each routes}}
  // {{uppercase method}} {{path}}{{#if isPublished}} [PUBLISHED]{{/if}}
{{#if parameterSchemas.cookie}}
  {{!-- Fastify parses no cookies: the route validates them, with the validator Fastify validates the rest with --}}
  const {{parameterSchemas.cookie}} = { $ref: '{{parameterSchemas.cookie}}#' };
{{/if}}
{{#if stream}}
  {{!-- Events are serialized as a JSON response is: by the schema of one event --}}
  const {{typeNameBase}}EventSchema = { $ref: '{{stream.eventType}}#' };
{{/if}}
{{#if requestBody}}
{{#unless requestBody.required}}
  {{!-- Fastify validates a missing body as null: the route validates a body the contract does not require, when there is one --}}
  const {{typeNameBase}}BodySchema = { $ref: '{{requestBody.validatorName}}#' };
{{/unless}}
{{/if}}
{{#if form}}
  {{!-- Fastify parses no form: the route reads it, and validates it with the validator Fastify validates the rest with --}}
  const {{typeNameBase}}FormSchema = { $ref: '{{form.schemaName}}#' };
{{/if}}
  fastify.{{method}}({{literal fastifyPath}}, {
{{#if (or pathParamAliases extensions.length)}}
    onRequest: async (req: FastifyRequest{{#if extensions.length}}, reply: FastifyReply{{/if}}) => {
{{#if pathParamAliases}}
    {{!-- The router cannot read these names in a path: they are given back before anything reads the parameters --}}
      const params = req.params as Record<string, string>;
      req.params = { {{#each pathParamAliases}}{{literal name}}: params.{{alias}}{{#unless @last}}, {{/unless}}{{/each}} };
{{/if}}
{{#if extensions.length}}
      const result = await runOverlays({{literal operationId}}, [{{#each extensions}}{{literal value}}{{#unless @last}}, {{/unless}}{{/each}}], handlers, {{#if extensionParams.length}}toHttpRequest(req, parseCookies(req.headers.cookie)){{else}}emptyOverlayRequest{{/if}});
      if (!result.success) return sendError(reply, result.error);
{{/if}}
    },
{{/if}}
    schema: {
{{#if parameterSchemas.path}}
      params: { $ref: '{{parameterSchemas.path}}#' },
{{/if}}
{{#if parameterSchemas.query}}
      querystring: { $ref: '{{parameterSchemas.query}}#' },
{{/if}}
{{#if parameterSchemas.header}}
      headers: {{parameterSchemas.header}},
{{/if}}
{{#if requestBody.required}}
      body: { $ref: '{{requestBody.validatorName}}#' },
{{/if}}
{{#if responseSchemas.length}}
      response: { {{#each responseSchemas}}'{{status}}': { $ref: '{{schemaName}}#' }{{#unless @last}}, {{/unless}}{{/each}} },
{{/if}}
    },
  }, async (req: FastifyRequest, reply: FastifyReply) => {
{{#if requestBody}}
{{#unless requestBody.required}}
    if (req.body !== undefined) validatePart(req, {{typeNameBase}}BodySchema, req.body, 'body');
{{/unless}}
{{/if}}
{{#if cookieParams.length}}
    const cookies = parseCookies(req.headers.cookie);
{{/if}}
{{#if parameterSchemas.cookie}}
    const cookieParams: Record<string, unknown> = {};
    for (const name of [{{#each cookieParams}}{{literal name}}, {{/each~}} ]) {
      const value = cookies.get(name);
      if (value !== undefined) cookieParams[name] = value;
    }
    validatePart(req, {{parameterSchemas.cookie}}, cookieParams, 'cookies');
{{/if}}
{{#if form}}
    const form = {{#unless form.required}}req.headers['content-type'] === undefined ? undefined : {{/unless}}await readForm(formParts(req.parts()), [{{#each form.files}}{ name: {{{json name}}}, many: {{many}} }, {{/each~}} ], body => validatePart(req, {{typeNameBase}}FormSchema, body, 'body'));
{{/if}}
    // Build input object (always required, even if empty)
    {{!-- Each parameter from where it is declared: a query key of another parameter's name would replace that parameter --}}
    const input: types.{{inputType}} = {
{{#if pathParams.length}}
      ...(req.params as types.{{typeNameBase}}Params),
{{/if}}
{{#if queryParams.length}}
      ...(Object.fromEntries([{{#each queryParams}}{{literal name}}, {{/each~}} ].flatMap(name => {
        const query = req.query as Record<string, unknown>;
        return Object.hasOwn(query, name) ? [[name, query[name]]] : [];
      })) as unknown as types.{{typeNameBase}}Params),
{{/if}}
{{#if cookieParams.length}}
      ...(cookieParams as unknown as types.{{typeNameBase}}Params),
{{/if}}
{{#if requestBody}}
      data: req.body as types.{{requestBody.schemaName}}{{#unless requestBody.required}} | undefined{{/unless}},
{{/if}}
{{#if form}}
      data: form as types.{{form.type}}{{#unless form.required}} | undefined{{/unless}},
{{/if}}
    };
{{!-- The success status is set once the service has returned: an error it throws keeps its own status. --}}
{{#if stream}}
{{!-- A stream's first event is awaited before anything is sent: a service that fails at once fails through the error handler --}}
    const events = {{serviceKey}}.{{serviceMethod}}(input)[Symbol.asyncIterator]();
    const first = await events.next();
    const serialize = reply.compileSerializationSchema({{typeNameBase}}EventSchema);
    reply.code({{successStatus}}).header('content-type', '{{stream.mediaType}}').header('cache-control', 'no-cache');
    return reply.send(Readable.from(encodeStream('{{stream.format}}', first, events, serialize, {{literal stream.discriminator}})));
{{else if (eq responseType "void")}}
    await {{serviceKey}}.{{serviceMethod}}(input);
    reply.code({{successStatus}});
    return;
{{else}}
    const output = await {{serviceKey}}.{{serviceMethod}}(input);
    reply.code({{successStatus}});
    return output;
{{/if}}
  });

{{/each}}
}
`;

const STARTER_FETCH_CLIENT_TEMPLATE = `/**
 * Auto-generated HTTP Client from OpenAPI specification
 * Generated from: {{comment title}} v{{comment version}}
 * 
 * DO NOT EDIT MANUALLY
 * 
 * Client API matches Service API signature (single input object).
 * Internally maps input to HTTP request (path params, query params, body).
 * Cookie parameters are optional: the browser sends cookies, the client does not.
 */

import type {
{{#each serviceTypes}}
  {{this}},
{{/each}}
} from '{{contractPackage}}/services';
import type {
{{#each schemaTypes}}
  {{this}},
{{/each}}
} from '{{contractPackage}}/schemas';
import { ApiError } from '{{contractPackage}}/errors';
{{#if streams}}
import { decodeStream } from '{{contractPackage}}/streams';
{{/if}}

// BASE_URL derived from OpenAPI servers[0].url: {{baseUrl}}
// Can be overridden via environment variable (Vite: VITE_API_BASE_URL)
const BASE_URL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) || {{literal baseUrl}};

/**
 * Handle HTTP response with typed error handling
 */
async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const problem = await res.json() as ProblemDetails;
    throw new ApiError(
      res.status,
      problem,
      res.headers.get('x-request-id') ?? undefined
    );
  }
  // Handle 204 No Content and empty responses
  if (res.status === 204 || res.headers.get('content-length') === '0') {
    return undefined as T;
  }
  return res.json();
}
{{#if hasQueryParams}}

/** Add a query parameter: a list as one entry per item, and nothing for one that is not given */
function addQuery(searchParams: URLSearchParams, name: string, value: unknown): void {
  for (const item of Array.isArray(value) ? value : [value]) {
    if (item !== undefined) searchParams.append(name, String(item));
  }
}
{{/if}}
{{#if streams}}

/** The text of a response body in order; reading stopped early cancels the body */
async function* bodyText(res: Response): AsyncGenerator<string> {
  if (!res.body) return;
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let done = false;
  try {
    while (!done) {
      const chunk = await reader.read();
      done = chunk.done;
      const text = decoder.decode(chunk.value, { stream: !done });
      if (text) yield text;
    }
  } finally {
    if (!done) await reader.cancel();
  }
}
{{/if}}
{{#if forms}}

/** A form as a multipart/form-data body: each property a part, a list one part per item, a file's bytes a file */
function formBody(data: object): FormData {
  const body = new FormData();
  const entries: Array<[string, unknown]> = Object.entries(data);
  for (const [name, value] of entries) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item === undefined) continue;
      if (item instanceof Uint8Array) body.append(name, new Blob([new Uint8Array(item)]), name);
      else body.append(name, String(item));
    }
  }
  return body;
}
{{/if}}

{{#each services}}
// ==========================================================================
// {{name}} API Client
// ==========================================================================
export const {{key}}Api = {
{{#each ../routes}}
{{#if (eq service ../name)}}
  /**
   * {{httpMethod}} {{comment path}}
   {{#if summary}}* {{comment summary}}{{/if}}
   {{#if isPublished}}* @published{{/if}}
   */
  async {{#if stream}}*{{/if}}{{serviceMethod}}(input: {{clientInputType}}): {{#if stream}}AsyncGenerator<{{stream.eventType}}>{{else}}Promise<{{responseType}}>{{/if}} {
{{#if queryParams.length}}
    const searchParams = new URLSearchParams();
{{#each queryParams}}
    addQuery(searchParams, {{literal name}}, {{property "input" name}}{{#unless explode}} && String({{property "input" name}}){{/unless}});
{{/each}}
{{/if}}
    const url = \`\${BASE_URL}{{clientUrlPatternInput}}\`{{#if queryParams.length}} + (searchParams.toString() ? '?' + searchParams : ''){{/if}};
{{#if (eq httpMethod "GET")}}
    const res = await fetch(url);
{{else if form}}
    const res = await fetch(url, { method: '{{httpMethod}}', body: {{#unless form.required}}input.data && {{/unless}}formBody(input.data) });
{{else if requestType}}
    const res = await fetch(url, {
      method: '{{httpMethod}}',
{{#if requestBody.required}}
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input.data),
{{else}}
      ...(input.data !== undefined && {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input.data),
      }),
{{/if}}
    });
{{else}}
    const res = await fetch(url, { method: '{{httpMethod}}' });
{{/if}}
{{#if stream}}
    if (!res.ok) await handleResponse<void>(res);
    yield* decodeStream<{{stream.eventType}}>('{{stream.format}}', bodyText(res));
{{else if (eq responseType "void")}}
    await handleResponse<void>(res);
{{else}}
    return handleResponse<{{responseType}}>(res);
{{/if}}
  },

{{/if}}
{{/each}}
} satisfies {{name}}ServiceApi;

{{/each}}
`;

const STARTER_SERVICE_STUBS_TEMPLATE = `{{!-- Service implementation stubs: a class per service, implementing its generated interface --}}
// Auto-generated service stubs - Edit to implement business logic
import type { {{#each services}}{{name}}ServiceApi{{#unless @last}}, {{/unless}}{{/each}} } from '{{contractPackage}}/services/index.js';
import type * as types from '{{contractPackage}}/schemas/types.js';

{{#each services}}
/**
 * {{name}} Service Implementation
 *
 * Implement the methods below with your business logic.
 * Methods receive HTTP-agnostic input objects.
 */
export class {{name}}Service implements {{name}}ServiceApi {
{{#each ../routes}}
{{#if (eq service ../name)}}
  /**
   * {{httpMethod}} {{comment path}}{{#if summary}}: {{comment summary}}{{/if}}
   */
  async {{#if stream}}*{{/if}}{{serviceMethod}}(input: types.{{inputType}}): {{#if stream}}AsyncGenerator<types.{{stream.eventType}}>{{else}}Promise<{{#if (eq responseType "void")}}void{{else}}types.{{responseType}}{{/if}}>{{/if}} {
    // TODO: Implement {{serviceMethod}}
    throw new Error('Not implemented: {{service}}.{{serviceMethod}}');
  }

{{/if}}
{{/each}}
}

{{/each}}
`;

// @implements FR-110, FR-111
const STARTER_OVERLAY_ADAPTER_TEMPLATE = `/**
 * Auto-generated Overlay Adapter
 * Generated from: {{comment spec.info.title}} v{{comment spec.info.version}}
 * DO NOT EDIT MANUALLY
 */

import type { OverlayResult, OverlayRegistry } from '{{contractPackage}}/overlays/index.js';
import type { ProblemDetails } from '{{contractPackage}}/schemas/types.js';
import { toProblemDetails } from '{{contractPackage}}/errors/index.js';

// ==========================================================================
// Types
// ==========================================================================

/** HTTP request abstraction: what a route hands the overlays */
export interface HttpRequest {
  headers: Record<string, string | string[] | undefined>;
  params: Record<string, string>;
  query: Record<string, unknown>;
  /** The cookies the request carries, by name */
  cookies: ReadonlyMap<string, string>;
  /** overlay 実行時は本文を解析していない。 */
  body: unknown;
  validate?(schema: object, input: Record<string, unknown>): void;
}

/** Parameter extractor function */
type ParamExtractor = (req: HttpRequest) => Record<string, unknown>;

// ==========================================================================
// Parameter Extractors (one per overlay, shared across endpoints)
// ==========================================================================

const getHeader = (req: HttpRequest, name: string): string | undefined =>
  req.headers[name.toLowerCase()] as string | undefined;

const getQuery = (req: HttpRequest, name: string): unknown => req.query[name];

const getParam = (req: HttpRequest, name: string): string | undefined => req.params[name];

const getCookie = (req: HttpRequest, name: string): string | undefined => req.cookies.get(name);

/** Overlay parameter extractors - each overlay defined once */
const extractors: Record<string, ParamExtractor> = {
{{#each uniqueOverlays}}
  {{literal name}}: (req) => ({
{{#each params}}
    {{literal name}}: {{#if (eq location "headers")}}getHeader(req, {{literal name}}){{else if (eq location "query")}}getQuery(req, {{literal name}}){{else if (eq location "params")}}getParam(req, {{literal name}}){{else if (eq location "cookies")}}getCookie(req, {{literal name}}){{/if}},
{{/each}}
  }),
{{/each}}
};

const inputSchemas: Record<string, object> = {
{{#each uniqueOverlays}}
{{#if schema}}
  {{literal name}}: {{{json schema}}},
{{/if}}
{{/each}}
};

/** The parameters each overlay requires: a request without one is refused before the overlay runs */
const requiredParams: Record<string, string[]> = {
{{#each uniqueOverlays}}
  {{literal name}}: [{{#each params}}{{#if required}}{{literal name}}, {{/if}}{{/each~}} ],
{{/each}}
};

// ==========================================================================
// Overlay Execution
// ==========================================================================

/**
 * Execute the overlays of an operation, by name in the order they apply
 */
export async function runOverlays(
  operationId: string,
  overlayNames: string[],
  handlers: OverlayRegistry,
  req: HttpRequest
): Promise<{ success: true; context: Record<string, unknown> } | { success: false; error: ProblemDetails }> {
  const context: Record<string, unknown> = {};

  for (const name of overlayNames) {
    const extract = extractors[name];
    const handler = handlers[name as keyof OverlayRegistry];
    
    // SECURITY: Never skip a required overlay - fail fast if not registered
    if (!handler) {
      throw new Error(
        \`[SECURITY] Overlay handler "\${name}" is required for operation "\${operationId}" but not registered. \` +
        \`Register it in the overlay registry the routes are given: { \${name}: ... }\`
      );
    }
    if (!extract) {
      throw new Error(
        \`[SECURITY] Overlay extractor "\${name}" is missing. This indicates a code generation issue.\`
      );
    }

    // The extractor builds the input the handler is declared with, from the
    // same parameters; looked up by name, TypeScript cannot pair the two.
    const input = extract(req);
    const schema = inputSchemas[name];
    if (schema && req.validate) req.validate(schema, input);
    const missing = !req.validate && requiredParams[name]?.length
      ? requiredParams[name].filter(param => input[param] === undefined)
      : undefined;
    if (missing?.length) {
      return {
        success: false,
        error: toProblemDetails({
          status: 400,
          message: \`Missing required parameter: \${missing.join(', ')}\`,
          code: 'MISSING_PARAMETER',
        }),
      };
    }
    const result = await (handler as unknown as (input: Record<string, unknown>) => Promise<OverlayResult<unknown>>)(input);

    if (!result.success) {
      return { success: false, error: toProblemDetails(result.error ?? { status: 500, message: 'Error' }) };
    }

    if (result.context) {
      Object.assign(context, result.context);
    }
  }

  return { success: true, context };
}
`;

const STARTER_OVERLAY_STUBS_TEMPLATE = `{{!-- Overlay handler stubs: a handler per overlay, in the OverlayRegistry --}}
// Auto-generated overlay handler stubs - Edit to implement overlay logic
import type {
  OverlayResult,
{{#each extensionInfo}}
  {{overlayTypeName name}}OverlayInput,
{{/each}}
  OverlayRegistry,
} from '{{contractPackage}}/overlays/index.js';

/**
 * Registry of all overlay handlers
 * Register this with your server framework
 */
export const overlayHandlers: OverlayRegistry = {
{{#each extensionInfo}}
  /**
   * {{comment name}} overlay handler
   *
   * Runs before every operation the overlay applies to. Return
   * { success: false, error: { status, message, code } } to refuse the request.
{{#if injectedParameters.length}}
   *
   * Input parameters:
{{#each injectedParameters}}
   * - {{name}} (in: {{this.in}}){{#if required}} required{{/if}}
{{/each}}
{{/if}}
   */
  {{literal name}}: async (input: {{overlayTypeName name}}OverlayInput): Promise<OverlayResult> => {
    // TODO: Implement {{name}}
    throw new Error('Not implemented: ' + {{literal name}});
  },

{{/each}}
};
`;

// =============================================================================
// AWS Lambda Templates
// =============================================================================

// @implements FR-109, FR-121, FR-122
const STARTER_LAMBDA_ROUTES_TEMPLATE = `/**
 * Auto-generated AWS Lambda handler
 * Generated from: {{comment spec.info.title}} v{{comment spec.info.version}}
 * DO NOT EDIT MANUALLY
 *
 * Answers the events of an API Gateway HTTP API (payload format 2.0) and of a
 * Lambda function URL: routes each to its operation, validates the request
 * against the contract's schemas, runs the operation's overlays and calls its
 * service — as the Fastify routes do, without Fastify.
 */

import { Ajv, type ValidateFunction } from 'ajv';
import ajvFormats from 'ajv-formats';
import fastJson from 'fast-json-stringify';
import { allSchemas } from '{{contractPackage}}/schemas/index.js';
import type * as types from '{{contractPackage}}/schemas/types.js';
{{!-- A header schema is not registered: it names headers in lower case, as the event carries them --}}
import { {{#each routes}}{{#if parameterSchemas.header}}{{parameterSchemas.header}}, {{/if}}{{/each~}} } from '{{contractPackage}}/schemas/validators.js';
import type { ServiceRegistry } from '{{contractPackage}}/services/index.js';
import { toProblemDetails } from '{{contractPackage}}/errors/index.js';
import { parseCookies } from '{{contractPackage}}/http/index.js';
{{#if extensionInfo.length}}
import type { OverlayRegistry } from '{{contractPackage}}/overlays/index.js';
import { runOverlays } from './overlayAdapter.generated.js';
{{/if}}
{{#if streams}}
import { Readable, type Writable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { encodeStream } from '{{contractPackage}}/streams/index.js';
{{/if}}
{{#if forms}}
import { readForm, type FormPart } from '{{contractPackage}}/forms/index.js';
{{/if}}

// ==========================================================================
// Events
// ==========================================================================

/** What the handler reads of an API Gateway HTTP API event (payload format 2.0) or a function URL event */
export interface HttpApiEvent {
  rawPath: string;
  rawQueryString: string;
  headers?: Record<string, string | undefined>;
  cookies?: string[];
  body?: string;
  isBase64Encoded: boolean;
  requestContext: { http: { method: string } };
}

/** The response the handler answers an event with */
export interface HttpApiResult {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

export interface HandlerOptions {
  /** The services answering the operations */
  services: ServiceRegistry;
{{#if extensionInfo.length}}
  /** The overlay handlers run before the services */
  overlays: OverlayRegistry;
{{/if}}
  /** What the event's path carries before the spec's paths, such as an API Gateway stage (\`/prod\`) */
  basePath?: string;
}

// ==========================================================================
// Requests and responses
// ==========================================================================

/** A request as its route reads it: the event's parts, parsed */
interface RouteRequest {
  params: Record<string, string>;
  query: Record<string, unknown>;
  headers: Record<string, string>;
  cookies: ReadonlyMap<string, string>;
  /** The route's cookie parameters, by name */
  cookieParams: Record<string, string>;
  body: unknown;
{{#if forms}}
  /** The parts of a form body (multipart/form-data) */
  parts(): Promise<FormPart[]>;
{{/if}}
}

/** A response: its body whole, or (a stream operation's) as the service yields it */
interface Answer {
  statusCode: number;
  headers: Record<string, string>;
  body: string{{#if streams}} | AsyncIterable<string>{{/if}};
}

type Serialize = (value: unknown) => string;

/** How a route answers */
interface Reply {
  /** Answer with a status, and a body serialized by the schema declared for the status */
  send(statusCode: number, output?: unknown): Answer;
{{#if streams}}
  /** Answer with a status, and frames as they come */
  stream(statusCode: number, mediaType: string, frames: AsyncIterable<string>): Answer;
{{/if}}
}

interface RouteDefinition {
  method: string;
  /** The path as the spec writes it, \`{name}\` for a parameter */
  path: string;
  /** The validators of the parts of the request, named as Fastify names them */
  params?: ValidateFunction;
  body?: ValidateFunction;
  /** Whether a request may leave the body out */
  optionalBody?: boolean;
  querystring?: ValidateFunction;
  headers?: ValidateFunction;
  cookies?: ValidateFunction;
  /** The names of the cookie parameters */
  cookieNames?: string[];
  /** The serializers of the declared responses, by status as Fastify reads it: \`200\`, \`4xx\`, \`default\` */
  response: Record<string, Serialize>;
{{#if extensionInfo.length}}
  onRequest?(request: RouteRequest, reply: Reply): Promise<Answer | undefined>;
{{/if}}
  handler(request: RouteRequest, reply: Reply): Promise<Answer>;
}

interface Route extends RouteDefinition {
  /** Matches the path, capturing the path parameters in order */
  pattern: RegExp;
  names: string[];
  /** Orders routes as Fastify matches them (see rankOf) */
  rank: string;
}

const JSON_CONTENT_TYPE = 'application/json; charset=utf-8';

/** An error answered with its status */
function httpError(statusCode: number, message: string): Error {
  return Object.assign(new Error(message), { statusCode });
}

/** The serializer of a status, looked up as Fastify looks it up: the status, its range (\`4xx\`), then \`default\` */
function serializerOf(response: Record<string, Serialize>, statusCode: number): Serialize {
  return response[statusCode] ?? response[\`\${String(statusCode)[0]}xx\`] ?? response.default ?? JSON.stringify;
}

function replyOf(response: Record<string, Serialize>): Reply {
  return {
    send: (statusCode, output): Answer => output === undefined
      ? { statusCode, headers: {}, body: '' }
      : { statusCode, headers: { 'content-type': JSON_CONTENT_TYPE }, body: serializerOf(response, statusCode)(output) },
{{#if streams}}
    stream: (statusCode, mediaType, frames) =>
      ({ statusCode, headers: { 'content-type': mediaType, 'cache-control': 'no-cache' }, body: frames }),
{{/if}}
  };
}

/**
 * A thrown error as the contract's error shape, with the status it carries
 * (\`status\` or \`statusCode\`, 400 to 599) as Fastify reads it, or 500.
 */
function problemOf(error: unknown): types.ProblemDetails {
  const { status, statusCode, message } = (typeof error === 'object' && error !== null ? error : {}) as Record<string, unknown>;
  const carried = [status, statusCode].find((code): code is number => typeof code === 'number' && code >= 400 && code <= 599);
  return toProblemDetails({
    status: carried ?? 500,
    message: typeof message === 'string' && message !== '' ? message : 'Internal Server Error',
  });
}

/** The headers an error carries to its response, as Fastify sends them */
function headersOf(error: unknown): Record<string, string> {
  const { headers } = (typeof error === 'object' && error !== null ? error : {}) as { headers?: Record<string, string> };
  return headers ?? {};
}

/** The place of a path segment among those a request may match: literal text, text before a parameter, text after one, a parameter alone */
function rankOf(segment: string): string {
  if (!segment.includes('{')) return '0';
  if (!segment.startsWith('{')) return '1';
  return /^\\{[^}]+\\}$/.test(segment) ? '3' : '2';
}

/** A route of the spec's path: a pattern capturing its parameters, and its rank among routes */
function routeOf(definition: RouteDefinition): Route {
  const names: string[] = [];
  const source = definition.path
    .split(/\\{([^}]+)\\}/)
    .map((part, index) => {
      if (index % 2 === 0) return part.replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&');
      names.push(part);
      return '([^/]+)';
    })
    .join('');
  const rank = definition.path.split('/').map(rankOf).join('');
  return { ...definition, pattern: new RegExp(\`^\${source}$\`), names, rank };
}

/** A path parameter, decoded as Fastify decodes it */
function decodeParam(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    throw httpError(400, \`'\${value}' is not a valid url component\`);
  }
}

/** The query of an event: a key given more than once is an array, as Fastify parses it */
function parseQuery(rawQueryString: string): Record<string, string | string[]> {
  const query = new Map<string, string | string[]>();
  for (const [key, value] of new URLSearchParams(rawQueryString)) {
    const given = query.get(key);
    query.set(key, given === undefined ? value : [given, value].flat());
  }
  return Object.fromEntries(query);
}

/** The JSON body of an event, none when it declares no content, parsed as Fastify parses it */
function parseBody(event: HttpApiEvent, contentType: string | undefined): unknown {
  if (!event.body && contentType === undefined) return undefined;
  if (contentType?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw httpError(415, 'Unsupported Media Type');
  }
  if (!event.body) throw httpError(400, "Body cannot be empty when content-type is set to 'application/json'");
  const text = event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf-8') : event.body;
  let forbidden = false;
  let body: unknown;
  try {
    body = JSON.parse(text, (key, value: unknown) => {
      // A property that would set an object's prototype is refused
      if (key === '__proto__' || (key === 'constructor' && typeof value === 'object' && value !== null && 'prototype' in value)) {
        forbidden = true;
      }
      return value;
    });
  } catch {
    throw httpError(400, "Body is not valid JSON but content-type is set to 'application/json'");
  }
  if (forbidden) throw httpError(400, 'Object contains forbidden prototype property');
  return body;
}
{{#if forms}}

/** The parts of an event's form body (multipart/form-data), parsed as the Fetch API parses one */
async function formParts(event: HttpApiEvent, contentType: string | undefined): Promise<FormPart[]> {
  if (contentType === undefined || contentType.split(';')[0].trim().toLowerCase() !== 'multipart/form-data') {
    throw httpError(415, 'Unsupported Media Type');
  }
  const body = Buffer.from(event.body ?? '', event.isBase64Encoded ? 'base64' : 'utf-8');
  let form: FormData;
  try {
    form = await new Response(body, { headers: { 'content-type': contentType } }).formData();
  } catch {
    throw httpError(400, 'Body is not valid multipart/form-data');
  }
  const parts: Array<Promise<FormPart>> = [];
  form.forEach((value, name) => {
    parts.push(typeof value === 'string'
      ? Promise.resolve({ name, value })
      : value.arrayBuffer().then(buffer => ({ name, file: new Uint8Array(buffer) })));
  });
  return Promise.all(parts);
}
{{/if}}

/** Validate a part of the request, coercing it to its schema in place: one that fails is answered with 400 */
function check(validate: ValidateFunction | undefined, data: unknown, part: string): void {
  if (validate && !validate(data ?? null)) {
    throw httpError(400, (validate.errors ?? []).map(error => \`\${part}\${error.instancePath} \${error.message}\`).join(', '));
  }
}

/** Answer an event a route matched: read and validate the request as Fastify does, then run the route */
async function answer(route: Route, values: string[], event: HttpApiEvent): Promise<Answer> {
  const headers = Object.fromEntries(
    Object.entries(event.headers ?? {}).flatMap(([name, value]) => (value === undefined ? [] : [[name.toLowerCase(), value]])),
  );
  const cookies = parseCookies(event.cookies);
  const request: RouteRequest = {
    params: Object.fromEntries(route.names.map((name, index) => [name, decodeParam(values[index])])),
    query: parseQuery(event.rawQueryString),
    headers,
    cookies,
    cookieParams: Object.fromEntries(
      (route.cookieNames ?? []).flatMap(name => {
        const value = cookies.get(name);
        return value === undefined ? [] : [[name, value]];
      }),
    ),
    body: undefined,
{{#if forms}}
    parts: () => formParts(event, headers['content-type']),
{{/if}}
  };
  const reply = replyOf(route.response);
{{#if extensionInfo.length}}
  if (route.onRequest) {
    const refusal = await route.onRequest(request, reply);
    if (refusal) return refusal;
  }
{{/if}}
  if (route.body) request.body = parseBody(event, headers['content-type']);
  check(route.params, request.params, 'params');
  if (request.body !== undefined || !route.optionalBody) check(route.body, request.body, 'body');
  check(route.querystring, request.query, 'querystring');
  check(route.headers, request.headers, 'headers');
  check(route.cookies, request.cookieParams, 'cookies');
  return route.handler(request, reply);
}

// ==========================================================================
// Routes
// ==========================================================================

/** Answer each event with its operation, and an error as the contract's error shape */
function createDispatcher(options: HandlerOptions): (event: HttpApiEvent) => Promise<Answer> {
  // Fastify's default validator options, except removeAdditional (see the README, Validators)
  const ajv = new Ajv({ coerceTypes: 'array', useDefaults: true, removeAdditional: false, addUsedSchema: false, allErrors: false });
  ajvFormats.default(ajv);
  for (const schema of allSchemas) ajv.addSchema(schema);
  // The generated schemas are readonly literals; the serializer's option type declares mutable
  // ones of a narrower shape, though it only reads them
  const schemas = Object.fromEntries(allSchemas.map(schema => [schema.$id, schema])) as unknown as Record<string, fastJson.Schema>;
  const serializers = new Map<string, Serialize>();
  /** The serializer of a registered schema, built once */
  const serializer = (name: string): Serialize => {
    let serialize = serializers.get(name);
    if (!serialize) {
      serialize = fastJson({ $ref: \`\${name}#\` }, { schema: schemas });
      serializers.set(name, serialize);
    }
    return serialize;
  };

  const { {{#each services}}{{key}}{{#unless @last}}, {{/unless}}{{/each}} } = options.services;
{{#if extensionInfo.length}}
  const { overlays } = options;
{{/if}}

{{#each routes}}
{{#if form}}
  const {{typeNameBase}}FormValidator = ajv.compile({ $ref: '{{form.schemaName}}#' });
{{/if}}
{{/each}}
  const routes: Route[] = [
{{#each routes}}
    // {{httpMethod}} {{path}}{{#if isPublished}} [PUBLISHED]{{/if}}
    routeOf({
      method: '{{httpMethod}}',
      path: {{literal path}},
{{#if parameterSchemas.path}}
      params: ajv.compile({ $ref: '{{parameterSchemas.path}}#' }),
{{/if}}
{{#if requestBody}}
      body: ajv.compile({ $ref: '{{requestBody.validatorName}}#' }),
{{#unless requestBody.required}}
      optionalBody: true,
{{/unless}}
{{/if}}
{{#if parameterSchemas.query}}
      querystring: ajv.compile({ $ref: '{{parameterSchemas.query}}#' }),
{{/if}}
{{#if parameterSchemas.header}}
      headers: ajv.compile({{parameterSchemas.header}}),
{{/if}}
{{#if parameterSchemas.cookie}}
      cookies: ajv.compile({ $ref: '{{parameterSchemas.cookie}}#' }),
      cookieNames: [{{#each cookieParams}}{{literal name}}, {{/each~}} ],
{{/if}}
      response: { {{#each responseSchemas}}'{{status}}': serializer('{{schemaName}}'), {{/each~}} },
{{#if extensions.length}}
      onRequest: async (request, reply) => {
        const result = await runOverlays({{literal operationId}}, [{{#each extensions}}{{literal value}}{{#unless @last}}, {{/unless}}{{/each}}], overlays, {
          ...request,
          validate: (schema, input) => check(ajv.compile(schema), input, 'overlay'),
        });
        return result.success ? undefined : reply.send(result.error.status, result.error);
      },
{{/if}}
      handler: async (request, reply) => {
{{#if form}}
        {{!-- The form is read once the overlays admit the request, as the Fastify route reads it --}}
        const form = {{#unless form.required}}request.headers['content-type'] === undefined ? undefined : {{/unless}}await readForm(await request.parts(), [{{#each form.files}}{ name: {{{json name}}}, many: {{many}} }, {{/each~}} ], body => check({{typeNameBase}}FormValidator, body, 'body'));
{{/if}}
        {{!-- Each parameter from where it is declared: a query key of another parameter's name would replace that parameter --}}
        const input: types.{{inputType}} = {
{{#if pathParams.length}}
          ...(request.params as unknown as types.{{typeNameBase}}Params),
{{/if}}
{{#if queryParams.length}}
          ...(Object.fromEntries([{{#each queryParams}}{{literal name}}, {{/each~}} ].flatMap(name =>
            Object.hasOwn(request.query, name) ? [[name, request.query[name]]] : [],
          )) as unknown as types.{{typeNameBase}}Params),
{{/if}}
{{#if cookieParams.length}}
          ...(request.cookieParams as unknown as types.{{typeNameBase}}Params),
{{/if}}
{{#if requestBody}}
          data: request.body as types.{{requestBody.schemaName}}{{#unless requestBody.required}} | undefined{{/unless}},
{{/if}}
{{#if form}}
          data: form as types.{{form.type}}{{#unless form.required}} | undefined{{/unless}},
{{/if}}
        };
{{#if stream}}
{{!-- A stream's first event is awaited before anything is answered: a service that fails at once is answered as an error --}}
        const events = {{serviceKey}}.{{serviceMethod}}(input)[Symbol.asyncIterator]();
        const first = await events.next();
        const frames = encodeStream('{{stream.format}}', first, events, serializer('{{stream.eventType}}'), {{literal stream.discriminator}});
        return reply.stream({{successStatus}}, '{{stream.mediaType}}', frames);
{{else if (eq responseType "void")}}
        await {{serviceKey}}.{{serviceMethod}}(input);
        return reply.send({{successStatus}});
{{else}}
        const output = await {{serviceKey}}.{{serviceMethod}}(input);
        return reply.send({{successStatus}}, output);
{{/if}}
      },
    }),
{{/each}}
  ].sort((a, b) => (a.rank < b.rank ? -1 : a.rank > b.rank ? 1 : 0));

  return async (event) => {
    let route: Route | undefined;
    try {
      const method = event.requestContext.http.method.toUpperCase();
      const base = options.basePath ?? '';
      const path = event.rawPath === base ? '/' : event.rawPath.startsWith(\`\${base}/\`) ? event.rawPath.slice(base.length) : undefined;
      const matches = path === undefined ? [] : routes.flatMap(candidate => {
        const match = candidate.pattern.exec(path);
        return match ? [{ route: candidate, values: match.slice(1) }] : [];
      });
      const match = matches.find(candidate => candidate.route.method === method);
      if (!match) {
        if (matches.length === 0) throw httpError(404, \`Route \${method}:\${event.rawPath} not found\`);
        throw Object.assign(httpError(405, \`Method \${method} is not allowed on \${event.rawPath}\`), {
          headers: { allow: [...new Set(matches.map(candidate => candidate.route.method))].join(', ') },
        });
      }
      route = match.route;
      return await answer(match.route, match.values, event);
    } catch (error) {
      const problem = problemOf(error);
      if (problem.status >= 500) console.error(error);
      const answered = replyOf(route?.response ?? {}).send(problem.status, problem);
      return { ...answered, headers: { ...answered.headers, ...headersOf(error) } };
    }
  };
}

// ==========================================================================
// Handlers
// ==========================================================================

/**
 * The Lambda handler, answering each event once its response is complete. A
 * stream operation's events are answered together when its stream ends; to
 * send each as the service yields it, use createStreamHandler.
 */
export function createHandler(options: HandlerOptions): (event: HttpApiEvent) => Promise<HttpApiResult> {
  const dispatch = createDispatcher(options);
  return async (event) => {
    const { statusCode, headers, body } = await dispatch(event);
{{#if streams}}
    if (typeof body !== 'string') {
      let text = '';
      for await (const frame of body) text += frame;
      return { statusCode, headers, body: text };
    }
{{/if}}
    return { statusCode, headers, body };
  };
}
{{#if streams}}

/** The response streaming of the Lambda Node.js runtime: a global there */
declare const awslambda: {
  streamifyResponse<H>(handler: H): H;
  HttpResponseStream: {
    from(responseStream: Writable, prelude: { statusCode: number; headers: Record<string, string> }): Writable;
  };
};

/** A Lambda handler answering through the response stream */
export type StreamHandler = (event: HttpApiEvent, responseStream: Writable) => Promise<void>;

/**
 * The Lambda handler for a function URL whose invoke mode is RESPONSE_STREAM:
 * a stream operation sends each event as its service yields it. When the
 * client goes away, the service's iterator is closed at its next yield: a
 * service waiting between events keeps running until it yields again. Other
 * operations are answered as createHandler answers them.
 */
export function createStreamHandler(options: HandlerOptions): StreamHandler {
  const dispatch = createDispatcher(options);
  return awslambda.streamifyResponse<StreamHandler>(async (event, responseStream) => {
    const { statusCode, headers, body } = await dispatch(event);
    await pipeline(Readable.from(body), awslambda.HttpResponseStream.from(responseStream, { statusCode, headers }));
  });
}
{{/if}}
`;

// =============================================================================
// Screen Spec Templates
// =============================================================================

const STARTER_SCREEN_NAVIGATION_TEMPLATE = `/**
 * Auto-generated screen navigation map from OpenAPI screen specification
 * Generated from: {{comment title}} v{{comment version}}
 * DO NOT EDIT MANUALLY
 */

const _OP_ROUTES = {
{{#each screens}}
  {{operationId}}: {{literal route}},
{{/each}}
} as const;

export const SCREENS = {
{{#each screens}}
  {{screenConst}}: { id: {{literal screenId}} as const, route: _OP_ROUTES.{{operationId}}, supportsBack: {{supportsBack}} } as const,
{{/each}}
} as const;

{{#each screens}}
{{#if links.length}}
export const {{screenConst}}_PAGE_LINKS = {
{{#each links}}
  {{name}}: _OP_ROUTES.{{targetOperationId}},
{{/each}}
} as const;

{{/if}}
{{/each}}
`;

const STARTER_SCREEN_EVENTS_TEMPLATE = `/**
 * Auto-generated analytics event hooks from OpenAPI screen specification
 * Generated from: {{comment title}} v{{comment version}}
 * DO NOT EDIT MANUALLY
 */

import { trackEvent } from '@/lib/analytics';

{{#each screens}}
{{#if events.length}}
export function use{{screenName}}Events() {
  return {
{{#each events}}
{{#if this.params}}
    {{this.method}}: ({{#each this.params}}{{@key}}: {{#if (eq this 'integer')}}number{{else}}{{this}}{{/if}}{{#unless @last}}, {{/unless}}{{/each}}) =>
      trackEvent({{literal this.name}}, {{literal this.type}}, { {{#each this.params}}{{@key}}{{#unless @last}}, {{/unless}}{{/each}} }),
{{else}}
    {{this.method}}: () =>
      trackEvent({{literal this.name}}, {{literal this.type}}, {}),
{{/if}}
{{/each}}
  };
}

{{/if}}
{{/each}}
`;

/**
 * Get all starter templates
 */
export function getStarterTemplates(): Record<string, string> {
  return {
    'fastify-routes.hbs': STARTER_FASTIFY_ROUTES_TEMPLATE,
    'fetch-client.hbs': STARTER_FETCH_CLIENT_TEMPLATE,
    'service-stubs.hbs': STARTER_SERVICE_STUBS_TEMPLATE,
    'overlay-adapter.hbs': STARTER_OVERLAY_ADAPTER_TEMPLATE,
    'overlay-stubs.hbs': STARTER_OVERLAY_STUBS_TEMPLATE,
  };
}

/**
 * Get the AWS Lambda starter templates (init --lambda)
 */
export function getLambdaStarterTemplates(): Record<string, string> {
  return {
    'lambda-routes.hbs': STARTER_LAMBDA_ROUTES_TEMPLATE,
  };
}

/**
 * Get screen spec starter templates
 */
export function getScreenStarterTemplates(): Record<string, string> {
  return {
    'screen-navigation.hbs': STARTER_SCREEN_NAVIGATION_TEMPLATE,
    'screen-events.hbs': STARTER_SCREEN_EVENTS_TEMPLATE,
  };
}
