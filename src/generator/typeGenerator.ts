/**
 * TypeScript type generator from OpenAPI schemas
 */

import type { 
  OpenAPISpec, 
  SchemaObject, 
  ReferenceObject,
  ParameterObject,
  OpenAPIType,
} from '../types.js';
import { isReference, getRefName } from '../types.js';
import { commentText, formatPropertyKey, literalType, operationTypeNames, paramsTypeMembers } from '../ssot/naming.js';
import { resolveOperations } from '../ssot/index.js';

/**
 * Normalize OpenAPI 3.1 type arrays into a non-null type and a nullable flag.
 * Returns undefined for type if the schema has no type field.
 */
function normalizeType(schema: SchemaObject | ReferenceObject): { types: OpenAPIType[]; nullable: boolean } {
  // A reference may carry schema keywords beside it (OpenAPI 3.1).
  const node = schema as SchemaObject;
  const raw = node.type;
  if (raw === undefined) {
    return { types: [], nullable: !!node.nullable };
  }
  const arr = Array.isArray(raw) ? raw : [raw];
  const hasNull = arr.includes('null');
  const nonNull = arr.filter((t): t is OpenAPIType => t !== 'null');
  return { types: nonNull, nullable: hasNull || !!node.nullable };
}

/**
 * Generate TypeScript type definitions from OpenAPI spec
 */
export async function generateTypes(spec: OpenAPISpec): Promise<string> {
  const lines: string[] = [];
  
  lines.push('/**');
  lines.push(' * Auto-generated TypeScript types from OpenAPI specification');
  lines.push(` * Generated from: ${spec.info.title} v${spec.info.version}`);
  lines.push(' * DO NOT EDIT MANUALLY');
  lines.push(' */');
  lines.push('');

  // Always include ProblemDetails (RFC 9457) for error handling
  lines.push(generateProblemDetailsType());
  lines.push('');

  // Generate types from components/schemas
  if (spec.components?.schemas) {
    for (const [name, schema] of Object.entries(spec.components.schemas)) {
      // Skip if already generated (e.g., ProblemDetails)
      if (name === 'ProblemDetails') continue;
      lines.push(generateSchemaType(name, schema, spec));
      lines.push('');
    }
  }

  // Generate request/response types from paths
  const operationTypes = await generateOperationTypes(spec);
  if (operationTypes) {
    lines.push('// Operation-specific types');
    lines.push(operationTypes);
  }

  return lines.join('\n');
}

/**
 * Generate ProblemDetails type (RFC 9457)
 * This is always included for standardized error handling
 */
function generateProblemDetailsType(): string {
  return `/**
 * RFC 9457 Problem Details for HTTP APIs
 * @see https://www.rfc-editor.org/rfc/rfc9457.html
 */
export interface ProblemDetails {
  /** A URI reference that identifies the problem type */
  type: string;
  /** A short, human-readable summary */
  title: string;
  /** The HTTP status code */
  status: number;
  /** A human-readable explanation specific to this occurrence */
  detail?: string;
  /** A URI reference to the specific occurrence */
  instance?: string;
  /** Application-specific error code (SCREAMING_SNAKE_CASE) */
  code?: string;
  /** Request trace ID for debugging */
  traceId?: string;
  /** Detailed validation errors */
  errors?: ValidationError[];
  /** Additional properties */
  [key: string]: unknown;
}

/**
 * Validation error detail
 */
export interface ValidationError {
  /** JSON Pointer to the invalid field */
  pointer: string;
  /** Error message for this field */
  detail: string;
}`;
}

/**
 * Generate TypeScript type for a single schema
 */
function generateSchemaType(
  name: string, 
  schema: SchemaObject | ReferenceObject,
  spec: OpenAPISpec
): string {
  // A plain object schema becomes an interface; anything else is the same type
  // a property of that schema would get.
  const composed = !isReference(schema) && (schema.allOf || schema.oneOf || schema.anyOf);
  if (!isReference(schema) && !composed && isObjectSchema(schema)) {
    return generateInterfaceType(name, schema, spec);
  }

  return `export type ${name} = ${schemaToTypeString(schema, spec)};`;
}

/**
 * Whether a schema describes an object: it declares the object type, or
 * declares properties or required properties, which only an object has.
 */
function isObjectSchema(schema: SchemaObject): boolean {
  return normalizeType(schema).types.includes('object') || !!schema.properties || !!schema.required?.length;
}

/**
 * The members of an object schema's type: a member for each property, one of
 * type `unknown` for each required property the schema has no schema for (a
 * subschema that only requires it, as a oneOf branch does), and the type of
 * the index signature for the additional properties it allows. A property in
 * `propertyTypes` has that type instead of its schema's.
 */
function objectMembers(
  schema: SchemaObject,
  spec: OpenAPISpec,
  propertyTypes: ReadonlyMap<string, string> = new Map()
): { properties: Array<{ description?: string; member: string }>; additionalType?: string } {
  const required = new Set(schema.required || []);
  const properties: Array<{ description?: string; member: string }> = [];
  const memberTypes: string[] = [];

  for (const [propName, propSchema] of Object.entries(schema.properties ?? {})) {
    const tsType = propertyTypes.get(propName) ?? schemaToTypeString(propSchema, spec);
    const optional = required.has(propName) ? '' : '?';
    const description = isReference(propSchema) ? undefined : propSchema.description;
    properties.push({ description, member: `${formatPropertyKey(propName)}${optional}: ${tsType}` });
    memberTypes.push(tsType, ...(optional ? ['undefined'] : []));
  }
  for (const propName of required) {
    if (!schema.properties || !Object.hasOwn(schema.properties, propName)) {
      properties.push({ member: `${formatPropertyKey(propName)}: unknown` });
      memberTypes.push('unknown');
    }
  }

  if (!schema.additionalProperties) {
    return { properties };
  }
  if (typeof schema.additionalProperties === 'boolean') {
    return { properties, additionalType: 'unknown' };
  }
  // Every property's type has to be assignable to the index signature's type
  // (TS2411), so the index signature admits the properties' types as well.
  const valueType = schemaToTypeString(schema.additionalProperties, spec);
  const union = [...new Set([valueType, ...memberTypes])];
  const additionalType = union.includes('unknown') ? 'unknown' : union.join(' | ');
  return { properties, additionalType };
}

/**
 * Generate the type of an object schema: an interface, or — when the schema is
 * nullable, which an interface cannot express — the same members as a type
 * alias with `| null`. A property in `propertyTypes` has that type instead of
 * its schema's.
 */
function generateInterfaceType(
  name: string, 
  schema: SchemaObject,
  spec: OpenAPISpec,
  propertyTypes: ReadonlyMap<string, string> = new Map()
): string {
  const lines: string[] = [];
  const { nullable } = normalizeType(schema);
  const { properties, additionalType } = objectMembers(schema, spec, propertyTypes);

  if (schema.description) {
    lines.push(`/** ${commentText(schema.description)} */`);
  }
  lines.push(nullable ? `export type ${name} = {` : `export interface ${name} {`);

  for (const { description, member } of properties) {
    if (description) {
      lines.push(`  /** ${commentText(description)} */`);
    }
    lines.push(`  ${member};`);
  }
  if (additionalType) {
    lines.push(`  [key: string]: ${additionalType};`);
  }

  lines.push(nullable ? '} | null;' : '}');
  return lines.join('\n');
}

/**
 * Convert schema to TypeScript type string
 */
function schemaToTypeString(
  schema: SchemaObject | ReferenceObject,
  spec: OpenAPISpec
): string {
  const { types, nullable } = normalizeType(schema);
  const nullSuffix = nullable ? ' | null' : '';

  if (isReference(schema)) {
    return `${getRefName(schema.$ref)}${nullSuffix}`;
  }

  // A value of a schema with allOf, oneOf or anyOf is valid against each of
  // them and against the schema's own keywords: its type is the intersection
  // of each keyword's type and the type of the schema without them.
  const compositions: string[] = [];
  if (schema.allOf) {
    compositions.push(`(${schema.allOf.map(s => schemaToTypeString(s, spec)).join(' & ')})`);
  }
  if (schema.oneOf) {
    compositions.push(`(${schema.oneOf.map(s => schemaToTypeString(s, spec)).join(' | ')})`);
  }
  if (schema.anyOf) {
    compositions.push(`(${schema.anyOf.map(s => schemaToTypeString(s, spec)).join(' | ')})`);
  }
  if (compositions.length > 0) {
    // The schema's own keywords, with the null it admits left to nullSuffix
    const own: SchemaObject = { ...schema, type: types.length > 0 ? types : undefined, nullable: undefined };
    delete own.allOf;
    delete own.oneOf;
    delete own.anyOf;
    const ownType = schemaToTypeString(own, spec);
    const parts = ownType === 'unknown' ? compositions
      : [ownType.includes(' | ') ? `(${ownType})` : ownType, ...compositions];
    return `${parts.join(' & ')}${nullSuffix}`;
  }

  // Handle const and enum
  if (schema.const !== undefined) {
    return `${literalType(schema.const)}${nullSuffix}`;
  }
  if (schema.enum) {
    const enumValues = schema.enum.map(literalType).join(' | ');
    return `(${enumValues})${nullSuffix}`;
  }

  // Handle array
  if (types.includes('array') && schema.items) {
    const itemType = schemaToTypeString(schema.items, spec);
    const wrappedItemType = itemType.includes(' | ') || itemType.includes(' & ') 
      ? `(${itemType})` 
      : itemType;
    return `${wrappedItemType}[]${nullSuffix}`;
  }

  // Handle object with inline properties
  if (isObjectSchema(schema)) {
    const { properties, additionalType } = objectMembers(schema, spec);
    if (properties.length === 0) {
      return `Record<string, ${additionalType ?? 'unknown'}>${nullSuffix}`;
    }
    const members = properties.map(p => p.member);
    if (additionalType) {
      members.push(`[key: string]: ${additionalType}`);
    }
    return `{ ${members.join('; ')} }${nullSuffix}`;
  }

  // Handle primitive types (including type arrays like ['string', 'null'])
  return resolveTypeString(types, schema, nullable);
}

/**
 * Map a single OpenAPI type name to its TypeScript equivalent
 */
function singleTypeToTs(typeName: OpenAPIType): string {
  switch (typeName) {
    case 'string':
      return 'string';
    case 'integer':
    case 'number':
      return 'number';
    case 'boolean':
      return 'boolean';
    case 'null':
      return 'null';
    case 'object':
      return 'Record<string, unknown>';
    case 'array':
      return 'unknown[]';
    default:
      return 'unknown';
  }
}

/**
 * Resolve an array of OpenAPI types (with nullable flag) into a TypeScript type string.
 * Handles both single-type and multi-type (OpenAPI 3.1 union) cases.
 */
function resolveTypeString(types: OpenAPIType[], schema: SchemaObject, nullable: boolean): string {
  const nullSuffix = nullable ? ' | null' : '';

  if (types.length === 0) {
    // A declared type of only 'null' admits null alone; no declared type admits anything.
    return schema.type !== undefined ? 'null' : `unknown${nullSuffix}`;
  }

  const tsTypes = types.map(t => singleTypeToTs(t));
  const unique = [...new Set(tsTypes)];
  return unique.join(' | ') + nullSuffix;
}

/**
 * Generate parameter types for operations
 */
async function generateOperationTypes(spec: OpenAPISpec): Promise<string> {
  const lines: string[] = [];
  const generatedTypes = new Set<string>();
  const operations = resolveOperations(spec);

  for (const [apiPath, pathItem] of Object.entries(spec.paths)) {
    for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
      const operation = pathItem[method];
      if (!operation) continue;

      const resolved = await operations.get(apiPath, method);
      const { input: inputTypeName, params: paramsTypeName, body: bodyTypeName, form: formTypeName, clientInput, inline } =
        operationTypeNames(operation, resolved);

      if (paramsTypeName && !generatedTypes.has(paramsTypeName)) {
        generatedTypes.add(paramsTypeName);
        lines.push(generateParamsType(paramsTypeName, paramsTypeMembers(resolved), spec));
        lines.push('');
      }

      // An inline body or response schema needs its type emitted; a $ref one
      // names an existing component schema.
      for (const { name, schema } of inline) {
        if (generatedTypes.has(name)) continue;
        generatedTypes.add(name);
        lines.push(generateSchemaType(name, schema, spec));
        lines.push('');
      }

      // A form's files reach the service as bytes: its schema declares them as binary strings
      if (formTypeName && resolved.body?.kind === 'form' && !generatedTypes.has(formTypeName)) {
        generatedTypes.add(formTypeName);
        const fileTypes = new Map(resolved.body.files.map(file => [file.name, file.many ? 'Uint8Array[]' : 'Uint8Array']));
        lines.push(generateInterfaceType(formTypeName, resolved.body.object, spec, fileTypes));
        lines.push('');
      }

      // Generate Input type that combines params and body
      // - params are flattened (path, query and cookie combined)
      // - body becomes 'data' (not HTTP-specific)
      // - Always generate (empty object for parameterless operations)
      if (!generatedTypes.has(inputTypeName)) {
        generatedTypes.add(inputTypeName);
        lines.push(generateInputType(inputTypeName, paramsTypeName, formTypeName ?? bodyTypeName));
        lines.push('');
      }

      // A client's input leaves the cookies out: the browser sends them. It is
      // wider than the service's input, so a client implements the service API.
      if (clientInput && !generatedTypes.has(clientInput.name)) {
        generatedTypes.add(clientInput.name);
        const cookies = clientInput.cookies.map(literalType).join(' | ');
        lines.push(`export type ${clientInput.name} = Omit<${inputTypeName}, ${cookies}> & Partial<Pick<${inputTypeName}, ${cookies}>>;`);
        lines.push('');
      }
    }
  }

  return lines.join('\n');
}

/**
 * Generate Input type that combines params and body
 * - params (path, query and cookie) are flattened (HTTP details hidden)
 * - body is renamed to 'data' (not HTTP-specific naming)
 * - parameterless operations get empty object type
 * 
 * Examples:
 *   - No params: type Input = Record<string, never>;  (empty object)
 *   - Params only: type Input = Params;
 *   - Body only: type Input = { data: Body };
 *   - Params + Body: type Input = Params & { data: Body };
 */
function generateInputType(
  name: string,
  paramsType?: string,
  bodyType?: string
): string {
  const parts: string[] = [];
  
  // Flatten params (path, query and cookie parameters become direct properties)
  if (paramsType) {
    parts.push(paramsType);
  }
  
  // Body becomes 'data' property (not HTTP-specific naming)
  if (bodyType) {
    parts.push(`{ data: ${bodyType} }`);
  }
  
  // Generate type alias
  if (parts.length === 0) {
    // Parameterless operation: empty object type
    return `export type ${name} = Record<string, never>;`;
  } else if (parts.length === 1) {
    return `export type ${name} = ${parts[0]};`;
  } else {
    return `export type ${name} = ${parts.join(' & ')};`;
  }
}

/**
 * Generate params interface (combines path, query and cookie parameters)
 */
function generateParamsType(
  name: string,
  params: ParameterObject[],
  spec: OpenAPISpec
): string {
  const lines: string[] = [];
  lines.push(`export interface ${name} {`);

  for (const param of params) {
    const optional = param.required ? '' : '?';
    let tsType = 'unknown';
    
    if (param.schema) {
      tsType = schemaToTypeString(param.schema, spec);
    }
    
    if (param.description) {
      lines.push(`  /** ${commentText(param.description)} */`);
    }
    lines.push(`  ${formatPropertyKey(param.name)}${optional}: ${tsType};`);
  }

  lines.push('}');
  return lines.join('\n');
}

