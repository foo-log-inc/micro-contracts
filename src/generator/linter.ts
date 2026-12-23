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
import { isReference, collectReferencedSchemas, collectReachableComponents, parseComponentRef, resolveOperation } from '../types.js';
import { validate as validateApi } from "../generated/composition/micro.apiInput@1.0.0.js";
import { validate as validateScreen } from "../generated/composition/micro.screenInput@1.0.0.js";
import type { CheckViolation } from "ssot-contracts/check";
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
    // @implements FR-202
    errors.push({ type: 'error', code: 'DUPLICATE_OPERATION_TYPE', message });
  }

  // Check each operation
  for (const [path, pathItem] of Object.entries(spec.paths)) {
    for (const method of ['head', 'options', 'trace']) {
      if (!(pathItem as Record<string, unknown>)[method]) continue;
      errors.push({
        type: 'error',
        // @implements FR-203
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
      
      lintExtensions(operation, path, location, errors, warnings, eventDefs, options.screen, method === 'get' ? resolved : undefined);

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
// @implements FR-301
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

/** 参照先は同一文書の定義が揃ってから照合する。 */
// @implements FR-602
function checkEventRef(raw: unknown, path: string, location: string, errors: LintError[], eventDefs: Record<string, unknown>) {
  if (!raw || typeof raw !== 'object' || !('$ref' in raw)) return;

  const parsed = typeof raw.$ref === 'string' ? parseComponentRef(raw.$ref) : null;
  if (parsed?.section === 'x-event-defs') {
    const defName = parsed.name;
    if (defName === undefined || !(defName in eventDefs)) {
      errors.push({
        type: 'error',
        code: 'SCREEN_UNKNOWN_EVENT_REF',
        message:
          `x-event references '${raw.$ref}' but components.x-event-defs has no ` +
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


/** 契約に診断を宣言した項目だけを、従来の CLI の順序と位置で報告する。 */
// @implements FR-201, FR-601, FR-602
function lintExtensions(
  op: OperationObject, path: string, location: string, errors: LintError[], warnings: LintError[],
  definitions: Record<string, unknown>, screen: boolean | undefined, get?: ResolvedOperation,
) {
  function report(v: CheckViolation, at = path) {
    if (!v.code || v.severity === 'info') return;
    const target = v.severity === 'warning' ? warnings : errors;
    target.push({ type: v.severity, code: v.code, message: v.reason, path: at, location });
  }
  if (!screen) {
    const api = validateApi(op);
    // required と pattern の評価順に依存せず、service を method より先に報告する。
    if (api.length) {
      for (const v of api) if (v.code?.endsWith('_SERVICE')) report(v);
      for (const v of api) if (v.code?.endsWith('_METHOD')) report(v);
    }
  }

  const links = get?.responses['200']?.links;
  if (!op['x-screen-id'] && !op['x-events'] && op['x-event'] == null && !links && !(get && op['x-interactions'])) return;
  const issues = validateScreen(op);
  let conflict: CheckViolation | undefined;
  let inline: CheckViolation | undefined;
  const interactions: CheckViolation[] = [];
  for (const issue of issues) {
    if (!issue.code) continue;
    if (!op['x-events'] && (issue.path === '/x-events' || issue.code === 'SCREEN_CONFLICTING_EVENT_DEFS')) continue;
    if (issue.code === 'SCREEN_CONFLICTING_EVENT_DEFS') conflict = issue;
    else if (issue.path === '/x-event') inline = issue;
    else if (issue.path?.startsWith('/x-interactions')) interactions.push(issue);
    else report(issue);
  }
  if (conflict) report(conflict);
  if (inline) report(inline);
  checkEventRef(op['x-event'], path, location, errors, definitions);
  if (!get) return;

  for (const [name, link] of Object.entries(links ?? {})) {
    const raw = link['x-event'];
    if (raw == null) continue;
    const at = path + '.responses.200.links.' + name;
    for (const issue of validateScreen({ 'x-event': raw })) report(issue, at);
    checkEventRef(raw, at, location, errors, definitions);
  }
  const items = op['x-interactions'];
  if (!items) return;
  if (!Array.isArray(items)) {
    for (const issue of interactions) report(issue);
    return;
  }
  let next = 0;
  for (const [index, item] of items.entries()) {
    const at = path + '.x-interactions[' + index + ']';
    while (interactions[next]?.path?.split('/')[2] === String(index)) {
      const issue = interactions[next++];
      report(issue, issue.path?.endsWith('/x-event') ? at : path);
    }
    checkEventRef(item?.['x-event'], at, location, errors, definitions);
  }
}
