import { expect, it } from 'vitest';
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
  const plan = overlayApplications([
    { file: 'a', index: 0 },
    { file: 'a', index: 1, extensionMarker: 'x-auth' },
    { file: 'b', index: 0, extensionMarker: 'x-middleware', extensionValue: 'gate' },
  ], 'warn');
  expect(plan).toHaveLength(15);
  expect(plan.slice(0, 5).map(a => methods[a.rule])).toEqual(['get','post','put','patch','delete']);
  expect(plan[0].args).toBeUndefined();
  expect(plan[5]).toMatchObject({ file: 'a', value: '/actions/1/update', args: { member: 'x-auth' } });
  expect(plan[14]).toEqual({ file: 'b', value: '/actions/0/update', rule: 4, name: '2',
    args: { member: 'x-middleware', contains: 'gate' }, collision: 'warn' });
  expect(overlayApplications([])).toEqual([]);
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
