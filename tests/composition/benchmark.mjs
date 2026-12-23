// node tests/composition/benchmark.mjs <公開版の bundle> <比較する bundle>
// examples の生成を毎回別の Node プロセスで実行する。準備と出力照合は計時外。
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const bundles = process.argv.slice(2);
assert.equal(bundles.length, 2, '公開版と比較する版の bundle を指定してください');
const root = fs.mkdtempSync(join(tmpdir(), 'micro-generate-'));
const cwd = join(root, 'project');
const fixtures = ['micro-contracts.config.yaml', 'spec'];
const samples = 31;

function run(cli) {
  const { version } = JSON.parse(fs.readFileSync(resolve(cli, '../../package.json'), 'utf8'));
  const start = performance.now();
  const { status, stdout, stderr } = spawnSync(process.execPath, [cli, 'generate'], { cwd, encoding: 'utf8' });
  const elapsed = performance.now() - start;
  assert.equal(status, 0, stderr);
  const outputs = new Map();
  for (const name of fs.readdirSync(cwd, { recursive: true })) {
    const file = join(cwd, name);
    if (fixtures.includes(name) || name.startsWith('spec/') || !fs.statSync(file).isFile()) continue;
    let data = fs.readFileSync(file);
    if (name === '.generated-manifest.json') {
      const manifest = JSON.parse(data);
      assert.equal(manifest.generatorVersion, version);
      delete manifest.generatorVersion;
      delete manifest.updatedAt;
      data = JSON.stringify(manifest);
    }
    outputs.set(name, createHash('sha256').update(data).digest('hex'));
  }
  return { elapsed, result: { stdout, stderr, outputs } };
}

function stats(values) {
  const sorted = values.toSorted((a, b) => a - b);
  return { min: sorted[0], median: sorted[(samples - 1) / 2], max: sorted.at(-1),
    mean: values.reduce((a, b) => a + b) / samples };
}

try {
  // 公開版と候補の読み込み条件をそろえ、各版の package.json で版を解決する。
  const cli = bundles.map((bundle, i) => {
    const dir = join(root, String(i));
    fs.mkdirSync(join(dir, 'dist'), { recursive: true });
    fs.copyFileSync(resolve(bundle, '../../package.json'), join(dir, 'package.json'));
    console.log('比較対象の generatorVersion', i, JSON.parse(fs.readFileSync(join(dir, 'package.json'), 'utf8')).version);
    const dest = join(dir, 'dist/micro-contracts.bundle.mjs');
    fs.copyFileSync(bundle, dest);
    return dest;
  });
  fs.mkdirSync(cwd);
  for (const name of fixtures) {
    fs.cpSync(join(import.meta.dirname, '../../examples', name), join(cwd, name), { recursive: true });
  }
  const reference = [];
  const times = [[[], []], [[], []]];
  for (let round = 0; round <= samples; round++) {
    for (const variant of round % 2 ? [1, 0] : [0, 1]) {
      for (const name of fs.readdirSync(cwd)) {
        if (!fixtures.includes(name)) fs.rmSync(join(cwd, name), { recursive: true });
      }
      for (const mode of [0, 1]) {
        const { elapsed, result } = run(cli[variant]);
        reference[mode] ??= result;
        assert.deepEqual(result, reference[mode]);
        if (round) times[mode][variant].push(elapsed);
        else console.log({ node: process.version, variant, mode, elapsed, files: result.outputs.size });
      }
    }
  }
  for (const [mode, pair] of times.entries()) {
    const [before, after] = pair.map(stats);
    console.log({ mode: mode ? '無変更' : '初回', samples, before, after,
      medianRatio: after.median / before.median, meanRatio: after.mean / before.mean });
  }
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
