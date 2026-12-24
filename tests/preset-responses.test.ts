/**
 * What the generated TypeScript preset answers for the values a service returns.
 * The requests and the expected answers are tests/fixtures/responses/cases.json, which the
 * Go, Rust, Python and PHP checks take as well (tests/go/responses_test.go, tests/rust/responses.rs,
 * tests/python/test_responses.py, tests/php/responses.php).
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import Fastify, { type FastifyInstance } from 'fastify';
import { Readable } from 'stream';

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });

const REPO_ROOT = path.resolve(__dirname, '..');
const FIXTURE = path.join(__dirname, 'fixtures/responses');
type Case = {
  id: string; method: 'GET' | 'POST'; url: string; body?: string; status: number; type?: string | null;
  response?: string; decimal?: boolean; location?: string; except?: string[];
};
const cases = (JSON.parse(fs.readFileSync(path.join(FIXTURE, 'cases.json'), 'utf8')) as Case[])
  .filter(c => !c.except?.includes('ts'));
let dir: string;
let app: FastifyInstance;
let source = '';

const user = { id: 1, name: 'a', nickname: null, createdAt: '2026-01-01T00:00:00Z' };

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'preset-responses-'));
  fs.symlinkSync(path.join(REPO_ROOT, 'node_modules'), path.join(dir, 'node_modules'), 'dir');
  fs.copyFileSync(path.join(FIXTURE, 'api.yaml'), path.join(dir, 'api.yaml'));
  fs.copyFileSync(path.join(FIXTURE, 'ov.yaml'), path.join(dir, 'ov.yaml'));
  fs.writeFileSync(path.join(dir, 'micro-contracts.config.yaml'), [
    'defaults: { outputs: { backend: { preset: ts, output: server } } }',
    'modules: { user: { openapi: api.yaml, overlays: [ov.yaml] } }',
  ].join('\n'));
  execFileSync(process.execPath, [path.join(REPO_ROOT, 'dist/cli.js'), 'generate', '--no-manifest'], { cwd: dir, stdio: 'pipe' });
  source = fs.readFileSync(path.join(dir, 'server/routes.ts'), 'utf8');
  const { registerRoutes } = await import(path.join(dir, 'server/routes.ts'));
  const http = await import(path.join(dir, 'server/http.ts'));
  app = Fastify();
  registerRoutes(app, { A: {
    user: (body: unknown) => body,
    getUser: (id: number) => id === 1 ? { status: 200, body: user } : { status: 404, body: { code: 'not_found' } },
    users: (body: unknown) => body,
    empty: () => undefined,
    none: () => undefined,
    nullable: () => null,
    text: () => 's',
    nan: () => ({ x: NaN }),
    raw: () => ({ status: 406, body: { headers: { 'content-type': 'text/plain' }, body: '<p>x</p>' } }),
    respond: () => { throw new http.Respond(201, { headers: { location: '/x' } }); },
    error: () => { throw Object.assign(new Error('detail'), { statusCode: 418 }); },
    range: (s: number) => s === 200 ? { status: 200 } : { status: s, body: { code: s >= 200 && s < 300 ? 'r' : 'd' } },
    shapes: (body: unknown) => body,
    nulls: (body: unknown) => body,
    input: () => undefined,
    hooked: () => ({ code: 'h' }),
    names: (body: unknown) => body,
    extras: (body: unknown) => body,
    internalNames: (body: unknown) => body,
    arrays: (body: unknown) => body,
  } }, { fail: () => { throw new Error('hook'); } });
});

afterAll(async () => {
  await app?.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

describe('the TypeScript preset', () => {
  // @verifies FR-104, FR-106, FR-107, FR-124
  it.each(cases)('answers $id as the shared cases expect', async c => {
    const res = await app.inject({ method: c.method, url: c.url, payload: c.body,
      headers: c.body === undefined ? {} : { 'content-type': 'application/json' } });
    expect(res.statusCode).toBe(c.status);
    if (c.response === undefined) return;
    if (c.decimal) expect(JSON.parse(res.body)).toEqual(JSON.parse(c.response));
    else expect(res.body).toBe(c.response);
    expect(res.headers['content-type'] ?? null).toBe(c.type);
    if (c.location) expect(res.headers.location).toBe(c.location);
  });

  it('types each service by the responses its operation declares', () => {
    expect(source).toContain('export type GetUserResult =');
    expect(source).toContain('): GetUserResult | Promise<GetUserResult>;');
    expect(source).toMatch(/"empty"\(\): void \| Promise<void>;/);
    expect(source).toContain('| { status: 406; body: http.Raw }');
  });

  // @verifies FR-124
  it('compiles strictly, and the type check rejects a status or a body the contract does not declare', () => {
    fs.writeFileSync(path.join(dir, 'check.ts'), [
      "import type { Services } from './server/routes.js';",
      "type GetUser = Services['A']['getUser'];",
      "export const declared: GetUser = id => id === 1",
      "  ? { status: 200, body: { id, name: 'a', nickname: null, createdAt: '2026-01-01T00:00:00Z' } }",
      "  : { status: 404, body: { code: 'not_found' } };",
      '// @ts-expect-error 500 is not a declared status.',
      "export const status: GetUser = () => ({ status: 500, body: { code: 'x' } });",
      '// @ts-expect-error the 404 body is a NotFound.',
      'export const body: GetUser = () => ({ status: 404, body: { code: 1 } });',
      '// @ts-expect-error a value operation returns its body, not a status.',
      "export const wrapped: Services['A']['users'] = () => ({ status: 200, body: [] });",
    ].join('\n'));
    fs.writeFileSync(path.join(dir, 'tsconfig.json'), JSON.stringify({
      compilerOptions: { target: 'ES2022', module: 'NodeNext', moduleResolution: 'NodeNext', strict: true, noEmit: true,
        skipLibCheck: true, allowImportingTsExtensions: true, types: ['node'] },
      include: ['server', 'check.ts'],
    }));
    let diagnostics = '';
    try {
      execFileSync(process.execPath, [path.join(REPO_ROOT, 'node_modules/typescript/bin/tsc'), '-p', 'tsconfig.json'],
        { cwd: dir, encoding: 'utf8', stdio: 'pipe' });
    } catch (error) {
      diagnostics = (error as { stdout: string }).stdout;
    }
    expect(diagnostics).toBe('');
  });
});

// 共通の組に無い、TypeScript の object が元から持つ名前と、入力を読む段の失敗。
describe('the TypeScript preset with names an object inherits', () => {
  let own: string;
  let ownApp: FastifyInstance;
  const logs: { operation?: string; err?: { message: string; stack: string } }[] = [];
  const inheritedNames = { constructor: { name: 'c' }, toString: 't' };

  beforeAll(async () => {
    own = fs.mkdtempSync(path.join(os.tmpdir(), 'preset-inherited-'));
    fs.symlinkSync(path.join(REPO_ROOT, 'node_modules'), path.join(own, 'node_modules'), 'dir');
    const named = { type: 'object', properties: {
      constructor: { type: 'object', required: ['name'], properties: { name: { type: 'string' } } },
      toString: { type: 'string' } } };
    const json = (schema: object) => ({ description: 'ok', content: { 'application/json': { schema } } });
    fs.writeFileSync(path.join(own, 'api.yaml'), JSON.stringify({ openapi: '3.1.0', info: { title: 'i', version: '1' }, paths: {
      '/named': { get: { operationId: 'named', 'x-micro-contracts-service': 'I', 'x-micro-contracts-method': 'named',
        parameters: [{ name: 'full', in: 'query', schema: { type: 'boolean' } }], responses: { '200': json(named) } } },
      '/rest': { get: { operationId: 'rest', 'x-micro-contracts-service': 'I', 'x-micro-contracts-method': 'rest',
        responses: { '200': json({ ...named, additionalProperties: { type: 'string' } }) } } },
      '/deep': { post: { operationId: 'deep', 'x-micro-contracts-service': 'I', 'x-micro-contracts-method': 'deep',
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object' } } } },
        responses: { '204': { description: 'none' } } } },
      '/fail': { post: { operationId: 'fail', 'x-micro-contracts-service': 'I', 'x-micro-contracts-method': 'fail',
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object' } } } },
        responses: { '204': { description: 'none' } } } },
      '/stream': { get: { operationId: 'stream', 'x-micro-contracts-service': 'I', 'x-micro-contracts-method': 'stream',
        responses: { '200': json({ type: 'object' }), '406': { description: 'page', content: { 'text/plain': { schema: { type: 'string' } } } } } } },
      '/header': { get: { operationId: 'header', 'x-micro-contracts-service': 'I', 'x-micro-contracts-method': 'header',
        responses: { '200': json({ type: 'object' }), '406': { description: 'page', content: { 'text/plain': { schema: { type: 'string' } } } } } } },
      '/framework': { post: { operationId: 'framework', 'x-micro-contracts-service': 'I', 'x-micro-contracts-method': 'framework',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/FastifyRequest' } } } },
        responses: { '200': json({ $ref: '#/components/schemas/FastifyReply' }), '404': json({ $ref: '#/components/schemas/FastifyInstance' }) } } },
      '/redirect': { get: { operationId: 'redirect', 'x-micro-contracts-service': 'I', 'x-micro-contracts-method': 'redirect',
        responses: { '204': { description: 'none' } } } },
    }, components: { schemas: Object.fromEntries(['FastifyRequest', 'FastifyReply', 'FastifyInstance'].map(name =>
      [name, { type: 'object', required: ['a'], properties: { a: { type: 'string' } } }])) } }));
    fs.writeFileSync(path.join(own, 'micro-contracts.config.yaml'), [
      'defaults: { outputs: { backend: { preset: ts, output: server } } }',
      'modules: { i: { openapi: api.yaml } }',
    ].join('\n'));
    execFileSync(process.execPath, [path.join(REPO_ROOT, 'dist/cli.js'), 'generate', '--no-manifest'], { cwd: own, stdio: 'pipe' });
    const { registerRoutes } = await import(path.join(own, 'server/routes.ts'));
    http = await import(path.join(own, 'server/http.ts'));
    ownApp = Fastify({ logger: { level: 'error', stream: { write: (line: string) => { logs.push(JSON.parse(line)); } } } });
    routes = registerRoutes;
    registerRoutes(ownApp, services);
  });
  const services = { I: {
      named: (full: boolean | undefined) => full ? inheritedNames : {},
      rest: () => ({ toString: 't', extra: 'e' }),
      deep: () => undefined,
      fail: () => { throw new Error('broken'); },
      framework: (body: { a: string }) => ({ status: 200, body }),
      redirect: () => { throw new http.Respond(302, { headers: { location: '/x' } }); },
      stream: () => ({ status: 406, body: { body: new Readable({ read() { this.destroy(new Error('stream')); } }) } }),
      header: () => ({ status: 406, body: { headers: { 'x-note': 'a\nb' }, body: 'x' } }),
  } };
  let routes: (app: FastifyInstance, s: typeof services) => void;
  let http: { Respond: new (status: number, response?: object) => Error };

  afterAll(async () => {
    await ownApp?.close();
    fs.rmSync(own, { recursive: true, force: true });
  });

  // @verifies FR-124
  it('writes an optional field named like an Object property only when the value has it', async () => {
    expect((await ownApp.inject({ url: '/named' })).body).toBe('{}');
    expect((await ownApp.inject({ url: '/named?full=true' })).body)
      .toBe('{"constructor":{"name":"c"},"toString":"t"}');
    expect((await ownApp.inject({ url: '/rest' })).body).toBe('{"toString":"t","extra":"e"}');
  });

  // @verifies FR-104
  it('rejects an input the check cannot finish like an invalid one, and keeps the answers of rejected inputs', async () => {
    const depth = 20000;
    const deep = await ownApp.inject({ method: 'POST', url: '/deep', headers: { 'content-type': 'application/json' },
      payload: '{"x":' + '['.repeat(depth) + ']'.repeat(depth) + '}' });
    expect(deep.statusCode).toBe(400);
    expect(JSON.parse(deep.body)).toEqual({ statusCode: 400, error: 'Bad Request', message: 'Invalid input' });
    const invalid = await ownApp.inject({ method: 'POST', url: '/deep', headers: { 'content-type': 'application/json' }, payload: '[]' });
    expect(invalid.statusCode).toBe(400);
    expect(JSON.parse(invalid.body)).toEqual({ statusCode: 400, error: 'Bad Request', message: 'Invalid input' });
    const media = await ownApp.inject({ method: 'POST', url: '/deep', headers: { 'content-type': 'text/plain' }, payload: '{}' });
    expect(media.statusCode).toBe(415);
    expect(JSON.parse(media.body)).toEqual({ statusCode: 415, error: 'Unsupported Media Type', message: 'Unsupported Media Type' });
  });

  // @verifies FR-104
  it('records a failure of an operation once, with its name and the exception and without the request', async () => {
    logs.length = 0;
    const res = await ownApp.inject({ method: 'POST', url: '/fail', payload: '{"note":"body-value"}',
      headers: { 'content-type': 'application/json', 'x-note': 'header-value' } });
    expect(res.statusCode).toBe(500);
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({ operation: 'fail', err: { message: 'broken' } });
    expect(logs[0].err?.stack).toContain('broken');
    expect(JSON.stringify(logs)).not.toMatch(/body-value|header-value/);
    // 入力の検査が断った要求と、契約に無い応答は記録しない。
    expect((await ownApp.inject({ method: 'POST', url: '/fail', payload: '[]', headers: { 'content-type': 'application/json' } })).statusCode).toBe(400);
    expect((await ownApp.inject({ url: '/redirect' })).statusCode).toBe(302);
    expect(logs).toHaveLength(1);
  });

  // @verifies FR-104
  it('answers a failure while sending like any other failure, and records it once', async () => {
    logs.length = 0;
    for (const url of ['/stream', '/header']) {
      const res = await ownApp.inject({ url });
      expect(res.statusCode).toBe(500);
      expect(res.body).toBe('');
      expect(res.headers['x-note']).toBeUndefined();
    }
    expect(logs.map(l => l.operation)).toEqual(['stream', 'header']);
  });

  // @verifies FR-104
  it('leaves a rejected input to the error handler the application sets', async () => {
    const app = Fastify();
    app.setErrorHandler((error: { statusCode?: number }, _req, reply) => reply.code(error.statusCode ?? 500).send({ own: true }));
    routes(app, services);
    const res = await app.inject({ method: 'POST', url: '/fail', payload: '[]', headers: { 'content-type': 'application/json' } });
    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body)).toEqual({ own: true });
    expect((await app.inject({ method: 'POST', url: '/fail', payload: '{}', headers: { 'content-type': 'application/json' } })).statusCode).toBe(500);
    await app.close();
  });

  // @verifies FR-124
  it('generates code that compiles strictly when components are named like the types of Fastify', async () => {
    expect((await ownApp.inject({ method: 'POST', url: '/framework', payload: '{"a":"x"}',
      headers: { 'content-type': 'application/json' } })).body).toBe('{"a":"x"}');
    fs.writeFileSync(path.join(own, 'tsconfig.json'), JSON.stringify({
      compilerOptions: { target: 'ES2022', module: 'NodeNext', moduleResolution: 'NodeNext', strict: true, noEmit: true,
        skipLibCheck: true, allowImportingTsExtensions: true, types: ['node'] },
      include: ['server'],
    }));
    let diagnostics = '';
    try {
      execFileSync(process.execPath, [path.join(REPO_ROOT, 'node_modules/typescript/bin/tsc'), '-p', 'tsconfig.json'],
        { cwd: own, encoding: 'utf8', stdio: 'pipe' });
    } catch (error) {
      diagnostics = (error as { stdout: string }).stdout;
    }
    expect(diagnostics).toBe('');
  });
});
