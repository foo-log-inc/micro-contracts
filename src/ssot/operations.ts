/**
 * The operations of an OpenAPI document as every generator and check reads them: the output of the operation
 * resolvedOperations of micro.openapi (contracts/micro-openapi.contract.yaml), which decides what each operation
 * takes and returns, given back here as the values of the document at the positions it names.
 */
import { generate } from 'ssot-contracts';
import { compiledBehaviors } from '../generated/behaviors/index.js';
import { operationsSource } from './source.js';
import type { HttpMethod, OpenAPISpec, ParameterObject, ReferenceObject, ResolvedOperation, SchemaObject, StreamFormat } from '../types.js';

/** A body as resolvedOperations gives it: what generated code carries it as, and its values by their positions. */
interface BodyOutput {
  /** `''` for no body */
  kind: '' | 'json' | 'form' | 'stream';
  mediaType: string;
  schema: string[] | null;
  object: string[] | null;
  files: { name: string; many: boolean }[];
  format: '' | StreamFormat;
  event: string[] | null;
  discriminator: string;
}

/** One operation as resolvedOperations gives it: each value by the JSON Pointer tokens of its position. */
interface OperationOutput {
  path: string;
  method: HttpMethod;
  /** Whether the operation has a value (one that is not false, 0, "" or null) */
  present: boolean;
  /** Why the operation cannot be read; `''` when it can */
  error: string;
  parameters: string[][];
  requestBody: string[] | null;
  responses: { statusCode: string; at: string[] }[];
  body: BodyOutput;
  success: { statusCode: string; status: number; body: BodyOutput };
  otherResponses: { statusCode: string; json: boolean; schema: string[] | null }[];
}

/**
 * The output of resolvedOperations: the operations of the document, and the parameters listed under
 * x-micro-contracts-parameters (resolveParameterLists), each a position or an error (the text before and after the
 * location it is read at).
 */
interface Output {
  operations: OperationOutput[];
  parameters: { at: string[]; pre: string; post: string }[];
}

/** The operations of an OpenAPI document, as resolveOperations gives them. */
export interface ResolvedOperations {
  /**
   * The operation `method` at `apiPath`: what it takes and returns. Rejects with why it cannot be read so, and for a
   * method the document does not declare at the path.
   */
  get(apiPath: string, method: HttpMethod): Promise<ResolvedOperation>;
}

/**
 * The outputs of resolvedOperations of the documents read last, by the JSON text of the document: the generators of a
 * run read the same document in turn. A document is keyed by its content, so a document changed in place is read
 * anew.
 */
const outputs = new Map<string, Promise<Output>>();
const KEPT_OUTPUTS = 8;

/** Keep `output` as the output for the document whose JSON text is `text`. */
function keep(text: string, output: Promise<Output>): Promise<Output> {
  output.catch(() => outputs.delete(text));
  outputs.set(text, output);
  if (outputs.size > KEPT_OUTPUTS) outputs.delete(outputs.keys().next().value!);
  return output;
}

/** The output of resolvedOperations for the document whose JSON text is `text`. */
function outputOf(text: string): Promise<Output> {
  return (
    outputs.get(text) ??
    keep(
      text,
      generate(operationsSource(JSON.parse(text)), { content: true }, { behaviors: compiledBehaviors }).then(
        (report) => (JSON.parse(report.files[0]!.content!) as Output[])[0]!,
      ),
    )
  );
}

/** The value of `document` at the position `tokens`; undefined where it has none. */
function valueAt(document: unknown, tokens: string[]): unknown {
  let value = document;
  for (const token of tokens) {
    if (value === null || typeof value !== 'object' || !Object.hasOwn(value, token)) return undefined;
    value = (value as Record<string, unknown>)[token];
  }
  return value;
}

/** The body `body` with its values read from `spec`; undefined for none. */
function bodyOf(spec: OpenAPISpec, body: BodyOutput): ResolvedOperation['success']['body'] {
  switch (body.kind) {
    case '':
      return undefined;
    case 'json':
      return { kind: 'json', mediaType: body.mediaType, schema: body.schema === null ? {} : (valueAt(spec, body.schema) as SchemaObject | ReferenceObject) };
    case 'form':
      return {
        kind: 'form',
        mediaType: body.mediaType,
        schema: valueAt(spec, body.schema!) as SchemaObject | ReferenceObject,
        object: valueAt(spec, body.object!) as SchemaObject,
        files: body.files,
      };
    case 'stream':
      return {
        kind: 'stream',
        format: body.format as StreamFormat,
        mediaType: body.mediaType,
        event: valueAt(spec, body.event!) as SchemaObject | ReferenceObject,
        discriminator: body.discriminator,
      };
  }
}

/** The operation `output` with its values read from `spec`. */
function resolvedOf(spec: OpenAPISpec, output: OperationOutput): ResolvedOperation {
  const responses: Record<string, unknown> = {};
  for (const { statusCode, at } of output.responses) responses[statusCode] = valueAt(spec, at);
  const body = bodyOf(spec, output.body);
  return {
    parameters: output.parameters.map((at) => valueAt(spec, at)),
    requestBody: output.requestBody === null ? undefined : valueAt(spec, output.requestBody),
    responses,
    body,
    success: { statusCode: output.success.statusCode, status: output.success.status, body: bodyOf(spec, output.success.body) },
    otherResponses: output.otherResponses.map(({ statusCode, json, schema }) => ({
      statusCode,
      body: json ? { kind: 'json', mediaType: 'application/json', schema: schema === null ? {} : (valueAt(spec, schema) as SchemaObject | ReferenceObject) } : undefined,
    })),
  } as ResolvedOperation;
}

/**
 * The operations of the OpenAPI document `spec` as every generator and check reads them (the operation
 * resolvedOperations of micro.openapi), read when the first one is asked for: a reader that asks for none reads
 * nothing. An operation that cannot be read so rejects with why when it is asked for; the document itself is an
 * error only when it is not one micro.openapi describes.
 */
export function resolveOperations(spec: OpenAPISpec): ResolvedOperations {
  let byPath: Promise<Map<string, Map<string, OperationOutput>>> | undefined;
  return {
    async get(apiPath, method) {
      byPath ??= outputOf(JSON.stringify(spec ?? null)).then(({ operations }) => {
        const index = new Map<string, Map<string, OperationOutput>>();
        for (const output of operations) {
          const methods = index.get(output.path) ?? new Map<string, OperationOutput>();
          methods.set(output.method, output);
          index.set(output.path, methods);
        }
        return index;
      });
      const output = (await byPath).get(apiPath)?.get(method);
      if (output === undefined) throw new Error(`The document declares no ${method} at ${apiPath}: ask only for the operations it declares.`);
      if (output.error !== '') throw new Error(output.error);
      return resolvedOf(spec, output);
    },
  };
}

/**
 * Every operation of the OpenAPI document `spec` (each path, in the order of the document, and its methods), as the
 * operation resolvedOperations gives it: what it takes and returns by the positions of the document, whether it has a
 * value, and why it cannot be read (`''` when it can).
 */
export async function operationsOutput(spec: OpenAPISpec): Promise<OperationOutput[]> {
  return (await outputOf(JSON.stringify(spec ?? null))).operations;
}

/**
 * The parameters of each list of `lists`, each its $ref (and any $ref the component holds in turn) resolved against
 * the components of the OpenAPI document `spec`, as an operation's parameters are (resolvedOperations, which reads
 * them under x-micro-contracts-parameters of the document). A reference that does not resolve is an error at the
 * `location` of its list, the first in the order of the lists. The operations of `spec` are read in the same run.
 */
export async function resolveParameterLists(
  spec: OpenAPISpec,
  lists: { location: string; parameters: unknown[] }[],
): Promise<ParameterObject[][]> {
  const value = { ...spec, 'x-micro-contracts-parameters': lists.flatMap((list) => list.parameters.map((parameter) => ({ parameter }))) };
  const output = outputOf(JSON.stringify(value));
  const text = JSON.stringify(spec ?? null);
  if (!outputs.has(text)) keep(text, output.then(({ operations }) => ({ operations, parameters: [] })));
  const { parameters } = await output;
  let next = 0;
  return lists.map((list) =>
    list.parameters.map(() => {
      const { at, pre, post } = parameters[next++]!;
      if (post !== '') throw new Error(`${pre}${list.location}${post}`);
      return valueAt(value, at) as ParameterObject;
    }),
  );
}
