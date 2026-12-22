/**
 * OpenAPI specification linter
 * 
 * Validates x-public/x-private constraints
 */

import type { 
  OpenAPISpec, 
  OperationObject,
  SchemaObject,
  LintError,
  PathItem,
  ResolvedOperation,
} from '../types.js';
import { isReference, collectReferencedSchemas, collectReachableComponents, isTsIdentifier, parseComponentRef, resolveOperation } from '../types.js';
import { duplicateOperationTypes, namedOperations } from './typeGenerator.js';

export interface LintOptions {
  /** Treat warnings as errors */
  strict?: boolean;
  /** Screen spec mode (suppresses x-micro-contracts-service/method warnings) */
  screen?: boolean;
}

export interface LintResult {
  errors: LintError[];
  warnings: LintError[];
  valid: boolean;
}

/**
 * Lint OpenAPI specification for x-public/x-private violations
 */
export function lintSpec(spec: OpenAPISpec, options: LintOptions = {}): LintResult {
  const errors: LintError[] = [];
  const warnings: LintError[] = [];
  const eventDefs = spec.components?.['x-event-defs'] ?? {};
  
  for (const message of duplicateOperationTypes(namedOperations(spec))) {
    errors.push({ type: 'error', code: 'DUPLICATE_OPERATION_TYPE', message });
  }

  // Check each operation
  for (const [path, pathItem] of Object.entries(spec.paths)) {
    for (const method of ['head', 'options', 'trace']) {
      if (!(pathItem as Record<string, unknown>)[method]) continue;
      errors.push({
        type: 'error',
        code: 'UNSUPPORTED_METHOD',
        message:
          `No route, service method or type is generated for a ${method.toUpperCase()} operation. ` +
          `Remove it from the contract, and answer it in the server itself if it has to be answered.`,
        path,
        location: `${method.toUpperCase()} ${path}`,
      });
    }

    for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
      const operation = pathItem[method];
      if (!operation) continue;
      
      const location = `${method.toUpperCase()} ${path}`;
      const resolved = resolveOperation(spec, path, method);
      
      // Routes, service interfaces and template contexts are all keyed by these
      // extensions: an operation without them is dropped from every artifact.
      // In screen mode operations are consumed via ScreenContext instead.
      if (!options.screen) {
        const service = operation['x-micro-contracts-service'];
        const serviceMethod = operation['x-micro-contracts-method'];

        if (!service) {
          errors.push({
            type: 'error',
            code: 'MISSING_X_SERVICE',
            message: `Missing x-micro-contracts-service extension (operation would be dropped from routes and services)`,
            path,
            location,
          });
        } else if (!isTsIdentifier(service)) {
          errors.push({
            type: 'error',
            code: 'INVALID_X_SERVICE',
            message: `x-micro-contracts-service '${service}' is not a valid TypeScript identifier (used verbatim in generated type and interface names)`,
            path,
            location,
          });
        }

        if (!serviceMethod) {
          errors.push({
            type: 'error',
            code: 'MISSING_X_METHOD',
            message: `Missing x-micro-contracts-method extension (operation would be dropped from routes and services)`,
            path,
            location,
          });
        } else if (!isTsIdentifier(serviceMethod)) {
          errors.push({
            type: 'error',
            code: 'INVALID_X_METHOD',
            message: `x-micro-contracts-method '${serviceMethod}' is not a valid TypeScript identifier (used verbatim in generated method and type names)`,
            path,
            location,
          });
        }
      }
      
      // Screen spec consistency: if x-screen-id is present, require x-screen-const and x-screen-name
      if (operation['x-screen-id']) {
        if (!operation['x-screen-const']) {
          errors.push({
            type: 'error',
            code: 'SCREEN_MISSING_CONST',
            message: `Operation has x-screen-id but missing x-screen-const`,
            path,
            location,
          });
        }
        if (!operation['x-screen-name']) {
          errors.push({
            type: 'error',
            code: 'SCREEN_MISSING_NAME',
            message: `Operation has x-screen-id but missing x-screen-name`,
            path,
            location,
          });
        }
        if (!operation.operationId) {
          errors.push({
            type: 'error',
            code: 'SCREEN_MISSING_OPERATION_ID',
            message: `Screen operation requires operationId`,
            path,
            location,
          });
        }
      }
      
      // Deprecated x-events validation (warn + still validate structure)
      if (operation['x-events']) {
        warnings.push({
          type: 'warning',
          code: 'SCREEN_DEPRECATED_X_EVENTS',
          message: 'x-events (flat list) is deprecated. Use inline x-event instead.',
          path,
          location,
        });
        const events = operation['x-events'];
        if (!Array.isArray(events)) {
          errors.push({
            type: 'error',
            code: 'SCREEN_INVALID_EVENTS',
            message: `x-events must be an array`,
            path,
            location,
          });
        } else {
          for (let i = 0; i < events.length; i++) {
            const event = events[i];
            if (!event.name || !event.type) {
              errors.push({
                type: 'error',
                code: 'SCREEN_INVALID_EVENT',
                message: `x-events[${i}] must have name and type`,
                path,
                location,
              });
            }
          }
        }
      }

      // Conflicting x-events + x-event on same operation
      if (operation['x-events'] && operation['x-event'] != null) {
        errors.push({
          type: 'error',
          code: 'SCREEN_CONFLICTING_EVENT_DEFS',
          message: 'x-events and x-event cannot coexist on the same operation',
          path,
          location,
        });
      }

      // Validate inline x-event on this operation (any method)
      if (operation['x-event'] != null) {
        validateInlineEvent(operation['x-event'], path, location, errors, eventDefs);
      }

      // Validate x-event on links (200 response only, GET operations)
      if (method === 'get') {
        const resp200 = resolved.responses['200'];
        if (resp200) {
          const responseLinks = resp200.links;
          if (responseLinks) {
            for (const [linkName, linkObj] of Object.entries(responseLinks)) {
              if (linkObj['x-event'] != null) {
                validateInlineEvent(
                  linkObj['x-event'],
                  `${path}.responses.200.links.${linkName}`,
                  location,
                  errors,
                  eventDefs,
                );
              }
            }
          }
        }

        // Validate x-interactions
        if (operation['x-interactions']) {
          const interactions = operation['x-interactions'];
          if (!Array.isArray(interactions)) {
            errors.push({
              type: 'error',
              code: 'SCREEN_INVALID_INTERACTIONS',
              message: 'x-interactions must be an array',
              path,
              location,
            });
          } else {
            for (let i = 0; i < interactions.length; i++) {
              if (!interactions[i].name) {
                errors.push({
                  type: 'error',
                  code: 'SCREEN_INVALID_INTERACTION',
                  message: `x-interactions[${i}] must have a name`,
                  path,
                  location,
                });
              }
              if (interactions[i]['x-event'] != null) {
                validateInlineEvent(
                  interactions[i]['x-event'],
                  `${path}.x-interactions[${i}]`,
                  location,
                  errors,
                  eventDefs,
                );
              }
            }
          }
        }
      }

      // Check public endpoints for private schema references
      if (operation['x-micro-contracts-published'] === true) {
        const privateErrors = checkPublicEndpointForPrivate(path, method, pathItem, operation, resolved, spec);
        errors.push(...privateErrors);
        
        // Check for allOf/oneOf/anyOf in public endpoint schemas
        const compositionWarnings = checkPublicEndpointComposition(path, method, resolved, spec);
        warnings.push(...compositionWarnings);
      }
    }
  }
  
  // A published webhook is part of the published contract as an operation is
  for (const [name, item] of Object.entries(spec.webhooks ?? {})) {
    for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
      if (item[method]?.['x-micro-contracts-published'] !== true) continue;
      errors.push(...unpublishableSchemas(
        [item[method], item.parameters], spec, 'PUBLIC_ENDPOINT_PRIVATE_WEBHOOK', 'webhook',
        { path: name, location: `${method.toUpperCase()} webhook ${name}` }
      ));
    }
  }

  // Check schemas for x-private in required (warning - may indicate design issue)
  if (spec.components?.schemas) {
    for (const [schemaName, schema] of Object.entries(spec.components.schemas)) {
      if (isReference(schema)) continue;
      
      const privateInRequired = checkPrivateInRequired(schemaName, schema);
      warnings.push(...privateInRequired);
    }
  }
  
  const valid = errors.length === 0 && (!options.strict || warnings.length === 0);
  
  return { errors, warnings, valid };
}

/** The markers that keep a schema out of the published contract, and how each is worded in an error. */
const UNPUBLISHABLE_MARKERS = [
  ['x-private', 'with x-private properties'],
  ['x-micro-contracts-non-exportable', 'marked x-micro-contracts-non-exportable'],
] as const;

/**
 * Check if a public endpoint reaches anything marked x-private or
 * x-micro-contracts-non-exportable.
 *
 * Every part of the operation that reaches a schema is checked, through $ref
 * into any component section, and for every status code: whatever the published
 * contract pulls in must be visible here, so both read the same reachability.
 */
function checkPublicEndpointForPrivate(
  path: string,
  method: string,
  pathItem: PathItem,
  operation: OperationObject,
  resolved: ResolvedOperation,
  spec: OpenAPISpec
): LintError[] {
  const errors: LintError[] = [];
  const location = `${method.toUpperCase()} ${path}`;

  // An operation cannot be both published and non-exportable.
  if (operation['x-micro-contracts-non-exportable']) {
    errors.push({
      type: 'error',
      code: 'PUBLIC_ENDPOINT_NON_EXPORTABLE',
      message: 'Operation is x-micro-contracts-published and x-micro-contracts-non-exportable',
      path,
      location,
    });
  }

  const { callbacks } = operation as unknown as Record<string, unknown>;
  const sections: Array<{ code: string; label: string; root: unknown }> = [
    { code: 'PUBLIC_ENDPOINT_PRIVATE_REQUEST', label: 'request', root: resolved.requestBody },
    { code: 'PUBLIC_ENDPOINT_PRIVATE_RESPONSE', label: 'response', root: resolved.responses },
    { code: 'PUBLIC_ENDPOINT_PRIVATE_PARAMETER', label: 'parameter', root: [resolved.parameters, pathItem.parameters] },
    { code: 'PUBLIC_ENDPOINT_PRIVATE_CALLBACK', label: 'callback', root: callbacks },
  ];

  for (const { code, label, root } of sections) {
    errors.push(...unpublishableSchemas(root, spec, code, label, { path, location }));
  }

  return errors;
}

/** An error for each schema `root` reaches that a marker keeps out of the published contract. */
function unpublishableSchemas(
  root: unknown,
  spec: OpenAPISpec,
  code: string,
  label: string,
  at: { path: string; location: string }
): LintError[] {
  const errors = new Map<string, LintError>();
  collectReachableComponents(root, spec, (node, component) => {
    for (const [marker, wording] of UNPUBLISHABLE_MARKERS) {
      // A marker is a flag; an object under its name is a property that is only named like it.
      if (!node[marker] || typeof node[marker] === 'object') continue;
      const schema = component?.startsWith('schemas/') ? component.slice('schemas/'.length) : 'inline schema';
      const message = `Public endpoint references ${label} schema "${schema}" ${wording}`;
      errors.set(message, { type: 'error', code: marker === 'x-private' ? code : 'PUBLIC_ENDPOINT_NON_EXPORTABLE', message, ...at });
    }
  });
  return [...errors.values()];
}
/**
 * Check for allOf/oneOf/anyOf in public endpoint schemas (warning)
 */
function checkPublicEndpointComposition(
  path: string,
  method: string,
  resolved: ResolvedOperation,
  spec: OpenAPISpec
): LintError[] {
  const warnings: LintError[] = [];
  const location = `${method.toUpperCase()} ${path}`;
  
  // Collect all referenced schemas
  const referencedSchemas = new Set<string>();
  
  if (resolved.body) {
    collectReferencedSchemas(resolved.body.schema, spec, referencedSchemas);
  }
  
  const success = resolved.success.body;
  const responseSchemas = [
    success?.kind === 'stream' ? success.event : success?.schema,
    ...resolved.otherResponses.map(response => response.body?.schema),
  ];
  for (const schema of responseSchemas) {
    if (schema) {
      collectReferencedSchemas(schema, spec, referencedSchemas);
    }
  }
  
  // Check each referenced schema for composition
  for (const schemaName of referencedSchemas) {
    const schema = spec.components?.schemas?.[schemaName];
    if (!schema || isReference(schema)) continue;
    
    if (schema.allOf || schema.oneOf || schema.anyOf) {
      warnings.push({
        type: 'warning',
        code: 'PUBLIC_ENDPOINT_COMPOSITION',
        message: `Public endpoint uses schema "${schemaName}" with allOf/oneOf/anyOf (may complicate compatibility)`,
        path,
        location,
      });
    }
  }
  
  return warnings;
}

/**
 * Check if x-private properties are in required array
 * This is a warning because it may indicate a design issue
 * (the schema cannot be promoted to public use without removing the property)
 */
function checkPrivateInRequired(schemaName: string, schema: SchemaObject): LintError[] {
  const warnings: LintError[] = [];
  
  if (!schema.properties || !schema.required) return warnings;
  
  for (const propName of schema.required) {
    const prop = schema.properties[propName];
    if (prop && !isReference(prop) && prop['x-private']) {
      warnings.push({
        type: 'warning',
        code: 'PRIVATE_IN_REQUIRED',
        message: `Schema "${schemaName}" has x-private property "${propName}" in required array (cannot be used in public endpoints)`,
        location: `components/schemas/${schemaName}`,
      });
    }
  }
  
  return warnings;
}

/**
 * Validate an inline x-event value (string, {name}, or {$ref}).
 */
function validateInlineEvent(
  raw: unknown,
  path: string,
  location: string,
  errors: LintError[],
  eventDefs: Record<string, unknown> = {},
): void {
  if (typeof raw === 'string') return; // valid string form
  if (typeof raw !== 'object' || raw === null) {
    errors.push({
      type: 'error',
      code: 'SCREEN_INVALID_X_EVENT',
      message: 'x-event must be a string, object with {name}, or {$ref}',
      path,
      location,
    });
    return;
  }
  const obj = raw as Record<string, unknown>;
  if (!obj.$ref && !obj.name) {
    errors.push({
      type: 'error',
      code: 'SCREEN_INVALID_X_EVENT',
      message: 'x-event object must have either $ref or name',
      path,
      location,
    });
    return;
  }

  const parsed = typeof obj.$ref === 'string' ? parseComponentRef(obj.$ref) : null;
  if (parsed?.section === 'x-event-defs') {
    const defName = parsed.name;
    if (defName === undefined || !(defName in eventDefs)) {
      errors.push({
        type: 'error',
        code: 'SCREEN_UNKNOWN_EVENT_REF',
        message:
          `x-event references '${obj.$ref}' but components.x-event-defs has no ` +
          `${defName === undefined ? 'entry by that reference' : `'${defName}'`} ` +
          `(defined: ${Object.keys(eventDefs).join(', ') || 'none'})`,
        path,
        location,
      });
    }
  }
}

/**
 * Format lint results for console output
 */
export function formatLintResults(result: LintResult): string {
  const lines: string[] = [];
  
  if (result.errors.length > 0) {
    lines.push('Errors:');
    for (const error of result.errors) {
      lines.push(`  ❌ [${error.code}] ${error.message}`);
      if (error.location) lines.push(`     at ${error.location}`);
    }
    lines.push('');
  }
  
  if (result.warnings.length > 0) {
    lines.push('Warnings:');
    for (const warning of result.warnings) {
      lines.push(`  ⚠️  [${warning.code}] ${warning.message}`);
      if (warning.location) lines.push(`     at ${warning.location}`);
    }
    lines.push('');
  }
  
  if (result.valid) {
    lines.push('✅ Lint passed');
  } else if (result.errors.length === 0) {
    // Only reachable under --strict, where warnings decide the outcome.
    lines.push(`❌ Lint failed with ${result.warnings.length} warning(s) (strict)`);
  } else {
    lines.push(`❌ Lint failed with ${result.errors.length} error(s)`);
  }
  
  return lines.join('\n');
}

