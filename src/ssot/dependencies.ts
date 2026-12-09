/**
 * The dependencies of the modules of a project: what the OpenAPI document of each module declares
 * (x-micro-contracts-depend-on) and whether the dependencies it names (dependsOn) are declared, read by the Contracts
 * (micro.module-dependencies, the operation declaredDependencies of micro.openapi and the operation dependencies of
 * micro.config) from the configuration and the documents of the modules.
 */
import { generate, validate } from 'ssot-contracts';
import { compiledBehaviors } from '../generated/behaviors/index.js';
import { dependenciesSource } from './source.js';
import { undeclaredDependencies as undeclaredOf } from './diagnostics.js';

/** An OpenAPI document of a module, as loaded (loadOpenAPISpec), at its file. */
export interface ModuleDocument {
  file: string;
  value: unknown;
}

/** The dependencies of the modules, as the operation dependencies of micro.config gives them. */
export interface DependencyGraph {
  /** Each module, in the order of the configuration: the dependencies its document declares, and the modules they are on */
  modules: { name: string; dependencies: string[]; targets: string[] }[];
  /** Each reference the modules and their dependencies name (a module, <module>.<service>, an operation), with the modules depending on it */
  references: { ref: string; dependents: string[] }[];
}

/**
 * The dependencies of the modules of `config` (as loadConfig reads it) whose documents are `documents`: every module,
 * or only `module`.
 */
export async function dependencyGraph(config: unknown, documents: ModuleDocument[], module?: string): Promise<DependencyGraph> {
  const report = await generate(dependenciesSource(config, documents, module), { content: true }, { behaviors: compiledBehaviors });
  return (JSON.parse(report.files[0]!.content!) as DependencyGraph[])[0]!;
}

/**
 * Each dependency a module of `config` names (dependsOn) that its OpenAPI document (one of `documents`) does not
 * declare, in the order of the modules and of their dependsOn: every module, or only `module`.
 */
export async function undeclaredDependencies(
  config: unknown,
  documents: ModuleDocument[],
  module?: string,
): Promise<{ module: string; dependency: string }[]> {
  const report = await validate(dependenciesSource(config, documents, module), { contract: ['micro.module-dependencies'] }, { behaviors: compiledBehaviors });
  return undeclaredOf(report.violations);
}
