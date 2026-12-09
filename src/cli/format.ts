/**
 * The text the CLI prints for the result of a lint.
 */
import type { LintResult } from '../ssot/lint.js';

/**
 * Format lint results for console output
 */
export function formatLintResults(result: LintResult): string {
  const lines: string[] = [];
  
  if (result.errors.length > 0) {
    lines.push('Errors:');
    for (const error of result.errors) {
      lines.push(`  ❌ [${error.code}] ${error.message}`);
      if (error.location) lines.push(`     at ${error.location}`);
    }
    lines.push('');
  }
  
  if (result.warnings.length > 0) {
    lines.push('Warnings:');
    for (const warning of result.warnings) {
      lines.push(`  ⚠️  [${warning.code}] ${warning.message}`);
      if (warning.location) lines.push(`     at ${warning.location}`);
    }
    lines.push('');
  }
  
  if (result.valid) {
    lines.push('✅ Lint passed');
  } else if (result.errors.length === 0) {
    // Only reachable under --strict, where warnings decide the outcome.
    lines.push(`❌ Lint failed with ${result.warnings.length} warning(s) (strict)`);
  } else {
    lines.push(`❌ Lint failed with ${result.errors.length} error(s)`);
  }
  
  return lines.join('\n');
}
