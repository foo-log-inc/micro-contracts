/**
 * The bindings of a run: the static bindings of contracts/ssot.config.yaml (the document parsed at build time:
 * src/generated/behaviors/documents.js), with the file each binds replaced by the file the run reads. This is the one place that turns a document of a micro-contracts project
 * into bindings of ssot-contracts; src/ssot/source.ts mounts them with the Contracts.
 */
import path from 'path';
import type { Config, YamlOptions } from 'ssot-contracts';
import { documents } from '../generated/behaviors/documents.js';

/** A binding of the configuration of ssot-contracts. */
type Binding = Config['instances'][number];

/** The documents of a micro-contracts project that Contracts describe. */
export type DocumentKind = 'config' | 'guardrails' | 'overlay' | 'openapi' | 'lint';

const CONFIG_FILE = 'contracts/ssot.config.yaml';
const STATIC = documents[CONFIG_FILE] as Config;

/**
 * How a YAML file of a project is read (the member yaml of contracts/ssot.config.yaml): every source of a run and the
 * reading of a project file outside a source (readYamlFile) take it.
 */
export const YAML_RULES: YamlOptions = STATIC.yaml ?? {};

/**
 * The Leaf sources the operations call (the member leaves of contracts/ssot.config.yaml: the class name, and the file
 * below the repository). compile-behaviors reads them below the repository, and a run mounts the embedded file at the
 * same path below the root of its sources (src/ssot/source.ts), so that both read the same Leaf.
 */
export const LEAVES: Readonly<Record<string, string>> = STATIC.leaves ?? {};

/**
 * The file each kind of document is bound under in contracts/ssot.config.yaml: the bindings of one document name
 * the same file, so the file tells which bindings belong to a kind.
 */
const BOUND_FILE: Readonly<Record<DocumentKind, string>> = {
  config: 'micro-contracts.config.yaml',
  guardrails: 'micro-contracts.guardrails.yaml',
  overlay: 'overlay.yaml',
  openapi: 'openapi.yaml',
  lint: 'openapi-lint.yaml',
};

/**
 * The Contracts a screen module binds instead (modules.<name>.screen): its operations, and its lint (a screen module
 * does not name a service and a method of its operations).
 */
const OPERATION = 'foo.log.contracts.micro.operation@1.0.0';
const SCREEN_CONTRACTS: Readonly<Record<string, string>> = {
  [OPERATION]: 'foo.log.contracts.micro.screen-operation@1.0.0',
  'foo.log.contracts.micro.service-lint@1.0.0': 'foo.log.contracts.micro.lint@1.0.0',
};

/** The OpenAPI document, and the objects of it that its operation resolvedOperations reads at their positions. */
const OPENAPI = 'foo.log.contracts.micro.openapi@1.0.0';
const NODE = 'foo.log.contracts.micro.node@1.0.0';

/** The root of every source: the root of the file system, so that a file is read wherever it is. */
export const ROOT = path.resolve('/');

/** The directory below the root that holds what a run mounts: only the mounts are read from it. */
export const EMBEDDED = '/.micro-contracts-embedded';

/** Where an empty object is mounted: what an overlay action without an update lays over an operation. */
export const NOTHING_FILE = `${EMBEDDED}/nothing.yaml`;

/**
 * The path of `file` (absolute, or relative to the working directory, as micro-contracts has always resolved the
 * files of a project) in a source: below the root of the file system, starting with `/` and with `/` as the
 * separator (the absolute path, as a source whose root is the root of the file system names its files).
 */
export function sourcePath(file: string): string {
  return `/${path.relative(ROOT, path.resolve(file)).split(path.sep).join('/')}`;
}

/** The members of a project configuration that name the files its modules read. */
interface ModuleInputs {
  defaults?: { overlays?: { shared?: unknown } };
  modules: Record<string, { openapi?: unknown; overlays?: unknown }>;
}

/**
 * `config`, read from the file `configFile`, with the files its modules read (each module's OpenAPI document and the
 * overlays, shared and the module's own) named from the working directory. They are written relative to the
 * directory of the configuration file: this is the one place that decides it, so that every command reads the same
 * files whichever directory it runs in. A path that names the same file from the working directory is kept as
 * written; an absolute path is kept.
 */
export function withModuleInputsFromConfigDir<T extends ModuleInputs>(config: T, configFile: string): T {
  const dir = path.dirname(path.resolve(configFile));
  const fromDir = (file: unknown): unknown => {
    if (typeof file !== 'string' || path.isAbsolute(file)) return file;
    const resolved = path.resolve(dir, file);
    return path.resolve(file) === resolved ? file : path.relative(process.cwd(), resolved);
  };
  const files = (list: unknown): unknown => (Array.isArray(list) ? list.map(fromDir) : list);
  const shared = config.defaults?.overlays?.shared;
  return {
    ...config,
    ...(shared === undefined
      ? {}
      : { defaults: { ...config.defaults, overlays: { ...config.defaults!.overlays, shared: files(shared) } } }),
    modules: Object.fromEntries(
      Object.entries(config.modules).map(([name, module]) => [
        name,
        {
          ...module,
          ...(module.openapi === undefined ? {} : { openapi: fromDir(module.openapi) }),
          ...(module.overlays === undefined ? {} : { overlays: files(module.overlays) }),
        },
      ]),
    ),
  };
}

/** A rule of the compose of a binding that lays a value over elements (compose.overlay of ssot-contracts). */
type OverlayRule = NonNullable<NonNullable<Binding['compose']>['overlay']>[number];

export interface BindingOptions {
  /** For an OpenAPI document and its lint: whether it is the document of a screen module (modules.<name>.screen). */
  screen?: boolean;
  /** For an OpenAPI document: the rules that lay the overlays of its module over its operations (overlayRules). */
  overlays?: OverlayRule[];
}

/**
 * The bindings of the document of `kind` at `file` (a path of a source, sourcePath). The objects of an OpenAPI
 * document that resolvedOperations reads (foo.log.contracts.micro.node) are bound only where it runs (operationBindings); the bindings
 * of the kind lint bind the document the lint checks (src/ssot/lint.ts).
 */
export function bindingsOf(kind: DocumentKind, file: string, options: BindingOptions = {}): Binding[] {
  return STATIC.instances
    .filter((binding) => binding.files?.[0] === BOUND_FILE[kind] && (kind !== 'openapi' || binding.contract !== NODE))
    .map(({ files: _files, ...binding }) => ({
      ...binding,
      contract: (options.screen ? SCREEN_CONTRACTS[binding.contract] : undefined) ?? binding.contract,
      ...(options.overlays?.length ? { compose: { ...binding.compose, overlay: options.overlays } } : {}),
      paths: [file],
    }));
}

/**
 * The bindings that the operation resolvedOperations reads of the OpenAPI document at `file` (a path of a source): the
 * document and the objects of it at their positions (foo.log.contracts.micro.node). The document is read as it is given, without the
 * compose of its binding: it is a document a run has already composed (loadOpenAPISpec, layOverlays), or a value a
 * caller of the library gives.
 */
export function operationBindings(file: string): Binding[] {
  return STATIC.instances
    .filter((binding) => binding.files?.[0] === BOUND_FILE.openapi && (binding.contract === NODE || (binding.contract === OPENAPI && binding.select === undefined)))
    .map(({ files: _files, compose: _compose, ...binding }) => ({ ...binding, paths: [file] }));
}

/** The bindings of the operations of an OpenAPI document: the elements an overlay action is laid over. */
const OPERATIONS = STATIC.instances.filter((binding) => binding.files?.[0] === BOUND_FILE.openapi && binding.contract === OPERATION);

/**
 * How the value of an overlay brings in what its references reach: as the OpenAPI document does (the compose of
 * its binding), with a reference into the document itself (`#/...`) naming the document the value is laid over.
 */
const OVERLAY_REFS = {
  ...(STATIC.instances.find((binding) => binding.files?.[0] === BOUND_FILE.openapi && binding.select === undefined)!.compose!
    .refs as { method: 'bundle'; targets: string[] }),
  local: 'document',
} as const;

/**
 * How the update of an overlay action is laid over an operation: each member of the update replaces the member of
 * the operation, except the parameters (the parameter of the same name and location, compared through its $ref, is
 * replaced in place and any other added at the end) and the responses (each status replaces that status).
 */
const OVERLAY_MERGE: OverlayRule['merge'] = {
  '': 'shallow',
  '/parameters': { method: 'concat', key: ['name', 'in'], resolveRefs: true },
  '/responses': 'shallow',
};

/** What the target of an overlay action selects: the operations with the marker (and the marker's value). */
export interface OverlayTarget {
  /** The x-* member of an operation the target selects on; absent for `$.paths[*][*]` (every operation). */
  marker?: string;
  /** The value the marker holds (or, as an array, contains); absent when the target asks only for the marker. */
  value?: string;
}

/**
 * The operations the target of an action of the overlay `file` selects, as the condition of the rules of the action
 * (the JSON Schema of an operation, or none for every operation). The forms are
 * `$.paths[*][*][?(@.x-<marker> contains '<value>')]`, `$.paths[*][*][?(@.x-<marker>)]` (a marker that is not false,
 * 0, "" or null) and `$.paths[*][*]`; any other target is an error, as it would apply nothing.
 */
export function overlayTarget(file: string, target: string): OverlayTarget & { when?: Record<string, unknown> } {
  const contains = target.match(/\$\.paths\[\*\]\[\*\]\[\?\(@\.(x-[a-z-]+)\s+contains\s+'([^']+)'\)\]/);
  if (contains) {
    const [, marker, value] = contains as [string, string, string];
    const holds = { anyOf: [{ type: 'array', contains: { const: value } }, { const: value }] };
    return { marker, value, when: { type: 'object', required: [marker], properties: { [marker]: holds } } };
  }
  const exists = target.match(/\$\.paths\[\*\]\[\*\]\[\?\(@\.(x-[a-z-]+)\)\]/);
  if (exists) {
    const [, marker] = exists as [string, string];
    return { marker, when: { type: 'object', required: [marker], properties: { [marker]: { not: { enum: [false, 0, '', null] } } } } };
  }
  if (target === '$.paths[*][*]') return {};
  throw new Error(
    `Overlay '${file}' has an unsupported target: ${target}. ` +
      `Supported form: $.paths[*][*][?(@.x-<marker> contains '<value>')]`,
  );
}

/**
 * The overlay document `overlay` as the rules of its actions read it (placed at its file, so that its references and
 * positions stay those of the file): in each update, the parameters come before the other members, so that an
 * operation without parameters takes them before the members the update adds; an empty list of parameters, which
 * adds nothing, is left out.
 */
export function overlayValue(overlay: { actions: unknown[] }): unknown {
  return {
    ...overlay,
    actions: overlay.actions.map((action) => {
      const update = (action as { update?: unknown }).update;
      if (update === null || typeof update !== 'object' || Array.isArray(update)) return action;
      const { parameters, ...rest } = update as Record<string, unknown>;
      const laid = Array.isArray(parameters) && parameters.length === 0 ? rest : { parameters, ...rest };
      return { ...(action as object), update: parameters === undefined ? rest : laid };
    }),
  };
}

/**
 * The rules that lay the action `index` of the overlay `file` (as configured, for messages; at `filePath`, a path
 * of a source) over the operations its target selects, recorded under `name`: the update of the action (nothing
 * for an action without one) under OVERLAY_MERGE, a part that an earlier action laid differently handled by
 * `collision`, and the components the references of the update reach brought into the document.
 */
export function overlayRules(
  name: string,
  file: string,
  filePath: string,
  index: number,
  action: { target: string; update?: unknown },
  collision: 'error' | 'warn' | 'last-wins',
): OverlayRule[] {
  const { when } = overlayTarget(file, action.target);
  const value = action.update === undefined ? { file: NOTHING_FILE, value: '' } : { file: filePath, value: `/actions/${index}/update` };
  return OPERATIONS.map((operation) => ({
    select: operation.select!,
    when: when === undefined ? operation.when : { allOf: [operation.when ?? true, when] },
    ...value,
    merge: OVERLAY_MERGE,
    collision,
    name,
    refs: OVERLAY_REFS,
  }));
}

/** A generate binding of the configuration of ssot-contracts. */
type GenerateBinding = NonNullable<Config['generate']>[number];

/**
 * The generate bindings of contracts/ssot.config.yaml whose input is the operation `operation` of the Contract
 * `contract`, with their Renderer Contract read below `embeddedDir` (where the embedded files are mounted, each at its
 * path in the repository) and their output placed below it. They run with `content` only: src/ssot/ reads the output,
 * and nothing is written.
 */
export function generateBindings(contract: string, operation: string, embeddedDir: string): GenerateBinding[] {
  return (STATIC.generate ?? []).filter((binding) => binding.input.contract === contract && binding.input.operation === operation).map((binding) => ({
    ...binding,
    renderer: `${embeddedDir}/${binding.renderer}`,
    output: `${embeddedDir}/${binding.output}`,
  }));
}

/** The bindings of the inputs of the files a run writes, the document of them at `file` (a path of a source). */
export function outputBindings(file: string): Binding[] {
  return boundUnder('micro-contracts.outputs.yaml', file);
}

/** A file a run writes: where, its Renderer Contract (a file of renderers/) and whether a file that exists is kept. */
export interface OutputPlan {
  /** The file: absolute, or relative to the working directory */
  file: string;
  renderer: string;
  keep?: boolean;
}

/**
 * The generate binding that writes the file `plan`, whose input is the member `member` of the document of the inputs
 * (outputBindings), with its Renderer Contract read below `embeddedDir`: the file at its path below the root of every
 * source, and with `keep` a file that exists is left as it is (ifExists: keep).
 */
export function outputBinding(plan: OutputPlan, member: string, embeddedDir: string): GenerateBinding {
  return {
    renderer: `${embeddedDir}/${plan.renderer}`,
    input: { contract: 'foo.log.contracts.micro.output@1.0.0', forEach: 'instance', include: [member] },
    output: sourcePath(plan.file).slice(1),
    ...(plan.keep ? { ifExists: 'keep' as const } : {}),
  };
}

/** Where the Renderer Contract of a template a project configures is placed, below EMBEDDED (projectRenderer). */
export const PROJECT_RENDERER = 'project-renderers/template.renderer.yaml';

/**
 * The Renderer Contract of the template `template` that a project configures (an output's template, the server and
 * frontend templates, the service template; absolute, or relative to the working directory), placed at
 * PROJECT_RENDERER: the Handlebars Engine with the template read from its file, its values escaped as HTML (`escape`,
 * the templates of outputs, server and frontend) or not (the service template).
 */
export function projectRenderer(template: string, escape: boolean): unknown {
  return {
    apiVersion: 'render-contracts/v1',
    kind: 'Renderer',
    id: 'foo.log.contracts.micro.project-template',
    description: 'A template a project configures.',
    input: true,
    renderer: {
      engine: 'handlebars',
      template: { $ref: path.posix.relative(path.posix.dirname(`${EMBEDDED}/${PROJECT_RENDERER}`), sourcePath(template)) },
    },
    output: { mediaType: escape ? 'text/html' : 'text/plain' },
  };
}

/** The files the bindings of the dependencies of a project are bound under in contracts/ssot.config.yaml. */
const DEPENDENCIES_CONFIG = 'micro-contracts.dependencies.yaml';
const DEPENDENCIES_DOCUMENT = 'openapi.dependencies.yaml';
const MODULE_DEPENDENCIES = 'foo.log.contracts.micro.module-dependencies@1.0.0';

/** The bindings of contracts/ssot.config.yaml bound under the file `bound`, binding the document at `file` (a path of a source). */
function boundUnder(bound: string, file: string): Binding[] {
  return STATIC.instances.filter((binding) => binding.files?.[0] === bound).map(({ files: _files, ...binding }) => ({ ...binding, paths: [file] }));
}

/** The bindings that read the dependencies the OpenAPI document at `file` (a path of a source) declares. */
export function declarationBindings(file: string): Binding[] {
  return boundUnder(DEPENDENCIES_DOCUMENT, file);
}

/**
 * The bindings that read what the templates read of the operations of the OpenAPI document at `file` (a path of a
 * source): the bindings resolvedOperations reads (operationBindings), and the input of the templates, the schema of
 * each body, the components and the first server.
 */
export function templateBindings(file: string): Binding[] {
  return [...operationBindings(file), ...boundUnder('openapi.template.yaml', file)];
}

/** The bindings that read what the parts of the OpenAPI document at `file` (a path of a source) reach through $ref. */
export function reachBindings(file: string): Binding[] {
  return boundUnder('openapi.reach.yaml', file);
}

/**
 * The bindings that make the published document of the OpenAPI document at `file` (a path of a source): what its parts
 * reach (reachBindings), and its path items, operations, tags and the parameters of its path items.
 */
export function publicBindings(file: string): Binding[] {
  return [...reachBindings(file), ...boundUnder('openapi.public.yaml', file)];
}

/**
 * The bindings that read the dependencies of the modules of the configuration at `configFile` (a path of a source),
 * whose OpenAPI documents are at `documentFiles` (paths of a source): every module, or only `module` when given (a
 * run that reads one module selects only it).
 */
export function dependencyBindings(configFile: string, documentFiles: string[], module?: string): Binding[] {
  return STATIC.instances
    .filter((binding) => binding.files?.[0] === DEPENDENCIES_CONFIG || binding.files?.[0] === DEPENDENCIES_DOCUMENT)
    .map(({ files, ...binding }) => {
      const selected =
        module !== undefined && binding.contract === MODULE_DEPENDENCIES
          ? { select: `/modules/${module.replace(/~/g, '~0').replace(/\//g, '~1')}`, id: module, members: { 'x-micro-contracts-module': module } }
          : {};
      return { ...binding, ...selected, paths: files?.[0] === DEPENDENCIES_CONFIG ? [configFile] : documentFiles };
    });
}
