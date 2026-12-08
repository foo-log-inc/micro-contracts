/**
 * The path of micro-contracts to ssot-contracts: reading a document of a project through its Contract, and checking
 * it against the Contract. The Contracts are those of contracts/ (embedded), the bindings those of
 * contracts/ssot.config.yaml (src/ssot/config.ts) and the Behaviors those generated beforehand
 * (src/generated/behaviors/), so that a run needs neither `typescript` nor a file of the package.
 */
import fs from 'fs';
import { resolve, resolveInstance, validate, type ResolvedContract, type ValidateReport } from 'ssot-contracts';
import { parseYaml, type CheckViolation } from 'ssot-contracts/check';
import { compiledBehaviors, validators } from '../generated/behaviors/index.js';
import { fromRoot, type BindingOptions, type DocumentKind } from './config.js';
import { contractsSource, documentSource, type DocumentInput } from './source.js';
import { configError, guardrailsError, overlayActionError, overlayError } from './diagnostics.js';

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
  return resolveInstance(source, { instance: fromRoot(input.file) }).documents.map((d) => d.value);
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
  return validators[CHECKED[kind]](value);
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
