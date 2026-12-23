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
  contextVersion: 1, moduleName: 'media', schemas: {}, overlays: [{
    name: 'edit', key: 'edit', parameters: [{
      name: 'list', in: 'query', required: true, kind: 'array', itemKind: 'integer', nullable: false,
      style: 'form', effectiveExplode: true, hasDefault: false, defaultValue: null,
      schema: { type: 'array', items: { type: 'integer', minimum: 0 } },
    }],
  }],
  services: [{ name: 'Media', methods: ['receive', 'create', 'save', 'opaque', 'numbers'] }],
  routes: [{
    method: 'post', path: '/media', operationId: 'receive', service: 'Media', serviceMethod: 'receive',
    published: false, parameters: [], overlays: [], responses: [{ status: '204', content: [] }],
    body: { required: true, content: [
      { mediaType: 'application/json', schema: { type: 'number' } },
      { mediaType: 'Application/Other' },
      { mediaType: 'text/plain', schema: { type: 'string' } },
      { mediaType: 'application/problem+json', schema: { type: 'number' } },
      { mediaType: 'application/octet-stream' },
    ] },
  }, {
    method: 'post', path: '/create', operationId: 'create', service: 'Media', serviceMethod: 'create',
    published: false, parameters: [], overlays: [], responses: [{ status: '204', content: [] }],
    body: { required: true, content: [{ mediaType: 'application/json', schema: {
      type: 'object', required: ['name', 'count', 'ratio'],
      properties: { name: { type: 'string', minLength: 1 }, count: { type: 'integer', minimum: 0 }, ratio: { type: 'number' } },
    } }] },
  }, {
    method: 'post', path: '/numbers', operationId: 'numbers', service: 'Media', serviceMethod: 'numbers',
    published: false, parameters: [], overlays: [], responses: [{ status: '204', content: [] }],
    body: { required: true, content: [{ mediaType: 'application/json', schema: {
      type: 'object', properties: {
        integerEnum: { type: 'integer', enum: [2, 4] },
        integerConst: { type: 'integer', const: 2 },
        integerStep: { type: 'integer', multipleOf: 2 },
        integerEither: { type: 'integer', anyOf: [{ type: 'integer', minimum: 2 }, { type: 'string' }] },
        integerNot: { type: 'integer', not: { type: 'integer', minimum: 3 } },
        numberEnum: { type: 'number', enum: [0.5, 1.5] },
        numberConst: { type: 'number', const: 0.5 },
        numberStep: { type: 'number', multipleOf: 0.5 },
        numberEither: { type: 'number', anyOf: [{ type: 'number', maximum: 0.5 }, { type: 'string' }] },
        numberNot: { type: 'number', not: { type: 'number', minimum: 0.75 } },
      },
    } }] },
  }, {
    method: 'get', path: '/save', operationId: 'save', service: 'Media', serviceMethod: 'save',
    published: false, parameters: [], overlays: ['edit'], responses: [{ status: '204', content: [] }],
  }, {
    method: 'post', path: '/opaque', operationId: 'opaque', service: 'Media', serviceMethod: 'opaque',
    published: false, parameters: [], overlays: [], responses: [{ status: '204', content: [] }],
    body: { required: true, content: [{ mediaType: 'application/json', schema: {} }] },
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
