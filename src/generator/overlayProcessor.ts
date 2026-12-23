/**
 * OpenAPI Overlay Processor
 * 
 * Implements OpenAPI Overlay Specification for cross-cutting concerns.
 * Parses overlays and applies transformations to OpenAPI specs.
 */

import path from 'path';
import { isDeepStrictEqual } from 'node:util';
import type { SchemaV1 } from '../generated/composition/types.js';
import { MICRO_CONTRACTS_OPERATION_EXTENSIONS, isReference, resolveParameter } from '../types.js';
import type { OpenAPISpec, ParameterObject, ReferenceObject, ResponseObject, SchemaObject } from '../types.js';
import { rewriteSubschemas } from './subschemas.js';
import { composed, documentSource } from './specLoader.js';
import { composeDocuments } from '../generated/composition/bindings.js';
import { appliedOperations, overlayApplications } from '../composition/overlay.js';
import { commentText, formatPropertyKey, literalType } from './typeGenerator.js';

// =============================================================================
// Types
// =============================================================================

interface OverlaySpec {
  overlay: string;  // Version (e.g., "1.0.0")
  info: {
    title: string;
    version: string;
  };
  actions: OverlayAction[];
}

interface OverlayAction {
  target: string;  // JSONPath-like selector
  description?: string;
  update?: Record<string, unknown>;
  /** Explicit name for this overlay action (used for type generation) */
  'x-micro-contracts-overlay-name'?: string;
  'x-micro-contracts-overlay-after'?: boolean;
  'x-micro-contracts-overlay-provides'?: SchemaV1;
  'x-micro-contracts-overlay-uses'?: string[];
}

/** Every key an overlay action may carry. Anything else is a typo or an invented setting. */
const fields = ['after', 'provides', 'uses'] as const;
const ACTION_KEYS = ['target', 'description', 'update', 'x-micro-contracts-overlay-name',
  ...fields.map(field => 'x-micro-contracts-overlay-' + field)];

interface HookOptions {
  after?: boolean;
  provides?: SchemaV1;
  uses?: string[];
}

function mergeHookOptions(options: Map<string, HookOptions>, action: OverlayAction, parsed: ParsedTarget) {
  const name = action['x-micro-contracts-overlay-name'] || parsed.extensionValue;
  for (const field of fields) {
    const value = action[`x-micro-contracts-overlay-${field}`];
    if (value === undefined) continue;
    if (!name) throw new Error(`Overlay ${field} requires a handler name`);
    const key = parsed.extensionMarker ? `${parsed.extensionMarker}:${name}` : name;
    const known: HookOptions = options.get(key) ?? {};
    if ((field === 'after' && typeof value !== 'boolean') ||
        (field === 'provides' && (!value || typeof value !== 'object' || Array.isArray(value))) ||
        (field === 'uses' && (!Array.isArray(value) || value.some(v => typeof v !== 'string')))) {
      throw new Error(`Invalid overlay ${field} for ${key}`);
    }
    if (known[field] !== undefined && !isDeepStrictEqual(known[field], value)) {
      throw new Error(`Conflicting overlay ${field} for ${key}`);
    }
    options.set(key, { ...known, [field]: value });
  }
}

export interface ExtensionInfo extends HookOptions {
  /** Extension name (e.g., 'requireAuth', 'tenantIsolation') */
  name: string;
  /** Extension marker the target selects on (e.g., 'x-middleware'); absent for `$.paths[*][*]` */
  marker?: string;
  /** Operations the target selected, keyed by {@link operationKey} */
  appliesTo: Set<string>;
  /** 既存の TS handler は入力を名前で受け取る。 */
  injectedParameters: ParameterObject[];
  /** 同名で位置の異なる宣言がある場合だけ、元の宣言順で全位置を保持する。 */
  parametersByLocation?: ParameterObject[];
  /** Responses injected by this extension */
  injectedResponses: Record<string, ResponseObject>;
}

/**
 * Key an operation is recorded under in {@link ExtensionInfo.appliesTo}.
 *
 * The overlay target is the only thing that decides which operations an overlay
 * covers. Consumers read that decision back through this key instead of
 * re-deriving it from the operation's marker, which could not see an overlay
 * whose name differs from the marker value — or one selected by `$.paths[*][*]`,
 * which has no marker at all.
 */
export function operationKey(apiPath: string, method: string): string {
  return `${method} ${apiPath}`;
}

export interface OverlayResult {
  /** Transformed OpenAPI spec */
  spec: OpenAPISpec;
  /** Extension information extracted from overlays */
  extensionInfo: Map<string, ExtensionInfo>;
  /** List of applied overlays */
  appliedOverlays: string[];
  /** Application log */
  log: OverlayApplicationLog[];
}

interface OverlayApplicationLog {
  overlay: string;
  target: string;
  path: string;
  method: string;
  changes: string[];
}

export interface OverlayConfig {
  /** Collision policy: error | warn | last-wins */
  collision?: 'error' | 'warn' | 'last-wins';
  /** Overlay files to apply in order */
  files: string[];
}

// =============================================================================
// Overlay Processor
// =============================================================================

/**
 * Process overlays and apply to OpenAPI spec
 * 
 * A `$ref` into another file in an overlay is relative to the overlay file;
 * the component it reaches is brought into the spec.
 *
 * @param spec - Source OpenAPI spec
 * @param overlayConfig - Overlay configuration
 * @param basePath - Base path for resolving overlay file paths
 */
export function processOverlays(
  spec: OpenAPISpec,
  overlayConfig: OverlayConfig,
  basePath: string = process.cwd()
): OverlayResult {
  return applyOverlays(spec, overlayConfig, basePath, documentSource());
}

export function applyOverlays(
  spec: OpenAPISpec, overlayConfig: OverlayConfig, basePath: string, source: ReturnType<typeof documentSource>
): OverlayResult {
  const options = new Map<string, HookOptions>();
  const actions: Array<{
    file: string; index: number; overlay: string; action: OverlayAction; parsed: ParsedTarget;
  }> = [];
  for (const overlay of overlayConfig.files) {
    const file = path.resolve(basePath, overlay);
    const doc = source.readOverlay(file, overlay) as OverlaySpec;
    for (const [index, action] of doc.actions.entries()) {
      validateAction(action, overlay);
      const parsed = parseTarget(action.target);
      if (!parsed) {
        throw new Error(
          `Overlay '${overlay}' has an unsupported target: ${action.target}. ` +
          `Supported form: $.paths[*][*][?(@.x-<marker> contains '<value>')]`
        );
      }
      mergeHookOptions(options, action, parsed);
      // update のない action も handler の適用を記録する。
      action.update ??= {};
      actions.push({ file, index, overlay, action, parsed });
    }
  }
  const applications = overlayApplications(spec.paths, actions, overlayConfig.collision);
  const doc = composed(composeDocuments([1], path.resolve(basePath, 'expanded.yaml'), [spec],
    source, undefined, { applications }));
  const result: OverlayResult = {
    spec: doc.spec, extensionInfo: new Map(), appliedOverlays: [...overlayConfig.files], log: [],
  };
  // 同じ action が選んだ全操作で、宣言引数の解決結果を共有する。
  let previous = -1;
  let parameters: ParameterObject[] = [];
  let changes: string[] = [];
  for (const match of appliedOperations(result.spec, doc.findings)) {
    const { overlay, parsed, action } = actions[match.action];
    if (previous !== match.action) {
      previous = match.action;
      const update = action.update!;
      parameters = ((update.parameters ?? []) as Array<ParameterObject | ReferenceObject>).map(param => {
        if (isReference(param)) return resolveParameter(localReference(param), result.spec, `overlay ${overlay}`);
        return param.schema ? { ...param, schema: handlerSchema(param.schema) } : param;
      });
      changes = [
        ...parameters.map(p => `+${p.name} (${p.in})`),
        ...Object.keys(update.responses ?? {}).map(status => '+' + status),
        ...Object.keys(update).filter(k => k !== 'parameters' && k !== 'responses').map(k => '+' + k),
      ];
    }
    result.log.push({ overlay, target: action.target, path: match.path, method: match.method, changes: [...changes] });
    extractExtensionInfo(result.extensionInfo, parsed, action, parameters, match.path, match.method);
  }
  for (const [key, meta] of options) {
    const info = result.extensionInfo.get(key);
    if (info) Object.assign(info, meta);
  }
  return result;
}

// 後続の action で上書きされても handler には宣言時の引数を渡す。
// 参照先は合成時に取り込まれており、ここでは参照の表記だけを文書内にそろえる。
function localReference(ref: ReferenceObject): ReferenceObject {
  return { ...ref, $ref: ref.$ref.slice(ref.$ref.indexOf('#')) };
}

function handlerSchema(schema: SchemaObject | ReferenceObject): SchemaObject | ReferenceObject {
  if (isReference(schema)) return localReference(schema);
  return Object.fromEntries(Object.entries(schema).map(([key, value]) =>
    [key, rewriteSubschemas(key, value, handlerSchema)]));
}

/**
 * Reject action keys and injected extensions that nothing reads.
 *
 * An overlay that is accepted but does nothing is the worst outcome: the
 * declaration sits in the spec repository looking enforced while the generated
 * code carries none of it.
 */
function validateAction(action: OverlayAction, overlayFile: string): void {
  const unknownKeys = Object.keys(action).filter(key => !ACTION_KEYS.includes(key));
  if (unknownKeys.length > 0) {
    throw new Error(
      `Overlay '${overlayFile}' has unsupported action ${unknownKeys.length === 1 ? 'key' : 'keys'}: ` +
      `${unknownKeys.join(', ')}. Supported keys: ${ACTION_KEYS.join(', ')}. ` +
      `Narrow an overlay through its target, not through a key the generator does not read.`
    );
  }

  for (const key of Object.keys(action.update ?? {})) {
    if (key.startsWith('x-micro-contracts-') && !MICRO_CONTRACTS_OPERATION_EXTENSIONS.includes(key)) {
      throw new Error(
        `Overlay '${overlayFile}' injects '${key}', which nothing reads. ` +
        `The x-micro-contracts-* namespace belongs to the generator; injectable keys are ` +
        `${MICRO_CONTRACTS_OPERATION_EXTENSIONS.join(', ')}. ` +
        `To generate handlers for the selected operations, name the action with ` +
        `x-micro-contracts-overlay-name; to carry your own data, use your own x-* key.`
      );
    }
  }
}

/**
 * Parse overlay target into structured format
 * Supports: $.paths[*][*][?(@.x-ext contains 'value')]
 */
interface ParsedTarget {
  extensionMarker?: string;
  extensionValue?: string;
}

function parseTarget(target: string): ParsedTarget | null {
  // Pattern: $.paths[*][*][?(@.x-ext contains 'value')]
  const containsMatch = target.match(
    /\$\.paths\[\*\]\[\*\]\[\?\(@\.(x-[a-z-]+)\s+contains\s+'([^']+)'\)\]/
  );
  
  if (containsMatch) {
    return {
      extensionMarker: containsMatch[1],
      extensionValue: containsMatch[2],
    };
  }

  // Pattern: $.paths[*][*][?(@.x-ext)]
  const existsMatch = target.match(
    /\$\.paths\[\*\]\[\*\]\[\?\(@\.(x-[a-z-]+)\)\]/
  );
  
  if (existsMatch) {
    return {
      extensionMarker: existsMatch[1],
    };
  }

  // Simple pattern: $.paths[*][*]
  if (target === '$.paths[*][*]') {
    return {};
  }

  return null;
}

/**
 * Extract extension information from overlay action
 */
function extractExtensionInfo(
  extensionInfo: Map<string, ExtensionInfo>,
  parsed: ParsedTarget,
  action: OverlayAction,
  injectedParameters: ParameterObject[],
  apiPath: string,
  method: string
): void {
  // The name is what handlers, interfaces and the registry are generated under.
  // A marker target names itself through the value it selects on; `$.paths[*][*]`
  // has no such value, so an action that wants handlers says so with
  // x-micro-contracts-overlay-name. An unnamed action injects into the spec only
  // (see examples/spec/_shared/overlays/correlation-id.overlay.yaml).
  const overlayName = action['x-micro-contracts-overlay-name'] || parsed.extensionValue;
  if (!overlayName) return;

  const key = parsed.extensionMarker ? `${parsed.extensionMarker}:${overlayName}` : overlayName;

  if (!extensionInfo.has(key)) {
    extensionInfo.set(key, {
      name: overlayName,
      marker: parsed.extensionMarker,
      appliesTo: new Set(),
      injectedParameters: [],
      injectedResponses: {},
    });
  }

  const info = extensionInfo.get(key)!;
  info.appliesTo.add(operationKey(apiPath, method));
  
  for (const param of injectedParameters) {
    const current = info.injectedParameters.find(p => p.name === param.name);
    if (!current) {
      info.injectedParameters.push(param);
      info.parametersByLocation?.push(param);
    } else if (current.in !== param.in) {
      const all = info.parametersByLocation ??= [...info.injectedParameters];
      if (!all.some(p => p.name === param.name && p.in === param.in)) all.push(param);
    }
  }
  
  if (action.update?.responses) {
    const responses = action.update.responses as Record<string, ResponseObject>;
    Object.assign(info.injectedResponses, responses);
  }
}

// =============================================================================
// Overlay Interface Generation
// =============================================================================

/**
 * Generate TypeScript interfaces for overlays
 * 
 * These interfaces are HTTP-agnostic. The HTTP layer (routes template)
 * extracts parameters from the request and passes them to overlay handlers.
 */
export function generateExtensionInterfaces(
  extensionInfo: Map<string, ExtensionInfo>
): string {
  const lines: string[] = [];
  
  lines.push('/**');
  lines.push(' * Overlay Interfaces');
  lines.push(' * Auto-generated from overlay specifications');
  lines.push(' * DO NOT EDIT MANUALLY');
  lines.push(' * ');
  lines.push(' * These interfaces are HTTP-agnostic. Overlay handlers receive');
  lines.push(' * extracted parameters and return success/failure with optional context.');
  lines.push(' */');
  lines.push('');

  // Generate common result type
  lines.push('// =============================================================================');
  lines.push('// Common Types');
  lines.push('// =============================================================================');
  lines.push('');
  lines.push('/**');
  lines.push(' * Result returned by overlay handlers');
  lines.push(' * - success: true → continue to next handler/service');
  lines.push(' * - success: false → return error response');
  lines.push(' */');
  lines.push('export interface OverlayResult<TContext = unknown> {');
  lines.push('  success: boolean;');
  lines.push('  error?: {');
  lines.push('    status: number;');
  lines.push('    message: string;');
  lines.push('    code?: string;');
  lines.push('  };');
  lines.push('  /** Context passed to subsequent handlers and service */');
  lines.push('  context?: TContext;');
  lines.push('}');
  lines.push('');

  // Group by marker. A marker block types the marker's own value union, so an
  // overlay selected by `$.paths[*][*]` — which has no marker — has no block.
  const byMarker = new Map<string, ExtensionInfo[]>();
  const markerless: ExtensionInfo[] = [];
  for (const info of extensionInfo.values()) {
    if (!info.marker) {
      markerless.push(info);
      continue;
    }
    if (!byMarker.has(info.marker)) {
      byMarker.set(info.marker, []);
    }
    byMarker.get(info.marker)!.push(info);
  }

  // Generate interfaces for each marker
  for (const [marker, extensions] of byMarker) {
    // A marker like 'x-middleware' names its types without the 'x-' prefix: 'Middleware'
    const markerName = overlayTypeName(marker.replace(/^x-/, ''));
    
    lines.push(`// =============================================================================`);
    lines.push(`// ${markerName} Overlays`);
    lines.push(`// =============================================================================`);
    lines.push('');

    // Generate value type
    const values = extensions.map(e => literalType(e.name)).join(' | ');
    lines.push(`export type ${markerName}Value = ${values};`);
    lines.push('');

    // Generate input and handler types for each extension
    for (const ext of extensions) {
      pushOverlayTypes(lines, ext);
    }

    // Generate registry interface
    const registryName = `${markerName}Registry`;
    lines.push(`/**`);
    lines.push(` * Registry interface for ${marker} overlay handlers`);
    lines.push(` */`);
    lines.push(`export interface ${registryName} {`);
    for (const ext of extensions) {
      lines.push(`  ${formatPropertyKey(ext.name)}: ${overlayTypeName(ext.name)}Overlay;`);
    }
    lines.push(`}`);
    lines.push('');
  }

  if (markerless.length > 0) {
    lines.push(`// =============================================================================`);
    lines.push(`// Overlays applied to every operation`);
    lines.push(`// =============================================================================`);
    lines.push('');

    for (const ext of markerless) {
      pushOverlayTypes(lines, ext);
    }
  }

  const allExtensions = [...[...byMarker.values()].flat(), ...markerless];

  // Generate unified OverlayRegistry (combines all markers)
  lines.push('// =============================================================================');
  lines.push('// Unified Overlay Registry');
  lines.push('// =============================================================================');
  lines.push('');
  lines.push('/**');
  lines.push(' * Combined registry interface for all overlay handlers');
  lines.push(' * Use this when a single handler registry is needed');
  lines.push(' */');
  lines.push('export interface OverlayRegistry {');
  for (const ext of allExtensions) {
    lines.push(`  ${formatPropertyKey(ext.name)}: ${overlayTypeName(ext.name)}Overlay;`);
  }
  lines.push('}');
  lines.push('');

  // Generate combined extension info type
  lines.push('// =============================================================================');
  lines.push('// Overlay Info (for templates)');
  lines.push('// =============================================================================');
  lines.push('');
  lines.push('export interface OverlayInfoMap {');
  for (const [key, info] of extensionInfo) {
    lines.push(`  ${literalType(key)}: {`);
    lines.push(`    name: ${literalType(info.name)};`);
    if (info.marker) {
      lines.push(`    marker: '${info.marker}';`);
    }
    lines.push(`    injectedParameters: ${JSON.stringify(info.injectedParameters.map(p => p.name))};`);
    lines.push(`    injectedResponses: ${JSON.stringify(Object.keys(info.injectedResponses))};`);
    lines.push(`  };`);
  }
  lines.push('}');
  lines.push('');

  return lines.join('\n');
}

/**
 * Emit the input and handler types for one overlay.
 *
 * Every overlay gets these, whether a marker or `$.paths[*][*]` selected it.
 */
function pushOverlayTypes(lines: string[], ext: ExtensionInfo): void {
  const inputName = `${overlayTypeName(ext.name)}OverlayInput`;
  const handlerName = `${overlayTypeName(ext.name)}Overlay`;

  // Generate input type from injected parameters
  lines.push(`/**`);
  lines.push(` * Input for ${commentText(ext.name)} overlay`);
  lines.push(` * Parameters extracted from HTTP request by the routes layer`);
  lines.push(` */`);
  lines.push(`export interface ${inputName} {`);

  if (ext.injectedParameters.length > 0) {
    for (const param of ext.injectedParameters) {
      const optional = param.required ? '' : '?';
      const tsType = parameterToTsType(param);
      if (param.description) {
        lines.push(`  /** ${commentText(param.description)} */`);
      }
      // Use OpenAPI parameter name as-is (quoted for names with special chars)
      lines.push(`  ${literalType(param.name)}${optional}: ${tsType};`);
    }
  } else {
    // No parameters - empty input
    lines.push(`  // No parameters required`);
  }
  lines.push(`}`);
  lines.push('');

  // Generate handler type
  lines.push(`/**`);
  lines.push(` * Handler for ${commentText(ext.name)} overlay`);
  if (Object.keys(ext.injectedResponses).length > 0) {
    lines.push(` * May return errors: ${Object.keys(ext.injectedResponses).join(', ')}`);
  }
  lines.push(` */`);
  lines.push(`export type ${handlerName} = (input: ${inputName}) => Promise<OverlayResult>;`);
  lines.push('');
}

/**
 * Convert parameter to TypeScript type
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

/**
 * The stem of the type names generated for an overlay (and its marker): the
 * name's words — the runs of characters an identifier can hold — each
 * capitalized and joined. 'tenant-isolation' -> 'TenantIsolation',
 * 'requireAuth' -> 'RequireAuth'.
 *
 * The one place an overlay name becomes part of a type name: the overlay
 * interfaces and the templates (through the `overlayTypeName` helper) both
 * use it, so a template names exactly the types generated.
 */
export function overlayTypeName(name: string): string {
  const stem = name
    .split(/[^A-Za-z0-9_$]+/)
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');
  return /^[0-9]/.test(stem) ? `_${stem}` : stem;
}

// =============================================================================
// Utility Functions
// =============================================================================

/**
 * Format overlay application log for console output
 */
export function formatOverlayLog(result: OverlayResult): string {
  const lines: string[] = [];

  for (const overlay of result.appliedOverlays) {
    lines.push(`[overlay] Applying ${overlay}`);
    
    const overlayLogs = result.log.filter(l => l.overlay === overlay);
    for (const log of overlayLogs) {
      lines.push(`  → ${log.path} ${log.method.toUpperCase()}: ${log.changes.join(', ')}`);
    }
  }

  return lines.join('\n');
}
