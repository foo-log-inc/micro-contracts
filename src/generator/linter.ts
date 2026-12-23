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
import * as componentSchema from "../generated/composition/micro.componentSchema@1.0.0.js";
import * as eventRef from "../generated/composition/micro.eventRef@1.0.0.js";
import { validate as validatePathItem } from "../generated/composition/micro.pathItemInput@1.0.0.js";
import { validate as validatePublication } from "../generated/composition/micro.publication@1.0.0.js";
import { validate as validateScreen } from "../generated/composition/micro.screenInput@1.0.0.js";
import { publicationMarkers } from '../generated/composition/tables.js';
import type { CheckViolation, ContractValidate } from "ssot-contracts/check";
import { duplicateOperationTypes, namedOperations } from './typeGenerator.js';

// 不変条件を持つ Contract の生成した型定義は、validate を宣言しない。
const { validate: validateComponentSchema } = componentSchema as unknown as { validate: ContractValidate };
const { validate: validateEventRef } = eventRef as unknown as { validate: ContractValidate };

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
 *
 * The rules and their messages are declared by the Contracts under contracts/.
 * This reads the document, hands each Contract what it judges, and orders what
 * the Contracts answer.
 */
export function lintSpec(spec: OpenAPISpec, options: LintOptions = {}): LintResult {
  const errors: LintError[] = [];
  const warnings: LintError[] = [];
  const found: Diagnostics = { errors, warnings };
  const eventDefs = spec.components?.['x-event-defs'] ?? {};
  // 同じ component の schema の判定は 1 回だけにする
  const composition = new Map<string, CheckViolation[]>();

  for (const message of duplicateOperationTypes(namedOperations(spec))) {
    // @implements FR-202
    errors.push({ type: 'error', code: 'DUPLICATE_OPERATION_TYPE', message });
  }

  // Check each operation
  for (const [path, pathItem] of Object.entries(spec.paths)) {
    // @implements FR-203
    for (const violation of validatePathItem(declared(pathItem))) {
      report(found, [violation], { path, location: `${violation.path!.slice(1).toUpperCase()} ${path}` });
    }

    for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
      const operation = pathItem[method];
      if (!operation) continue;

      const location = `${method.toUpperCase()} ${path}`;
      const resolved = resolveOperation(spec, path, method);

      lintExtensions(operation, path, location, found, eventDefs, options.screen, method === 'get' ? resolved : undefined);

      // Check public endpoints for private schema references
      if (operation['x-micro-contracts-published'] === true) {
        checkPublicEndpointForPrivate(pathItem, operation, resolved, spec, { path, location }, found);
        checkPublicEndpointComposition(resolved, spec, { path, location }, found, composition);
      }
    }
  }

  // A published webhook is part of the published contract as an operation is
  for (const [name, item] of Object.entries(spec.webhooks ?? {})) {
    for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
      if (item[method]?.['x-micro-contracts-published'] !== true) continue;
      checkReached(
        [item[method], item.parameters], spec, 'webhook',
        { path: name, location: `${method.toUpperCase()} webhook ${name}` }, found
      );
    }
  }

  // Check schemas for x-private in required (warning - may indicate design issue)
  if (spec.components?.schemas) {
    for (const [schemaName, schema] of Object.entries(spec.components.schemas)) {
      if (isReference(schema)) continue;
      checkPrivateInRequired(schemaName, schema, found);
    }
  }

  const valid = errors.length === 0 && (!options.strict || warnings.length === 0);

  return { errors, warnings, valid };
}

type Diagnostics = Pick<LintResult, 'errors' | 'warnings'>;

/**
 * Add what a Contract answered to the diagnostics. A violation without a code,
 * and one of severity info, is not reported. `subject` names what was judged,
 * before the wording of the Contract.
 */
function report(
  into: Diagnostics,
  violations: CheckViolation[],
  at: { path?: string; location: string },
  subject = ''
) {
  for (const v of violations) {
    if (!v.code || v.severity === 'info') continue;
    const target = v.severity === 'warning' ? into.warnings : into.errors;
    target.push({ type: v.severity, code: v.code, message: subject + v.reason, ...at });
  }
}

/** The keys that hold a value: what a Contract judging only the presence of a key is given. */
function declared(node: object): Record<string, true> {
  return Object.fromEntries(Object.entries(node).filter(([, value]) => value).map(([key]) => [key, true]));
}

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
  pathItem: PathItem,
  operation: OperationObject,
  resolved: ResolvedOperation,
  spec: OpenAPISpec,
  at: { path: string; location: string },
  into: Diagnostics
) {
  // An operation cannot be both published and non-exportable.
  report(into, validatePublication({ operation: declared(operation) }), at);

  const { callbacks } = operation as unknown as Record<string, unknown>;
  const sections = [
    ['request', resolved.requestBody],
    ['response', resolved.responses],
    ['parameter', [resolved.parameters, pathItem.parameters]],
    ['callback', callbacks],
  ] as const;

  for (const [section, root] of sections) {
    checkReached(root, spec, section, at, into);
  }
}

/** Judge each marked definition `root` reaches, reporting each message once. */
function checkReached(
  root: unknown,
  spec: OpenAPISpec,
  section: string,
  at: { path: string; location: string },
  into: Diagnostics
) {
  const found: Diagnostics = { errors: [], warnings: [] };
  collectReachableComponents(root, spec, (node, component) => {
    const marked = publicationMarkers.filter(marker => node[marker]);
    if (marked.length === 0) return;
    const schema = component?.startsWith('schemas/') ? component.slice('schemas/'.length) : 'inline schema';
    const markers = Object.fromEntries(marked.map(marker => [marker, markerValue(node[marker])]));
    report(found, validatePublication({ [section]: markers }), at, `Public endpoint references ${section} schema "${schema}" `);
  });
  into.errors.push(...new Map(found.errors.map(error => [error.message, error])).values());
}

/** A set marker as a JSON value: a number as its truth, an object without its content. */
function markerValue(value: unknown): unknown {
  if (typeof value === 'number') return Boolean(value);
  return typeof value === 'object' ? {} : value;
}

/**
 * Check for allOf/oneOf/anyOf in public endpoint schemas (warning)
 */
function checkPublicEndpointComposition(
  resolved: ResolvedOperation,
  spec: OpenAPISpec,
  at: { path: string; location: string },
  into: Diagnostics,
  judged: Map<string, CheckViolation[]>
) {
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
    let answer = judged.get(schemaName);
    if (answer === undefined) {
      const schema = spec.components?.schemas?.[schemaName];
      const violations: CheckViolation[] = !schema || isReference(schema) ? [] : validatePublication({ component: declared(schema) });
      judged.set(schemaName, answer = violations);
    }
    report(into, answer, at, `Public endpoint uses schema "${schemaName}" `);
  }
}

/**
 * Check if x-private properties are in required array
 * This is a warning because it may indicate a design issue
 * (the schema cannot be promoted to public use without removing the property)
 */
function checkPrivateInRequired(schemaName: string, schema: SchemaObject, into: Diagnostics) {
  if (!schema.properties || !schema.required) return;

  const required: string[] = [];
  const properties: Array<[string, { reference: boolean; private: boolean }]> = [];
  for (const name of schema.required) {
    required.push(String(name));
    const property = schema.properties[name];
    if (property) {
      properties.push([name, { reference: isReference(property), private: Boolean((property as SchemaObject)['x-private']) }]);
    }
  }

  report(into, validateComponentSchema({ name: schemaName, required, properties: Object.fromEntries(properties) }),
    { location: `components/schemas/${schemaName}` });
}

/** 参照先は同一文書の定義が揃ってから照合する。 */
// @implements FR-602
function checkEventRef(raw: unknown, path: string, location: string, into: Diagnostics, eventDefs: Record<string, unknown>) {
  if (!raw || typeof raw !== 'object' || !('$ref' in raw)) return;

  const ref = raw.$ref;
  const parsed = typeof ref === 'string' ? parseComponentRef(ref) : null;
  if (typeof ref !== 'string' || parsed?.section !== 'x-event-defs') return;

  const key = parsed.name;
  const found = key !== undefined && key in eventDefs;
  report(into, validateEventRef({ ref, ...(key === undefined ? {} : { key }), found, defined: found ? [] : Object.keys(eventDefs) }),
    { path, location });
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
  op: OperationObject, path: string, location: string, into: Diagnostics,
  definitions: Record<string, unknown>, screen: boolean | undefined, get?: ResolvedOperation,
) {
  const reportAt = (violation: CheckViolation, at = path) => report(into, [violation], { path: at, location });
  if (!screen) {
    const api = validateApi(op);
    // required と pattern の評価順に依存せず、service を method より先に報告する。
    if (api.length) {
      for (const v of api) if (v.code?.endsWith('_SERVICE')) reportAt(v);
      for (const v of api) if (v.code?.endsWith('_METHOD')) reportAt(v);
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
    else reportAt(issue);
  }
  if (conflict) reportAt(conflict);
  if (inline) reportAt(inline);
  checkEventRef(op['x-event'], path, location, into, definitions);
  if (!get) return;

  for (const [name, link] of Object.entries(links ?? {})) {
    const raw = link['x-event'];
    if (raw == null) continue;
    const at = path + '.responses.200.links.' + name;
    for (const issue of validateScreen({ 'x-event': raw })) reportAt(issue, at);
    checkEventRef(raw, at, location, into, definitions);
  }
  const items = op['x-interactions'];
  if (!items) return;
  if (!Array.isArray(items)) {
    for (const issue of interactions) reportAt(issue);
    return;
  }
  let next = 0;
  for (const [index, item] of items.entries()) {
    const at = path + '.x-interactions[' + index + ']';
    while (interactions[next]?.path?.split('/')[2] === String(index)) {
      const issue = interactions[next++];
      reportAt(issue, issue.path?.endsWith('/x-event') ? at : path);
    }
    checkEventRef(item?.['x-event'], at, location, into, definitions);
  }
}
