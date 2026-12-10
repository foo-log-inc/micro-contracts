/**
 * The sources of ssot-contracts of a run: the embedded Contracts and Renderer Contracts (the documents that
 * compile-behaviors parsed at build time, src/generated/behaviors/documents.js, with the resolutions of the Contracts)
 * and templates (src/generated/contracts/), mounted so that a run reads no file of the package and neither parses the
 * Contracts nor resolves them again, and the documents of the project, bound by src/ssot/config.ts. This is the one
 * place that builds a source; everything that asks ssot-contracts about a document goes through src/ssot/index.ts.
 */
import path from 'path';
import { directorySource, type Config, type Mount, type SpecSource } from 'ssot-contracts';
import { documents, resolutions } from '../generated/behaviors/documents.js';
import { TEXTS } from '../generated/contracts/index.js';
import {
  EMBEDDED,
  ROOT,
  LEAVES,
  YAML_RULES,
  bindingsOf,
  sourcePath,
  declarationBindings,
  dependencyBindings,
  generateBindings,
  operationBindings,
  outputBinding,
  outputBindings,
  publicBindings,
  templateBindings,
  reachBindings,
  type BindingOptions,
  type OutputPlan,
  type DocumentKind,
} from './config.js';

/** Where the embedded Contracts are mounted. */
const CONTRACTS_MOUNT = `${EMBEDDED}/contracts`;

/**
 * The configuration of a source of a run: the embedded Contracts, the YAML rules of contracts/ssot.config.yaml, the
 * bindings `instances` and the generate bindings `generate`.
 */
function sourceConfig(instances: Config['instances'], generate?: Config['generate']): Config {
  return { contracts: [CONTRACTS_MOUNT], yaml: YAML_RULES, leaves: { ...LEAVES }, instances, ...(generate === undefined ? {} : { generate }) };
}

/** The configurations of the sources whose bindings do not depend on the input (sharedConfig), by what they bind. */
const sharedConfigs = new Map<string, Config>();

/**
 * The configuration `key` names, made by `make` once in a process: the sources of the same bindings take the same
 * object, so that ssot-contracts checks their bindings once and shares the graph of the same document
 * (ssot-contracts docs/api.md, "1 つの process の中で 1 回だけ行う処理").
 */
function sharedConfig(key: string, make: () => Config): Config {
  let config = sharedConfigs.get(key);
  if (config === undefined) sharedConfigs.set(key, (config = make()));
  return config;
}

/**
 * The embedded files `files` (by their path in the repository) below the directory `directory`, by their path below it,
 * as a mount holds them: a document parsed at build time, or a text.
 */
function embeddedBelow<T>(files: Readonly<Record<string, T>>, directory: string): Record<string, T> {
  return Object.fromEntries(
    Object.entries(files)
      .filter(([file]) => file.startsWith(`${directory}/`) && file !== 'contracts/ssot.config.yaml')
      .map(([file, value]) => [file.slice(directory.length + 1), value]),
  );
}

/** The embedded Contracts and the definitions they share, below their directory, as the mount holds them. */
const CONTRACT_FILES: Readonly<Record<string, unknown>> = embeddedBelow(documents, 'contracts');

/**
 * The Leaf sources (LEAVES, embedded), each mounted at its path below the root (the path contracts/ssot.config.yaml
 * names it by, below the repository).
 */
const LEAF_MOUNTS: Readonly<Record<string, Mount>> = Object.fromEntries(
  Object.values(LEAVES).map((file) => [path.join(ROOT, file).split(path.sep).join('/'), { file: TEXTS[file]! }]),
);

/** The embedded Contracts and the Leaf sources, mounted where every source reads them. */
const CONTRACT_MOUNTS: Readonly<Record<string, Mount>> = { [CONTRACTS_MOUNT]: { files: CONTRACT_FILES }, ...LEAF_MOUNTS };

/**
 * The embedded Contracts, and the Renderer Contracts (renderers/) of the generate bindings of a source, each mounted
 * where it is in the repository below EMBEDDED (a generate binding names its Renderer Contract so: generateBindings).
 */
const GENERATE_MOUNTS: Readonly<Record<string, Mount>> = {
  ...CONTRACT_MOUNTS,
  [`${EMBEDDED}/renderers`]: { files: embeddedBelow(documents, 'renderers') },
};

/** The embedded templates (templates/): what the Renderer Contracts read, and the files written as they are. */
const TEMPLATE_FILES: Readonly<Record<string, string>> = embeddedBelow(TEXTS, 'templates');

/**
 * A source of a run: below the root of the file system (ROOT), with the configuration and the mounts of `options` and
 * the resolutions of the embedded Contracts recorded at build time, so that the Contracts are not resolved again.
 */
function runSource(options: { config: Config; mounts: Readonly<Record<string, Mount>> }): SpecSource {
  return directorySource(ROOT, { ...options, resolutions });
}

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
  const mounts: Record<string, Mount> = { ...CONTRACT_MOUNTS };
  for (const other of values) mounts[sourcePath(other.file)] = { file: jsonValue(other.value) };
  if ('value' in input) mounts[file] = { file: jsonValue(input.value) };
  return runSource({
    config: sourceConfig(bindingsOf(kind, file, options)),
    mounts,
  });
}

/** A source with the embedded Contracts and no document, for questions about the Contracts themselves. */
export function contractsSource(): SpecSource {
  return runSource({
    config: sharedConfig('contracts', () => sourceConfig([])),
    mounts: CONTRACT_MOUNTS,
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
  return runSource({
    config: sharedConfig('config resolvedModules', () =>
      sourceConfig(bindingsOf('config', CONFIG_VALUE_FILE), generateBindings('foo.log.contracts.micro.config@1.0.0', 'resolvedModules', EMBEDDED)),
    ),
    mounts: {
      ...GENERATE_MOUNTS,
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
  return openapiValueSource(spec, () => operationBindings(OPENAPI_VALUE_FILE), 'foo.log.contracts.micro.openapi@1.0.0', 'resolvedOperations');
}

/**
 * A source with the embedded Contracts and the OpenAPI document `spec` (a value in the JSON data model, already
 * composed) placed at OPENAPI_VALUE_FILE, bound by `instances`, with the generate binding of
 * contracts/ssot.config.yaml whose input is the operation `operation` of the Contract `contract`.
 */
function openapiValueSource(spec: unknown, instances: () => Config['instances'], contract: string, operation: string): SpecSource {
  return runSource({
    config: sharedConfig(`${contract} ${operation}`, () => sourceConfig(instances(), generateBindings(contract, operation, EMBEDDED))),
    mounts: {
      ...GENERATE_MOUNTS,
      [OPENAPI_VALUE_FILE]: { file: spec },
    },
  });
}

/**
 * A source with the embedded Contracts and the OpenAPI document `spec` (a value, already composed): bound as the
 * dependencies it declares are read, and by the generate binding that runs the operation declaredDependencies.
 */
export function declarationsSource(spec: unknown): SpecSource {
  return openapiValueSource(jsonValue(spec), () => declarationBindings(OPENAPI_VALUE_FILE), 'foo.log.contracts.micro.openapi@1.0.0', 'declaredDependencies');
}

/**
 * A source with the embedded Contracts and the OpenAPI document `spec` (a value, already composed): bound as what its
 * parts reach through $ref is read (foo.log.contracts.micro.reach), and by the generate binding that runs the operation reached.
 */
export function reachSource(spec: unknown): SpecSource {
  return openapiValueSource(jsonValue(spec), () => reachBindings(OPENAPI_VALUE_FILE), 'foo.log.contracts.micro.reach@1.0.0', 'reached');
}

/**
 * A source with the embedded Contracts and the OpenAPI document `document` (a value, already composed, with the input
 * of the templates at x-micro-contracts-template): bound as what the templates read of its operations is made
 * (foo.log.contracts.micro.template), and by the generate binding that runs the operation templateContext.
 */
export function templateSource(document: unknown): SpecSource {
  return openapiValueSource(jsonValue(document), () => templateBindings(OPENAPI_VALUE_FILE), 'foo.log.contracts.micro.template@1.0.0', 'templateContext');
}

/**
 * A source with the embedded Contracts and the OpenAPI document `spec` (a value, already composed): bound as its
 * published document is made (foo.log.contracts.micro.reach, with its path items, operations and tags), and by the generate binding that
 * runs the operation publicDocument.
 */
export function publicSource(spec: unknown): SpecSource {
  return openapiValueSource(jsonValue(spec), () => publicBindings(OPENAPI_VALUE_FILE), 'foo.log.contracts.micro.reach@1.0.0', 'publicDocument');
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
  const mounts: Record<string, Mount> = { ...GENERATE_MOUNTS, [configFile]: { file: jsonValue(config) } };
  for (const document of documents) mounts[sourcePath(document.file)] = { file: jsonValue(document.value) };
  return runSource({
    config: sourceConfig(dependencyBindings(configFile, documents.map((d) => sourcePath(d.file)), module), generateBindings('foo.log.contracts.micro.config@1.0.0', 'dependencies', EMBEDDED)),
    mounts,
  });
}

/** Where the inputs of the files a run writes are placed (a file of no directory of the disk). */
const OUTPUTS_VALUE_FILE = `${EMBEDDED}/micro-contracts.outputs.yaml`;

/**
 * A source with the embedded Contracts, Renderer Contracts and templates, the Renderer Contracts `renderers` (values,
 * each placed at its path below EMBEDDED: the Renderer Contract of a template a project configures), and the inputs of
 * the files `files` placed at OUTPUTS_VALUE_FILE (each the member of its index): by its generate bindings, one per file
 * (outputBinding), generate writes them. The root is the root of the file system, so that a file is written wherever
 * it is.
 */
export function outputsSource(files: (OutputPlan & { input: unknown })[], renderers: Record<string, unknown> = {}): SpecSource {
  const mounts: Record<string, Mount> = {};
  for (const [file, value] of Object.entries(renderers)) mounts[`${EMBEDDED}/${file}`] = { file: value };
  return runSource({
    config: sourceConfig(outputBindings(OUTPUTS_VALUE_FILE), files.map((file, index) => outputBinding(file, String(index), EMBEDDED))),
    mounts: {
      ...GENERATE_MOUNTS,
      [`${EMBEDDED}/templates`]: { files: TEMPLATE_FILES },
      ...mounts,
      [OUTPUTS_VALUE_FILE]: { file: jsonValue(Object.fromEntries(files.map((file, index) => [String(index), file.input]))) },
    },
  });
}

/** The text of the embedded file `file` of templates/ (its path in the repository): a file written as it is. */
export function templateText(file: string): string {
  const text = TEXTS[file];
  if (text === undefined) throw new Error(`${file} is not a file of templates/.`);
  return text;
}
