/**
 * Guardrails configuration parser
 * 
 * Handles loading and validation of guardrails.yaml configuration files.
 */

import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';
import type { GuardrailsConfig } from './types.js';
import { inheritGuardrails, isGuardrailsDocument } from '../composition/config.js';

/**
 * The names a guardrails config is loaded under, in the order they are looked for.
 * `guardrails.yaml`/`.yml` are the legacy names.
 *
 * The default `protected` list below is built from this one. Naming them apart left the
 * shipped default protecting only the legacy name while `guardrails-init` wrote
 * `micro-contracts.guardrails.yaml` — a config that governs what may change, and that any
 * pull request could rewrite unremarked.
 */
const GUARDRAILS_CONFIG_NAMES = [
  'micro-contracts.guardrails.yaml',
  'micro-contracts.guardrails.yml',
  'guardrails.yaml',
  'guardrails.yml',
];

/**
 * Default guardrails configuration
 */
export const DEFAULT_GUARDRAILS = {
  allowed: [
    'spec/**/*.yaml',
    'spec/**/*.yml',
    'spec/**/*.hbs',
    'server/src/**/services/**/*.ts',
    'server/src/**/container.ts',
    'server/src/server.ts',
    'docs/**/*.md',
    'README.md',
    // A dependency change moves a manifest and its lock together, in whichever project of
    // the tree it belongs to; allowing one without the other describes a change nobody can
    // make.
    '**/package.json',
    '**/package-lock.json',
    'tsconfig.json',
  ],
  protected: [
    'spec/redocly.yaml',
    'spec/_shared/overlays/**',
    ...GUARDRAILS_CONFIG_NAMES,
    '.github/**',
  ],
  generated: [
    'packages/**',
    '**/*.generated.ts',
    '**/*.generated.yaml',
    '**/*.generated.yml',
  ],
} satisfies GuardrailsConfig;

/**
 * Find guardrails config file in current directory or ancestors
 */
export function findGuardrailsConfig(startDir?: string): string | null {
  const dir = startDir || process.cwd();
  const candidates = GUARDRAILS_CONFIG_NAMES;
  
  let current = path.resolve(dir);
  const root = path.parse(current).root;
  
  while (current !== root) {
    for (const candidate of candidates) {
      const configPath = path.join(current, candidate);
      if (fs.existsSync(configPath)) {
        return configPath;
      }
    }
    current = path.dirname(current);
  }
  
  return null;
}

export interface LoadedGuardrailsConfig {
  config: GuardrailsConfig;
  /** Directory containing the guardrails config file (for relative path resolution) */
  baseDir: string;
  /** Full path to the config file (null if using defaults) */
  configPath: string | null;
}

/**
 * Load guardrails configuration from file
 * Falls back to defaults if no path is given and no file is found
 */
export function loadGuardrailsConfig(configPath?: string): GuardrailsConfig {
  const result = loadGuardrailsConfigWithPath(configPath);
  return result.config;
}

/**
 * Load guardrails configuration with path information
 * Returns both the config and the base directory for relative path resolution
 */
// @implements FR-508
export function loadGuardrailsConfigWithPath(configPath?: string): LoadedGuardrailsConfig {
  const resolvedPath = configPath || findGuardrailsConfig();
  
  if (!resolvedPath || !fs.existsSync(resolvedPath)) {
    // A path the caller gave has to exist: the defaults stand in only for one nobody named.
    if (configPath !== undefined) {
      throw Object.assign(
        new Error(`guardrails.yaml not found${configPath ? `: ${configPath}` : ""}`),
        { exitCode: 3 },
      );
    }

    // Return default config with current directory as base
    return {
      config: DEFAULT_GUARDRAILS,
      baseDir: process.cwd(),
      configPath: null,
    };
  }
  
  const content = fs.readFileSync(resolvedPath, 'utf-8');
  const config = yaml.load(content) as GuardrailsConfig;
  
  if (!isGuardrailsDocument(config)) {
    throw new Error(`Invalid guardrails config: ${resolvedPath}`);
  }
  
  // Sections the config does not state come from the defaults.
  // The config is protected whatever its own `protected` says, under every name it is
  // loaded as and the one it was loaded from: a change that edits the list deciding what
  // needs approval is read against that very list, so a list leaving itself out would
  // approve its own edit. Last, so that no negation before it can lift it.
  const { allowed, protected: listed, generated } = config;
  const sections = inheritGuardrails({ allowed, protected: listed, generated }, DEFAULT_GUARDRAILS) as typeof DEFAULT_GUARDRAILS;
  const mergedConfig: GuardrailsConfig = {
    allowed: sections.allowed,
    protected: [
      ...sections.protected,
      ...new Set([...GUARDRAILS_CONFIG_NAMES, path.basename(resolvedPath)]),
    ],
    generated: sections.generated,
    checks: config.checks,  // Pass through checks config
  };
  
  return {
    config: mergedConfig,
    baseDir: path.dirname(resolvedPath),
    configPath: resolvedPath,
  };
}

/**
 * Create a guardrails.yaml template
 */
export function generateGuardrailsTemplate(): string {
  const template = `# AI-Driven Development Guardrails Configuration
# 
# This file defines which files can be modified in normal development PRs.
# Patterns use gitignore-style matching with glob patterns.
# Prefix with ! to negate (exclude) a pattern.

# Files that can be edited in normal development PRs
allowed:
  # OpenAPI specs (source of truth)
  - spec/**/openapi/*.yaml
  - spec/**/templates/*.hbs
  
  # Service implementations (human-written). \`init\` scaffolds these under
  # src/<module>/ by default, and under server/src/ when run with --dir.
  - src/**/*.ts
  - server/src/**/services/**/*.ts
  - server/src/**/container.ts
  - server/src/server.ts
  
  # Module-specific overlays (NOT _shared)
  - server/src/*/overlays/**/*.ts
  - "!server/src/_shared/overlays/**"
  
  # Configuration
  # A dependency change moves a manifest and its lock together, in whichever project of the
  # tree it belongs to.
  - micro-contracts.config.yaml
  - "**/package.json"
  - "**/package-lock.json"
  - tsconfig.json
  
  # Documentation
  - docs/**/*.md
  - README.md

# Files that require special approval
protected:
  # Lint rules (Redocly)
  - spec/redocly.yaml
  
  # Shared overlay definitions
  - spec/_shared/overlays/**
  
  # Shared security overlay implementations
  - server/src/_shared/overlays/**
  
  # This guardrails configuration
  - micro-contracts.guardrails.yaml
  
  # CI/workflow definitions
  - .github/**

# Generated artifacts (committed, but only modified via generate)
generated:
  # Contract packages
  - packages/**
  
  # Generated files
  - "**/*.generated.ts"
  - "**/*.generated.yaml"
  - "**/*.generated.yml"
`;
  
  return template;
}

/**
 * Write guardrails template to file
 */
export function createGuardrailsConfig(outputPath: string = 'micro-contracts.guardrails.yaml'): void {
  const template = generateGuardrailsTemplate();
  fs.writeFileSync(outputPath, template);
}

