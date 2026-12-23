// node --import tsx tests/conformance/go-media.ts（Go と Node.js がある環境）
// OpenAPI でサポートする媒体とは別に、context v1 から描画した Go の復号結果を確認する。
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import type { ContextV1 } from '../../src/generated/composition/types.js';
import { renderPreset } from '../../src/generator/preset.js';
import { resolveModuleConfig } from '../../src/types.js';

const context: ContextV1 = {
  contextVersion: 1, moduleName: 'media', schemas: {}, overlays: [],
  services: [{ name: 'Media', methods: ['receive'] }],
  routes: [{
    method: 'post', path: '/media', operationId: 'receive', service: 'Media', serviceMethod: 'receive',
    published: false, parameters: [], overlays: [], responses: [{ status: '204', content: [] }],
    body: { required: true, content: [
      { mediaType: 'text/plain', schema: { type: 'string' } },
      { mediaType: 'application/problem+json', schema: { type: 'number' } },
      { mediaType: 'application/octet-stream' },
    ] },
  }],
};

const cwd = mkdtempSync(join(tmpdir(), 'go-media-'));
try {
  const { outputs } = resolveModuleConfig(context.moduleName, {
    openapi: '', outputs: { backend: { preset: 'go', output: cwd } },
  });
  for (const output of outputs) {
    await renderPreset(output, context, cwd, (file, text) => {
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, text);
    });
  }
  copyFileSync(join(import.meta.dirname, '../go/media_test.go'), join(cwd, 'media_test.go'));
  execFileSync('go', ['mod', 'init', context.moduleName], { cwd });
  execFileSync('go', ['test', '-v', '.'], { cwd, stdio: 'inherit' });
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
