/**
 * The path of micro-contracts to ssot-contracts: reading a document of a project through its Contract, and checking
 * it against the Contract. The Contracts are those of contracts/ (embedded), the bindings those of
 * contracts/ssot.config.yaml (src/ssot/config.ts) and the Behaviors those generated beforehand
 * (src/generated/behaviors/), so that a run needs neither `typescript` nor a file of the package.
 */
import { resolve, resolveInstance, validate, type ResolvedContract, type ValidateReport } from 'ssot-contracts';
import { compiledBehaviors } from '../generated/behaviors/index.js';
import { fromRoot, type BindingOptions, type DocumentKind } from './config.js';
import { contractsSource, documentSource, type DocumentInput } from './source.js';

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
