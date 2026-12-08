/**
 * The sources of ssot-contracts of a run: the embedded Contracts (src/generated/contracts/, mounted, so that a run
 * reads no file of the package) and the documents of the project, bound by src/ssot/config.ts. This is the one place
 * that builds a source; everything that asks ssot-contracts about a document goes through src/ssot/index.ts.
 */
import { directorySource, type Mount, type SpecSource } from 'ssot-contracts';
import { CONTRACTS } from '../generated/contracts/index.js';
import { ROOT, bindingsOf, fromRoot, type BindingOptions, type DocumentKind } from './config.js';

/** Where the embedded Contracts are mounted: a directory below the root that only the mount is read from. */
const CONTRACTS_MOUNT = '.micro-contracts-embedded/contracts';

/** The embedded Contracts and the definitions they share, below their directory, as the mount holds them. */
const CONTRACT_FILES: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(CONTRACTS)
    .filter(([file]) => file !== 'contracts/ssot.config.yaml')
    .map(([file, text]) => [file.slice('contracts/'.length), text]),
);

/** A document of a run: a file of the disk, or a value placed at a file (whose relative references it keeps). */
export type DocumentInput = { file: string } | { file: string; value: unknown };

/** A source with the embedded Contracts and the document `input` of `kind`, bound by the bindings of its kind. */
export function documentSource(kind: DocumentKind, input: DocumentInput, options: BindingOptions = {}): SpecSource {
  const file = fromRoot(input.file);
  const mounts: Record<string, Mount> = { [CONTRACTS_MOUNT]: { files: CONTRACT_FILES } };
  if ('value' in input) mounts[file] = { file: JSON.parse(JSON.stringify(input.value ?? null)) as unknown };
  return directorySource(ROOT, {
    config: { contracts: [CONTRACTS_MOUNT], instances: bindingsOf(kind, file, options) },
    mounts,
  });
}

/** A source with the embedded Contracts and no document, for questions about the Contracts themselves. */
export function contractsSource(): SpecSource {
  return directorySource(ROOT, {
    config: { contracts: [CONTRACTS_MOUNT], instances: [] },
    mounts: { [CONTRACTS_MOUNT]: { files: CONTRACT_FILES } },
  });
}
