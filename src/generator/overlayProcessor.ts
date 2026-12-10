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
import { formatPropertyKey, markerTypeName, parameterTsType } from '../ssot/naming.js';
import { renderOutputs } from '../ssot/write.js';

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
function operationKey(apiPath: string, method: string): string {
  return `${method} ${apiPath}`;
}

/** The operation the key `key` of {@link ExtensionInfo.appliesTo} names ({@link operationKey}). */
export function operationOfKey(key: string): { path: string; method: string } {
  const at = key.indexOf(' ');
  return { method: key.slice(0, at), path: key.slice(at + 1) };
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

/** The Renderer Contract of overlays/index.ts of a contract package. */
export const OVERLAYS_RENDERER = 'renderers/overlays.renderer.yaml';

/** An overlay as the template of overlays/index.ts reads it. */
interface OverlayTypesInput {
  name: string;
  key: string;
  parameters: Array<{ name: string; required: boolean; type: string; description?: string }>;
  responses: string[];
}

/** The input of the Renderer Contract of overlays/index.ts (renderers/overlays.renderer.yaml). */
interface OverlayInterfacesInput {
  markers: Array<{ marker: string; typeName: string; overlays: OverlayTypesInput[] }>;
  markerless: OverlayTypesInput[];
  registry: OverlayTypesInput[];
  infos: Array<{ key: string; name: string; marker?: string; parameterNames: string; responseNames: string }>;
}

/** The overlay `info` as the template of its input and handler types reads it. */
function overlayTypesInput(info: ExtensionInfo): OverlayTypesInput {
  return {
    name: info.name,
    key: formatPropertyKey(info.name),
    parameters: info.injectedParameters.map((param) => ({
      name: param.name,
      required: Boolean(param.required),
      type: parameterTsType(param),
      ...(param.description ? { description: param.description } : {}),
    })),
    responses: Object.keys(info.injectedResponses),
  };
}

/**
 * The input of overlays/index.ts for the overlays `extensionInfo`: the overlays grouped by the marker their target
 * selects on (a marker block types the marker's own value union, so an overlay selected by `$.paths[*][*]` — which
 * has no marker — has no block), the registry of every overlay, and each overlay by its key.
 */
export function overlayInterfacesInput(extensionInfo: Map<string, ExtensionInfo>): OverlayInterfacesInput {
  const markers: OverlayInterfacesInput['markers'] = [];
  const markerless: OverlayTypesInput[] = [];
  for (const info of extensionInfo.values()) {
    if (!info.marker) {
      markerless.push(overlayTypesInput(info));
      continue;
    }
    let group = markers.find((m) => m.marker === info.marker);
    if (!group) markers.push((group = { marker: info.marker, typeName: markerTypeName(info.marker), overlays: [] }));
    group.overlays.push(overlayTypesInput(info));
  }
  return {
    markers,
    markerless,
    registry: [...markers.flatMap((m) => m.overlays), ...markerless],
    infos: [...extensionInfo].map(([key, info]) => ({
      key,
      name: info.name,
      ...(info.marker ? { marker: info.marker } : {}),
      parameterNames: JSON.stringify(info.injectedParameters.map((p) => p.name)),
      responseNames: JSON.stringify(Object.keys(info.injectedResponses)),
    })),
  };
}

/**
 * Generate TypeScript interfaces for overlays (renderers/overlays.renderer.yaml)
 * 
 * These interfaces are HTTP-agnostic. The HTTP layer (routes template)
 * extracts parameters from the request and passes them to overlay handlers.
 */
export async function generateExtensionInterfaces(
  extensionInfo: Map<string, ExtensionInfo>
): Promise<string> {
  const [content] = await renderOutputs(OVERLAYS_RENDERER, [overlayInterfacesInput(extensionInfo)]);
  return content!;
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

