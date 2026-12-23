// 生成済みの各言語の入口を同じ JSON 入力で実行し、変換と検査の結果を分けて照合する。
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { resolve } from 'node:path';
import { Ajv } from 'ajv';
import { coerce, coerceNumber, coerceBoolean } from '../../src/generated/input/ts/input.js';

const rows = JSON.parse(fs.readFileSync('tests/fixtures/context/coercion.json', 'utf8')).filter(r => !r.referenceOnly);
const args = rows.map(({ schema: s, ...row }) =>
  [s.type, s.items?.type ?? '', Object.hasOwn(row, 'in'), row.in ?? null, Object.hasOwn(s, 'default'), s.default ?? null]);
const ajv = new Ajv();
const dir = resolve('dist/input-check');
fs.mkdirSync(dir, { recursive: true });
function run(cmd, argv, options = {}) {
  return JSON.parse(execFileSync(cmd, argv, { input: JSON.stringify(args), encoding: 'utf8', ...options }));
}
const targets = {
  ts: () => args.map(a => {
    const value = coerce(...a);
    if (typeof a[3] === 'string' && a[2]) {
      if (a[0] === 'integer' || a[0] === 'number') assert.deepEqual(coerceNumber(a[3]), value);
      if (a[0] === 'boolean') assert.deepEqual(coerceBoolean(a[3]), value);
    }
    return value;
  }),
  python: () => run('python3', ['-B', '-c', 'import json,sys; from src.generated.input.python.input import coerce; print(json.dumps([coerce(*a) for a in json.load(sys.stdin)]))']),
  php: () => run('php', ['-r', 'require "src/generated/input/php/Input.php"; echo json_encode(array_map(fn($a) => MicroContracts\\Input::coerce(...$a), json_decode(stream_get_contents(STDIN))));']),
  go() {
    const src = resolve('src/generated/input/go');
    const path = dir + '/src/input';
    fs.mkdirSync(dir + "/src", { recursive: true });
    if (!fs.existsSync(path)) fs.symlinkSync(src, path);
    return run('go', ['run', 'tests/input/main.go'], { env: { ...process.env, GOPATH: dir, GO111MODULE: 'off', GOCACHE: dir + '/go-cache' } });
  },
  rust() {
    fs.writeFileSync(dir + '/Cargo.toml', '[package]\nname="input-check"\nversion="0.1.0"\nedition="2021"\n[[bin]]\nname="input-check"\npath="../../tests/input/main.rs"\n[dependencies]\nregex="1"\nserde_json="1"\n');
    return run('cargo', ['run', '--offline', '--quiet', '--manifest-path', dir + '/Cargo.toml']);
  },
};
for (const lang of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(targets)) {
  const results = targets[lang]();
  assert.equal(results.length, rows.length);
  rows.forEach((r, i) => {
    const label = lang + ' ' + JSON.stringify(r);
    assert.equal(ajv.validate(r.schema, results[i]), !r.error, label + ' ' + JSON.stringify(results[i]));
    // JavaScript の負のゼロは、整数型に変換すると符号を持たない。
    if (!r.error) assert.deepEqual(results[i], lang !== "ts" && Object.is(r.out, -0) ? 0 : r.out, label);
  });
  console.log(lang, rows.length, '件一致');
}
