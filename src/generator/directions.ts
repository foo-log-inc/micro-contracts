/**
 * The request and response forms of a contract's schemas.
 *
 * OpenAPI 3.0 reads one schema differently each way: a `readOnly` property is
 * required of a response only, and a `writeOnly` one of a request only, and is
 * not sent in a response. Types, validators and serializers are each generated
 * from one schema, so a schema that reads differently is given a form for each
 * way it is used, and everything after this generates from the forms.
 *
 * In OpenAPI 3.1 both keywords are annotations of JSON Schema, which validates
 * alike either way.
 */

import { isDeepStrictEqual } from 'util';
import type {
  MediaTypeObject, OpenAPISpec, OperationObject, PathItem, ReferenceObject, RequestBodyObject, ResponseObject, SchemaObject,
} from '../types.js';
import { isReference, parseComponentRef } from '../types.js';
import { rewriteSubschemas } from './subschemas.js';

type Schema = SchemaObject | ReferenceObject;

/** The keyword marking the properties that a body travelling each way does not require */
const MARKERS = { Request: 'readOnly', Response: 'writeOnly' } as const;
type Direction = keyof typeof MARKERS;

const COMPOSITIONS = ['allOf', 'oneOf', 'anyOf'] as const;

/**
 * The spec with every body a request or a response carries in the form for its
 * direction. A component whose form differs from it, or that references one
 * whose form does, is added as `<name>InRequest` or `<name>InResponse` when a body
 * uses it; every other component is used as it is.
 */
// @implements FR-113
export function splitDirections(spec: OpenAPISpec): OpenAPISpec {
  if (!String(spec.openapi).startsWith('3.0')) return spec;

  const request = directionForms(spec, 'Request');
  const response = directionForms(spec, 'Response');
  const requestBody = <T extends RequestBodyObject | ReferenceObject>(body: T): T => convertContent(body, request.convert);
  const responses = <T extends Record<string, ResponseObject | ReferenceObject>>(declared: T): T =>
    Object.fromEntries(Object.entries(declared).map(([status, body]) => [status, convertContent(body, response.convert)])) as T;

  const paths = Object.fromEntries(Object.entries(spec.paths).map(([apiPath, pathItem]) => {
    const operations: PathItem = {};
    for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
      const operation = pathItem[method];
      if (!operation) continue;
      const form: OperationObject = { ...operation, responses: responses(operation.responses ?? {}) };
      if (operation.requestBody) form.requestBody = requestBody(operation.requestBody);
      operations[method] = form;
    }
    return [apiPath, Object.keys(operations).length > 0 ? { ...pathItem, ...operations } : pathItem];
  }));

  const components = { ...spec.components };
  if (components.requestBodies) {
    components.requestBodies = Object.fromEntries(
      Object.entries(components.requestBodies).map(([name, body]) => [name, requestBody(body)])
    );
  }
  if (components.responses) components.responses = responses(components.responses);

  const schemas: Record<string, SchemaObject> = { ...components.schemas };
  for (const [name, schema] of [...request.used(), ...response.used()]) {
    if (Object.hasOwn(schemas, name)) {
      throw new Error(
        `components.schemas.${name} has the name generated for a request or response form of another schema. Rename it.`
      );
    }
    schemas[name] = schema;
  }
  return { ...spec, paths, components: { ...components, schemas } };
}

/** A request body or response with each schema its content holds converted. */
function convertContent<T extends RequestBodyObject | ResponseObject | ReferenceObject>(body: T, convert: (schema: Schema) => Schema): T {
  if (isReference(body) || !body.content) return body;
  const content = Object.fromEntries(Object.entries(body.content).map(([mediaType, media]) => {
    const converted: MediaTypeObject = { ...media };
    for (const key of ['schema', 'x-stream-event'] as const) {
      if (media[key]) converted[key] = convert(media[key]);
    }
    return [mediaType, converted];
  }));
  return { ...body, content };
}

/** The forms the spec's schemas take in bodies travelling one way. */
function directionForms(spec: OpenAPISpec, direction: Direction): {
  /** A body's schema in its form */
  convert: (schema: Schema) => Schema;
  /** The forms the converted schemas reference, by the name each is added under */
  used: () => Array<[string, SchemaObject]>;
} {
  const marker = MARKERS[direction];
  const schemas: Record<string, Schema> = spec.components?.schemas ?? {};

  /** The component a reference stands for, with its name */
  const referenced = (schema: Schema): { name: string; schema: Schema } | undefined => {
    const parsed = isReference(schema) ? parseComponentRef(schema.$ref) : null;
    if (parsed?.section !== 'schemas' || parsed.name === undefined || !Object.hasOwn(schemas, parsed.name)) return undefined;
    return { name: parsed.name, schema: schemas[parsed.name] };
  };

  /** Whether a property's schema is marked: itself, through its reference, or as an allOf member */
  const isMarked = (schema: Schema, seen: ReadonlySet<Schema> = new Set()): boolean => {
    if (!schema || typeof schema !== 'object' || seen.has(schema)) return false;
    const visited = new Set([...seen, schema]);
    const target = referenced(schema);
    if (target) return isMarked(target.schema, visited);
    const own = schema as SchemaObject;
    return own[marker] === true || (own.allOf ?? []).some(member => isMarked(member, visited));
  };

  /** The marked properties of the object a schema describes, with those its composition's members declare */
  const markedProperties = (schema: Schema, seen: ReadonlySet<Schema> = new Set()): string[] => {
    if (!schema || typeof schema !== 'object' || seen.has(schema)) return [];
    const visited = new Set([...seen, schema]);
    const target = referenced(schema);
    if (target) return markedProperties(target.schema, visited);
    const own = schema as SchemaObject;
    return [
      ...Object.entries(own.properties ?? {}).filter(([, property]) => isMarked(property)).map(([name]) => name),
      ...COMPOSITIONS.flatMap(keyword => own[keyword] ?? []).flatMap(member => markedProperties(member, visited)),
    ];
  };

  /**
   * A schema in its form. `inherited` are the marked properties of the object a
   * composition around it describes: a member may require what another declares.
   */
  const form = (schema: Schema, reference: (ref: string) => string, inherited: readonly string[] = []): Schema => {
    const marked = new Set([...inherited, ...markedProperties(schema)]);
    const result: Record<string, unknown> = {};
    for (const [keyword, value] of Object.entries(schema)) {
      if (keyword === '$ref') {
        result.$ref = reference(value as string);
      } else if (keyword === 'required' && Array.isArray(value)) {
        const required = value.filter(name => !marked.has(name));
        if (required.length > 0 || value.length === 0) result.required = required;
      } else {
        const members = (COMPOSITIONS as readonly string[]).includes(keyword) ? [...marked] : [];
        result[keyword] = rewriteSubschemas(keyword, value, s => form(s, reference, members));
      }
    }

    const own = (schema as SchemaObject).properties;
    if (direction === 'Response' && own && Object.keys(own).some(name => marked.has(name))) {
      result.properties = Object.fromEntries(
        Object.entries(result.properties as Record<string, unknown>).filter(([name]) => !marked.has(name))
      );
      // A service may return the property all the same. The serializer leaves out what a schema does
      // not declare, but takes a value it forbids for one of another member of a oneOf or anyOf.
      if (result.additionalProperties === false) delete result.additionalProperties;
    }
    return result as Schema;
  };

  // The components whose form differs: in themselves, or in a component they reference
  const referencedBy = new Map<string, string[]>();
  const differing = new Set<string>();
  for (const [name, schema] of Object.entries(schemas)) {
    const own = form(schema, ref => {
      const target = parseComponentRef(ref)?.name;
      if (target !== undefined) referencedBy.set(target, [...(referencedBy.get(target) ?? []), name]);
      return ref;
    });
    if (!isDeepStrictEqual(own, schema)) differing.add(name);
  }
  for (const name of differing) {
    for (const by of referencedBy.get(name) ?? []) differing.add(by);
  }

  const used = new Map<string, SchemaObject | undefined>();
  const reference = (ref: string): string => {
    const name = parseComponentRef(ref)?.name;
    if (name === undefined || !differing.has(name)) return ref;
    const added = `${name}In${direction}`;
    if (!used.has(added)) {
      used.set(added, undefined);
      used.set(added, form(schemas[name], reference) as SchemaObject);
    }
    return `#/components/schemas/${added}`;
  };

  return {
    convert: schema => form(schema, reference),
    used: () => [...used] as Array<[string, SchemaObject]>,
  };
}
