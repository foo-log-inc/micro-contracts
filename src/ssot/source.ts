/**
 * The sources of ssot-contracts of a run: the embedded Contracts (src/generated/contracts/, mounted, so that a run
 * reads no file of the package) and the documents of the project, bound by src/ssot/config.ts. This is the one place
 * that builds a source; everything that asks ssot-contracts about a document goes through src/ssot/index.ts.
 */
import path from 'path';
import { directorySource, type Mount, type SpecSource } from 'ssot-contracts';
import { CONTRACTS } from '../generated/contracts/index.js';
import {
  EMBEDDED,
  ROOT,
  bindingsOf,
  sourcePath,
  declarationBindings,
  dependencyBindings,
  generateBindings,
  operationBindings,
  reachBindings,
  type BindingOptions,
  type DocumentKind,
} from './config.js';

/** Where the embedded Contracts are mounted. */
const CONTRACTS_MOUNT = `${EMBEDDED}/contracts`;

/** The embedded Contracts and the definitions they share, below their directory, as the mount holds them. */
const CONTRACT_FILES: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(CONTRACTS)
    .filter(([file]) => file !== 'contracts/ssot.config.yaml')
    .map(([file, text]) => [file.slice('contracts/'.length), text]),
);

/** A document of a run: a file of the disk, or a value placed at a file (whose relative references it keeps). */
export type DocumentInput = { file: string } | { file: string; value: unknown };

/**
 * A source with the embedded Contracts and the document `input` of `kind`, bound by the bindings of its kind, and the
 * other documents `values` the bindings read (the overlays laid over an OpenAPI document), each placed at its file.
 */
export function documentSource(
  kind: DocumentKind,
  input: DocumentInput,
  options: BindingOptions = {},
  values: { file: string; value: unknown }[] = [],
): SpecSource {
  const file = sourcePath(input.file);
  const mounts: Record<string, Mount> = { [CONTRACTS_MOUNT]: { files: CONTRACT_FILES } };
  for (const other of values) mounts[sourcePath(other.file)] = { file: jsonValue(other.value) };
  if ('value' in input) mounts[file] = { file: jsonValue(input.value) };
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

/** Where an OpenAPI document given as a value is placed (a file of no directory of the disk). */
export const OPENAPI_VALUE_FILE = `${EMBEDDED}/openapi.yaml`;

/** Where a project configuration given as a value is placed (a file of no directory of the disk). */
export const CONFIG_VALUE_FILE = `${EMBEDDED}/micro-contracts.config.yaml`;

/**
 * A source with the embedded Contracts and the project configuration `config` (a value) placed at
 * CONFIG_VALUE_FILE: bound by the bindings of a configuration, which compose it, and by the generate bindings of
 * contracts/ssot.config.yaml, which run the operations that read it.
 */
export function configValueSource(config: unknown): SpecSource {
  return directorySource(ROOT, {
    config: {
      contracts: [CONTRACTS_MOUNT],
      instances: bindingsOf('config', CONFIG_VALUE_FILE),
      generate: generateBindings('micro.config@1.0.0', 'resolvedModules', CONTRACTS_MOUNT, EMBEDDED),
    },
    mounts: {
      [CONTRACTS_MOUNT]: { files: CONTRACT_FILES },
      [CONFIG_VALUE_FILE]: { file: jsonValue(config) },
    },
  });
}

/**
 * A source with the embedded Contracts and the OpenAPI document `spec` (a value in the JSON data model) placed at
 * OPENAPI_VALUE_FILE: bound as the operation resolvedOperations reads it, and by the generate binding of
 * contracts/ssot.config.yaml that runs it.
 */
export function operationsSource(spec: unknown): SpecSource {
  return openapiValueSource(spec, operationBindings(OPENAPI_VALUE_FILE), 'micro.openapi@1.0.0', 'resolvedOperations');
}

/**
 * A source with the embedded Contracts and the OpenAPI document `spec` (a value in the JSON data model, already
 * composed) placed at OPENAPI_VALUE_FILE, bound by `instances`, with the generate binding of
 * contracts/ssot.config.yaml whose input is the operation `operation` of the Contract `contract`.
 */
function openapiValueSource(spec: unknown, instances: ReturnType<typeof operationBindings>, contract: string, operation: string): SpecSource {
  return directorySource(ROOT, {
    config: {
      contracts: [CONTRACTS_MOUNT],
      instances,
      generate: generateBindings(contract, operation, CONTRACTS_MOUNT, EMBEDDED),
    },
    mounts: {
      [CONTRACTS_MOUNT]: { files: CONTRACT_FILES },
      [OPENAPI_VALUE_FILE]: { file: spec },
    },
  });
}

/**
 * A source with the embedded Contracts and the OpenAPI document `spec` (a value, already composed): bound as the
 * dependencies it declares are read, and by the generate binding that runs the operation declaredDependencies.
 */
export function declarationsSource(spec: unknown): SpecSource {
  return openapiValueSource(jsonValue(spec), declarationBindings(OPENAPI_VALUE_FILE), 'micro.openapi@1.0.0', 'declaredDependencies');
}

/**
 * A source with the embedded Contracts and the OpenAPI document `spec` (a value, already composed): bound as what its
 * parts reach through $ref is read (micro.reach), and by the generate binding that runs the operation reached.
 */
export function reachSource(spec: unknown): SpecSource {
  return openapiValueSource(jsonValue(spec), reachBindings(OPENAPI_VALUE_FILE), 'micro.reach@1.0.0', 'reached');
}

/**
 * `value` in the JSON data model that ssot-contracts reads: a member whose value is `undefined` (a JavaScript value a
 * caller of the library may pass) is absent, as in a document read from a file.
 */
export function jsonValue(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value ?? null)) as unknown;
}

/**
 * A source with the embedded Contracts, the project configuration `config` (a value, whose module files are named
 * from the working directory: it is placed there) and the OpenAPI documents `documents` of its modules (values, each
 * placed at its file): bound as the dependencies of the modules are read (every module, or only `module`), and by the
 * generate binding of contracts/ssot.config.yaml that reads them.
 */
export function dependenciesSource(config: unknown, documents: { file: string; value: unknown }[], module?: string): SpecSource {
  const configFile = sourcePath(path.join(process.cwd(), '.micro-contracts-dependencies.yaml'));
  const mounts: Record<string, Mount> = { [CONTRACTS_MOUNT]: { files: CONTRACT_FILES }, [configFile]: { file: jsonValue(config) } };
  for (const document of documents) mounts[sourcePath(document.file)] = { file: jsonValue(document.value) };
  return directorySource(ROOT, {
    config: {
      contracts: [CONTRACTS_MOUNT],
      instances: dependencyBindings(configFile, documents.map((d) => sourcePath(d.file)), module),
      generate: generateBindings('micro.config@1.0.0', 'dependencies', CONTRACTS_MOUNT, EMBEDDED),
    },
    mounts,
  });
}
