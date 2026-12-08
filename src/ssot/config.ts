/**
 * The bindings of a run: the static bindings of contracts/ssot.config.yaml (embedded), with the file each binds
 * replaced by the file the run reads. This is the one place that turns a document of a micro-contracts project
 * into bindings of ssot-contracts; src/ssot/source.ts mounts them with the Contracts.
 */
import path from 'path';
import { parseYaml, type Config } from 'ssot-contracts';
import { CONTRACTS } from '../generated/contracts/index.js';

/** A binding of the configuration of ssot-contracts. */
type Binding = Config['instances'][number];

/** The documents of a micro-contracts project that Contracts describe. */
export type DocumentKind = 'config' | 'guardrails' | 'overlay' | 'openapi';

const CONFIG_FILE = 'contracts/ssot.config.yaml';
const [STATIC] = parseYaml(CONTRACTS[CONFIG_FILE]!, CONFIG_FILE) as [Config];

/**
 * The file each kind of document is bound under in contracts/ssot.config.yaml: the bindings of one document name
 * the same file, so the file tells which bindings belong to a kind.
 */
const BOUND_FILE: Readonly<Record<DocumentKind, string>> = {
  config: 'micro-contracts.config.yaml',
  guardrails: 'micro-contracts.guardrails.yaml',
  overlay: 'overlay.yaml',
  openapi: 'openapi.yaml',
};

/** The operations of a screen module are bound to the Contract of a screen instead. */
const OPERATION = 'micro.operation@1.0.0';
const SCREEN_OPERATION = 'micro.screen-operation@1.0.0';

/** The root of every source: the root of the file system, so that a file is read wherever it is. */
export const ROOT = path.resolve('/');

/**
 * The path of `file` (absolute, or relative to the working directory, as micro-contracts has always resolved the
 * files of a project) in a source: below the root of the file system, starting with `/` and with `/` as the
 * separator (the absolute path, as a source whose root is the root of the file system names its files).
 */
export function sourcePath(file: string): string {
  return `/${path.relative(ROOT, path.resolve(file)).split(path.sep).join('/')}`;
}

export interface BindingOptions {
  /** For an OpenAPI document: whether it is the document of a screen module (modules.<name>.screen). */
  screen?: boolean;
}

/** The bindings of the document of `kind` at `file` (relative to the root of a source). */
export function bindingsOf(kind: DocumentKind, file: string, options: BindingOptions = {}): Binding[] {
  return STATIC.instances
    .filter((binding) => binding.files?.[0] === BOUND_FILE[kind])
    .map(({ files: _files, ...binding }) => ({
      ...binding,
      contract: options.screen && binding.contract === OPERATION ? SCREEN_OPERATION : binding.contract,
      paths: [file],
    }));
}

/** A generate binding of the configuration of ssot-contracts. */
type GenerateBinding = NonNullable<Config['generate']>[number];

/**
 * The generate bindings of contracts/ssot.config.yaml, with their Renderer Contract read from `contractsDir` (where the
 * Contracts are mounted, in place of contracts/) and their output placed below `outputDir`. They run with `content`
 * only: src/ssot/ reads the output, and nothing is written.
 */
export function generateBindings(contractsDir: string, outputDir: string): GenerateBinding[] {
  return (STATIC.generate ?? []).map((binding) => ({
    ...binding,
    renderer: `${contractsDir}/${binding.renderer.slice('contracts/'.length)}`,
    output: `${outputDir}/${binding.output}`,
  }));
}
