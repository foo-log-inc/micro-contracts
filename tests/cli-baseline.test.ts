/**
 * CLI baseline tests
 *
 * What the CLI does for every input and command of test/fixtures/cli-baseline/manifest.json — the exit
 * code, the standard output, the standard error, and the files a command writes — is the baseline recorded
 * from the CLI before the replacement (commit 4aa8c44, extracted with git archive and bundled) by
 * `npm run baseline:cli -- --cli <bundle of the extracted commit> --out test/fixtures/cli-baseline/baseline`.
 *
 * Comparison of a run with its baseline entry (scripts/cli-baseline.ts normalises both alike):
 *   - the exit code is equal
 *   - the written files are equal: the same paths, and the same content byte for byte
 *   - the standard output and error are equal byte for byte, except that the items of an `Errors:` or
 *     `Warnings:` section of a lint report, and the keys listed under `Unknown configuration keys:`, are
 *     compared as a multiset (their order is not part of the interface)
 * The differences the replacement makes are declared in differences.json (category MC-D1 to MC-D6, MC-D7 for
 * the fix of a filed defect, MC-D8 for a failed generation that writes no file, MC-D9 for the wording of an error
 * of an external $ref or of an overlay collision, and the reason per difference); the test requires the actual
 * differences and the declared ones to be identical.
 * The baseline is never rewritten to make the comparison pass.
 */
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import yaml from 'js-yaml';
import {
  FIXTURE_DIR,
  listRuns,
  normalizer,
  readManifest,
  readRecording,
  removedFiles,
  repoRoot,
  runAll,
  type Entry,
  type NormalizationRule,
  type Recording,
} from '../scripts/cli-baseline.js';

// Every run of the manifest executes the CLI once (and twice for the determinism test): real work.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 180_000 });

type Field = 'exitCode' | 'stdout' | 'stderr' | 'files';

interface Difference {
  id: string;
  field: Field;
}

interface DeclaredDifference extends Difference {
  category: 'MC-D1' | 'MC-D2' | 'MC-D3' | 'MC-D4' | 'MC-D5' | 'MC-D6' | 'MC-D7' | 'MC-D8' | 'MC-D9';
  reason: string;
}

interface Site {
  source: string;
  pattern: string;
  code?: string;
}

interface Coverage {
  notReached: { command: string; exitCode: number; reason: string }[];
  lintSites: Site[];
  errorSites: Site[];
}

const CATEGORIES = ['MC-D1', 'MC-D2', 'MC-D3', 'MC-D4', 'MC-D5', 'MC-D6', 'MC-D7', 'MC-D8', 'MC-D9'];
const manifest = readManifest();
const baseline = readRecording();
const declared = JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, 'differences.json'), 'utf8')) as DeclaredDifference[];
const coverage = JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, 'coverage.json'), 'utf8')) as Coverage;

/** The lines of a lint section (`Errors:`/`Warnings:`) and of the list of unknown configuration keys, sorted. */
function canonical(text: string): string {
  const lines = text.split('\n');
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    out.push(line);
    if (line === 'Errors:' || line === 'Warnings:') {
      const items: string[] = [];
      while (i + 1 < lines.length && /^ {2}\S/.test(lines[i + 1])) {
        const item = [lines[++i]];
        while (i + 1 < lines.length && lines[i + 1].startsWith('     at ')) item.push(lines[++i]);
        items.push(item.join('\n'));
      }
      out.push(...items.sort());
    } else if (/Unknown configuration keys?:$/.test(line)) {
      const keys: string[] = [];
      while (i + 1 < lines.length && lines[i + 1].startsWith('  - ')) keys.push(lines[++i]);
      out.push(...keys.sort());
    }
  }
  return out.join('\n');
}

function compareEntries(base: Entry, now: Entry): Difference[] {
  const found: Difference[] = [];
  if (base.exitCode !== now.exitCode) found.push({ id: base.id, field: 'exitCode' });
  if (canonical(base.stdout) !== canonical(now.stdout)) found.push({ id: base.id, field: 'stdout' });
  if (canonical(base.stderr) !== canonical(now.stderr)) found.push({ id: base.id, field: 'stderr' });
  if (JSON.stringify(base.files) !== JSON.stringify(now.files)) found.push({ id: base.id, field: 'files' });
  return found;
}

/**
 * The replacements a normalisation rule made in a run: the text it put in their place, counted in the
 * normalised output of the run (and in the files it wrote, for a rule that applies to them).
 */
function replacements(rule: NormalizationRule, entry: Entry, contents: Recording['contents']): number {
  const placeholder =
    rule.kind === 'uncaught' ? '<uncaught exception>' : (rule.replacement ?? `<${rule.kind}>`).replace(/\$\d/g, '');
  const texts = [entry.stdout, entry.stderr];
  if (rule.scope !== 'output') {
    for (const hash of Object.values(entry.files)) if (hash !== null) texts.push(contents[hash]);
  }
  return texts.reduce((sum, text) => sum + text.split(placeholder).length - 1, 0);
}

function differenceKey(d: Difference): string {
  return `${d.id}\u0000${d.field}`;
}

/** The command of a run: its first argument that is not an option. */
function commandOf(entry: Entry): string | undefined {
  return entry.args.find((arg) => !arg.startsWith('-'));
}

describe('CLI baseline: the CLI does what the CLI before the replacement did', () => {
  let tempDir: string;
  let cli: string;
  let first: Recording;
  const actualById = new Map<string, Entry>();

  beforeAll(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'micro-contracts-cli-baseline-'));
    // The bundle is built into a directory of its own, beside the package.json it reads its version
    // from: tests/bundle.test.ts rebuilds dist/micro-contracts.bundle.mjs at the same time.
    cli = path.join(tempDir, 'build', 'dist', 'micro-contracts.bundle.mjs');
    execFileSync(process.execPath, ['esbuild.bundle.mjs', '--outfile', cli], { cwd: repoRoot, stdio: 'pipe' });
    fs.copyFileSync(path.join(repoRoot, 'package.json'), path.join(tempDir, 'build', 'package.json'));
    fs.mkdirSync(path.join(tempDir, 'first'));
    first = await runAll({ cli, work: path.join(tempDir, 'first') });
    for (const entry of first.entries) actualById.set(entry.id, entry);
  });

  afterAll(() => {
    if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('records every run of the manifest, and nothing else', () => {
    const expected = listRuns(manifest).map((run) => run.id);
    expect(baseline.entries.map((e) => e.id)).toEqual(expected);
    expect(first.entries.map((e) => e.id)).toEqual(expected);
    const referenced = new Set(baseline.entries.flatMap((e) => Object.values(e.files).filter((h): h is string => h !== null)));
    expect([...referenced].filter((h) => !(h in baseline.contents))).toEqual([]);
  });

  it('every lint code and error site occurs in the baseline', () => {
    const texts = baseline.entries.map((e) => `${e.stdout}\n${e.stderr}`);
    const missing = [...coverage.lintSites, ...coverage.errorSites]
      .filter((site) => !texts.some((t) => new RegExp(site.pattern, 'm').test(t)))
      .map((site) => `${site.code ?? 'error'} ${site.source}`);
    expect(missing).toEqual([]);
    expect(new Set(coverage.lintSites.map((s) => s.code)).size).toBe(21);
    expect(coverage.lintSites).toHaveLength(23);
    expect(coverage.errorSites).toHaveLength(45);
  });

  it('every lint code occurs in the runs of the CLI, reported by the Contracts of the lint', () => {
    // The lint reports what the invariants of foo.log.contracts.micro.lint and foo.log.contracts.micro.service-lint find (docs/lint-rules-mapping.md):
    // every place a code was reported is reported by the CLI that runs them.
    const texts = first.entries.map((e) => `${e.stdout}\n${e.stderr}`);
    const missing = coverage.lintSites
      .filter((site) => !texts.some((t) => new RegExp(site.pattern, 'm').test(t)))
      .map((site) => `${site.code} ${site.source}`);
    expect(missing).toEqual([]);
  });

  it('every exit code the contract declares occurs in the baseline', () => {
    const contract = yaml.load(fs.readFileSync(path.join(repoRoot, 'cli-contract.yaml'), 'utf8')) as {
      command_sets: Record<string, { commands: Record<string, { exits?: Record<string, unknown> }> }>;
    };
    const missing: string[] = [];
    const listedButReached: string[] = [];
    for (const set of Object.values(contract.command_sets)) {
      for (const [command, definition] of Object.entries(set.commands)) {
        const occurring = new Set(baseline.entries.filter((e) => commandOf(e) === command).map((e) => e.exitCode));
        for (const code of Object.keys(definition.exits ?? {}).map(Number)) {
          const notReached = coverage.notReached.some((n) => n.command === command && n.exitCode === code);
          if (!notReached && !occurring.has(code)) missing.push(`${command} ${code}`);
          if (notReached && occurring.has(code)) listedButReached.push(`${command} ${code}`);
        }
      }
    }
    expect(missing).toEqual([]);
    expect(listedButReached).toEqual([]);
  });

  it('examples generate matches the committed outputs', () => {
    const input = manifest.inputs.find((i) => i.id === 'examples-clean')!;
    const entry = actualById.get(`examples-clean ${JSON.stringify(['generate'])}`)!;
    expect(entry.exitCode).toBe(0);
    const examples = path.join(repoRoot, 'examples');
    // The run starts from the committed examples without the files generate writes: it writes every one of
    // them again, and nothing else.
    const removed = removedFiles(input, examples);
    expect(removed.length).toBeGreaterThan(0);
    expect(Object.keys(entry.files).sort()).toEqual(removed);
    const normalize = normalizer(manifest.normalization, examples, examples, {});
    for (const file of removed) {
      const committed = normalize(fs.readFileSync(path.join(examples, file), 'utf8'), 'file');
      expect(first.contents[entry.files[file]!], file).toBe(committed);
    }
  });

  it('the CLI outputs are deterministic', async () => {
    fs.mkdirSync(path.join(tempDir, 'second'));
    const second = await runAll({ cli, work: path.join(tempDir, 'second') });
    expect(JSON.stringify(second)).toBe(JSON.stringify(first));
  });

  it('the normalisation rules replace what they replaced in the baseline', () => {
    expect(Object.keys(baseline.normalization)).toEqual(manifest.normalization.map((rule) => rule.id));
    for (const [rule, count] of Object.entries(baseline.normalization)) expect(count, rule).toBeGreaterThan(0);
    // A run with a declared difference replaces what its own output holds: the runs without one replace
    // what they replaced in the baseline.
    const declaredRuns = new Set(declared.map((d) => d.id));
    const inDeclaredRuns = (recording: Recording, rule: NormalizationRule): number =>
      recording.entries
        .filter((entry) => declaredRuns.has(entry.id))
        .reduce((sum, entry) => sum + replacements(rule, entry, recording.contents), 0);
    for (const rule of manifest.normalization) {
      expect(first.normalization[rule.id] - inDeclaredRuns(first, rule), rule.id).toBe(
        baseline.normalization[rule.id] - inDeclaredRuns(baseline, rule),
      );
    }
  });

  it('the declared differences are well formed and name recorded runs', () => {
    const ids = new Set(baseline.entries.map((e) => e.id));
    for (const d of declared) {
      expect(ids.has(d.id), `${d.id} is not in the baseline`).toBe(true);
      expect(['exitCode', 'stdout', 'stderr', 'files']).toContain(d.field);
      expect(CATEGORIES).toContain(d.category);
      expect(d.reason.length).toBeGreaterThan(0);
    }
  });

  it('the actual differences are exactly the declared differences', () => {
    const found = baseline.entries.flatMap((entry) => {
      const now = actualById.get(entry.id);
      return now ? compareEntries(entry, now) : [];
    });
    expect(found.map(differenceKey).sort()).toEqual(declared.map(differenceKey).sort());
  });

  describe('each run', () => {
    it.each(baseline.entries.map((e) => [e.id, e] as const))('%s', (_id, entry) => {
      const now = actualById.get(entry.id);
      expect(now, 'the run is missing from the actual runs').toBeDefined();
      const found = compareEntries(entry, now!).map(differenceKey).sort();
      const expected = declared.filter((d) => d.id === entry.id).map(differenceKey).sort();
      expect(found).toEqual(expected);
    });
  });
});
