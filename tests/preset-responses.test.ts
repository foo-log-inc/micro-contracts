/**
 * What the generated TypeScript preset answers for the values a service returns,
 * and for input it refuses. Python and PHP: tests/python/test_responses.py and
 * tests/php/responses.php take the same contract.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import Fastify, { type FastifyInstance } from 'fastify';

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });

const REPO_ROOT = path.resolve(__dirname, '..');
let dir: string;
let app: FastifyInstance;

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'preset-responses-'));
  fs.symlinkSync(path.join(REPO_ROOT, 'node_modules'), path.join(dir, 'node_modules'), 'dir');
  fs.copyFileSync(path.join(__dirname, 'fixtures/responses/api.yaml'), path.join(dir, 'api.yaml'));
  fs.writeFileSync(path.join(dir, 'micro-contracts.config.yaml'), [
    'defaults: { outputs: { backend: { preset: ts, output: server } } }',
    'modules: { user: { openapi: api.yaml } }',
  ].join('\n'));
  execFileSync(process.execPath, [path.join(REPO_ROOT, 'dist/cli.js'), 'generate', '--no-manifest'], { cwd: dir, stdio: 'pipe' });
  const { registerRoutes } = await import(path.join(dir, 'server/routes.ts'));
  app = Fastify();
  registerRoutes(app, { A: { empty: () => null, none: () => null, text: () => 's', nan: () => ({ x: NaN }), direct: () => null, input: () => null } }, {});
});

afterAll(async () => {
  await app?.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

const get = (url: string) => app.inject({ method: 'GET', url });

describe('the TypeScript preset', () => {
  // @verifies FR-107
  it('answers a null result with no body at 204, and with JSON null at another status', async () => {
    const empty = await get('/empty');
    expect([empty.statusCode, empty.body]).toEqual([204, '']);
    const none = await get('/none');
    expect([none.statusCode, none.body]).toEqual([200, 'null']);
  });

  // @verifies CR-002
  it('answers a string as text/plain, NaN as null, and refused input with a 400 JSON body', async () => {
    const text = await get('/text');
    expect([text.statusCode, text.headers['content-type'], text.body]).toEqual([200, 'text/plain; charset=utf-8', 's']);
    const nan = await get('/nan');
    expect([nan.statusCode, nan.body]).toEqual([200, '{"x":null}']);
    for (const url of ['/input', '/input?n=a']) {
      const refused = await get(url);
      expect([refused.statusCode, refused.json().statusCode]).toEqual([400, 400]);
    }
  });
});
