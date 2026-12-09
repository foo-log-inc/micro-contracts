/**
 * OpenAPI overlays: what laying the overlays of a module over its OpenAPI document gives the generator, and the
 * interfaces generated for them.
 *
 * ssot-contracts lays the overlays (src/ssot/: each action is a rule of the compose of the binding of the document,
 * and records the operations it was laid over); this module reads those records into the extension information
 * and the log.
 */

import path from 'path';
import { layOverlays, resolveParameterLists } from '../ssot/index.js';
import type { OpenAPISpec, ParameterObject, ResponseObject } from '../types.js';
import { commentText, formatPropertyKey } from './typeGenerator.js';

// =============================================================================
// Types
// =============================================================================

export interface ExtensionInfo {
  /** Extension name (e.g., 'requireAuth', 'tenantIsolation') */
  name: string;
  /** Extension marker the target selects on (e.g., 'x-middleware'); absent for `$.paths[*][*]` */
  marker?: string;
  /** Operations the target selected, keyed by {@link operationKey} */
  appliesTo: Set<string>;
  /** Parameters injected by this extension */
  injectedParameters: ParameterObject[];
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
export async function processOverlays(
  spec: OpenAPISpec,
  overlayConfig: OverlayConfig,
  basePath: string = process.cwd()
): Promise<OverlayResult> {
  const laid = layOverlays(
    spec,
    overlayConfig.files.map(file => ({ file, path: path.resolve(basePath, file) })),
    overlayConfig.collision || 'error'
  );
  for (const warning of laid.warnings) {
    console.warn(`Warning: ${warning}`);
  }

  const result: OverlayResult = {
    spec: laid.spec,
    extensionInfo: new Map(),
    appliedOverlays: [...overlayConfig.files],
    log: [],
  };

  // The injected parameters as they resolve, for the overlay's handler input
  const laidActions = laid.actions.filter(action => action.operations.length > 0);
  const injected = await resolveParameterLists(
    result.spec,
    laidActions.map(action => ({ location: `overlay ${action.file}`, parameters: action.parameters }))
  );
  for (const [index, action] of laidActions.entries()) {
    const update = action.update;
    const declaredParams = injected[index]!;
    const changes = update
      ? [
          ...declaredParams.map(param => `+${param.name} (${param.in})`),
          ...(update.responses ? Object.keys(update.responses).map(statusCode => `+${statusCode}`) : []),
          ...Object.keys(update).filter(key => key !== 'parameters' && key !== 'responses').map(key => `+${key}`),
        ]
      : [];

    for (const { path: apiPath, method } of action.operations) {
      result.log.push({ overlay: action.file, target: action.target, path: apiPath, method, changes });
      extractExtensionInfo(result.extensionInfo, action, declaredParams, apiPath, method);
    }
  }

  return result;
}

/**
 * Extract extension information from overlay action
 */
function extractExtensionInfo(
  extensionInfo: Map<string, ExtensionInfo>,
  action: {
    marker?: string;
    value?: string;
    update?: Record<string, unknown>;
    'x-micro-contracts-overlay-name'?: string;
  },
  injectedParameters: ParameterObject[],
  apiPath: string,
  method: string
): void {
  const { update } = action;
  if (!update) return;

  // The name is what handlers, interfaces and the registry are generated under.
  // A marker target names itself through the value it selects on; `$.paths[*][*]`
  // has no such value, so an action that wants handlers says so with
  // x-micro-contracts-overlay-name. An unnamed action injects into the spec only
  // (see examples/spec/_shared/overlays/correlation-id.overlay.yaml).
  const overlayName = action['x-micro-contracts-overlay-name'] || action.value;
  if (!overlayName) return;

  const key = action.marker ? `${action.marker}:${overlayName}` : overlayName;

  if (!extensionInfo.has(key)) {
    extensionInfo.set(key, {
      name: overlayName,
      marker: action.marker,
      appliesTo: new Set(),
      injectedParameters: [],
      injectedResponses: {},
    });
  }

  const info = extensionInfo.get(key)!;
  info.appliesTo.add(operationKey(apiPath, method));
  
  for (const param of injectedParameters) {
    // Avoid duplicates
    if (!info.injectedParameters.find(p => p.name === param.name)) {
      info.injectedParameters.push(param);
    }
  }
  
  if (update.responses) {
    const responses = update.responses as Record<string, ResponseObject>;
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
    const values = extensions.map(e => `'${e.name}'`).join(' | ');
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
    lines.push(`  '${key}': {`);
    lines.push(`    name: '${info.name}';`);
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
  lines.push(` * Input for ${ext.name} overlay`);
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
      lines.push(`  '${param.name}'${optional}: ${tsType};`);
    }
  } else {
    // No parameters - empty input
    lines.push(`  // No parameters required`);
  }
  lines.push(`}`);
  lines.push('');

  // Generate handler type
  lines.push(`/**`);
  lines.push(` * Handler for ${ext.name} overlay`);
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

