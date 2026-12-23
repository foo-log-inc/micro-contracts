/**
 * Generated artifact manifest management
 * 
 * Creates and verifies manifests for generated files to detect tampering.
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { ignoredFiles } from './git.js';
import { globFiles, matchWithNegation } from '../glob.js';
import { loadGuardrailsConfigWithPath } from './config.js';
import { findConfigFile, loadConfig, configuredOutputs } from '../generator/index.js';
import { isMultiModuleConfig } from '../types.js';
import type { 
  GeneratedManifest, 
  GeneratedFileInfo, 
  ManifestResult, 
  ManifestMismatch,
  CheckResult,
  CheckOptions,
} from './types.js';

/** Current manifest format version */
const MANIFEST_VERSION = '1.0';

/** Manifest file name */
const MANIFEST_FILENAME = '.generated-manifest.json';

/**
 * Calculate SHA-256 hash of file content
 */
export function hashFile(filePath: string): string {
  const content = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(content).digest('hex');
}

/**
 * Which files are generated artifacts: the guardrails config's `generated:`
 * patterns, read relative to the directory holding that config, as the
 * allowlist reads them.
 */
export interface GeneratedFilesRule {
  patterns: string[];
  baseDir: string;
}

/** The generated-files rule of the guardrails config (the one found from the working directory by default). */
export function generatedFilesRule(guardrailsPath?: string): GeneratedFilesRule {
  const { config, baseDir } = loadGuardrailsConfigWithPath(guardrailsPath);
  return { patterns: config.generated ?? [], baseDir };
}

/**
 * Whether `file`, relative to the guardrails config's directory, is a
 * generated artifact: a file the `generated:` patterns match, or the manifest
 * itself, which generate writes wherever it lives.
 *
 * The one answer the manifest, the drift check and the allowlist all use.
 */
export function isGeneratedFile(patterns: string[] | undefined, file: string): boolean {
  return path.basename(file) === MANIFEST_FILENAME || matchWithNegation(patterns, file);
}

/**
 * The locations the project config generates to: the config at `configPath`
 * (the one the run read), or the one found from the working directory.
 * Undefined without a project config.
 */
function projectOutputs(configPath?: string | null): string[] | undefined {
  const file = configPath ?? findConfigFile();
  if (!file) return undefined;
  const config = loadConfig(file);
  return isMultiModuleConfig(config) ? configuredOutputs(config) : undefined;
}

/** The deepest directory holding every one of `dirs` (absolute paths). */
function commonAncestor(dirs: string[]): string {
  const split = dirs.map(dir => dir.split(path.sep));
  const common: string[] = [];
  for (let i = 0; split.every(segments => i < segments.length && segments[i] === split[0][i]); i++) {
    common.push(split[0][i]);
  }
  return common.join(path.sep) || path.sep;
}

/**
 * The directory the manifest lives in — the one generate writes it to and
 * pipeline, check and manifest read it from.
 *
 * `explicit` (--manifest-dir, --generated-dir, --dir) when given. Otherwise the
 * deepest directory holding every location the project config generates to —
 * the config at `configPath` when the run read one given with --config —
 * so that the manifest can record each output; with no project config, the
 * deepest directory holding everything the generated: patterns can match.
 */
export function resolveManifestDir(
  explicit: string | undefined,
  rule: GeneratedFilesRule,
  configPath?: string | null
): string {
  if (explicit) return explicit;

  const outputs = projectOutputs(configPath);
  const dirs = outputs && outputs.length > 0
    ? outputs.map(output => path.dirname(path.resolve(output)))
    : rule.patterns
      .filter(pattern => !pattern.startsWith('!'))
      .map(pattern => {
        // The segments before the first wildcard; a pattern without one names a file.
        const segments = pattern.split('/');
        const wildcard = segments.findIndex(segment => /[*?[\]{}]/.test(segment));
        return wildcard < 0
          ? path.dirname(path.resolve(rule.baseDir, pattern))
          : path.resolve(rule.baseDir, ...segments.slice(0, wildcard));
      });
  if (dirs.length === 0) return '.';

  return path.relative(process.cwd(), commonAncestor(dirs)) || '.';
}

/**
 * The generated files in a directory, relative to it.
 *
 * Only what `rule` calls generated: a hand-written file in the same directory
 * (a workspace package beside the generated ones) is neither recorded nor
 * reported, so editing it is not tampering.
 */
export async function getGeneratedFiles(
  baseDir: string,
  rule: GeneratedFilesRule,
  known?: ReadonlySet<string>
): Promise<string[]> {
  const files = globFiles('**/*', {
    cwd: baseDir,
    ignore: [
      '**/node_modules/**',
      '**/.git/**',
      MANIFEST_FILENAME,
    ],
  });

  const candidates = files
    .filter(file => {
      const fromRuleBase = path.relative(rule.baseDir, path.resolve(baseDir, file)).split(path.sep).join('/');
      return isGeneratedFile(rule.patterns, fromRuleBase);
    })
    .sort();

  // 初回の manifest 単独実行では生成記録がないため、従来どおり全候補を残す。
  if (!known) return candidates;
  const ignored = ignoredFiles(baseDir, candidates.filter(file => !known.has(file)));
  return candidates.filter(file => !ignored.has(file));
}

/**
 * Result of manifest generation with change detection
 */
export interface GenerateManifestResult {
  manifest: GeneratedManifest;
  changed: boolean;
}

/**
 * Compare two manifest file records for equality
 */
function areFilesEqual(
  oldFiles: Record<string, GeneratedFileInfo>,
  newFiles: Record<string, GeneratedFileInfo>
): boolean {
  const oldKeys = Object.keys(oldFiles).sort();
  const newKeys = Object.keys(newFiles).sort();
  
  if (oldKeys.length !== newKeys.length) return false;
  if (oldKeys.join(',') !== newKeys.join(',')) return false;
  
  for (const key of oldKeys) {
    if (oldFiles[key].sha256 !== newFiles[key].sha256) return false;
  }
  
  return true;
}

/**
 * Generate manifest for a directory of generated files
 * Only updates `updatedAt` timestamp when files actually change
 */
export async function generateManifest(
  baseDir: string,
  rule: GeneratedFilesRule,
  options: {
    generatorVersion?: string;
    generated?: ReadonlySet<string>;
    sourceMap?: Map<string, string>;  // file -> source mapping
  } = {}
): Promise<GenerateManifestResult> {
  const {
    generatorVersion = '1.0.0',
    sourceMap = new Map(),
  } = options;
  
  const existingManifest = loadManifest(baseDir);
  const known = new Set(Object.keys(existingManifest?.files ?? {}));
  for (const output of options.generated ?? []) known.add(path.relative(baseDir, output).split(path.sep).join('/'));
  const files = await getGeneratedFiles(baseDir, rule, known.size ? known : undefined);
  const fileInfos: Record<string, GeneratedFileInfo> = {};
  
  for (const relPath of files) {
    const fullPath = path.join(baseDir, relPath);
    
    if (!fs.existsSync(fullPath)) continue;
    if (fs.statSync(fullPath).isDirectory()) continue;
    
    const info: GeneratedFileInfo = {
      sha256: hashFile(fullPath),
    };
    
    // Add source if available
    const source = sourceMap.get(relPath);
    if (source) {
      info.source = source;
    }
    
    fileInfos[relPath] = info;
  }
  

  // Check if files have changed
  const filesChanged = !existingManifest || !areFilesEqual(existingManifest.files, fileInfos);
  
  // Check if generator version has changed
  const versionChanged = !existingManifest || existingManifest.generatorVersion !== generatorVersion;
  
  // Content is considered changed if files or version changed
  const changed = filesChanged || versionChanged;
  
  // Only update timestamp if something changed
  const updatedAt = changed 
    ? new Date().toISOString() 
    : existingManifest?.updatedAt;
  
  const manifest: GeneratedManifest = {
    version: MANIFEST_VERSION,
    generatorVersion,
    files: fileInfos,
  };
  
  // Only include updatedAt if we have a timestamp
  if (updatedAt) {
    manifest.updatedAt = updatedAt;
  }
  
  return {
    manifest,
    changed,
  };
}

/**
 * Write manifest to file
 */
export function writeManifest(manifest: GeneratedManifest, baseDir: string): string {
  const manifestPath = path.join(baseDir, MANIFEST_FILENAME);
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  return manifestPath;
}

/**
 * Load manifest from file
 */
export function loadManifest(baseDir: string): GeneratedManifest | null {
  const manifestPath = path.join(baseDir, MANIFEST_FILENAME);
  
  if (!fs.existsSync(manifestPath)) {
    return null;
  }
  
  try {
    const content = fs.readFileSync(manifestPath, 'utf-8');
    return JSON.parse(content) as GeneratedManifest;
  } catch {
    return null;
  }
}

/**
 * Verify generated files against manifest
 */
// @implements FR-501
export async function verifyManifest(baseDir: string, rule: GeneratedFilesRule): Promise<ManifestResult> {
  const manifest = loadManifest(baseDir);
  
  if (!manifest) {
    return {
      valid: false,
      mismatches: [{
        file: MANIFEST_FILENAME,
        reason: 'missing',
      }],
      manifestPath: path.join(baseDir, MANIFEST_FILENAME),
    };
  }
  
  const mismatches: ManifestMismatch[] = [];
  
  // Check files in manifest
  for (const [relPath, meta] of Object.entries(manifest.files)) {
    const fullPath = path.join(baseDir, relPath);
    
    if (!fs.existsSync(fullPath)) {
      mismatches.push({
        file: relPath,
        reason: 'missing',
      });
      continue;
    }
    
    const actualHash = hashFile(fullPath);
    
    if (actualHash !== meta.sha256) {
      mismatches.push({
        file: relPath,
        reason: 'hash-mismatch',
        expected: meta.sha256.slice(0, 16) + '...',
        actual: actualHash.slice(0, 16) + '...',
      });
    }
  }
  
  // Check for extra generated files not in manifest
  const manifestFiles = new Set(Object.keys(manifest.files));
  const currentFiles = await getGeneratedFiles(baseDir, rule, manifestFiles);
  
  for (const file of currentFiles) {
    if (!manifestFiles.has(file)) {
      mismatches.push({
        file,
        reason: 'extra',
      });
    }
  }
  
  return {
    valid: mismatches.length === 0,
    mismatches,
    manifestPath: path.join(baseDir, MANIFEST_FILENAME),
  };
}

/** The configured generation outputs (see configuredOutputs) that lie outside `dir`. */
function outputsOutside(dir: string, configPath?: string): string[] {
  return (projectOutputs(configPath) ?? []).filter(output => {
    const relative = path.relative(path.resolve(dir), path.resolve(output));
    return relative.startsWith('..') || path.isAbsolute(relative);
  });
}

/**
 * Run manifest verification check
 */
// @implements FR-503
export async function runManifestCheck(options: CheckOptions): Promise<CheckResult> {
  const start = Date.now();
  const rule = generatedFilesRule(options.guardrailsPath);
  const generatedDir = resolveManifestDir(options.generatedDir, rule, options.configPath);
  
  try {
    // Nothing to verify is not the same as verified.
    if (!fs.existsSync(generatedDir)) {
      return {
        name: 'manifest',
        status: 'fail',
        duration: Date.now() - start,
        message: `Generated directory not found: ${generatedDir}`,
      };
    }
    
    const result = await verifyManifest(generatedDir, rule);
    
    if (result.valid) {
      const manifest = loadManifest(generatedDir);
      const fileCount = manifest ? Object.keys(manifest.files).length : 0;

      // A manifest recording nothing has nothing to verify: reporting integrity
      // over zero files says the generated artifacts are intact when none are
      // being tracked at all.
      if (fileCount === 0) {
        const elsewhere = outputsOutside(generatedDir, options.configPath);
        return {
          name: 'manifest',
          status: 'fail',
          duration: Date.now() - start,
          message: elsewhere.length > 0
            ? `Manifest in ${generatedDir} records no files: the configured outputs ${elsewhere.join(', ')} ` +
              `lie outside ${generatedDir}. Pass the directory holding them as --manifest-dir to generate ` +
              `and as --generated-dir to pipeline and check.`
            : `Manifest in ${generatedDir} records no files. Run generate before verifying.`,
        };
      }

      return {
        name: 'manifest',
        status: 'pass',
        duration: Date.now() - start,
        message: `All ${fileCount} generated files match manifest`,
      };
    }
    
    const details = result.mismatches.map(m => {
      if (m.reason === 'missing') {
        return `  - ${m.file}: FILE MISSING`;
      } else if (m.reason === 'hash-mismatch') {
        return `  - ${m.file}: HASH MISMATCH\n    Expected: ${m.expected}\n    Actual:   ${m.actual}`;
      } else {
        return `  - ${m.file}: EXTRA FILE (not in manifest)`;
      }
    });
    
    return {
      name: 'manifest',
      status: 'fail',
      duration: Date.now() - start,
      message: `${result.mismatches.length} file(s) failed integrity check`,
      details,
    };
    
  } catch (error) {
    return {
      name: 'manifest',
      status: 'fail',
      duration: Date.now() - start,
      message: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Format manifest result for CLI output
 */
export function formatManifestResult(result: ManifestResult): string {
  const lines: string[] = [];
  
  if (result.valid) {
    lines.push('✅ All generated files match manifest');
  } else {
    lines.push('❌ Generated artifact integrity check failed:\n');
    
    for (const m of result.mismatches) {
      if (m.reason === 'missing') {
        lines.push(`  - ${m.file}: FILE MISSING`);
      } else if (m.reason === 'hash-mismatch') {
        lines.push(`  - ${m.file}: HASH MISMATCH`);
        lines.push(`    Expected: ${m.expected}`);
        lines.push(`    Actual:   ${m.actual}`);
      } else {
        lines.push(`  - ${m.file}: EXTRA FILE (not in manifest)`);
      }
    }
    
    lines.push('\n💡 Run `micro-contracts generate` to regenerate all artifacts.');
    lines.push('💡 Do NOT edit generated files directly.');
  }
  
  return lines.join('\n');
}

