import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import Fastify from 'fastify';
import { Ajv } from 'ajv';
import { describe, expect, it } from 'vitest';
import { buildTemplateContext, lintSpec, loadOpenAPISpec, processOverlays } from '../../src/index.js';
import { parseYaml } from '../../src/generator/specLoader.js';
import { projectApi, validateDependsOn } from '../../src/composition/api.js';
import { projectScreen } from '../../src/composition/screen.js';
import { validators } from '../../src/generated/composition/index.js';

const root = join(import.meta.dirname, '../fixtures/context');
const spec = (name: string) => loadOpenAPISpec(join(root, name + '.yaml'));
const expected = (name: string) => parseYaml(readFileSync(join(root, name + '.expected.yaml'), 'utf8'));

describe('context v1', () => {
  it('解決済みの overlay の適用先・引数・順序を保持する', () => {
    const input = spec('api');
    expect(lintSpec(input).valid).toBe(true);
    const { spec: merged, extensionInfo } = processOverlays(input, { files: ['handlers.yaml'] }, root);
    const context = projectApi(merged, 'user', extensionInfo);
    expect(context).toEqual(expected('api'));
    const check = validators['micro.api@1.0.0'];
    expect(check(context)).toEqual([]);
    expect(check({ ...context, routes: [{ ...context.routes[0], method: 'head' }] })).not.toEqual([]);
    expect(check({ ...context, contextVersion: 2 })).not.toEqual([]);
  });

  it('参照と inline を混在させ、同じ位置・名前の引数だけを上書きする', () => {
    const doc = spec('api');
    const item = doc.paths['/users/{id}/posts'];
    doc.components!.parameters = { Id: { name: 'id', in: 'path', required: true, schema: { type: 'integer' } } };
    item.get!.parameters!.push({ $ref: '#/components/parameters/Id' }, { name: 'id', in: 'header' });
    delete item.get!.operationId;
    const [route] = projectApi(doc, 'user').routes;
    expect(route.operationId).toBe('getusersidposts');
    expect(route.parameters.map(p => [p.in, p.schema.type])).toEqual([['path','integer'],['query','integer'],['header',undefined]]);
  });

  it('service の宣言なしで既存の画面出力と一致する', () => {
    const input = spec('screen');
    expect(lintSpec(input, { screen: true }).valid).toBe(true);
    const context = projectScreen(input, 'user');
    expect(context).toEqual(expected('screen'));
    expect(context.screens).toEqual(buildTemplateContext(input, 'user', { screen: true }).screens);
    expect(validators['micro.screen@1.0.0'](context)).toEqual([]);
  });

  it('未知のイベント参照を名前として扱わない', () => {
    const input = spec('screen');
    delete input.components!['x-event-defs'];
    expect(() => projectScreen(input, 'user')).toThrow("has no 'open'");
  });

  it('設定にだけある依存先を宣言順で報告する', () => {
    expect(validateDependsOn(['a'], ['a'], 'm')).toEqual({ valid: true, errors: [] });
    expect(validateDependsOn(['a'], ['z', 'a', 'b'], 'm')).toEqual({ valid: false,
      errors: ['z', 'b'].map(name => `m.dependsOn includes '${name}' but it's not declared in OpenAPI x-micro-contracts-depend-on`) });
  });

  it('競合経路と複合 segment の期待値を Fastify の経路選択で照合する', async () => {
    const app = Fastify();
    const { spec: merged, extensionInfo } = processOverlays(spec('api'), { files: ['handlers.yaml'] }, root);
    const { routes } = buildTemplateContext(merged, 'user', { extensionInfo });
    try {
      for (const route of routes) {
        app.route({ method: route.httpMethod as 'GET' | 'POST', url: route.fastifyPath,
          handler: async () => ({ id: route.operationId, overlays: route.extensions.map(e => e.value) }) });
      }
      for (const row of JSON.parse(readFileSync(join(root, 'http.json'), 'utf8'))) {
        const response = await app.inject({ method: row.method, url: row.url });
        const { id, overlays } = response.json();
        expect(id).toBe(row.operationId);
        expect([...overlays, id].slice(0, row.calls.length)).toEqual(row.calls);
        if (!row.calls.length) expect(overlays[0]).toBe('session');
      }
    } finally {
      await app.close();
    }
  });

  it('共通の変換例を従来の Ajv の設定で照合する', () => {
    const ajv = new Ajv({ coerceTypes: 'array', useDefaults: true });
    for (const row of JSON.parse(readFileSync(join(root, 'coercion.json'), 'utf8'))) {
      const obj = { value: row.in };
      const valid = ajv.validate({ type: 'object', properties: { value: row.schema } }, obj);
      expect(valid).toBe(!row.error);
      if (valid) expect(obj.value).toEqual(row.nonFinite ? Number(row.nonFinite) : row.out);
    }
  });
});
