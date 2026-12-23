/**
 * What the CLI answers, recorded: the exit code, stdout, stderr and the files each
 * run writes are compared with the record under tests/fixtures/baseline.
 *
 * Only the built CLI is run, so the record holds for any implementation of it.
 * The record is rewritten only on request:
 *
 *   BASELINE_UPDATE=1 npx vitest run tests/baseline.test.ts
 *
 * cases/<group>.json holds the inputs, expected/<group>.json what was answered,
 * and expected/blobs/ the content of the written files. The inputs-* groups hold
 * what the tests of the internal functions pass to them, written as the files a
 * project would hold.
 */

import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { createHash } from 'crypto';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { execFile, execFileSync } from 'child_process';

vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000, maxConcurrency: os.availableParallelism() });

const REPO_ROOT = path.resolve(__dirname, '..');
const CLI = path.join(REPO_ROOT, 'dist/cli.js');
const CASES = path.join(__dirname, 'fixtures/baseline/cases');
const EXPECTED = path.join(__dirname, 'fixtures/baseline/expected');
const BLOBS = path.join(EXPECTED, 'blobs');
const UPDATE = process.env.BASELINE_UPDATE === '1';
const VERSION: string = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf-8')).version;

/** A file of a case: its text, its lines, or a starter template as `init` writes it */
type Input = string | string[] | { starter: string };
/** A step of a case: a run of the CLI with these arguments, a change to the files, or a commit */
type Step = string[] | { write: Record<string, Input> } | { commit: true };
interface Case { steps: Step[]; files?: Record<string, Input>; git?: boolean; code?: string }
/** A written file is its content, a new directory null, a removed entry false */
type Changes = Record<string, string | null | false>;
interface Run { exit: number | null; stdout: string[]; stderr: string[]; files: Changes }

const groups = fs.readdirSync(CASES).filter(file => file.endsWith('.json')).sort().map(file => ({
  name: file.slice(0, -'.json'.length),
  cases: JSON.parse(fs.readFileSync(path.join(CASES, file), 'utf-8')) as Record<string, Case>,
}));

const recorded = (group: string): Record<string, Run[]> => {
  const file = path.join(EXPECTED, group + '.json');
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf-8')) : {};
};
const updates = new Map<string, Record<string, Run[]>>();

let base: string;
let starters: string;

const env = (): NodeJS.ProcessEnv => ({
  PATH: process.env.PATH,
  HOME: path.join(base, 'home'),
  TZ: 'UTC',
  LANG: 'C.UTF-8',
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_AUTHOR_NAME: 'test',
  GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'test',
  GIT_COMMITTER_EMAIL: 'test@example.com',
});

const cli = (cwd: string, args: string[]): Promise<{ exit: number | null; stdout: string; stderr: string }> =>
  new Promise(resolve => {
    const child = execFile(process.execPath, [CLI, ...args], { cwd, env: env(), maxBuffer: 16 * 1024 * 1024 },
      (_error, stdout, stderr) => resolve({ exit: child.exitCode, stdout, stderr }));
  });

function write(dir: string, files: Record<string, Input>): void {
  for (const [name, input] of Object.entries(files)) {
    const file = path.join(dir, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    if (typeof input === 'object' && !Array.isArray(input)) fs.copyFileSync(path.join(starters, input.starter), file);
    else fs.writeFileSync(file, Array.isArray(input) ? input.join('\n') : input);
  }
}

/** Every file (its content) and directory (null) below `dir` */
function tree(dir: string, below = '', found = new Map<string, string | null>()): Map<string, string | null> {
  for (const entry of fs.readdirSync(path.join(dir, below), { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const name = below + entry.name;
    if (entry.isDirectory()) {
      found.set(name + '/', null);
      tree(dir, name + '/', found);
    } else {
      found.set(name, fs.readFileSync(path.join(dir, name), 'utf-8'));
    }
  }
  return found;
}

/** Replace what differs from one checkout, run or release to the next */
function normalize(text: string, dir: string): string {
  return text
    .split(dir).join('<DIR>')
    .split(REPO_ROOT).join('<REPO>')
    .replace(new RegExp(`(?<![\\d.])${VERSION.replaceAll('.', '\\.')}(?![\\d.])`, 'g'), '<VERSION>')
    .replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z/g, '<TIME>');
}

/** Output as lines, without the durations and stack frames it reports */
const lines = (text: string, dir: string): string[] =>
  normalize(text, dir).replace(/\b\d+ms\b/g, '<MS>ms').split('\n').filter(line => !/^\s+at /.test(line));

async function run(test: Case): Promise<Run[]> {
  // The CLI names the directory it runs in, so every case runs in one of the same name
  const dir = path.join(fs.mkdtempSync(path.join(base, 'case-')), 'project');
  fs.mkdirSync(dir);
  write(dir, test.files ?? {});
  const git = (...args: string[]) => execFileSync('git', args, { cwd: dir, env: env(), stdio: 'pipe' });
  const commit = () => {
    git('add', '-A');
    git('commit', '-q', '--allow-empty', '-m', 'case');
  };
  if (test.git) {
    git('init', '-q', '.');
    commit();
  }

  const runs: Run[] = [];
  for (const step of test.steps) {
    if (!Array.isArray(step)) {
      if ('write' in step) write(dir, step.write);
      else commit();
      continue;
    }
    const before = tree(dir);
    const { exit, stdout, stderr } = await cli(dir, step.map(arg => arg.replace('<DIR>', dir)));
    const after = tree(dir);
    const files: Changes = {};
    for (const name of [...new Set([...before.keys(), ...after.keys()])].sort()) {
      const content = after.get(name);
      if (content === before.get(name)) continue;
      files[name] = content === undefined ? false : content === null ? null : normalize(content, dir);
    }
    runs.push({ exit, stdout: lines(stdout, dir), stderr: lines(stderr, dir), files });
  }
  return runs;
}

const hash = (content: string): string => createHash('sha256').update(content).digest('hex').slice(0, 16);

/** The record with each written file as its content, or as the name of its blob */
const mapFiles = (runs: Run[], map: (content: string) => string): Run[] => runs.map(one => ({
  ...one,
  files: Object.fromEntries(Object.entries(one.files).map(([name, value]) => [name, typeof value === 'string' ? map(value) : value])),
}));

beforeAll(async () => {
  base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'baseline-')));
  fs.mkdirSync(path.join(base, 'home'));
  const init = path.join(base, 'init');
  fs.mkdirSync(init);
  const { exit, stderr } = await cli(init, ['init', 'm', '--lambda', '--screens']);
  expect(exit, stderr).toBe(0);
  starters = path.join(init, 'spec/default/templates');
});

afterAll(() => {
  fs.rmSync(base, { recursive: true, force: true });
  if (!UPDATE) return;

  fs.mkdirSync(BLOBS, { recursive: true });
  const used = new Set<string>();
  for (const { name, cases } of groups) {
    const merged = { ...recorded(name) };
    for (const [test, runs] of Object.entries(updates.get(name) ?? {})) {
      merged[test] = mapFiles(runs, content => {
        fs.writeFileSync(path.join(BLOBS, hash(content)), content);
        return hash(content);
      });
    }
    const kept = Object.fromEntries(Object.keys(cases).sort().filter(test => merged[test]).map(test => [test, merged[test]]));
    for (const runs of Object.values(kept)) mapFiles(runs, blob => (used.add(blob), blob));
    fs.writeFileSync(path.join(EXPECTED, name + '.json'), JSON.stringify(kept, null, 1) + '\n');
  }
  for (const blob of fs.readdirSync(BLOBS)) {
    if (!used.has(blob)) fs.rmSync(path.join(BLOBS, blob));
  }
});

describe.concurrent.each(groups)('基準の記録: $name', ({ name, cases }) => {
  const expected = recorded(name);

  it.skipIf(UPDATE)('事例と記録が 1 対 1 で対応する', () => {
    expect(Object.keys(cases).length).toBeGreaterThan(0);
    expect(Object.keys(expected).sort()).toEqual(Object.keys(cases).sort());
  });

  it.concurrent.each(Object.entries(cases))('%s', async (test, input) => {
    const runs = await run(input);
    if (input.code) expect(runs[0].stdout.join('\n')).toContain(`[${input.code}]`);
    if (UPDATE) {
      updates.set(name, { ...updates.get(name), [test]: runs });
      return;
    }
    expect(expected[test], 'BASELINE_UPDATE=1 で記録する').toBeDefined();
    expect(runs).toEqual(mapFiles(expected[test], blob => fs.readFileSync(path.join(BLOBS, blob), 'utf-8')));
  });
});

describe('examples', () => {
  it('generate の出力が commit 済みの生成物とバイト単位で一致する', async () => {
    const source = path.join(REPO_ROOT, 'examples');
    const copy = path.join(base, 'examples');
    const committed = execFileSync('git', ['ls-files', '-z'], { cwd: source, encoding: 'utf-8' }).split('\0').filter(Boolean);
    expect(committed.length).toBeGreaterThan(0);
    for (const file of committed) {
      fs.mkdirSync(path.dirname(path.join(copy, file)), { recursive: true });
      fs.copyFileSync(path.join(source, file), path.join(copy, file));
    }
    // Remove what generate writes, so that an output it no longer writes is missed rather than left over.
    // The manifest also records files that are not its output: package.json, tsconfig.json and HTML documents.
    const manifest = JSON.parse(fs.readFileSync(path.join(source, '.generated-manifest.json'), 'utf-8')) as { files: Record<string, unknown> };
    const generated = Object.keys(manifest.files).filter(file => /\.(ts|yaml)$/.test(file));
    expect(generated.length).toBeGreaterThan(0);
    for (const file of generated) fs.rmSync(path.join(copy, file));

    const { exit, stderr } = await cli(copy, ['generate']);
    expect(exit, stderr).toBe(0);
    const written = [...tree(copy).keys()].filter(name => !name.endsWith('/'));
    expect(written.sort()).toEqual([...committed].sort());
    for (const file of committed) {
      expect.soft(fs.readFileSync(path.join(copy, file)).equals(fs.readFileSync(path.join(source, file))), file).toBe(true);
    }
  });
});
