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
} from '../types.js';
import {
  isMultiModuleConfig,
  resolveModuleConfig,
  validateConfigKeys,
} from '../types.js';
import { loadOpenAPISpec, readYamlFile, resolveModules, resolveOperations, withModuleInputsFromConfigDir } from '../ssot/index.js';
import { generateTypes, operationTypeNames } from './typeGenerator.js';
import { generateSchemas } from './schemaGenerator.js';
import { generateServiceInterfaces } from './serviceGenerator.js';
import { lintSpec } from '../ssot/lint.js';
import { formatLintResults } from '../cli/format.js';
import { 
  processOverlays, 
  generateExtensionInterfaces,
  formatOverlayLog,
  type OverlayResult,
} from './overlayProcessor.js';
import {
  buildTemplateContext,
  renderTemplate,
} from './templateProcessor.js';
import { undeclaredDependencies } from '../ssot/dependencies.js';
import { matchGlob } from '../glob.js';
import { extractDependencies } from '../ssot/dependencies.js';
import { reachedComponents } from '../ssot/reach.js';
import { operationsOutput } from '../ssot/operations.js';
import { WritePlan, renderOutputs, templateText } from '../ssot/write.js';

export { generateTypes } from './typeGenerator.js';
export { generateSchemas } from './schemaGenerator.js';
export { generateServiceInterfaces } from './serviceGenerator.js';
export { lintSpec } from '../ssot/lint.js';
export { formatLintResults } from '../cli/format.js';
export { processOverlays, generateExtensionInterfaces } from './overlayProcessor.js';
export { buildTemplateContext, renderTemplate } from './templateProcessor.js';
export type { ScreenContext, ScreenLink, ScreenAction, ScreenInteraction, TemplateContext } from './templateProcessor.js';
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
  const targetSpec = publicOnly ? await filterPublicSpec(spec) : spec;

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
    planFile(plan, path.join(outputDir, 'overlays', 'index.ts'), RAW, generateExtensionInterfaces(overlayResult.extensionInfo));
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
    const renderedSpec = output.condition === 'hasPublicEndpoints' ? await filterPublicSpec(spec) : spec;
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
    const content = renderTemplate(output.template, extendedContext, `output '${output.id}'`);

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
  const routesContent = renderTemplate(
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
  const clientContent = renderTemplate(
    config.frontend.template,
    templateContext,
    `frontend client of module '${config.name}'`
  );

  planFile(plan, path.join(outputDir, clientFile), RAW, clientContent, '  ');

  // Generate service re-exports
  planFile(plan, path.join(outputDir, config.frontend.service), 'renderers/frontend-services.renderer.yaml', { module: config.name }, '  ');
}

/**
 * Filter OpenAPI spec for public endpoints only
 */
async function filterPublicSpec(spec: OpenAPISpec): Promise<OpenAPISpec> {
  const filtered: OpenAPISpec = {
    ...spec,
    paths: {},
    tags: [],
    components: {},
  };

  // What the public operations reach from: themselves, and the parameters
  // their path items declare for every operation under them.
  const publicRoots: string[][] = [];
  const usedTags = new Set<string>();

  // Filter paths to only include x-micro-contracts-published: true
  for (const [pathKey, pathItem] of Object.entries(spec.paths)) {
    const filteredPathItem: typeof pathItem = {};
    let hasPublicOperation = false;

    for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
      const operation = pathItem[method];
      if (operation?.['x-micro-contracts-published'] === true) {
        filteredPathItem[method] = operation;
        hasPublicOperation = true;
        publicRoots.push(['paths', pathKey, method]);

        for (const tag of operation.tags ?? []) {
          usedTags.add(tag);
        }
      }
    }

    if (hasPublicOperation) {
      if (pathItem.parameters) {
        filteredPathItem.parameters = pathItem.parameters;
        publicRoots.push(...pathItem.parameters.map((_, index) => ['paths', pathKey, 'parameters', String(index)]));
      }
      filtered.paths[pathKey] = filteredPathItem;
    }
  }

  // Keep exactly the components the public operations reach, in every section.
  // Copying a section wholesale left components that only private endpoints
  // used, referring to schemas this filter had dropped: a dangling $ref.
  const reachable = (await reachedComponents(spec)).from(publicRoots);
  const sourceComponents = spec.components as Record<string, Record<string, unknown>> | undefined;
  const targetComponents = filtered.components as Record<string, Record<string, unknown>>;

  // Iterate the spec's own order, not the traversal order, so the published
  // document keeps the declaration order of its source.
  for (const [section, entries] of Object.entries(sourceComponents ?? {})) {
    if (!entries || typeof entries !== 'object') continue;

    for (const [name, component] of Object.entries(entries)) {
      if (!reachable.has(`${section}/${name}`)) continue;
      targetComponents[section] = targetComponents[section] ?? {};
      targetComponents[section][name] = component;
    }
  }

  // Filter tags to only include used ones
  if (spec.tags) {
    filtered.tags = spec.tags.filter(tag => usedTags.has(tag.name));
  }

  // Clean up empty sections
  for (const [section, entries] of Object.entries(filtered.components ?? {})) {
    if (entries && typeof entries === 'object' && Object.keys(entries).length === 0) {
      delete (filtered.components as Record<string, unknown>)[section];
    }
  }
  if (Object.keys(filtered.components ?? {}).length === 0) {
    delete filtered.components;
  }

  if (filtered.tags?.length === 0) {
    delete filtered.tags;
  }

  return filtered;
}

