/**
 * The path of micro-contracts to ssot-contracts: reading a document of a project through its Contract, and checking
 * it against the Contract. The Contracts are those of contracts/ (embedded), the bindings those of
 * contracts/ssot.config.yaml (src/ssot/config.ts) and the Behaviors those generated beforehand
 * (src/generated/behaviors/), so that a run needs neither `typescript` nor a file of the package.
 */
import fs from 'fs';
import path from 'path';
import { generate, loadInstances, resolve, resolveInstance, validate, type ResolvedContract, type ValidateReport } from 'ssot-contracts';
import { parseYaml, type CheckViolation } from 'ssot-contracts/check';
import { compiledBehaviors, validators } from '../generated/behaviors/index.js';
import { KeptByText } from './kept.js';
import { NOTHING_FILE, YAML_RULES, overlayRules, overlayTarget, overlayValue, sourcePath, type BindingOptions, type DocumentKind, type OverlayTarget } from './config.js';
import {
  CONFIG_VALUE_FILE,
  OPENAPI_VALUE_FILE,
  configValueSource,
  contractsSource,
  documentSource,
  jsonValue,
  type DocumentInput,
} from './source.js';
import type { ModuleConfig, ModuleDefaults, MultiModuleConfig } from '../generated/contract-types.js';
import type { OpenAPISpec, ResolvedModuleConfig } from '../types.js';
import {
  configError,
  guardrailsError,
  moduleError,
  overlayActionError,
  overlayCollision,
  overlayError,
  overlayLayError,
  pointerTokens,
} from './diagnostics.js';

export type { DocumentKind } from './config.js';
export { withModuleInputsFromConfigDir } from './config.js';
export type { DocumentInput } from './source.js';
export { resolveOperations, resolveParameterLists } from './operations.js';
export type { ResolvedOperations } from './operations.js';

/** A violation of a Contract, as ssot-contracts reports it. */
export type Violation = ValidateReport['violations'][number];

/**
 * The documents of the file `input.file` of `kind` as ssot-contracts reads them (YAML, of the JSON data model), in
 * the order of the file. Throws `ResolveError` when the file cannot be read or is not YAML of the JSON data model.
 */
export function readDocuments(kind: DocumentKind, input: DocumentInput, options: BindingOptions = {}): Record<string, unknown>[] {
  const source = documentSource(kind, input, options);
  return resolveInstance(source, { instance: sourcePath(input.file) }).documents.map((d) => d.value);
}

/** The violations of the document `input` of `kind` against the Contracts that bind it. */
export async function validateDocument(kind: DocumentKind, input: DocumentInput, options: BindingOptions = {}): Promise<Violation[]> {
  const report = await validate(documentSource(kind, input, options), {}, { behaviors: compiledBehaviors });
  return report.violations;
}

/** The Contract with the id `contract` (`<id>` or `<id>@<version>`), its lineage resolved. */
export function resolveContract(contract: string): ResolvedContract {
  return resolve(contractsSource(), { contract });
}

/** The Contracts a document of a project is checked against, by the kind of the document. */
const CHECKED: Readonly<Record<'config' | 'guardrails' | 'overlay', keyof typeof validators>> = {
  config: 'foo.log.contracts.micro.config@1.0.0',
  guardrails: 'foo.log.contracts.micro.guardrails@1.0.0',
  overlay: 'foo.log.contracts.micro.overlay@1.0.0',
};

/**
 * The violations of `value`, a document of `kind`, against its Contract: the synchronous check of one value that
 * compile-behaviors generates beforehand (src/generated/behaviors/), with the Contract's violation declarations.
 */
function checkDocument(kind: keyof typeof CHECKED, value: unknown): CheckViolation[] {
  return validators[CHECKED[kind]](jsonValue(value));
}

/**
 * The document of the YAML (or JSON) file `file`, read by the parser of ssot-contracts under the YAML rules of
 * contracts/ssot.config.yaml (YAML_RULES). A file of no document is `null`; a file of more than one document is an
 * error, as a project file is one document. The commands of a run read the same file in turn (the configuration, the
 * guardrails configuration, an overlay of several modules): a file of the same path and text is parsed once in a
 * process, and each read gets a copy of its document of its own (a reader may change it).
 */
export function readYamlFile(file: string): unknown {
  const text = fs.readFileSync(file, 'utf-8');
  return structuredClone(readFiles.of(`${path.resolve(file)}\n${text}`, () => oneDocument(file, parseYaml(text, file, YAML_RULES))));
}

/** The documents of the files readYamlFile read, by the path and the text of the file. */
const readFiles = new KeptByText<unknown>(64);

/** The one document of the file `file` of `documents`: `null` for none, an error for more than one. */
function oneDocument(file: string, documents: unknown[]): unknown {
  if (documents.length > 1) {
    throw new Error(`${file} holds ${documents.length} YAML documents; a micro-contracts file holds one.`);
  }
  return documents[0] ?? null;
}

/**
 * Check a project configuration of the multi-module format against its Contract (foo.log.contracts.micro.config): a key the format
 * does not have, or has removed, and a value of a type the format does not take, fail loudly instead of being
 * silently ignored.
 */
export function validateConfigKeys(config: unknown): void {
  const error = configError(checkDocument('config', config));
  if (error) throw error;
}

/** Check the guardrails configuration read from `file` against its Contract (foo.log.contracts.micro.guardrails). */
export function validateGuardrailsConfig(file: string, config: unknown): void {
  const error = guardrailsError(file, checkDocument('guardrails', config));
  if (error) throw error;
}

/**
 * The check of an overlay read from `file` against its Contract (foo.log.contracts.micro.overlay): the error of the document outside
 * its actions, and the error of each action, which the action reports when it is applied.
 */
function checkOverlay(file: string, overlay: unknown): { error?: Error; actionError(index: number, action: Record<string, unknown>): Error | undefined } {
  const violations = checkDocument('overlay', overlay);
  return {
    error: overlayError(file, violations),
    actionError: (index, action) => overlayActionError(file, index, action, violations),
  };
}

/**
 * The OpenAPI document at `file`, with every component it references in another file brought into its own
 * `components` (the compose of its binding: the reference becomes `#/components/<section>/<name>`), so that it
 * references nothing outside itself. A file that is not YAML or JSON by its extension is an error.
 */
export function loadOpenAPISpec(file: string): OpenAPISpec {
  const absolute = path.resolve(file);
  if (!/\.(yaml|yml|json)$/.test(absolute)) throw new Error(`Unsupported file format: ${absolute}`);
  return oneDocument(absolute, readDocuments('openapi', { file: absolute })) as OpenAPISpec;
}

/** An overlay file of a module: as configured (for messages), and its path. */
interface OverlayFile {
  file: string;
  path: string;
}

/** An action of an overlay, and the operations it was laid over. */
interface LaidAction extends OverlayTarget {
  /** The overlay file, as configured. */
  file: string;
  target: string;
  update?: Record<string, unknown>;
  'x-micro-contracts-overlay-name'?: string;
  /** The parameters of the update as they were laid: a $ref into another file as the reference into the document. */
  parameters: unknown[];
  /** The operations the action was laid over, in the order of the document (paths, then methods). */
  operations: { path: string; method: string }[];
}

/**
 * Lay the overlays `files` over the OpenAPI document `spec`, in order, under the collision policy `collision`: each
 * overlay checked against its Contract (foo.log.contracts.micro.overlay), each action converted into the rules of the compose of the
 * document (src/ssot/config.ts) and laid by ssot-contracts. An action reports its own violation and an unsupported
 * target before any rule is laid. Returns the document, each action with the operations it was laid over (the
 * records of the rules), and the collisions the policy warn reports.
 */
export function layOverlays(
  spec: OpenAPISpec,
  files: OverlayFile[],
  collision: 'error' | 'warn' | 'last-wins',
): { spec: OpenAPISpec; actions: LaidAction[]; warnings: string[] } {
  const rules: NonNullable<BindingOptions['overlays']> = [];
  // The overlays as their rules read them, and the empty object an action without an update lays.
  const values: { file: string; value: unknown }[] = [{ file: NOTHING_FILE, value: {} }];
  // Each action with the name its records carry, and where its update is (the origin of what it lays).
  const actions: (LaidAction & { name: string; filePath: string; index: number })[] = [];
  for (const { file, path: overlayPath } of files) {
    if (!fs.existsSync(overlayPath)) {
      // Skipping would generate artifacts without the overlay's injections (middleware, auth, headers) and still
      // report success.
      throw new Error(`Overlay file not found: ${file} (resolved to ${overlayPath})`);
    }
    const overlay = readYamlFile(overlayPath) as { actions: Record<string, unknown>[] };
    const check = checkOverlay(file, overlay);
    if (check.error) throw check.error;
    let index = 0;
    for (const action of overlay.actions) {
      const error = check.actionError(index, action);
      if (error) throw error;
      const { target, update } = action as { target: string; update?: Record<string, unknown> };
      // The name the records of the rules carry: the action, unique among the actions of the run.
      const at = `${file}#/actions/${index}`;
      const name = actions.some((a) => a.name === at) ? `${at} (${actions.length})` : at;
      const filePath = sourcePath(overlayPath);
      rules.push(...overlayRules(name, file, filePath, index, { target, update }, collision));
      const { marker, value } = overlayTarget(file, target);
      const overlayName = action['x-micro-contracts-overlay-name'] as string | undefined;
      actions.push({ name, filePath, index, file, target, update, marker, value, 'x-micro-contracts-overlay-name': overlayName, parameters: [], operations: [] });
      index++;
    }
    values.push({ file: overlayPath, value: overlayValue(overlay) });
  }

  let laid: ReturnType<typeof loadInstances>;
  try {
    laid = loadInstances(documentSource('openapi', { file: OPENAPI_VALUE_FILE, value: spec }, { overlays: rules }, values));
  } catch (error) {
    throw overlayLayError(error);
  }
  const document = laid.find((instance) => instance.pointer === '')!;
  const result = document.value as OpenAPISpec;
  const order = Object.keys(result.paths ?? {});
  for (const finding of document.findings.filter((f) => f.code === 'overlay-applied')) {
    const [, apiPath, method] = pointerTokens(finding.pointer) as [string, string, string];
    actions.find((action) => action.name === finding.name)!.operations.push({ path: apiPath, method });
  }
  for (const action of actions) {
    action.operations.sort((a, b) => order.indexOf(a.path) - order.indexOf(b.path));
    // A reference of the update is laid as the reference into the document that bundle makes of it: its fragment.
    action.parameters = ((action.update?.parameters ?? []) as unknown[]).map((parameter) =>
      isRef(parameter) ? { ...parameter, $ref: parameter.$ref.slice(parameter.$ref.indexOf('#')) } : parameter,
    );
  }
  // The collisions in the order of the actions, then of the operations (the order the actions were laid in).
  const actionOf = (origin?: { file: string; path: string }) =>
    actions.findIndex((a) => a.filePath === origin?.file && origin.path.startsWith(`/actions/${a.index}/`));
  const position = (pointer: string) => order.indexOf(pointerTokens(pointer)[1]!);
  const warnings = document.findings
    .filter((f) => f.code === 'overlay-collision')
    .sort((a, b) => actionOf(a.origin) - actionOf(b.origin) || position(a.pointer) - position(b.pointer))
    .map((f) => overlayCollision(f.message));
  return { spec: result, actions: actions.map(({ name: _n, filePath: _f, index: _i, ...action }) => action), warnings };
}

/** A value that is a reference: an object with a `$ref` string. */
function isRef(value: unknown): value is { $ref: string } {
  return value !== null && typeof value === 'object' && typeof (value as { $ref?: unknown }).$ref === 'string';
}


/**
 * Every module of `config` as the generator reads it, in the order of `config.modules`: composed with the defaults
 * it inherits, the built-in defaults and its name in place of {module} (the compose of the binding of the
 * configuration, contracts/ssot.config.yaml), then read by the operation resolvedModules of foo.log.contracts.micro.config. Throws
 * when the configuration is not of its format, and for the first module, in order, with an output that names no file
 * or no template.
 */
export async function resolveModules(config: MultiModuleConfig): Promise<ResolvedModuleConfig[]> {
  validateConfigKeys(config);
  const source = configValueSource(config);
  const [document] = resolveInstance(source, { instance: CONFIG_VALUE_FILE }).documents;
  const modules = (document.value as unknown as MultiModuleConfig).modules;
  for (const [name, module] of Object.entries(modules)) {
    const error = moduleError(name, Object.keys(module.outputs ?? {}), validators['foo.log.contracts.micro.module@1.0.0'](module));
    if (error) throw error;
  }

  // The one generate binding of contracts/ssot.config.yaml: the output of resolvedModules, one element per configuration.
  const report = await generate(source, { content: true }, { behaviors: compiledBehaviors });
  const resolved = (JSON.parse(report.files[0]!.content!) as ResolvedModuleConfig[][])[0]!;
  // An operation reads the members of a map in code point order (the order of behavior-contracts in every language):
  // the modules and their outputs are put back in the order the configuration declares them.
  return Object.keys(modules).map((name) => {
    const module = resolved.find((m) => m.name === name)!;
    const order = Object.keys(modules[name]!.outputs ?? {});
    return { ...module, outputs: [...module.outputs].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)) };
  });
}

/**
 * The module `moduleName` of the configuration `{ defaults, modules: { [moduleName]: moduleConfig } }`, as the
 * generator reads it (resolveModules).
 */
export async function resolveModuleConfig(
  moduleName: string,
  moduleConfig: ModuleConfig,
  defaults: ModuleDefaults = {},
): Promise<ResolvedModuleConfig> {
  const [resolved] = await resolveModules({ defaults, modules: { [moduleName]: moduleConfig } });
  return resolved!;
}
