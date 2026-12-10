/**
 * Guardrails type definitions
 * 
 * These types define the structure for AI-driven development guardrails
 * that protect generated artifacts and enforce change policies.
 */

// The configuration types are generated from the Contract of the guardrails configuration (foo.log.contracts.micro.guardrails), the
// Contract loadGuardrailsConfig checks a configuration against.
import type { CheckCommandConfig, GuardrailsConfig } from '../generated/contract-types.js';
export type { CheckCommandConfig, GuardrailsConfig };

/** The check commands of a guardrails configuration, by name; every one runs its own command. */
export type ChecksConfig = NonNullable<GuardrailsConfig['checks']>;

/**
 * Gate numbers for guardrail checks
 * 
 * Gate 1: Change Allowlist (allowlist)
 * Gate 2: OpenAPI Contract Validation (spec-lint, spec-breaking)
 * Gate 3: Generated Artifact Integrity (drift, manifest)
 * Gate 4: Code Quality (code-lint, code-typecheck, code-test)
 * Gate 5: Doc Consistency & Static Analysis (docs-sync, docs-links, security)
 */
export type GateNumber = NonNullable<CheckCommandConfig['gate']>;

/**
 * Result of allowlist verification
 */
export interface AllowlistResult {
  valid: boolean;
  violations: AllowlistViolation[];
  /**
   * Protected paths this change touched that a recorded approval allowed through.
   * A pass with entries here is a different fact from a pass with none.
   */
  waived: string[];
}

/**
 * A single allowlist violation
 */
export interface AllowlistViolation {
  file: string;
  reason: 'protected' | 'not-in-allowlist';
}

/**
 * Result of drift check
 */
export interface DriftResult {
  valid: boolean;
  changedFiles: string[];
  error?: string;
}

/**
 * Generated artifact manifest structure
 */
export interface GeneratedManifest {
  /** Manifest format version */
  version: string;
  /** Timestamp when manifest was last updated (only changes when files change) */
  updatedAt?: string;
  /** Version of micro-contracts that generated this */
  generatorVersion: string;
  /** Map of relative file paths to their metadata */
  files: Record<string, GeneratedFileInfo>;
}

/**
 * Metadata for a single generated file
 */
export interface GeneratedFileInfo {
  /** SHA-256 hash of file content */
  sha256: string;
  /** Source file that generated this (e.g., OpenAPI spec path) */
  source?: string;
}

/**
 * Result of manifest verification
 */
export interface ManifestResult {
  valid: boolean;
  mismatches: ManifestMismatch[];
  manifestPath?: string;
}

/**
 * A single manifest mismatch
 */
export interface ManifestMismatch {
  file: string;
  reason: 'missing' | 'hash-mismatch' | 'extra';
  expected?: string;
  actual?: string;
}

/**
 * Options for check command
 */
export interface CheckOptions {
  /** Run specific checks only */
  only?: string[];
  /** Skip specific checks */
  skip?: string[];
  /** Run checks for specific gates only (1-5) */
  gates?: GateNumber[];
  /** Enable verbose output */
  verbose?: boolean;
  /** Enable auto-fix where possible */
  fix?: boolean;
  /** Path to guardrails.yaml */
  guardrailsPath?: string;
  /** Path to generated files directory */
  generatedDir?: string;
  /** The project config the run read (--config); otherwise the one found from the working directory */
  configPath?: string;
  /** File containing list of changed files (for CI) */
  changedFilesPath?: string;
  /** Callback called when each check completes (for streaming output) */
  onCheckComplete?: (result: CheckResult, check: CheckDefinition) => void;
  /** Callback called before each check starts (for streaming output) */
  onCheckStart?: (check: CheckDefinition) => void;
}

/**
 * Result of a single check
 */
export interface CheckResult {
  name: string;
  status: 'pass' | 'fail' | 'skip';
  duration: number;
  message?: string;
  details?: string[];
}

/**
 * Overall check summary
 */
export interface CheckSummary {
  passed: number;
  failed: number;
  skipped: number;
  results: CheckResult[];
}

/**
 * Check definition
 */
export interface CheckDefinition {
  name: string;
  description: string;
  /** Gate number this check belongs to (1-5) */
  gate?: GateNumber;
  run: (options: CheckOptions) => Promise<CheckResult>;
}

