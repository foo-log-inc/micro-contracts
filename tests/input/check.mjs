// 生成済みの各言語の入口を同じ JSON 入力で実行し、変換と検査の結果を分けて照合する。
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { resolve } from 'node:path';
import { Ajv } from 'ajv';
import { coerce, coerceNumber, coerceBoolean } from '../../src/generated/input/ts/input.js';

const read = name => JSON.parse(fs.readFileSync('tests/fixtures/context/' + name, 'utf8'));
const rows = [...read('coercion.json'), ...read('integer-boundary.json')].filter(r => !r.referenceOnly);
const args = rows.map(({ schema: s, ...row }) =>
  [s.type, s.items?.type ?? '', Object.hasOwn(row, 'in'), row.in ?? null, Object.hasOwn(s, 'default'), s.default ?? null]);
// 整数の速い道が受ける入力（1〜15 桁の ASCII の数字、先頭の - は 1 つまで）。この行では入口ごとの変換が coerce の結果と一致する。
const fastRows = rows.map((r, i) => i).filter(i => (args[i][0] === 'integer' || args[i][0] === 'number')
  && typeof args[i][3] === 'string' && /^-?[0-9]{1,15}$/.test(args[i][3]));
const ajv = new Ajv();
const dir = resolve('dist/input-check');
fs.mkdirSync(dir, { recursive: true });
// number が真なら、coerce の代わりに数の入口（coerceNumber）を実行する。
function run(cmd, argv, options = {}, data = args, number = false) {
  return JSON.parse(execFileSync(cmd, [...argv, ...(number ? ['number'] : [])], { input: JSON.stringify(data), encoding: 'utf8', ...options }));
}
const targets = {
  ts: (data, number) => data.map(a => {
    if (number) return coerceNumber(a[3]);
    const value = coerce(...a);
    if (typeof a[3] === 'string' && a[2]) {
      if (a[0] === 'integer' || a[0] === 'number') assert.deepEqual(coerceNumber(a[3]), value);
      if (a[0] === 'boolean') assert.deepEqual(coerceBoolean(a[3]), value);
    }
    return value;
  }),
  python: (data, number) => run('python3', ['-B', '-c', 'import json,sys; from src.generated.input.python.input import coerce, coerce_number; n = len(sys.argv) > 1; print(json.dumps([coerce_number(a[3]) if n else coerce(*a) for a in json.load(sys.stdin)]))'], {}, data, number),
  php: (data, number) => run('php', ['-r', 'require "src/generated/input/php/Input.php"; $n = ($argv[1] ?? "") === "number"; echo json_encode(array_map(fn($a) => $n ? MicroContracts\\Input::coerceNumber($a[3]) : MicroContracts\\Input::coerce(...$a), json_decode(stream_get_contents(STDIN))));', '--'], {}, data, number),
  go(data, number) {
    const src = resolve('src/generated/input/go');
    const path = dir + '/src/input';
    fs.mkdirSync(dir + "/src", { recursive: true });
    if (!fs.existsSync(path)) fs.symlinkSync(src, path);
    return run('go', ['run', 'tests/input/main.go'], { env: { ...process.env, GOPATH: dir, GO111MODULE: 'off', GOCACHE: dir + '/go-cache' } }, data, number);
  },
  rust(data, number) {
    fs.writeFileSync(dir + '/Cargo.toml', '[package]\nname="input-check"\nversion="0.1.0"\nedition="2021"\n[[bin]]\nname="input-check"\npath="../../tests/input/main.rs"\n[dependencies]\nregex="1"\nserde_json="1"\n');
    return run('cargo', ['run', '--offline', '--quiet', '--manifest-path', dir + '/Cargo.toml', ...(number ? ['--', 'number'] : [])], {}, data);
  },
};
for (const lang of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(targets)) {
  const results = targets[lang](args, false);
  assert.equal(results.length, rows.length);
  rows.forEach((r, i) => {
    const label = lang + ' ' + JSON.stringify(r);
    assert.equal(ajv.validate(r.schema, results[i]), !r.error, label + ' ' + JSON.stringify(results[i]));
    if (!r.error) assert.deepEqual(results[i], r.out, label);
  });
  console.log(lang, rows.length, '件一致');
  // 速い道が受ける行は、coerce と数の入口の結果が、速い道の無い変換で得た期待値（out）と同じであること。受けない行は対象外。
  const numbers = targets[lang](fastRows.map(i => args[i]), true);
  assert.equal(numbers.length, fastRows.length);
  fastRows.forEach((i, k) => assert.deepEqual(numbers[k], rows[i].out, lang + ' number ' + JSON.stringify(rows[i])));
  console.log(lang, '数の入口', fastRows.length, '件が期待値と一致、対象外', rows.length - fastRows.length, '件');
}
