/**
 * micro-contracts Generator
 */

import fs from 'fs';
import path from 'path';
import type {
  OpenAPISpec,
  OperationObject,
  HttpMethod,
  GeneratorConfig,
  MultiModuleConfig,
  ResolvedModuleConfig,
  ResolvedOperation,
  DependencyRef,
  InlineEventDefinition,
  ParameterObject,
  ScreenEventDefinition,
  StreamFormat,
} from '../types.js';
import {
  isMultiModuleConfig,
  resolveModuleConfig,
  validateConfigKeys,
} from '../types.js';
import { loadOpenAPISpec, readYamlFile, resolveModules, resolveOperations, withModuleInputsFromConfigDir } from '../ssot/index.js';
import { generateTypes } from './typeGenerator.js';
import { operationTypeNames, parameterTsType } from '../ssot/naming.js';
import { generateSchemas } from './schemaGenerator.js';
import { lintSpec } from '../ssot/lint.js';
import { formatLintResults } from '../cli/format.js';
import {
  processOverlays,
  overlayInterfacesInput,
  formatOverlayLog,
  OVERLAYS_RENDERER,
  operationOfKey,
  type ExtensionInfo,
  type OverlayResult,
} from './overlayProcessor.js';
import { templateOperations, type TemplateOverlay } from '../ssot/template.js';
import { undeclaredDependencies } from '../ssot/dependencies.js';
import { matchGlob } from '../glob.js';
import { extractDependencies } from '../ssot/dependencies.js';
import { publicDocument, reachedComponents } from '../ssot/reach.js';
import { operationsOutput } from '../ssot/operations.js';
import { WritePlan, renderOutputs, renderTemplateFile, templateText } from '../ssot/write.js';

export { generateTypes } from './typeGenerator.js';
export { generateSchemas } from './schemaGenerator.js';
export { lintSpec } from '../ssot/lint.js';
export { formatLintResults } from '../cli/format.js';
export { processOverlays, generateExtensionInterfaces } from './overlayProcessor.js';
export { loadOpenAPISpec } from '../ssot/index.js';

export interface GenerateOptions {
  /** Generate contract package only */
  contractsOnly?: boolean;
  /** Generate server routes only */
  serverOnly?: boolean;
  /** Generate frontend clients only */
  frontendOnly?: boolean;
  /** Skip linting */
  skipLint?: boolean;
  /** Filter to specific modules (comma-separated or array) */
  modules?: string | string[];
  /** Filter to specific outputs by id (comma-separated or array, glob patterns allowed) */
  outputs?: string | string[];
}

/**
 * Config file names, in the order they are looked for.
 */
const CONFIG_FILENAMES = [
  'micro-contracts.config.yaml',
  'micro-contracts.config.yml',
  'api-framework.config.yaml',
  'api-framework.config.yml',
];

/**
 * The project's config file, if one is present in the working directory.
 *
 * Everything that needs the project's spec list — generation and the guardrail
 * checks alike — resolves it from here, so no consumer has to guess where the
 * specs live.
 */
export function findConfigFile(): string | null {
  for (const candidate of CONFIG_FILENAMES) {
    const configPath = path.resolve(candidate);
    if (fs.existsSync(configPath)) return configPath;
  }
  return null;
}

/**
 * Load config from file (supports both legacy and multi-module formats)
 */
export function loadConfig(configPath: string): MultiModuleConfig | GeneratorConfig {
  const config = readYamlFile(configPath) as MultiModuleConfig | GeneratorConfig;
  if (isMultiModuleConfig(config)) {
    validateConfigKeys(config);
    return withModuleInputsFromConfigDir(config, configPath);
  }
  return config;
}

/**
 * The module of the project config whose spec is `specPath`, if one is.
 *
 * A spec linted on its own is checked under the rules of its module, as
 * generation checks it: a screen spec is not linted as a service API.
 */
export async function findSpecModule(specPath: string): Promise<ResolvedModuleConfig | undefined> {
  const configPath = findConfigFile();
  if (!configPath) return undefined;

  const config = loadConfig(configPath);
  if (!isMultiModuleConfig(config)) return undefined;

  const target = path.resolve(specPath);
  for (const [moduleName, moduleConfig] of Object.entries(config.modules)) {
    if (path.resolve(moduleConfig.openapi) === target) {
      return resolveModuleConfig(moduleName, moduleConfig, config.defaults);
    }
  }
  return undefined;
}

/**
 * Parse module filter from options
 */
function parseListOption(value?: string | string[]): string[] | null {
  if (!value) return null;
  const items = Array.isArray(value) ? value : value.split(',').map(v => v.trim());
  const filtered = items.filter(Boolean);
  return filtered.length > 0 ? filtered : null;
}

/**
 * Generate all files from config
 */
export async function generate(
  config: MultiModuleConfig | GeneratorConfig,
  options: GenerateOptions = {}
): Promise<void> {
  // Handle multi-module config
  if (isMultiModuleConfig(config)) {
    await generateMultiModule(config, options);
    return;
  }
  
  // Legacy single-module config is no longer supported
  throw new Error(
    'Legacy single-module configuration format is no longer supported. ' +
    'Please migrate to the multi-module format with a "modules:" section. ' +
    'See README.md for configuration examples.'
  );
}

/**
 * Every location a full generation run writes to: each module's contract and
 * published contract directories, its outputs, and its built-in server and
 * frontend files.
 */
export async function configuredOutputs(config: MultiModuleConfig): Promise<string[]> {
  return (await resolveModules(config)).flatMap((resolved) => {
    return [
      resolved.contractOutput,
      resolved.contractPublicOutput,
      ...resolved.outputs.filter(output => output.enabled).map(output => output.output),
      ...(resolved.server ? [resolved.server.output] : []),
      ...(resolved.frontend
        ? [path.join(resolved.frontend.output, resolved.frontend.client), path.join(resolved.frontend.output, resolved.frontend.service)]
        : []),
    ];
  });
}

/**
 * Generate for multi-module config
 */
async function generateMultiModule(
  config: MultiModuleConfig,
  options: GenerateOptions
): Promise<void> {
  const moduleFilter = parseListOption(options.modules);
  const moduleNames = Object.keys(config.modules);
  
  // Filter modules if specified
  const targetModules = moduleFilter 
    ? moduleNames.filter(m => moduleFilter.includes(m))
    : moduleNames;
  
  if (targetModules.length === 0) {
    if (moduleFilter) {
      console.error(`No matching modules found. Available: ${moduleNames.join(', ')}`);
      process.exit(1);
    }
    console.log('No modules defined in config.');
    return;
  }
  
  console.log(`Generating for modules: ${targetModules.join(', ')}`);

  // Resolve every declared module, not just the targeted ones: cross-module
  // deps/ re-exports need the output directories of their dependency targets.
  const resolvedModules = new Map<string, ResolvedModuleConfig>(
    (await resolveModules(config)).map((resolved) => [resolved.name, resolved])
  );

  // Generate each module
  for (const moduleName of targetModules) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`Module: ${moduleName}`);
    console.log(`${'='.repeat(60)}`);

    await generateModule(resolvedModules.get(moduleName)!, options, resolvedModules, config);
  }
  
  console.log('\nGeneration complete!');
}

/**
 * Generate for a single resolved module: the lines it prints and the files it writes are planned in order, and the
 * files are written together when every one is made (src/ssot/write.ts). A module that fails prints its lines and
 * writes no file.
 */
async function generateModule(
  config: ResolvedModuleConfig,
  options: GenerateOptions,
  resolvedModules: Map<string, ResolvedModuleConfig>,
  project: MultiModuleConfig
): Promise<void> {
  const plan = new WritePlan();
  try {
    await planModule(plan, config, options, resolvedModules, project);
  } catch (error) {
    plan.printLines();
    throw error;
  }
  await plan.write();
}

/** Plan the generation of the module `config`: what it prints, and the files it writes, in order. */
async function planModule(
  plan: WritePlan,
  config: ResolvedModuleConfig,
  options: GenerateOptions,
  resolvedModules: Map<string, ResolvedModuleConfig>,
  project: MultiModuleConfig
): Promise<void> {
  // Load OpenAPI spec
  const openapiPath = path.resolve(config.openapi);
  plan.line(`Loading OpenAPI spec from: ${openapiPath}`);

  if (!fs.existsSync(openapiPath)) {
    throw new Error(`OpenAPI spec not found: ${openapiPath}`);
  }

  let spec = loadOpenAPISpec(openapiPath);
  plan.line(`  Title: ${spec.info.title}`);
  plan.line(`  Version: ${spec.info.version}`);

  // Run linting first (unless skipped)
  if (!options.skipLint) {
    plan.line('\nLinting OpenAPI spec...');
    const lintResult = await lintSpec(spec, { screen: config.screen });
    plan.line(formatLintResults(lintResult));

    if (!lintResult.valid) {
      throw new Error('Lint failed. Fix errors before generating.');
    }
  }

  // Apply overlays if configured
  let overlayResult: OverlayResult | null = null;
  if (config.overlays.length > 0) {
    plan.line('\nApplying overlays...');
    overlayResult = await processOverlays(
      spec,
      {
        collision: config.overlayCollision,
        files: config.overlays,
      },
      process.cwd()
    );
    spec = overlayResult.spec;
    plan.line(formatOverlayLog(overlayResult));
    // Note: Transformed spec is written to packages/contract/*/docs/openapi.generated.yaml
  }

  const generateAll = !options.contractsOnly && !options.serverOnly &&
                      !options.frontendOnly;

  // Validate and generate dependencies
  const dependencies = await extractDependencies(spec);
  if (config.dependsOn?.length) {
    const undeclared = await undeclaredDependencies(project, [{ file: openapiPath, value: spec }], config.name);
    for (const { module, dependency } of undeclared) {
      console.error(`ERROR: ${module}.dependsOn includes '${dependency}' but it's not declared in OpenAPI x-micro-contracts-depend-on`);
    }
    if (undeclared.length > 0) {
      throw new Error('Dependency validation failed');
    }
  }

  // Generate contract package
  if (generateAll || options.contractsOnly) {
    await generateContractPackage(plan, spec, config, false, overlayResult);

    // Generate public contract if there are public endpoints
    if (hasPublicEndpoints(spec)) {
      await generateContractPackage(plan, spec, config, true, overlayResult);
    }

    // Generate deps/ re-exports if module has dependencies
    if (dependencies.allDeps.length > 0) {
      await generateDepsReExports(plan, config, dependencies, resolvedModules);
    }
  }

  // Generate using new outputs system if configured
  if (config.outputs.length > 0) {
    await generateFromOutputs(plan, spec, config, overlayResult, options);
  } else {
    // Fallback to legacy server/frontend generation
    // Generate server routes
    if ((generateAll || options.serverOnly) && config.server) {
      await generateServerRoutes(plan, spec, config, overlayResult);
    }

    // Generate frontend clients
    if ((generateAll || options.frontendOnly) && config.frontend) {
      await generateFrontendClient(plan, spec, config, overlayResult);
    }
  }

  // Documentation (Redoc HTML) generation removed.
  // Use @redocly/cli directly if needed:
  //   npx @redocly/cli build-docs openapi.generated.yaml -o api-reference.html
}

/**
 * Check if spec has any public endpoints
 */
function hasPublicEndpoints(spec: OpenAPISpec): boolean {
  for (const pathItem of Object.values(spec.paths)) {
    for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
      const operation = pathItem[method];
      if (operation?.['x-micro-contracts-published'] === true) {
        return true;
      }
    }
  }
  return false;
}

/** True when some operation of the spec, as resolved, passes `test`. */
async function someOperation(spec: OpenAPISpec, test: (resolved: ResolvedOperation) => boolean): Promise<boolean> {
  const operations = resolveOperations(spec);
  for (const [apiPath, pathItem] of Object.entries(spec.paths)) {
    for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
      if (pathItem[method] !== undefined && test(await operations.get(apiPath, method))) return true;
    }
  }
  return false;
}

/** The Renderer Contract of a file whose text the generator makes itself (written as it is). */
const RAW = 'renderers/raw.renderer.yaml';

/**
 * Write `file` by the Renderer Contract `renderer` from `input`, at this step of `plan`: printed as
 * `<indent>Written: <file>`, or `<indent>Unchanged: <file>` when its content is the same.
 */
function planFile(plan: WritePlan, file: string, renderer: string, input: unknown, indent = '    '): void {
  plan.file({ file, renderer, input }, (state) => [`${indent}${state === 'written' ? 'Written' : 'Unchanged'}: ${file}`]);
}

/**
 * Generate contract package
 */
async function generateContractPackage(
  plan: WritePlan,
  spec: OpenAPISpec,
  config: ResolvedModuleConfig,
  publicOnly: boolean,
  overlayResult: OverlayResult | null = null
): Promise<void> {
  const outputDir = publicOnly ? config.contractPublicOutput : config.contractOutput;
  const label = publicOnly ? 'public contract' : 'contract';

  plan.line(`\nGenerating ${label} package...`);

  // For public contract, use filtered spec
  const targetSpec = publicOnly ? await publicDocument(spec) : spec;

  // Note: We no longer delete files before generating to enable change detection.
  // Orphaned files from removed services/schemas should be manually cleaned up.

  // Generate service interfaces
  plan.line(`  Generating service interfaces...`);
  const serviceInterfaces = await generateServiceInterfaces(targetSpec, {
    publicOnly,
    serviceTemplate: config.serviceTemplate,
  });
  for (const [name, content] of serviceInterfaces) {
    const fileName = name === 'index' ? 'index.ts' : `${name}ServiceApi.ts`;
    planFile(plan, path.join(outputDir, 'services', fileName), RAW, content);
  }

  // Generate types (use filtered spec for public)
  plan.line(`  Generating schema types...`);
  planFile(plan, path.join(outputDir, 'schemas', 'types.ts'), RAW, await generateTypes(targetSpec));

  // Generate validators (JSON Schemas) - use filtered spec for public
  plan.line(`  Generating validators...`);
  planFile(plan, path.join(outputDir, 'schemas', 'validators.ts'), RAW, await generateSchemas(targetSpec));

  // Generate schemas index
  planFile(plan, path.join(outputDir, 'schemas', 'index.ts'), RAW, templateText('templates/contract/schemas-index.ts'));

  // Generate errors
  const hasEndpoints = Object.keys(targetSpec.paths).length > 0;
  plan.line(`  Generating error types...`);
  const errors = hasEndpoints ? 'templates/contract/errors.ts' : 'templates/contract/errors-empty.ts';
  planFile(plan, path.join(outputDir, 'errors', 'index.ts'), RAW, templateText(errors));

  // Generate the reading of HTTP requests the routes share
  if (hasEndpoints) {
    planFile(plan, path.join(outputDir, 'http', 'index.ts'), RAW, templateText('templates/contract/http.ts'));
  }

  // Generate the stream framing, for a module whose operations stream
  const hasStreams = await someOperation(targetSpec, resolved => resolved.success.body?.kind === 'stream');
  if (hasStreams) {
    plan.line(`  Generating stream framing...`);
    planFile(plan, path.join(outputDir, 'streams', 'index.ts'), RAW, templateText('templates/contract/streams.ts'));
  }

  // Generate the reading of forms, for a module whose operations take one
  const hasForms = await someOperation(targetSpec, resolved => resolved.body?.kind === 'form');
  if (hasForms) {
    plan.line(`  Generating form reading...`);
    planFile(plan, path.join(outputDir, 'forms', 'index.ts'), RAW, templateText('templates/contract/forms.ts'));
  }

  // Generate overlay interfaces if overlays were applied
  const hasOverlays = overlayResult !== null && overlayResult.extensionInfo.size > 0 && !publicOnly;
  if (hasOverlays) {
    plan.line(`  Generating overlay interfaces...`);
    planFile(plan, path.join(outputDir, 'overlays', 'index.ts'), OVERLAYS_RENDERER, overlayInterfacesInput(overlayResult.extensionInfo));
  }

  // Generate package index
  planFile(plan, path.join(outputDir, 'index.ts'), 'renderers/contract-index.renderer.yaml', {
    publicOnly,
    hasEndpoints,
    hasOverlays,
    hasStreams,
    hasForms,
  });

  // Copy OpenAPI spec to docs with source info header. The loaded spec holds
  // every component it references, so the copy stands on its own.
  const [yaml] = await renderOutputs('renderers/yaml.renderer.yaml', [targetSpec]);
  planFile(plan, path.join(outputDir, 'docs', 'openapi.generated.yaml'), 'renderers/openapi-generated.renderer.yaml', {
    source: config.openapi,
    publicOnly,
    yaml,
  });
}

/**
 * Generate using flexible outputs configuration
 */
async function generateFromOutputs(
  plan: WritePlan,
  spec: OpenAPISpec,
  config: ResolvedModuleConfig,
  overlayResult: OverlayResult | null,
  options: GenerateOptions
): Promise<void> {
  // The built-in server/frontend sections and the outputs system are separate
  // config surfaces: an output is not "a server output" or "a frontend output",
  // it is a template rendered to a path. Select outputs with --output.
  if (options.serverOnly || options.frontendOnly) {
    const flag = options.serverOnly ? '--server-only' : '--frontend-only';
    throw new Error(
      `${flag} does not apply to an outputs configuration. ` +
      `Select outputs with --output <ids> (comma-separated, glob patterns allowed). ` +
      `Configured outputs: ${config.outputs.map(o => o.id).join(', ')}.`
    );
  }

  if (options.contractsOnly) return;

  plan.line(`\nGenerating from outputs configuration...`);

  const patterns = parseListOption(options.outputs);
  const hasPublic = hasPublicEndpoints(spec);
  let selected = 0;

  for (const output of config.outputs) {
    // Skip disabled outputs
    if (!output.enabled) continue;

    // Check conditions
    if (output.condition === 'hasPublicEndpoints' && !hasPublic) {
      plan.line(`  Skipping ${output.id} (no public endpoints)`);
      continue;
    }

    const hasOverlays = overlayResult && overlayResult.extensionInfo.size > 0;
    if (output.condition === 'hasOverlays' && !hasOverlays) {
      plan.line(`  Skipping ${output.id} (no overlays)`);
      continue;
    }

    if (patterns && !patterns.some(pattern => matchGlob(output.id, pattern))) {
      plan.line(`  Skipping ${output.id} (not selected by --output)`);
      continue;
    }

    selected++;

    // An output with overwrite: false keeps a file that exists (a file the user edits, such as stubs): whether it is
    // generated is told once the file is written.
    if (output.overwrite) plan.line(`  Generating ${output.id}...`);

    // Build template context with output-specific config
    // Expand {module} placeholders in config values
    const expandPlaceholder = (val: string | undefined, fallback: string) =>
      (val?.replace(/{module}/g, config.name) ?? fallback);

    // An output under hasPublicEndpoints exists for the published contract, and
    // is rendered over what that contract carries: its operations and schemas.
    const renderedSpec = output.condition === 'hasPublicEndpoints' ? await publicDocument(spec) : spec;
    const templateContext = await buildTemplateContext(renderedSpec, config.name, {
      servicesPath: expandPlaceholder(output.config?.servicesPath as string | undefined, `fastify.services.${config.name}`),
      contractPackage: expandPlaceholder(output.config?.contractPackage as string | undefined, `@project/contract/${config.name}`),
      extensionInfo: overlayResult?.extensionInfo,
      appliedOverlays: overlayResult?.appliedOverlays,
      screen: config.screen,
    });

    // Add output-specific config to context
    const extendedContext = {
      ...templateContext,
      outputConfig: output.config || {},
    };

    // Failures propagate: a template that cannot be found, parsed or rendered
    // leaves the previous generated file in place, so the run must not succeed.
    const content = await renderTemplate(output.template, extendedContext, `output '${output.id}'`);

    if (output.overwrite) {
      planFile(plan, output.output, RAW, content);
    } else {
      plan.file({ file: output.output, renderer: RAW, input: content, keep: true }, (state) =>
        state === 'unchanged'
          ? [`  Skipping ${output.id} (file exists, overwrite=false)`]
          : [`  Generating ${output.id}...`, `    Written: ${output.output}`]
      );
    }
  }

  if (selected === 0) {
    throw new Error(
      (patterns ? `--output ${patterns.join(',')} matched no output` : 'No outputs to generate') +
      ` for module '${config.name}'. Configured outputs: ` +
      `${config.outputs.map(o => o.id).join(', ') || '(none)'}.`
    );
  }
}

/**
 * Generate deps/ re-exports for cross-module dependencies
 */
async function generateDepsReExports(
  plan: WritePlan,
  config: ResolvedModuleConfig,
  dependencies: Awaited<ReturnType<typeof extractDependencies>>,
  resolvedModules: Map<string, ResolvedModuleConfig>
): Promise<void> {
  if (dependencies.allDeps.length === 0) {
    plan.line(`\n  No dependencies declared, skipping deps/ generation`);
    return;
  }

  plan.line(`\nGenerating deps/ re-exports...`);

  const depsDir = path.join(config.contractOutput, 'deps');

  // Group deps by target module
  const depsByModule = new Map<string, DependencyRef[]>();
  for (const dep of dependencies.allDeps) {
    if (!depsByModule.has(dep.module)) {
      depsByModule.set(dep.module, []);
    }
    depsByModule.get(dep.module)!.push(dep);
  }

  for (const [targetModule, deps] of depsByModule) {
    const target = resolvedModules.get(targetModule);
    if (!target) {
      throw new Error(
        `Module '${config.name}' depends on '${targetModule}' ` +
        `(${deps.map(d => d.raw).join(', ')}) but '${targetModule}' is not defined in the config.`
      );
    }

    planFile(plan, path.join(depsDir, `${targetModule}.ts`), 'renderers/deps-module.renderer.yaml', {
      source: config.name,
      target: targetModule,
      dependencies: deps.map(d => d.raw),
      importPrefix: relativeImportPath(depsDir, target.contractPublicOutput),
      exported: await declaredDependencyTypes(config.name, targetModule, deps, target),
    }, '  ');
  }

  planFile(plan, path.join(depsDir, 'index.ts'), 'renderers/deps-index.renderer.yaml', { modules: [...depsByModule.keys()] }, '  ');
}

/**
 * Type names a module may use through its declared dependencies.
 *
 * Only what the declared operations reach: re-exporting the target's whole
 * published contract would hand over every type it has, which is not what
 * declaring `{module}.{service}.{method}` asks for.
 */
async function declaredDependencyTypes(
  sourceModule: string,
  targetModule: string,
  deps: DependencyRef[],
  target: ResolvedModuleConfig
): Promise<string[]> {
  const targetSpec = loadOpenAPISpec(path.resolve(target.openapi));
  const operations = resolveOperations(targetSpec);
  const outputs = await operationsOutput(targetSpec);
  const reached = await reachedComponents(targetSpec);
  const names = new Set<string>();

  for (const dep of deps) {
    const found = findOperation(targetSpec, dep.service, dep.method);

    if (!found) {
      throw new Error(
        `Module '${sourceModule}' depends on '${dep.raw}' but module '${targetModule}' ` +
        `has no operation with x-micro-contracts-service '${dep.service}' ` +
        `and x-micro-contracts-method '${dep.method}'.`
      );
    }

    // deps/ re-exports from contract-published, which only carries published
    // operations: depending on an unpublished one cannot resolve.
    const { apiPath, method, operation } = found;
    if (operation['x-micro-contracts-published'] !== true) {
      throw new Error(
        `Module '${sourceModule}' depends on '${dep.raw}' but that operation is not ` +
        `x-micro-contracts-published, so it is absent from the published contract of '${targetModule}'.`
      );
    }

    const resolved = await operations.get(apiPath, method);
    const typeNames = operationTypeNames(operation, resolved);
    names.add(typeNames.input);
    if (typeNames.params) names.add(typeNames.params);
    if (typeNames.body) names.add(typeNames.body);
    if (typeNames.form) names.add(typeNames.form);
    if (typeNames.response) names.add(typeNames.response);
    if (typeNames.event) names.add(typeNames.event);
    for (const { type } of typeNames.otherResponses) names.add(type);
    if (typeNames.clientInput) names.add(typeNames.clientInput.name);

    // Schemas the operation reaches from what it takes and returns (its parameters, request body and responses, as
    // resolved), named in the published types.
    const output = outputs.find((o) => o.path === apiPath && o.method === method)!;
    const roots = [...output.parameters, ...(output.requestBody === null ? [] : [output.requestBody]), ...output.responses.map((r) => r.at)];
    for (const pointer of reached.from(roots)) {
      if (pointer.startsWith('schemas/')) {
        names.add(pointer.slice('schemas/'.length));
      }
    }
  }

  return [...names].sort();
}

/** The operation declaring this service and method, if the spec has one. */
function findOperation(
  spec: OpenAPISpec,
  service: string,
  method: string
): { apiPath: string; method: HttpMethod; operation: OperationObject } | undefined {
  for (const [apiPath, pathItem] of Object.entries(spec.paths)) {
    for (const httpMethod of ['get', 'post', 'put', 'patch', 'delete'] as const) {
      const operation = pathItem[httpMethod];
      if (
        operation?.['x-micro-contracts-service'] === service &&
        operation['x-micro-contracts-method'] === method
      ) {
        return { apiPath, method: httpMethod, operation };
      }
    }
  }
  return undefined;
}

/**
 * Module specifier for `to`, relative to a file inside `fromDir`.
 */
function relativeImportPath(fromDir: string, to: string): string {
  const relative = path.relative(path.resolve(fromDir), path.resolve(to))
    .split(path.sep)
    .join('/');
  return relative.startsWith('.') ? relative : `./${relative}`;
}

/**
 * Generate server routes
 */
async function generateServerRoutes(
  plan: WritePlan,
  spec: OpenAPISpec,
  config: ResolvedModuleConfig,
  overlayResult: OverlayResult | null = null
): Promise<void> {
  if (!config.server) return;

  plan.line(`\nGenerating server routes...`);

  // Template is required for server routes generation
  if (!config.server.template) {
    throw new Error('Server template is required. Please specify server.template in your config.');
  }

  const templateContext = await buildTemplateContext(spec, config.name, {
    servicesPath: config.server.servicesPath,
    contractPackage: `@project/contract/${config.name}`,
    extensionInfo: overlayResult?.extensionInfo,
    appliedOverlays: overlayResult?.appliedOverlays,
    screen: config.screen,
  });
  const routesContent = await renderTemplate(
    config.server.template,
    templateContext,
    `server routes of module '${config.name}'`
  );

  planFile(plan, config.server.output, RAW, routesContent, '  ');
}

/**
 * Generate frontend client
 */
async function generateFrontendClient(
  plan: WritePlan,
  spec: OpenAPISpec,
  config: ResolvedModuleConfig,
  overlayResult: OverlayResult | null = null
): Promise<void> {
  if (!config.frontend) return;

  const outputDir = path.resolve(config.frontend.output);
  const clientFile = config.frontend.client;

  plan.line(`\nGenerating frontend client...`);

  // Template is required for frontend client generation
  if (!config.frontend.template) {
    throw new Error('Frontend template is required. Please specify frontend.template in your config.');
  }

  const templateContext = await buildTemplateContext(spec, config.name, {
    contractPackage: `@project/contract/${config.name}`,
    extensionInfo: overlayResult?.extensionInfo,
    appliedOverlays: overlayResult?.appliedOverlays,
    screen: config.screen,
  });
  const clientContent = await renderTemplate(
    config.frontend.template,
    templateContext,
    `frontend client of module '${config.name}'`
  );

  planFile(plan, path.join(outputDir, clientFile), RAW, clientContent, '  ');

  // Generate service re-exports
  planFile(plan, path.join(outputDir, config.frontend.service), 'renderers/frontend-services.renderer.yaml', { module: config.name }, '  ');
}


// =============================================================================
// Template context: what the templates a project configures read
// =============================================================================

export interface TemplateContext {
  /** Module name */
  moduleName: string;
  /** OpenAPI spec (possibly transformed) */
  spec: OpenAPISpec;
  /** OpenAPI title */
  title: string;
  /** OpenAPI version */
  version: string;
  /** Base URL derived from OpenAPI servers[0].url */
  baseUrl: string;
  /** Extension information from overlays */
  extensionInfo: ExtensionInfo[];
  /** Applied overlays */
  appliedOverlays: string[];
  /** Path to services object (e.g., 'fastify.services.core') */
  servicesPath: string;
  /** Contract package import path */
  contractPackage: string;
  /** Routes extracted from spec */
  routes: RouteContext[];
  /** Services grouped from routes (with methods list) */
  services: ServiceContext[];
  /** Service API types for import (e.g., ['UserServiceApi', 'OrderServiceApi']) */
  serviceTypes: string[];
  /** Schema types needed for import */
  schemaTypes: string[];
  /** All schema names */
  schemaNames: string[];
  /** Unique overlays with their parameters (for overlay adapter generation) */
  uniqueOverlays: UniqueOverlayContext[];
  /** Some route reads the request's cookies: for a cookie parameter, or for its overlays */
  readsCookies: boolean;
  /** Some route's success response streams (see RouteContext.stream) */
  streams: boolean;
  /** Some route's request body is a form (see RouteContext.form) */
  forms: boolean;
  /** Screen contexts extracted from screen spec (populated when screen mode is enabled) */
  screens: ScreenContext[];
}

/**
 * Pre-parsed screen context from OpenAPI screen specification.
 * Populated when module has `screen: true` in config.
 */
export interface ScreenContext {
  /** Route path (e.g., '/home') */
  route: string;
  /** Stable constant name (e.g., 'HOME') from x-screen-const */
  screenConst: string;
  /** Traceability ID (e.g., 'SCR-001') from x-screen-id */
  screenId: string;
  /** Generated symbol name (e.g., 'HomePage') from x-screen-name */
  screenName: string;
  /** OpenAPI operationId (e.g., 'renderHomePage') */
  operationId: string;
  /** Whether back navigation is supported (from x-back-navigation) */
  supportsBack: boolean;
  /** ViewModel schema name (from 200 response $ref or x-view-model) */
  viewModelSchema: string;
  /** Forward navigation targets (from response links) */
  links: ScreenLink[];
  /**
   * Analytics event declarations (from x-events)
   * @deprecated Use screenEvent / links[].event / actions[].event instead
   */
  events: ScreenEventDefinition[];
  /** Whether the screen requires authentication (has non-empty security) */
  requiresAuth: boolean;
  /** Inline event on the GET operation (screen_view) */
  screenEvent?: InlineEventDefinition;
  /** Mutation operations (post/put/patch/delete) with optional inline events */
  actions: ScreenAction[];
  /** Interaction bindings with optional inline events */
  interactions: ScreenInteraction[];
  /** Path parameters of this screen's route */
  pathParams: string[];
}

export interface ScreenLink {
  /** Link key name (e.g., 'goToSettings') */
  name: string;
  /** Target route path */
  targetRoute: string;
  /** Target operationId */
  targetOperationId: string;
  /** Inline event fired on navigation via this link */
  event?: InlineEventDefinition;
}

/** Mutation operation (post/put/patch/delete) on a screen's path */
export interface ScreenAction {
  /** HTTP method (post, put, patch, delete) */
  method: string;
  operationId: string;
  summary: string;
  schemaRef: string;
  event?: InlineEventDefinition;
}

/** In-page interaction binding from x-interactions */
export interface ScreenInteraction {
  name: string;
  description: string;
  event?: InlineEventDefinition;
  /** Project-specific fields passed through from YAML */
  extras: Record<string, unknown>;
}

interface UniqueOverlayContext {
  name: string;
  params: ExtensionParameterContext[];
}

interface RouteContext {
  path: string;
  fastifyPath: string;
  /** URL pattern for client (with ${params.xxx} template syntax) */
  clientUrlPattern: string;
  method: string;
  /** HTTP method in uppercase */
  httpMethod: string;
  operationId: string;
  service: string;
  serviceKey: string;
  serviceMethod: string;
  summary?: string;
  tags: string[];
  isPublished: boolean;
  /** Extensions applied to this route */
  extensions: RouteExtension[];
  /** Query parameters */
  queryParams: ParameterContext[];
  /** Path parameters */
  pathParams: ParameterContext[];
  /** Cookie parameters */
  cookieParams: ParameterContext[];
  /**
   * The validation schema of the path, query, header and cookie parameters,
   * for each location the operation has parameters in. A header schema names
   * headers in lower case and is not registered: a route gives it inline.
   */
  parameterSchemas: { path?: string; query?: string; header?: string; cookie?: string };
  /** A JSON request body: its schema, which is also its type */
  requestBody?: {
    schemaName: string;
    required: boolean;
  };
  /**
   * A form request body (`multipart/form-data`): the schema it is validated
   * with, the type the service receives it as, and its file properties
   * (`many` for a list of files). A route reads the parts with readForm; a
   * client sends each property as a part, a file's bytes as a file.
   */
  form?: {
    schemaName: string;
    type: string;
    required: boolean;
    files: Array<{ name: string; many: boolean }>;
  };
  /** Every declared response, by status code */
  responses: ResponseContext[];
  /**
   * The schemas a route serializes its responses with: the success response's
   * body under successStatus, and every other declared response's body under
   * its status code — a range in the form Fastify reads it (`4xx`), or
   * `default`. Only bodies generated code carries have one.
   */
  responseSchemas: Array<{ status: string; schemaName: string }>;
  /** Type name base for this route (e.g., 'User_getUsers') */
  typeNameBase: string;
  /** The status code a successful call is answered with (200 for a `2XX` or `default` response) */
  successStatus: number;
  /** The success response's JSON body type, or 'void' when it has none — or streams (see stream) */
  responseType: string;
  /**
   * For an operation whose success response streams: how it sends its events.
   * The service returns `AsyncIterable<eventType>`; each event is sent as a
   * frame of `format` (`sse`: `event: <name>` and `data: <json>`; `ndjson`:
   * one JSON value per line) under `mediaType`, its `discriminator` property
   * naming it.
   */
  stream?: { format: StreamFormat; mediaType: string; eventType: string; discriminator: string };
  /** Request body type (if exists) */
  requestType?: string;
  /** Params type (path + query combined, if exists) */
  paramsType?: string;
  /** Unified input type (e.g., User_getUsersInput) */
  inputType: string;
  /** The input a client calls the operation with: inputType, with its cookie parameters optional */
  clientInputType: string;
  /** URL pattern for client using input object (with ${input.xxx} template syntax) */
  clientUrlPatternInput: string;
  /** Parameters injected by extensions for this route */
  extensionParams: ExtensionParameterContext[];
}

interface RouteExtension {
  /** Marker the overlay target selected on; absent for `$.paths[*][*]` */
  marker?: string;
  value: string;
}

interface ExtensionParameterContext {
  extensionName: string;
  name: string;
  /** The property of the overlay adapter's request the parameter is read from */
  location: 'headers' | 'query' | 'params' | 'cookies';
  tsType: string;
  required: boolean;
}

interface ParameterContext {
  name: string;
  required: boolean;
  schemaName?: string;
}

interface ResponseContext {
  /** The response's key under `responses`: a status code, a range or `default` */
  statusCode: string;
  /** The type of its body, when generated code carries the body */
  schemaName?: string;
}

interface ServiceContext {
  name: string;
  key: string;
  methods: string[];
}


/**
 * Build template context from spec and overlay result
 */
export async function buildTemplateContext(
  spec: OpenAPISpec,
  moduleName: string,
  options: {
    servicesPath?: string;
    contractPackage?: string;
    extensionInfo?: Map<string, ExtensionInfo>;
    appliedOverlays?: string[];
    screen?: boolean;
  } = {}
): Promise<TemplateContext> {
  const servicesPath = options.servicesPath || `fastify.services.${moduleName}`;
  const contractPackage = options.contractPackage || `@project/contract/${moduleName}`;
  const extensionInfo = options.extensionInfo 
    ? Array.from(options.extensionInfo.values())
    : [];
  const appliedOverlays = options.appliedOverlays || [];
  
  // What the templates read of the operations: the operation templateContext of foo.log.contracts.micro.template (src/ssot/template.ts),
  // with the overlays laid over the document, each injected parameter with the TypeScript type of its value.
  const overlays: TemplateOverlay[] = extensionInfo.map((info) => ({
    name: info.name,
    ...(info.marker === undefined ? {} : { marker: info.marker }),
    appliesTo: [...info.appliesTo].map(operationOfKey),
    parameters: info.injectedParameters.map((param) => ({ name: param.name, in: param.in, tsType: parameterTsType(param), required: param.required || false })),
  }));
  const context = await templateOperations<Pick<TemplateContext, 'routes' | 'services' | 'serviceTypes' | 'schemaTypes' | 'schemaNames' | 'uniqueOverlays' | 'readsCookies' | 'streams' | 'forms' | 'baseUrl' | 'screens'>>(
    spec,
    overlays,
    options.screen === true,
    false,
  );

  return {
    moduleName,
    spec,
    title: spec.info.title,
    version: spec.info.version,
    baseUrl: context.baseUrl,
    extensionInfo,
    appliedOverlays,
    servicesPath,
    contractPackage,
    routes: context.routes,
    services: context.services,
    serviceTypes: context.serviceTypes,
    schemaTypes: context.schemaTypes,
    schemaNames: context.schemaNames,
    uniqueOverlays: context.uniqueOverlays,
    readsCookies: context.readsCookies,
    streams: context.streams,
    forms: context.forms,
    screens: context.screens,
  };
}

/**
 * Render a configured template (renderers of src/ssot/write.ts: the Handlebars
 * Engine of ssot-contracts, its values escaped as HTML, with the helpers of
 * src/ssot/helpers.ts). The only path from a configured template to generated
 * content: a template that cannot be found, parsed or rendered is an error,
 * never a silent substitution.
 *
 * `label` names what is being generated, for the error message.
 */
export async function renderTemplate(
  templatePath: string,
  context: TemplateContext | Record<string, unknown>,
  label: string
): Promise<string> {
  const [content] = await renderTemplateFile(templatePath, [context], true, {
    missing: (file) => `Cannot load template '${templatePath}' for ${label}: Template not found: ${file}`,
    failed: (message) => `Cannot render template '${templatePath}' for ${label}: ${message}`,
  });
  return content!;
}

/** The interface of a service as the operation templateContext gives it, and as a service template reads it (with `spec`). */
interface ServiceTemplateContext {
  serviceName: string;
  interfaceName: string;
  methods: Array<{
    name: string;
    inputType: string;
    returnType: string;
    returnTypeStr: string;
    httpMethod: string;
    path: string;
    isPublished: boolean;
    parameters: ParameterObject[];
    requestBodySchema?: string;
    extensions: Record<string, unknown>;
  }>;
  imports: string[];
}

/**
 * Generate service interface files: each service the operation templateContext gives (the published operations only,
 * with `publicOnly`), rendered by renderers/service-api.renderer.yaml or by the custom template `serviceTemplate` (its
 * values not escaped, the document as `spec`), and the index (renderers/services-index.renderer.yaml).
 * Returns a map of service name to generated content
 */
export async function generateServiceInterfaces(
  spec: OpenAPISpec,
  options: { publicOnly?: boolean; serviceTemplate?: string } = {}
): Promise<Map<string, string>> {
  const { publicOnly = false, serviceTemplate } = options;
  const { serviceInterfaces, serviceIndex } = await templateOperations<{
    serviceInterfaces: ServiceTemplateContext[];
    serviceIndex: Array<{ name: string; key: string }>;
  }>(spec, [], false, publicOnly);

  const contents = serviceTemplate
    ? await renderTemplateFile(serviceTemplate, serviceInterfaces.map(service => ({ ...service, spec })), false, {
        missing: () => `Service template not found: ${serviceTemplate}`,
        failed: (message) => message,
      })
    : await renderOutputs('renderers/service-api.renderer.yaml', serviceInterfaces);
  const result = new Map<string, string>();
  serviceInterfaces.forEach((service, index) => result.set(service.serviceName, contents[index]!));
  const [indexContent] = await renderOutputs('renderers/services-index.renderer.yaml', [{ services: serviceIndex }]);
  result.set('index', indexContent!);
  return result;
}
