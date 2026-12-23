// node tests/conformance/upgrade.mjs <0.21.0 の出力親ディレクトリ> <新しい CLI bundle>
// 旧版で context/preset を各言語の <言語>/user に生成しておく。元の出力は変更しない。
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';

const previous = resolve(process.argv[2]);
const cli = resolve(process.argv[3]);
const tests = resolve(import.meta.dirname, '..');
const fixture = join(tests, 'fixtures/context/preset');
const cwd = mkdtempSync(join(tmpdir(), 'preset-upgrade-'));
function run(cmd, args, env = {}, dir = cwd) {
  execFileSync(cmd, args, { cwd: dir, env: { ...process.env, ...env }, stdio: 'inherit' });
}
try {
  for (const preset of ['go', 'python', 'php', 'rust']) {
    const dir = join(cwd, preset, 'user');
    cpSync(join(previous, preset, 'user'), dir, { recursive: true });
    const checks = join(dir, 'checks');
    const old = readdirSync(checks, { recursive: true }).filter(file => /[/\\]gen\.(go|py|php|rs)$/.test(file));
    assert.ok(old.length, preset + ' の旧生成物がありません');
    writeFileSync(join(cwd, 'micro-contracts.config.yaml'), JSON.stringify({
      defaults: { outputs: { backend: { preset, output: preset + '/{module}' } } },
      modules: { user: { openapi: join(fixture, 'api.yaml'), overlays: [join(fixture, 'ov.yaml')] } },
    }));
    run(process.execPath, [cli, 'generate']);
    for (const file of old) {
      assert.deepEqual(readFileSync(join(checks, file)), readFileSync(join(previous, preset, 'user/checks', file)));
    }
    console.log(preset, '旧 gen.* を保持', old.length);
    if (preset === 'go') {
      cpSync(join(tests, 'go/http_test.go'), join(dir, 'http_test.go'));
      cpSync(join(tests, 'go/preset_test.go'), join(dir, 'preset_test.go'));
      run('go', ['mod', 'init', 'user'], {}, dir);
      run('go', ['test', '.'], { FIXTURES: fixture }, dir);
    } else if (preset === 'python') {
      const paths = [join(cwd, preset), join(tests, 'python'), process.env.PYTHONPATH].filter(Boolean);
      run('python3', ['-B', '-c', 'import asyncio,test_http,user.routes; asyncio.run(test_http.check_preset(user.routes.routes))'],
        { PYTHONPATH: paths.join(delimiter) });
    } else if (preset === 'php') {
      run('php', [join(tests, 'php/preset.php'), dir]);
    } else {
      run('cargo', ['test', '--offline', '--locked', '--manifest-path', join(tests, 'rust/Cargo.toml'),
        '--features', 'preset', '--test', 'preset'], { RUST_PRESET_DIR: dir });
    }
  }
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
