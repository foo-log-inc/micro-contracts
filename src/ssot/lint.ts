/**
 * The lint of an OpenAPI document: the rules of foo.log.contracts.micro.lint (foo.log.contracts.micro.service-lint for a module of services,
 * contracts/micro-lint.contract.yaml), checked by ssot-contracts on the document with the output of the operation
 * resolvedOperations of foo.log.contracts.micro.openapi placed at x-micro-contracts-lint, so that every rule reads an operation as the
 * generators read it.
 */
import { validate } from 'ssot-contracts';
import { compiledBehaviors } from '../generated/behaviors/index.js';
import { OPENAPI_VALUE_FILE, documentSource, jsonValue } from './source.js';
import { operationsOutput } from './operations.js';
import { lintResult } from './diagnostics.js';
import type { LintError, OpenAPISpec } from '../types.js';

export interface LintOptions {
  /** Treat warnings as errors */
  strict?: boolean;
  /** Screen spec mode: the document of a screen module, whose operations name no service and method */
  screen?: boolean;
}

export interface LintResult {
  errors: LintError[];
  warnings: LintError[];
  valid: boolean;
}

/**
 * Lint the OpenAPI document `spec` (already composed: its external references brought in). Rejects with why an
 * operation cannot be read as the generators read it (the first in the order of the document), as generating it
 * would.
 */
export async function lintSpec(spec: OpenAPISpec, options: LintOptions = {}): Promise<LintResult> {
  const operations = await operationsOutput(spec);
  const unreadable = operations.find((operation) => operation.present && operation.error !== '');
  if (unreadable) throw new Error(unreadable.error);

  const value = { ...(jsonValue(spec) as object), 'x-micro-contracts-lint': { operations } };
  const source = documentSource('lint', { file: OPENAPI_VALUE_FILE, value }, { screen: options.screen });
  const report = await validate(source, { strict: options.strict === true }, { behaviors: compiledBehaviors });
  return lintResult(report.violations, report.valid);
}
