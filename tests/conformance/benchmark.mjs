// box run --image box/bc-verify:1 -- node tests/conformance/benchmark.mjs ts,go fixture,examples,10,100,300 11
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { load } from 'js-yaml';

const [languages, cases, count = '11'] = process.argv.slice(2);
const cli = resolve('dist/micro-contracts.bundle.mjs');
const fixture = resolve('tests/fixtures/context');
function setup(cwd, lang, name) {
  let config;
  if (name === 'examples') {
    config = load(fs.readFileSync('examples/micro-contracts.config.yaml', 'utf8'));
    fs.cpSync('examples/spec', join(cwd, 'spec'), { recursive: true });
    for (const m of Object.values(config.modules)) delete m.outputs;
  } else if (name === 'fixture') {
    config = { defaults: {}, modules: { user: { openapi: join(fixture, 'api.yaml'), overlays: [join(fixture, 'handlers.yaml')] } } };
  } else {
    // 操作数だけを変える。同じ引数形を持つ独立した GET を用意する。
    const spec = load(fs.readFileSync(join(fixture, 'api.yaml'), 'utf8'));
    const item = spec.paths['/users/{id}/posts'];
    spec.paths = {};
    for (let i = 0; i < Number(name); i++) {
      const operationId = 'posts' + i;
      spec.paths['/users' + i + '/{id}/posts'] = {
        ...item, get: { ...item.get, operationId, 'x-micro-contracts-method': operationId },
      };
    }
    fs.writeFileSync(join(cwd, 'spec.json'), JSON.stringify(spec));
    config = { defaults: {}, modules: { user: { openapi: 'spec.json' } } };
  }
  config.defaults.outputs = { backend: { preset: lang, output: 'gen/{module}' } };
  fs.writeFileSync(join(cwd, 'micro-contracts.config.yaml'), JSON.stringify(config));
}
function run(cwd) {
  // bash の time は CLI から起動した子プロセスの user と sys も集計する。
  const p = spawnSync('bash', ['-c', 'TIMEFORMAT="%R %U %S"; time "$1" "$2" generate >/dev/null', 'bench', process.execPath, cli],
    { cwd, encoding: 'utf8', env: { ...process.env, LC_ALL: 'C' } });
  if (p.status !== 0) throw new Error(p.stderr);
  const [wall, user, sys] = p.stderr.trim().split('\n').at(-1).split(' ').map(Number);
  return [wall, user + sys].map(v => Math.round(v * 1000));
}
const median = a => a.toSorted((a,b) => a-b)[Math.floor(a.length/2)];
for (const name of cases.split(',')) for (const lang of languages.split(',')) {
  const rows = [];
  for (let i = 0; i < Number(count); i++) {
    const cwd = fs.mkdtempSync(join(tmpdir(), 'preset-'));
    try {
      setup(cwd, lang, name);
      const row = [...run(cwd), ...run(cwd)];
      rows.push(row);
      if (!i) console.log('初回標本', name, lang, ...row);
    } finally {
      fs.rmSync(cwd, { recursive: true, force: true });
    }
  }
  console.log('中央値ms', name, lang, count, ...rows[0].map((_, j) => median(rows.map(r => r[j]))));
}
