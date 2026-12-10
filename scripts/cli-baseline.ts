/**
 * Records what the CLI does for every input and command of test/fixtures/cli-baseline/manifest.json:
 * the exit code, the standard output, the standard error, and the files a command writes.
 *
 * Usage: tsx scripts/cli-baseline.ts --cli <bundle> --out <directory> [--jobs <n>]
 *   (npm run baseline:cli -- --cli <bundle> --out <directory>)
 *
 * The baseline (test/fixtures/cli-baseline/baseline/) is recorded once, from the bundle built from an
 * extracted copy of the commit before the replacement; tests/cli-baseline.test.ts runs the bundle of the
 * working tree on the same inputs and compares.
 *
 * An input is a directory: one of the repository (`repoDir`, the examples), one of the fixture (`dir`), or
 * an empty one. Every run executes in a fresh copy of its input, under a work directory outside any git
 * repository (GIT_CEILING_DIRECTORIES), with a minimal environment. An input with `git` is given a git
 * history (author, committer and dates fixed by manifest.json): the committed tree is `git.head` when it
 * is named, else the input itself; the working tree is the input. `remove` deletes, after the commit, the
 * files a manifest of generated files lists, except the ones named.
 *
 * A run records the files whose content differs after the run (path relative to the copy → the sha256 of
 * the normalised content, or null for a deleted file); the contents are kept once per sha256.
 *
 * The LLM of the openai adapter is the stand-in package test/fixtures/cli-baseline/llm/openai-agents, placed
 * next to the bundle; it answers with the response file the run names (`llm`).
 *
 * The text is normalised by the rules of manifest.json (`normalization`); the number of replacements of
 * every rule is recorded. The output is deterministic: two executions write identical files.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const FIXTURE_DIR = join(repoRoot, 'test', 'fixtures', 'cli-baseline');
export const BASELINE_DIR = join(FIXTURE_DIR, 'baseline');

// ─── manifest ──────────────────────────────────────────────────────────────

export interface Run {
  args: string[];
  /** Response file of the LLM stand-in, relative to the fixture directory */
  llm?: string;
}

export interface Input {
  id: string;
  /** Directory of the input, relative to the fixture directory */
  dir?: string;
  /** Directory of the input, relative to the repository root */
  repoDir?: string;
  /** Give the copy a git history; `head` names the committed tree (relative to the fixture directory) */
  git?: { head?: string };
  /** After the commit, delete the files the manifest of generated files lists, except the ones named */
  remove?: { manifest: string; except: string[] };
  /** Where the input comes from (documentation only) */
  source?: string;
  tests?: string[];
  runs: (string[] | Run)[];
}

export interface NormalizationRule {
  id: string;
  description: string;
  /**
   * `root`: the copy the run executes in; `work`: the work directory; `pattern`: a regular expression;
   * `uncaught`: the report Node.js writes for an uncaught exception, reduced to the lines of the error
   */
  kind: 'root' | 'work' | 'pattern' | 'uncaught';
  pattern?: string;
  flags?: string;
  replacement?: string;
  /** `output`: the standard output and error only; `all`: the written files as well */
  scope: 'output' | 'all';
}

export interface Manifest {
  baselineCommit: string;
  git: { env: Record<string, string>; branch: string };
  normalization: NormalizationRule[];
  inputs: Input[];
}

export interface PlannedRun {
  /** Identifier, unique within the baseline: the input and the arguments */
  id: string;
  input: string;
  args: string[];
  llm?: string;
}

export interface Entry {
  id: string;
  input: string;
  args: string[];
  exitCode: number;
  stdout: string;
  stderr: string;
  /** Files the run changed: path relative to the copy → sha256 of the content, null when deleted */
  files: Record<string, string | null>;
}

export interface Recording {
  entries: Entry[];
  /** sha256 → content */
  contents: Record<string, string>;
  /** rule id → number of replacements */
  normalization: Record<string, number>;
}

export function readManifest(): Manifest {
  return JSON.parse(readFileSync(join(FIXTURE_DIR, 'manifest.json'), 'utf8')) as Manifest;
}

/** Every run of the manifest, in the order of the manifest. */
export function listRuns(manifest: Manifest = readManifest()): PlannedRun[] {
  const runs: PlannedRun[] = [];
  const ids = new Set<string>();
  const inputs = new Set<string>();
  for (const input of manifest.inputs) {
    if (inputs.has(input.id)) throw new Error(`Duplicate input: ${input.id}`);
    inputs.add(input.id);
    for (const run of input.runs) {
      const { args, llm } = Array.isArray(run) ? { args: run, llm: undefined } : run;
      const id = `${input.id} ${JSON.stringify(args)}${llm ? ` llm=${llm}` : ''}`;
      if (ids.has(id)) throw new Error(`Duplicate run: ${id}`);
      ids.add(id);
      runs.push({ id, input: input.id, args, ...(llm ? { llm } : {}) });
    }
  }
  return runs;
}

// ─── baseline files ────────────────────────────────────────────────────────

/** The baseline as stored: entries.jsonl (one entry per line), contents.jsonl (one content per line), normalization.json */
export function readRecording(dir: string = BASELINE_DIR): Recording {
  const lines = (file: string) => readFileSync(join(dir, file), 'utf8').split('\n').filter(Boolean);
  const entries = lines('entries.jsonl').map((line) => JSON.parse(line) as Entry);
  const contents: Record<string, string> = {};
  for (const line of lines('contents.jsonl')) {
    const { sha256, content } = JSON.parse(line) as { sha256: string; content: string };
    contents[sha256] = content;
  }
  const normalization = JSON.parse(readFileSync(join(dir, 'normalization.json'), 'utf8')) as Record<string, number>;
  return { entries, contents, normalization };
}

export function writeRecording(recording: Recording, dir: string): void {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'entries.jsonl'), recording.entries.map((e) => JSON.stringify(e)).join('\n') + '\n');
  const shas = Object.keys(recording.contents).sort();
  writeFileSync(
    join(dir, 'contents.jsonl'),
    shas.map((sha256) => JSON.stringify({ sha256, content: recording.contents[sha256] })).join('\n') + '\n',
  );
  writeFileSync(join(dir, 'normalization.json'), JSON.stringify(recording.normalization, null, 2) + '\n');
}

// ─── materialising an input ────────────────────────────────────────────────

function sha256(text: string): string {
  return createHash('sha256').update(text).digest('hex');
}

const tracked = new Map<string, string[]>();

/**
 * The files of a directory of the repository that git tracks, relative to it. Only those are the input:
 * the working directory may hold files no checkout has (dependencies, build output, editor and tool files).
 */
function trackedFiles(repoDir: string): string[] {
  let files = tracked.get(repoDir);
  if (!files) {
    const result = spawnSync('git', ['ls-files', '-z', '--', repoDir], { cwd: repoRoot, encoding: 'utf8' });
    if (result.status !== 0) throw new Error(`git ls-files ${repoDir} failed: ${result.stderr}`);
    files = result.stdout.split('\0').filter(Boolean).map((file) => file.slice(repoDir.length + 1));
    tracked.set(repoDir, files);
  }
  return files;
}

/** Copies the input (the tracked files of a directory of the repository, or a directory of the fixture). */
function copyInput(input: Input, target: string): void {
  if (input.repoDir !== undefined) {
    for (const file of trackedFiles(input.repoDir)) {
      const from = join(repoRoot, input.repoDir, file);
      if (!existsSync(from)) continue;
      mkdirSync(dirname(join(target, file)), { recursive: true });
      copyFileSync(from, join(target, file));
    }
  } else if (input.dir !== undefined) {
    copyTree(join(FIXTURE_DIR, input.dir), target);
  }
}

/** The files of a directory, without .git and node_modules (path → content). */
function listFiles(root: string): Map<string, string> {
  const files = new Map<string, string>();
  const walk = (rel: string): void => {
    for (const entry of readdirSync(join(root, rel), { withFileTypes: true })) {
      if (entry.name === '.git' || entry.name === 'node_modules') continue;
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      if (entry.isDirectory()) walk(path);
      else files.set(path, readFileSync(join(root, path), 'utf8'));
    }
  };
  walk('');
  return files;
}

/**
 * Copies the directory `from` of the fixture to `to`. git keeps no empty directory: an input or a committed tree that
 * is empty is absent from a checkout of the repository, and is copied as the empty directory.
 */
function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  if (!existsSync(from)) return;
  cpSync(from, to, {
    recursive: true,
    filter: (src) => !/[\\/](node_modules|\.git)$/.test(src),
  });
}

function git(cwd: string, env: NodeJS.ProcessEnv, args: string[]): void {
  const result = spawnSync('git', args, { cwd, env, encoding: 'utf8' });
  if (result.status !== 0) throw new Error(`git ${args.join(' ')} failed in ${cwd}: ${result.stderr}`);
}

function globToRegExp(glob: string): RegExp {
  const source = glob
    .split('**')
    .map((part) => part.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]'))
    .join('.*');
  return new RegExp(`^${source}$`);
}

/**
 * The files `remove` deletes from a copy of the input in `dir`: the manifest of generated files and the
 * files it lists, except the ones named (sorted).
 */
export function removedFiles(input: Input, dir: string): string[] {
  if (!input.remove) return [];
  const listed = Object.keys(
    (JSON.parse(readFileSync(join(dir, input.remove.manifest), 'utf8')) as { files: Record<string, unknown> }).files,
  );
  const except = input.remove.except.map(globToRegExp);
  return [input.remove.manifest, ...listed].filter((path) => !except.some((pattern) => pattern.test(path))).sort();
}

function materialize(manifest: Manifest, input: Input, target: string, env: NodeJS.ProcessEnv): void {
  mkdirSync(target, { recursive: true });
  if (input.git) {
    const gitEnv = { ...env, ...manifest.git.env };
    if (input.git.head) copyTree(join(FIXTURE_DIR, input.git.head), target);
    else copyInput(input, target);
    git(target, gitEnv, ['init', '-q', '-b', manifest.git.branch]);
    git(target, gitEnv, ['add', '-A']);
    git(target, gitEnv, ['commit', '-q', '--allow-empty', '-m', 'baseline']);
    if (input.git.head) {
      // The working tree is the input: what the commit holds is replaced by it.
      for (const entry of readdirSync(target)) if (entry !== '.git') rmSync(join(target, entry), { recursive: true, force: true });
      copyInput(input, target);
    }
  } else {
    copyInput(input, target);
  }
  for (const path of removedFiles(input, target)) rmSync(join(target, path), { force: true });
}

// ─── normalising ───────────────────────────────────────────────────────────

export type Normalize = (text: string, scope: 'output' | 'file') => string;

/** Node.js ends the report of an uncaught exception with this line. */
const NODE_VERSION_LINE = /\nNode\.js v\d[^\n]*\n?$/;

/**
 * The report of an uncaught exception is `<file>:<line>`, the source line, a caret, an empty line, the lines
 * of the error, the stack, the properties of the error, an empty line and `Node.js v<version>`: the location,
 * the source and the version depend on the build and the runtime. Only the lines of the error are kept.
 */
function reduceUncaughtException(text: string): { text: string; count: number } {
  if (!NODE_VERSION_LINE.test(text)) return { text, count: 0 };
  const lines = text.split('\n');
  const location = lines.findIndex((line) => /^file:\/\/\S+:\d+$/.test(line));
  const blank = location < 0 ? -1 : lines.indexOf('', location);
  if (blank < 0) return { text, count: 0 };
  const error: string[] = [];
  for (let i = blank + 1; i < lines.length && lines[i] !== '' && !/^\s+at /.test(lines[i]); i++) error.push(lines[i]);
  return { text: [...lines.slice(0, location), '<uncaught exception>', ...error, ''].join('\n'), count: 1 };
}

export function normalizer(rules: NormalizationRule[], root: string, work: string, counts: Record<string, number>): Normalize {
  const variants = (path: string): string[] => [...new Set([realpathSync(path), path])].sort((a, b) => b.length - a.length);
  const replacing = (pattern: RegExp, replacement: string) => (text: string) => {
    let count = 0;
    const result = text.replace(pattern, (...match: string[]) => {
      count++;
      return replacement.replace(/\$(\d)/g, (_m, n: string) => match[Number(n)] ?? '');
    });
    return { text: result, count };
  };
  const compiled = rules.map((rule) => {
    switch (rule.kind) {
      case 'uncaught':
        return { rule, apply: reduceUncaughtException };
      case 'pattern':
        return { rule, apply: replacing(new RegExp(rule.pattern ?? '', rule.flags ?? 'g'), rule.replacement ?? '') };
      default: {
        const paths = variants(rule.kind === 'root' ? root : work);
        const escaped = paths.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
        return { rule, apply: replacing(new RegExp(escaped, 'g'), rule.replacement ?? `<${rule.kind}>`) };
      }
    }
  });
  return (text, scope) => {
    let result = text;
    for (const { rule, apply } of compiled) {
      if (scope === 'file' && rule.scope === 'output') continue;
      const applied = apply(result);
      counts[rule.id] = (counts[rule.id] ?? 0) + applied.count;
      result = applied.text;
    }
    return result;
  };
}

// ─── running ───────────────────────────────────────────────────────────────

const RUN_TIMEOUT_MS = 60_000;

function execute(
  cli: string,
  args: string[],
  cwd: string,
  env: NodeJS.ProcessEnv,
): Promise<{ exitCode: number; stdout: string; stderr: string }> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(process.execPath, [cli, ...args], { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] });
    const out: Buffer[] = [];
    const err: Buffer[] = [];
    const timer = setTimeout(() => child.kill('SIGKILL'), RUN_TIMEOUT_MS);
    child.stdout.on('data', (chunk: Buffer) => out.push(chunk));
    child.stderr.on('data', (chunk: Buffer) => err.push(chunk));
    child.on('error', reject);
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      if (code === null) {
        reject(new Error(`The CLI ended by signal ${String(signal)}: ${args.join(' ')} (in ${cwd})`));
        return;
      }
      resolvePromise({ exitCode: code, stdout: Buffer.concat(out).toString('utf8'), stderr: Buffer.concat(err).toString('utf8') });
    });
  });
}

export interface RunOptions {
  /** The bundle to run */
  cli: string;
  /** An empty directory, outside any git repository */
  work: string;
  /** Runs at the same time */
  jobs?: number;
  /** Only the runs of these inputs */
  inputs?: string[];
}

export async function runAll(options: RunOptions): Promise<Recording> {
  const manifest = readManifest();
  const byId = new Map(manifest.inputs.map((input) => [input.id, input]));
  const runs = listRuns(manifest).filter((run) => !options.inputs || options.inputs.includes(run.input));
  const work = resolve(options.work);
  if (readdirSync(work).length > 0) throw new Error(`The work directory is not empty: ${work}`);

  // The bundle is run from <work>/cli/dist/, beside the package.json it reads its version from and the
  // node_modules holding only the LLM stand-in. A bundle split into the command and the CLI it loads
  // (dist/bundle/, esbuild.bundle.mjs) is copied with it; the bundle before the replacement is one file.
  const cliDir = join(work, 'cli');
  mkdirSync(join(cliDir, 'dist'), { recursive: true });
  const cli = join(cliDir, 'dist', 'micro-contracts.bundle.mjs');
  copyFileSync(resolve(options.cli), cli);
  const split = join(dirname(resolve(options.cli)), 'bundle');
  if (existsSync(split)) cpSync(split, join(cliDir, 'dist', 'bundle'), { recursive: true });
  const packageJson = join(dirname(resolve(options.cli)), '..', 'package.json');
  copyFileSync(packageJson, join(cliDir, 'package.json'));
  cpSync(join(FIXTURE_DIR, 'llm', 'openai-agents'), join(cliDir, 'node_modules', '@openai', 'agents'), { recursive: true });
  const home = join(work, 'home');
  mkdirSync(home);

  const baseEnv: NodeJS.ProcessEnv = {
    PATH: process.env.PATH,
    HOME: home,
    GIT_CEILING_DIRECTORIES: work,
    GIT_CONFIG_NOSYSTEM: '1',
    TZ: 'UTC',
    NO_COLOR: '1',
    // The compile cache of Node.js that the command turns on (src/launcher.ts) is kept in the work directory.
    NODE_COMPILE_CACHE: join(work, 'compile-cache'),
  };

  const counts: Record<string, number> = Object.fromEntries(manifest.normalization.map((rule) => [rule.id, 0]));
  const contents: Record<string, string> = {};
  const entries: Entry[] = new Array(runs.length);
  let next = 0;

  const runOne = async (run: PlannedRun, index: number): Promise<Entry> => {
    const input = byId.get(run.input)!;
    // Named by the position of the run, so that a path does not depend on the order runs finish in.
    const root = join(work, 'runs', String(index));
    materialize(manifest, input, root, baseEnv);
    const before = listFiles(root);
    const env: NodeJS.ProcessEnv = { ...baseEnv };
    if (run.llm) {
      env.CLI_BASELINE_LLM_RESPONSE = join(FIXTURE_DIR, run.llm);
      env.OPENAI_API_KEY = 'cli-baseline';
    }
    const result = await execute(cli, run.args, root, env);
    const local: Record<string, number> = {};
    const normalize = normalizer(manifest.normalization, root, work, local);
    const files: Record<string, string | null> = {};
    const after = listFiles(root);
    for (const path of [...new Set([...before.keys(), ...after.keys()])].sort()) {
      const was = before.get(path);
      const now = after.get(path);
      if (was === now) continue;
      if (now === undefined) {
        files[path] = null;
        continue;
      }
      const content = normalize(now, 'file');
      const hash = sha256(content);
      contents[hash] = content;
      files[path] = hash;
    }
    const entry: Entry = {
      id: run.id,
      input: run.input,
      args: run.args,
      exitCode: result.exitCode,
      stdout: normalize(result.stdout, 'output'),
      stderr: normalize(result.stderr, 'output'),
      files,
    };
    for (const [rule, n] of Object.entries(local)) counts[rule] += n;
    return entry;
  };

  const worker = async (): Promise<void> => {
    while (next < runs.length) {
      const index = next++;
      entries[index] = await runOne(runs[index], index);
    }
  };
  const jobs = Math.max(1, options.jobs ?? Math.min(8, availableParallelism()));
  await Promise.all(Array.from({ length: jobs }, () => worker()));
  // Keyed in a fixed order: runs finish in any order.
  const sorted = Object.fromEntries(Object.keys(contents).sort().map((hash) => [hash, contents[hash]]));
  return { entries, contents: sorted, normalization: counts };
}

// ─── driver ────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const value = (name: string): string | undefined => {
    const at = args.indexOf(name);
    return at >= 0 ? args[at + 1] : undefined;
  };
  const out = value('--out');
  const cli = value('--cli');
  if (!out || !cli) throw new Error('Usage: tsx scripts/cli-baseline.ts --cli <bundle> --out <directory> [--jobs <n>]');
  if (!existsSync(cli)) throw new Error(`The CLI bundle does not exist: ${cli}`);
  const jobs = value('--jobs');
  const work = mkdtempSync(join(tmpdir(), 'micro-contracts-cli-baseline-'));
  const recording = await runAll({ cli, work, jobs: jobs === undefined ? undefined : Number(jobs) });
  writeRecording(recording, resolve(out));
  rmSync(work, { recursive: true, force: true });
  process.stdout.write(`${recording.entries.length} entries written to ${out}\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err: unknown) => {
    process.stderr.write(`${err instanceof Error ? err.stack : String(err)}\n`);
    process.exit(1);
  });
}
