/**
 * OpenAPI Overlay Processor
 * 
 * Implements OpenAPI Overlay Specification for cross-cutting concerns.
 * Parses overlays and applies transformations to OpenAPI specs.
 */

import fs from 'fs';
import path from 'path';
import { MICRO_CONTRACTS_OPERATION_EXTENSIONS, resolveParameter } from '../types.js';
import type { OpenAPISpec, OperationObject, ParameterObject, ReferenceObject, ResponseObject } from '../types.js';
import { bundleExternalRefs, parseYaml } from './specLoader.js';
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
}

/** Every key an overlay action may carry. Anything else is a typo or an invented setting. */
const ACTION_KEYS = ['target', 'description', 'update', 'x-micro-contracts-overlay-name'];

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
export function processOverlays(
  spec: OpenAPISpec,
  overlayConfig: OverlayConfig,
  basePath: string = process.cwd()
): OverlayResult {
  const result: OverlayResult = {
    spec: JSON.parse(JSON.stringify(spec)),  // Deep clone
    extensionInfo: new Map(),
    appliedOverlays: [],
    log: [],
  };

  const collision = overlayConfig.collision || 'error';
  const injectedKeys = new Map<string, { overlay: string; content: unknown }>();

  for (const overlayFile of overlayConfig.files) {
    const overlayPath = path.resolve(basePath, overlayFile);
    
    if (!fs.existsSync(overlayPath)) {
      // Skipping would generate artifacts without the overlay's injections
      // (middleware, auth, headers) and still report success.
      throw new Error(`Overlay file not found: ${overlayFile} (resolved to ${overlayPath})`);
    }

    const overlayContent = fs.readFileSync(overlayPath, 'utf-8');
    const overlay = parseYaml(overlayContent) as OverlaySpec;

    result.appliedOverlays.push(overlayFile);

    for (const action of overlay.actions) {
      applyAction(
        result,
        overlay,
        action,
        overlayFile,
        overlayPath,
        collision,
        injectedKeys
      );
    }
  }

  return result;
}

/**
 * Apply a single overlay action
 */
function applyAction(
  result: OverlayResult,
  _overlay: OverlaySpec,
  action: OverlayAction,
  overlayFile: string,
  overlayPath: string,
  collision: 'error' | 'warn' | 'last-wins',
  injectedKeys: Map<string, { overlay: string; content: unknown }>
): void {
  const { target, update } = action;

  validateAction(action, overlayFile);

  // Parse the target JSONPath pattern
  const parsed = parseTarget(target);
  if (!parsed) {
    // Returning here would apply nothing for this action and still succeed.
    throw new Error(
      `Overlay '${overlayFile}' has an unsupported target: ${target}. ` +
      `Supported form: $.paths[*][*][?(@.x-<marker> contains '<value>')]`
    );
  }

  // Find matching operations
  const matches = findMatchingOperations(result.spec, parsed);

  for (const match of matches) {
    const { path: apiPath, method, operation } = match;
    const changes: string[] = [];
    // The injected parameters as they resolve, for the overlay's handler input
    const declaredParams: ParameterObject[] = [];

    if (update) {
      // Apply updates (parameters, responses)
      for (const param of (update.parameters ?? []) as Array<ParameterObject | ReferenceObject>) {
        const injected = bundleExternalRefs(param, overlayPath, result.spec);
        const declared = resolveParameter(injected, result.spec, `overlay ${overlayFile}`);
        declaredParams.push(declared);
        const key = `${apiPath}:${method}:param:${declared.in}:${declared.name}`;
        checkCollision(key, injected, overlayFile, collision, injectedKeys);

        if (!operation.parameters) {
          operation.parameters = [];
        }
        // Replace the operation's parameter of the same name and location
        const existing = operation.parameters.findIndex(p => {
          const current = resolveParameter(p, result.spec, `${method.toUpperCase()} ${apiPath}`);
          return current.name === declared.name && current.in === declared.in;
        });
        if (existing >= 0) {
          operation.parameters[existing] = injected;
        } else {
          operation.parameters.push(injected);
        }
        changes.push(`+${declared.name} (${declared.in})`);
      }

      if (update.responses) {
        const responses = update.responses as Record<string, ResponseObject>;
        for (const [statusCode, response] of Object.entries(responses)) {
          const injectedResponse = bundleExternalRefs(response, overlayPath, result.spec);
          const key = `${apiPath}:${method}:response:${statusCode}`;
          checkCollision(key, injectedResponse, overlayFile, collision, injectedKeys);
          
          operation.responses[statusCode] = injectedResponse as ResponseObject;
          changes.push(`+${statusCode}`);
        }
      }

      for (const [key, value] of Object.entries(update)) {
        if (key === 'parameters' || key === 'responses') continue;
        const injectedValue = bundleExternalRefs(value, overlayPath, result.spec);
        const collisionKey = `${apiPath}:${method}:${key}`;
        checkCollision(collisionKey, injectedValue, overlayFile, collision, injectedKeys);
        (operation as unknown as Record<string, unknown>)[key] = injectedValue;
        changes.push(`+${key}`);
      }
    }

    // Log the application
    result.log.push({
      overlay: overlayFile,
      target,
      path: apiPath,
      method,
      changes,
    });

    // Extract extension info
    extractExtensionInfo(result.extensionInfo, parsed, action, declaredParams, apiPath, method);
  }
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
 * Find operations matching the parsed target
 */
interface MatchedOperation {
  path: string;
  method: string;
  operation: OperationObject;
}

function findMatchingOperations(
  spec: OpenAPISpec,
  parsed: ParsedTarget
): MatchedOperation[] {
  const matches: MatchedOperation[] = [];
  const methods = ['get', 'post', 'put', 'patch', 'delete'] as const;

  for (const [apiPath, pathItem] of Object.entries(spec.paths)) {
    for (const method of methods) {
      const operation = pathItem[method];
      if (!operation) continue;

      // Check if operation matches the target
      if (parsed.extensionMarker) {
        const extValue = (operation as unknown as Record<string, unknown>)[parsed.extensionMarker];
        
        if (!extValue) continue;
        
        if (parsed.extensionValue) {
          // Check if array contains the value
          if (Array.isArray(extValue)) {
            if (!extValue.includes(parsed.extensionValue)) continue;
          } else if (extValue !== parsed.extensionValue) {
            continue;
          }
        }
      }

      matches.push({ path: apiPath, method, operation });
    }
  }

  return matches;
}

/**
 * Check for collision and handle according to policy
 */
function checkCollision(
  key: string,
  content: unknown,
  overlayFile: string,
  collision: 'error' | 'warn' | 'last-wins',
  injectedKeys: Map<string, { overlay: string; content: unknown }>
): void {
  const existing = injectedKeys.get(key);
  
  if (existing) {
    const contentStr = JSON.stringify(content);
    const existingStr = JSON.stringify(existing.content);
    
    if (contentStr === existingStr) {
      // Identical content - idempotent, allow
      return;
    }
    
    const message = `Overlay collision at ${key}: ${existing.overlay} vs ${overlayFile}`;
    
    switch (collision) {
      case 'error':
        throw new Error(message);
      case 'warn':
        console.warn(`Warning: ${message}`);
        break;
      case 'last-wins':
        // Just overwrite
        break;
    }
  }
  
  injectedKeys.set(key, { overlay: overlayFile, content });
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
    // Avoid duplicates
    if (!info.injectedParameters.find(p => p.name === param.name)) {
      info.injectedParameters.push(param);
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

