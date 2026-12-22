import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { processOverlays } from '../../src/index.js';
import { overlayApplications, appliedOperations } from '../../src/composition/overlay.js';
import { configKeys, methods } from '../../src/generated/composition/tables.js';
import type { OpenAPISpec } from '../../src/types.js';

it('設定の preset を認め、自由な config の中を検査しない', () => {
  expect(configKeys.defaults.outputs['*'].preset).toBeNull();
  expect(configKeys.modules['*'].outputs['*'].config).toBeNull();
  expect(configKeys.defaults.server).not.toHaveProperty('enabled');
  expect(configKeys.modules['*'].server.enabled).toBeNull();
});

it('複数ファイルの action を同じ5規則で順に指定する', () => {
  const operation = { responses: {} };
  const paths = { '/': { get: operation, post: operation, put: operation, patch: operation, delete: operation } };
  const plan = overlayApplications(paths, [
    { file: 'a', index: 0, parsed: {} },
    { file: 'a', index: 1, parsed: { extensionMarker: 'x-auth' } },
    { file: 'b', index: 0, parsed: { extensionMarker: 'x-middleware', extensionValue: 'gate' } },
  ], 'warn');
  expect(plan).toHaveLength(15);
  expect(plan.slice(0, 5).map(a => methods[a.rule])).toEqual(['get','post','put','patch','delete']);
  expect(plan[0].args).toBeUndefined();
  expect(plan[5]).toMatchObject({ file: 'a', value: '/actions/1/update', args: { member: 'x-auth' } });
  expect(plan[14]).toEqual({ file: 'b', value: '/actions/0/update', rule: 4, name: '2',
    args: { member: 'x-middleware', contains: 'gate' }, collision: 'warn' });
  expect(overlayApplications(paths, [])).toEqual([]);
  expect(overlayApplications({ '/': { patch: operation } }, [{ file: 'c', index: 0, parsed: {} }])
    .map(a => a.rule)).toEqual([3]);
});

it('適用順を action、入力 path、method の順に戻し、JSON Pointer を復号する', () => {
  const spec: OpenAPISpec = { openapi: '3.1.0', info: { title: 'order', version: '1' },
    paths: { '/z/~1': {}, '/a': {} } };
  const hit = (name: string, pointer: string) => ({ code: 'overlay-applied', name, pointer, message: '' });
  expect(appliedOperations(spec, [
    hit('0','/paths/~1z~1~01/get'), hit('0','/paths/~1a/get'),
    hit('0','/paths/~1z~1~01/post'), hit('1','/paths/~1z~1~01/get'),
  ])).toEqual([
    { action: 0, path: '/z/~1', method: 'get' },
    { action: 0, path: '/z/~1', method: 'post' },
    { action: 0, path: '/a', method: 'get' },
    { action: 1, path: '/z/~1', method: 'get' },
  ]);
});

it('衝突は既定で拒否し、warn と last-wins では後勝ちで warn のみ警告する', () => {
  const dir = mkdtempSync(join(tmpdir(), 'collision-'));
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    const spec: OpenAPISpec = { openapi: '3.1.0', info: { title: 'collision', version: '1' },
      paths: { '/test': { patch: { responses: {} } } } };
    const files = ['a.yaml', 'b.yaml'];
    for (const [index, file] of files.entries()) {
      const param = (location: string) => ({ name: 'key', in: location, schema: { type: 'string' } });
      const parameters = index ? [{ ...param('query'), required: true }] : [param('query'), param('header')];
      writeFileSync(join(dir, file), JSON.stringify({ actions: [
        { target: '$.paths[*][*]', update: { parameters } },
      ] }));
    }
    expect(() => processOverlays(spec, { files }, dir)).toThrow(/overlay-collision/);
    for (const collision of ['warn', 'last-wins'] as const) {
      warn.mockClear();
      const result = processOverlays(spec, { files, collision }, dir);
      expect(warn).toHaveBeenCalledTimes(collision === 'warn' ? 1 : 0);
      expect(result.spec.paths['/test'].patch!.parameters).toMatchObject([
        { name: 'key', in: 'query', required: true }, { name: 'key', in: 'header' },
      ]);
    }
    expect(spec.paths['/test'].patch).not.toHaveProperty('parameters');
  } finally {
    warn.mockRestore();
    rmSync(dir, { recursive: true, force: true });
  }
});

it('外部の引数と inline 引数の子 schema を handler でも文書内参照にする', () => {
  const dir = mkdtempSync(join(tmpdir(), 'handler-'));
  try {
    const spec: OpenAPISpec = { openapi: '3.1.0', info: { title: 'handler', version: '1' },
      paths: { '/test': { post: { responses: {} } } } };
    const ref = { $ref: '#/components/schemas/Kind' };
    const key = { name: 'key', in: 'query', schema: ref };
    writeFileSync(join(dir, 'shared.json'), JSON.stringify({ components: {
      schemas: { Kind: { type: 'string' } }, parameters: { Key: key },
    } }));
    const inline = { name: 'list', in: 'header', schema: { type: 'array', items: { $ref: 'shared.json' + ref.$ref } } };
    writeFileSync(join(dir, 'overlay.yaml'), JSON.stringify({ actions: [
      { target: '$.paths[*][*]', 'x-micro-contracts-overlay-name': 'check',
        update: { parameters: [inline, { $ref: 'shared.json#/components/parameters/Key' }] } },
    ] }));
    const result = processOverlays(spec, { files: ['overlay.yaml'] }, dir);
    const [list] = result.spec.paths['/test'].post!.parameters!;
    expect(list).toMatchObject({ schema: { items: ref } });
    expect(result.extensionInfo.get('check')?.injectedParameters).toEqual([list, key]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
