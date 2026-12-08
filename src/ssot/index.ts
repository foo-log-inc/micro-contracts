/**
 * The path of micro-contracts to ssot-contracts: reading a document of a project through its Contract, and checking
 * it against the Contract. The Contracts are those of contracts/ (embedded), the bindings those of
 * contracts/ssot.config.yaml (src/ssot/config.ts) and the Behaviors those generated beforehand
 * (src/generated/behaviors/), so that a run needs neither `typescript` nor a file of the package.
 */
import fs from 'fs';
import { generate, resolve, resolveInstance, validate, type ResolvedContract, type ValidateReport } from 'ssot-contracts';
import { parseYaml, type CheckViolation } from 'ssot-contracts/check';
import { compiledBehaviors, validators } from '../generated/behaviors/index.js';
import { sourcePath, type BindingOptions, type DocumentKind } from './config.js';
import { CONFIG_VALUE_FILE, configValueSource, contractsSource, documentSource, jsonValue, type DocumentInput } from './source.js';
import type { ModuleConfig, ModuleDefaults, MultiModuleConfig } from '../generated/contract-types.js';
import type { ResolvedModuleConfig } from '../types.js';
import { configError, guardrailsError, moduleError, overlayActionError, overlayError } from './diagnostics.js';

export type { DocumentKind } from './config.js';
export type { DocumentInput } from './source.js';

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
  config: 'micro.config@1.0.0',
  guardrails: 'micro.guardrails@1.0.0',
  overlay: 'micro.overlay@1.0.0',
};

/**
 * The violations of `value`, a document of `kind`, against its Contract: the synchronous check of one value that
 * compile-behaviors generates beforehand (src/generated/behaviors/), with the Contract's violation declarations.
 */
function checkDocument(kind: keyof typeof CHECKED, value: unknown): CheckViolation[] {
  return validators[CHECKED[kind]](jsonValue(value));
}

/**
 * The document of the YAML (or JSON) file `file`, read by the parser of ssot-contracts. A file of no document is
 * `null`; a file of more than one document is an error, as a project file is one document.
 */
export function readYamlFile(file: string): unknown {
  const documents = parseYaml(fs.readFileSync(file, 'utf-8'), file);
  if (documents.length > 1) {
    throw new Error(`${file} holds ${documents.length} YAML documents; a micro-contracts file holds one.`);
  }
  return documents[0] ?? null;
}

/**
 * Check a project configuration of the multi-module format against its Contract (micro.config): a key the format
 * does not have, or has removed, and a value of a type the format does not take, fail loudly instead of being
 * silently ignored.
 */
export function validateConfigKeys(config: unknown): void {
  const error = configError(checkDocument('config', config));
  if (error) throw error;
}

/** Check the guardrails configuration read from `file` against its Contract (micro.guardrails). */
export function validateGuardrailsConfig(file: string, config: unknown): void {
  const error = guardrailsError(file, checkDocument('guardrails', config));
  if (error) throw error;
}

/**
 * The check of an overlay read from `file` against its Contract (micro.overlay): the error of the document outside
 * its actions, and the error of each action, which the action reports when it is applied.
 */
export function checkOverlay(file: string, overlay: unknown): { error?: Error; actionError(index: number, action: Record<string, unknown>): Error | undefined } {
  const violations = checkDocument('overlay', overlay);
  return {
    error: overlayError(file, violations),
    actionError: (index, action) => overlayActionError(file, index, action, violations),
  };
}


/**
 * Every module of `config` as the generator reads it, in the order of `config.modules`: composed with the defaults
 * it inherits, the built-in defaults and its name in place of {module} (the compose of the binding of the
 * configuration, contracts/ssot.config.yaml), then read by the operation resolvedModules of micro.config. Throws
 * when the configuration is not of its format, and for the first module, in order, with an output that names no file
 * or no template.
 */
export async function resolveModules(config: MultiModuleConfig): Promise<ResolvedModuleConfig[]> {
  validateConfigKeys(config);
  const source = configValueSource(config);
  const [document] = resolveInstance(source, { instance: CONFIG_VALUE_FILE }).documents;
  const modules = (document.value as unknown as MultiModuleConfig).modules;
  for (const [name, module] of Object.entries(modules)) {
    const error = moduleError(name, Object.keys(module.outputs ?? {}), validators['micro.module@1.0.0'](module));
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
