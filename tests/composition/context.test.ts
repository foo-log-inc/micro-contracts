import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import Fastify from 'fastify';
import { Ajv } from 'ajv';
import { describe, expect, it } from 'vitest';
import { buildTemplateContext, lintSpec, loadOpenAPISpec, processOverlays } from '../../src/index.js';
import { parseYaml } from '../../src/generator/specLoader.js';
import { projectApi, validateDependsOn } from '../../src/composition/api.js';
import { normalizeSchema } from '../../src/composition/schema.js';
import { projectScreen } from '../../src/composition/screen.js';
import { validators } from '../../src/generated/composition/index.js';

const root = join(import.meta.dirname, '../fixtures/context');
const spec = (name: string) => loadOpenAPISpec(join(root, name + '.yaml'));
const expected = (name: string) => parseYaml(readFileSync(join(root, name + '.expected.yaml'), 'utf8'));

describe('context v1', () => {
  it('単一の allOf を引数・本文・応答で維持し、兄弟の制約を保持する', () => {
    const doc = spec('api');
    const op = doc.paths['/users/{id}/posts'].get!;
    const schema = { allOf: [{ type: 'integer' as const }], minimum: 1 };
    op.parameters = [{ name: 'one', in: 'query', schema }];
    const content = { 'application/json': { schema } };
    op.requestBody = { content };
    op.responses = { '200': { description: '成功', content } };
    const [route] = projectApi(doc, 'm').routes;
    expect(route.parameters.find(p => p.name === 'one')).toMatchObject({ kind: 'integer', schema });
    expect(route.body?.content[0].schema).toEqual(schema);
    expect(route.responses[0].content[0].schema).toEqual(schema);
    expect(schema.allOf).toHaveLength(1);
  });

  it('content を持つ引数を合成でも拒否し、操作・引数名・in・代わりの書き方を示す', () => {
    const doc = spec('api');
    doc.paths['/users/{id}/posts'].get!.parameters = [
      { name: 'filter', in: 'cookie', content: { 'application/json': { schema: { type: 'string' } } } },
    ];
    expect(() => projectApi(doc, 'm')).toThrow(/GET \/users\/\{id\}\/posts.*'filter' \(in: cookie\).*content.*schema/s);
  });

  it('OpenAPI 3.0 の nullable を schema の位置だけで処理し、元文書を変えない', () => {
    const doc = spec('api');
    doc.openapi = '3.0.3';
    const data = { nullable: true, $ref: '#/components/schemas/Data' };
    const ref = { $ref: '#/components/schemas/Count' };
    doc.components!.schemas = {
      Count: { type: 'integer', minimum: 1 },
      Holder: {
        properties: { nullable: { type: 'integer', nullable: true } },
        additionalProperties: { ...ref, nullable: true },
        default: data, example: data,
      },
    };
    const schema = { allOf: [ref], nullable: true };
    doc.paths['/users/{id}/posts'].get!.parameters = [
      { name: 'count', in: 'query', schema },
      { name: 'list', in: 'query', schema: { type: 'array', items: { anyOf: [ref, { type: 'null' }] } } },
      { name: 'arrays', in: 'query', schema: { anyOf: [
        { type: 'array', items: { type: 'integer' } }, { type: 'array', items: { type: 'string' } },
      ] } },
      { name: 'text', in: 'query', schema: { oneOf: [ref, { type: 'string' }] } },
    ];
    const original = structuredClone(doc);
    const { schemas, routes } = projectApi(doc, 'm');
    const nil = { type: 'null' };
    expect(schemas.Holder).toEqual({
      properties: { nullable: { type: ['integer', 'null'] } },
      additionalProperties: { anyOf: [nil, ref] },
      default: data, example: data,
    });
    expect(normalizeSchema({ type: 'number', nullable: true, minimum: 1, exclusiveMinimum: true,
      maximum: 5, exclusiveMaximum: false })).toEqual({ type: ['number', 'null'], exclusiveMinimum: 1, maximum: 5 });
    expect(normalizeSchema({ enum: [data] })).toEqual({ enum: [data] });
    const fields = routes[0].parameters;
    expect(fields.find(p => p.name === 'count')).toMatchObject({
      kind: 'integer', nullable: true, schema: { anyOf: [nil, { allOf: [ref] }] },
    });
    expect(fields.find(p => p.name === 'list')).toMatchObject({ kind: 'array', itemKind: 'integer' });
    expect(fields.find(p => p.name === 'arrays')).toMatchObject({ kind: 'array', itemKind: 'string' });
    expect(fields.find(p => p.name === 'text')).toMatchObject({ kind: 'string', nullable: false });
    expect(doc).toEqual(original);
  });

  it('overlay の nullable な参照を投影しても既存の TemplateContext を変えない', () => {
    const input = spec('api');
    input.components!.schemas!.Count = { type: 'integer', minimum: 1 };
    const { spec: merged, extensionInfo } = processOverlays(input, { files: ['handlers.yaml'] }, root);
    const [info] = extensionInfo.values();
    const ref = { $ref: '#/components/schemas/Count' };
    const source = { allOf: [ref], nullable: true };
    (info.parametersByLocation ?? info.injectedParameters)[0].schema = source;
    const before = structuredClone(buildTemplateContext(merged, 'user', { extensionInfo }));
    const { overlays } = projectApi(merged, 'user', extensionInfo);
    expect(overlays[0].parameters[0]).toMatchObject({
      kind: 'integer', nullable: true, schema: { anyOf: [{ type: 'null' }, { allOf: [ref] }] },
    });
    expect(buildTemplateContext(merged, 'user', { extensionInfo })).toEqual(before);
    expect(source).toEqual({ allOf: [ref], nullable: true });
  });

  it('操作と overlay の参照型を解決し、明示した explode と実効値を区別する', () => {
    const input = spec('api');
    const ref = { $ref: '#/components/schemas/Count' };
    input.components!.schemas = { ...input.components!.schemas,
      Count: { allOf: [{ $ref: '#/components/schemas/Value' }] },
      Value: { allOf: [{ type: ['integer', 'null'] }, { minimum: 0 }] } };
    input.paths['/users/{id}/posts'].get!.parameters!.push(
      { name: 'counts', in: 'query', explode: false, schema: { type: 'array', items: ref } },
      { name: 'count', in: 'query', style: 'spaceDelimited', schema: ref });
    const { spec: merged, extensionInfo } = processOverlays(input, { files: ['handlers.yaml'] }, root);
    const [info] = extensionInfo.values();
    (info.parametersByLocation ?? info.injectedParameters)[0].schema = ref;
    const { routes, overlays } = projectApi(merged, 'user', extensionInfo);
    const params = routes[0].parameters;
    expect(params.find(p => p.name === 'counts')).toMatchObject({
      kind: 'array', itemKind: 'integer', explode: false, effectiveExplode: false });
    const count = params.find(p => p.name === 'count');
    expect(count).toMatchObject({ kind: 'integer', nullable: true, schema: ref, effectiveExplode: false });
    expect(count).not.toHaveProperty('explode');
    expect(overlays[0].parameters[0]).toMatchObject({ kind: 'integer', nullable: true });
  });

  it('解決済みの overlay の適用先・引数・順序を保持する', () => {
    const input = spec('api');
    expect(lintSpec(input).valid).toBe(true);
    const { spec: merged, extensionInfo } = processOverlays(input, { files: ['handlers.yaml'] }, root);
    const context = projectApi(merged, 'user', extensionInfo);
    // @verifies FR-801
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
    const expectedScreen = expected('screen') as typeof context;
    expect(context).toEqual(expectedScreen);
    expect(buildTemplateContext(input, 'user', { screen: true }).screens).toEqual(expectedScreen.screens);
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

it('画面・旧イベント・リンク・操作の診断を従来の順序と位置で返す', () => {
  const input = spec('screen');
  const path = '/detail/{id}';
  const op = input.paths[path].get!;
  delete op.operationId;
  delete op['x-screen-const'];
  delete op['x-screen-name'];
  Object.assign(op, {
    'x-events': [{}, { type: 'view' }],
    'x-event': {},
    'x-interactions': [
      { 'x-event': { $ref: '#/components/x-event-defs/unknown' } },
      { 'x-event': 42 },
    ],
  });
  delete input.components!['x-event-defs'];
  const response = op.responses['200'];
  if ('links' in response) Object.assign(response.links!.next, { 'x-event': {} });
  const { errors, warnings } = lintSpec(input, { screen: true });
  const location = 'GET ' + path;
  expect(warnings).toEqual([{ path, location, type: 'warning', code: 'SCREEN_DEPRECATED_X_EVENTS',
    message: 'x-events (flat list) is deprecated. Use inline x-event instead.' }]);
  expect(errors).toEqual([
    ['SCREEN_MISSING_CONST', 'Operation has x-screen-id but missing x-screen-const'],
    ['SCREEN_MISSING_NAME', 'Operation has x-screen-id but missing x-screen-name'],
    ['SCREEN_MISSING_OPERATION_ID', 'Screen operation requires operationId'],
    ['SCREEN_INVALID_EVENT', 'x-events[0] must have name and type'],
    ['SCREEN_INVALID_EVENT', 'x-events[1] must have name and type'],
    ['SCREEN_CONFLICTING_EVENT_DEFS', 'x-events and x-event cannot coexist on the same operation'],
    ['SCREEN_INVALID_X_EVENT', 'x-event object must have either $ref or name'],
    ['SCREEN_INVALID_X_EVENT', 'x-event object must have either $ref or name', '.responses.200.links.next'],
    ['SCREEN_INVALID_INTERACTION', 'x-interactions[0] must have a name'],
    ['SCREEN_UNKNOWN_EVENT_REF', "x-event references '#/components/x-event-defs/unknown' but components.x-event-defs has no 'unknown' (defined: none)", '.x-interactions[0]'],
    ['SCREEN_INVALID_INTERACTION', 'x-interactions[1] must have a name'],
    ['SCREEN_INVALID_X_EVENT', 'x-event must be a string, object with {name}, or {$ref}', '.x-interactions[1]'],
  ].map(([code, message, suffix = '']) => ({ type: 'error', code, message, path: path + suffix, location })));
});

it('API の識別子違反と欠落は service、method の順で返す', () => {
  const input = spec('screen');
  input.paths['/detail/{id}'].get!['x-micro-contracts-service'] = 'bad-name';
  expect(lintSpec(input).errors.slice(0, 2).map(e => [e.code, e.message])).toEqual([
    ['INVALID_X_SERVICE', "x-micro-contracts-service 'bad-name' is not a valid TypeScript identifier (used verbatim in generated type and interface names)"],
    ['MISSING_X_METHOD', 'Missing x-micro-contracts-method extension (operation would be dropped from routes and services)'],
  ]);
  expect(lintSpec(input, { screen: true }).errors).toEqual([]);
});
