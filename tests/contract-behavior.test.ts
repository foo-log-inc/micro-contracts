/**
 * What the CLI makes of a contract: each test writes a spec, runs the built CLI
 * on it, and checks what the CLI answers or how the generated code behaves.
 *
 * Nothing here reaches into src/: the inputs are the files a project holds and
 * the outputs are exit codes, messages and generated files, so the tests hold
 * for any implementation of the CLI. Generated servers are run as the Fastify
 * routes and as the Lambda handler, and must answer alike.
 */

import { describe, it, expect, beforeAll, beforeEach, afterAll, afterEach, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { execFileSync, spawnSync } from 'child_process';
import Fastify from 'fastify';
import multipart from '@fastify/multipart';
import yaml from 'js-yaml';

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });

const REPO_ROOT = path.resolve(__dirname, '..');
const CLI = path.join(REPO_ROOT, 'dist/cli.js');

const CONFIG = `
defaults:
  contract: { output: 'contract/{module}' }
  contractPublic: { output: 'contract-published/{module}' }
  outputs:
    routes:
      output: server/routes.generated.ts
      template: spec/default/templates/fastify-routes.hbs
      config: { contractPackage: '../contract/{module}', servicesPath: 'fastify.services.{module}' }
    lambda:
      output: server/lambda.generated.ts
      template: spec/default/templates/lambda-routes.hbs
      config: { contractPackage: '../contract/{module}' }
    overlay-adapter:
      output: server/overlayAdapter.generated.ts
      template: spec/default/templates/overlay-adapter.hbs
      condition: hasOverlays
      config: { contractPackage: '../contract/{module}' }
    client:
      output: frontend/api.generated.ts
      template: spec/default/templates/fetch-client.hbs
      config: { contractPackage: '../contract/{module}' }
modules:
  m:
    openapi: spec.yaml
`;

/** The starter templates, as `init` writes them */
let templatesDir: string;
let dir: string;

function cli(...args: string[]): { status: number | null; output: string } {
  const { status, stdout, stderr } = spawnSync(process.execPath, [CLI, ...args], {
    cwd: dir,
    encoding: 'utf-8',
    env: { ...process.env, GITHUB_BASE_REF: '', GITHUB_EVENT_NAME: '' },
  });
  return { status, output: stdout + stderr };
}

function write(files: Record<string, string>): void {
  for (const [file, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), content);
  }
}

const read = (file: string): string => fs.readFileSync(path.join(dir, file), 'utf-8');

/** Write a project of one module `m` with this spec, and generate it */
function generate(spec: string, files: Record<string, string> = {}, ...args: string[]): { status: number | null; output: string } {
  write({ 'micro-contracts.config.yaml': CONFIG, 'spec.yaml': spec, ...files });
  fs.cpSync(templatesDir, path.join(dir, 'spec/default/templates'), { recursive: true });
  return cli('generate', '--no-manifest', ...args);
}

function generated(...args: Parameters<typeof generate>): void {
  const { status, output } = generate(...args);
  expect(status, output).toBe(0);
}

type Handlers = Record<string, (input: never) => unknown>;
interface Request { method?: string; url: string; headers?: Record<string, string>; body?: string }
interface Answer { status: number; body: unknown }

/** Send each request to the generated Fastify routes and to the generated Lambda handler */
async function answers(
  services: Record<string, Handlers>, requests: Request[], overlays: Handlers = {},
): Promise<{ fastify: Answer[]; lambda: Answer[] }> {
  const parse = (body: string): unknown => { try { return JSON.parse(body); } catch { return body; } };

  const { registerRoutes } = await import(path.join(dir, 'server/routes.generated.ts'));
  const app = Fastify({ ajv: { customOptions: { removeAdditional: false } } });
  await app.register(multipart);
  app.decorate('services', { m: services });
  app.decorate('overlayHandlers', overlays);
  await registerRoutes(app);
  const fastify: Answer[] = [];
  try {
    for (const { method = 'GET', url, headers, body } of requests) {
      const res = await app.inject({ method: method as 'GET', url, headers, payload: body });
      fastify.push({ status: res.statusCode, body: parse(res.body) });
    }
  } finally {
    await app.close();
  }

  const { createHandler } = await import(path.join(dir, 'server/lambda.generated.ts'));
  const handler = createHandler({ services, overlays });
  const lambda: Answer[] = [];
  for (const { method = 'GET', url, headers, body } of requests) {
    const [rawPath, rawQueryString = ''] = url.split('?');
    const res = await handler({
      rawPath, rawQueryString, headers, body, isBase64Encoded: false, requestContext: { http: { method } },
    });
    lambda.push({ status: res.statusCode, body: parse(res.body) });
  }
  return { fastify, lambda };
}

const json = (value: unknown): Pick<Request, 'headers' | 'body'> =>
  ({ headers: { 'content-type': 'application/json' }, body: JSON.stringify(value) });

/** The URLs the generated fetch client requests */
async function requested(call: (api: Record<string, Record<string, (input: unknown) => Promise<unknown>>>) => Promise<unknown>): Promise<Array<{ url: string; init?: RequestInit }>> {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    calls.push({ url: String(url), init });
    return new Response(null, { status: 204 });
  });
  try {
    await call(await import(path.join(dir, 'frontend/api.generated.ts')));
  } finally {
    vi.unstubAllGlobals();
  }
  return calls;
}

const STRICT = { target: 'ES2022', lib: ['ES2022', 'DOM'], strict: true, noEmit: true, skipLibCheck: true };

/** tsc's diagnostics on the generated code and these files, as a strict project compiles it */
function typecheck(files: Record<string, string> = {}): string {
  write({
    ...files,
    'package.json': JSON.stringify({ type: 'module' }),
    'env.d.ts': [
      "import type { ServiceRegistry } from './contract/m/services/index.js';",
      "declare module 'fastify' { interface FastifyInstance { services: { m: ServiceRegistry } } }",
      'declare global { interface ImportMeta { readonly env?: Record<string, string | undefined> } }',
    ].join('\n'),
    // The server as Node runs it, and the client as a bundler builds it
    'tsconfig.json': JSON.stringify({
      compilerOptions: { ...STRICT, module: 'NodeNext', moduleResolution: 'NodeNext' }, include: ['env.d.ts', 'contract', 'server'],
    }),
    'tsconfig.client.json': JSON.stringify({
      compilerOptions: { ...STRICT, module: 'ESNext', moduleResolution: 'bundler' },
      include: ['env.d.ts', 'contract', 'frontend', ...Object.keys(files)],
    }),
  });
  return ['tsconfig.json', 'tsconfig.client.json'].map(project => {
    const { stdout } = spawnSync(process.execPath, [path.join(REPO_ROOT, 'node_modules/typescript/bin/tsc'), '-p', project], {
      cwd: dir, encoding: 'utf-8',
    });
    return stdout;
  }).join('');
}

const spec = (paths: string, rest = '', version = '3.0.3'): string =>
  `openapi: ${version}\ninfo: { title: T, version: 1.0.0 }\npaths:\n${paths}\n${rest}`;

const OK = "responses: { '200': { description: ok, content: { application/json: { schema: { type: object, additionalProperties: true } } } } }";
const DONE = "responses: { '204': { description: done } }";
const op = (service: string, method: string): string =>
  `operationId: ${method}, x-micro-contracts-service: ${service}, x-micro-contracts-method: ${method}`;

beforeAll(() => {
  const init = fs.mkdtempSync(path.join(os.tmpdir(), 'contract-behavior-init-'));
  execFileSync(process.execPath, [CLI, 'init', 'm', '--lambda'], { cwd: init, stdio: 'pipe' });
  templatesDir = path.join(init, 'spec/default/templates');
});

afterAll(() => {
  fs.rmSync(path.resolve(templatesDir, '../../..'), { recursive: true, force: true });
});

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'contract-behavior-'));
  fs.symlinkSync(path.join(REPO_ROOT, 'node_modules'), path.join(dir, 'node_modules'), 'dir');
});

afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

describe('契約に基づく入力と出力', () => {
  const simple = spec(`  /p:\n    get: { ${op('Page', 'read')}, ${DONE} }`);
  const config = 'modules: { m: { openapi: spec.yaml } }';
  const commands = ['audit-openapi', 'review-published', 'propose-overlays', 'audit-guardrails'];

  it.each(commands)('%s は入力の誤りを終了コード3で報告する', command => {
    const file = 'micro-contracts.config.yaml';
    for (const content of [undefined, '{}', '[', config]) {
      if (content) write({ [file]: content, 'spec.yaml': '[' });
      if (content === config && command === 'audit-guardrails') continue;
      const result = cli(command, '-c', file, '--show-prompt');
      expect(result.status, result.output).toBe(3);
      expect(result.output).not.toContain('    at ');
    }
  });

  it.each(commands)('%s は実行可能なadapterかプロンプトの表示を求める', command => {
    write({ 'micro-contracts.config.yaml': config, 'spec.yaml': simple });
    for (const args of [[], ['--adapter', 'mock'], ['--adapter', 'gemini']]) {
      const result = cli(command, ...args);
      expect.soft(result.status).toBe(1);
      expect.soft(result.output).toMatch(/--adapter.*claude.*openai.*--show-prompt/);
    }
    expect(cli(command, '--show-prompt').status).toBe(0);
  });

  it('明示したguardrails設定がなければ既定値を使わない', () => {
    write({ 'micro-contracts.config.yaml': config });
    const result = cli('audit-guardrails', '-g', 'absent.yml', '--show-prompt');
    expect(result.status).toBe(3);
    expect(result.output).toContain('absent.yml');
  });

  it('設定ファイルと同じ場所から仕様とoverlayを読み、出典の表記を保つ', () => {
    write({
      'sub/project.yml': 'modules: { m: { openapi: spec.yaml, overlays: [check.yml], outputs: { info: { output: info.txt, template: input.hbs } } } }',
      'sub/input.hbs': '{{moduleName}}',
      'sub/spec.yaml': simple,
      'sub/check.yml': 'overlay: 1.0.0\ninfo: { title: mark, version: 1.0.0 }\nactions: []',
    });
    const result = cli('generate', '-c', 'sub/project.yml', '--no-manifest');
    expect(result.status, result.output).toBe(0);
    expect(read('info.txt')).toBe('m');
    expect(read('packages/contract/m/docs/openapi.generated.yaml')).toContain('# Source: spec.yaml');
  });

  it('deps がoperationにある依存を検証する', () => {
    write({
      'micro-contracts.config.yaml': 'modules: { m: { openapi: spec.yaml, dependsOn: [core.User.read] } }',
      'spec.yaml': simple.replace('get: {', 'get: { x-micro-contracts-depend-on: [core.User.read],'),
    });
    const result = cli('deps', '--validate');
    expect(result.status, result.output).toBe(0);
  });

  it('deps と generate が未宣言の依存先を同じ順序で報告する', () => {
    write({
      'micro-contracts.config.yaml': 'modules: { m: { openapi: spec.yaml, dependsOn: [z.User.read, a.User.read] } }',
      'spec.yaml': simple,
    });
    for (const result of [cli('deps', '--validate'), cli('generate')]) {
      expect(result.status).not.toBe(0);
      expect(result.output.split('\n').filter(line => line.startsWith('ERROR: m.dependsOn'))).toEqual(
        ['z.User.read', 'a.User.read'].map(dep =>
          `ERROR: m.dependsOn includes '${dep}' but it's not declared in OpenAPI x-micro-contracts-depend-on`),
      );
    }
  });

  it('同名で場所の異なるoverlay引数を保持する', () => {
    generated(simple.replace('get: {', 'get: { x-middleware: [check],'), {
      'micro-contracts.config.yaml': CONFIG + '    overlays: [check.yml]\n',
      'check.yml': `overlay: 1.0.0
info: { title: check, version: 1.0.0 }
actions:
  - target: "$.paths[*][*][?(@.x-middleware contains 'check')]"
    update:
      parameters:
        - { name: id, in: query, schema: { type: string } }
        - { name: id, in: header, schema: { type: string } }`,
    });
    const document = yaml.load(read('contract/m/docs/openapi.generated.yaml')) as {
      paths: { '/p': { get: { parameters: { in: string }[] } } };
    };
    expect(document.paths['/p'].get.parameters.map(p => p.in)).toEqual(['query', 'header']);
  });

  it('examplesに生成対象外のoverlay索引が残らない', () => {
    const name = 'packages/contract/_shared/overlays/index.ts';
    expect(fs.existsSync(path.join(REPO_ROOT, 'examples', name))).toBe(false);
    expect(JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'examples/.generated-manifest.json'), 'utf8')).files).not.toHaveProperty([name]);
  });

  it('公開webhookだけでも公開用出力を生成し、公開の解除時に削除する', () => {
    const content = 'openapi: 3.1.0\ninfo: { title: T, version: 1.0.0 }\nwebhooks:\n  event:\n    post: { x-micro-contracts-published: true, ' + DONE + ' }';
    const files = { 'micro-contracts.config.yaml': CONFIG.replace('  outputs:', '  outputs:\n    publicDoc: { output: public.txt, template: public.hbs, condition: hasPublicEndpoints }'), 'public.hbs': 'available' };
    for (const paths of ['\npaths: {}', '']) {
      generated(content + paths, files);
      expect(read('contract-published/m/docs/openapi.generated.yaml')).toContain('event:');
      expect(read('public.txt')).toBe('available');
      generated(content.replace('true', 'false') + paths, files);
      expect(fs.existsSync(path.join(dir, 'contract-published/m/docs/openapi.generated.yaml'))).toBe(false);
    }
  });

  it('公開schemaのデータと同名のプロパティを区別する', () => {
    const doc = (schema: string) => spec(`  /p:\n    get: { ${op('Page', 'read')}, x-micro-contracts-published: true, responses: { '200': { description: ok, content: { application/json: { schema: ${schema} } } } } }`);
    const value = '{ x-private: true, x-micro-contracts-non-exportable: true }';
    write({ 'spec.yaml': doc(`{ type: object, example: ${value}, default: ${value}, enum: [${value}], examples: [${value}], const: ${value} }`) });
    expect(cli('lint', 'spec.yaml').status).toBe(0);
    write({ 'spec.yaml': doc(`{ type: object, properties: { example: ${value} } }`) });
    expect(cli('lint', 'spec.yaml').output).toContain('PUBLIC_ENDPOINT_PRIVATE_RESPONSE');
    write({ 'spec.yaml': doc(`{ type: object, dependencies: { example: ${value} } }`) });
    expect(cli('lint', 'spec.yaml').output).toContain('PUBLIC_ENDPOINT_PRIVATE_RESPONSE');
  });

  // @verifies FR-102
  it('overlayごとに宣言した引数を先に検証し、型変換してから渡す', async () => {
    generated(simple.replace('get: {', 'get: { x-middleware: [check],'), {
      'micro-contracts.config.yaml': CONFIG + '    overlays: [check.yml]\n',
      'check.yml': `overlay: 1.0.0
info: { title: check, version: 1.0.0 }
actions:
  - target: "$.paths[*][*][?(@.x-middleware contains 'check')]"
    update:
      parameters:
        - { name: count, in: query, required: true, schema: { type: integer } }`,
    });
    const check = vi.fn(async () => ({ success: true }));
    const results = await answers({ page: { read: async () => undefined } },
      ['/p', '/p?count=x', '/p?count=2'].map(url => ({ url })), { check });
    for (const responses of Object.values(results)) expect(responses.map(r => r.status)).toEqual([400, 400, 204]);
    expect(check).toHaveBeenCalledTimes(2);
    expect(check).toHaveBeenCalledWith({ count: 2 });
  });

  // @verifies FR-109
  it('認証の拒否を本文の解析・検証より先に返す', async () => {
    generated(spec(`  /p:
    post:
      operationId: save
      x-micro-contracts-service: Page
      x-micro-contracts-method: save
      x-middleware: [authenticate]
      requestBody: { required: true, content: { application/json: { schema: { type: object, required: [name], properties: { name: { type: string } } } } } }
      ${DONE}`), {
      'micro-contracts.config.yaml': CONFIG + '    overlays: [auth.yml]\n',
      'auth.yml': `overlay: 1.0.0
info: { title: auth, version: 1.0.0 }
actions:
  - target: "$.paths[*][*][?(@.x-middleware contains 'authenticate')]"
    x-micro-contracts-overlay-name: authenticate`,
    });
    const requests = ['{', '{}'].map(body => ({ url: '/p', method: 'POST', ...json({}), body }));
    const services = { page: { save: vi.fn() } };
    for (const success of [false, true]) {
      const result = await answers(services, requests, { authenticate: async () => ({ success, error: { status: 401, message: 'Unauthorized' } }) });
      for (const server of ['fastify', 'lambda'] as const) {
        expect.soft(result[server].map(r => r.status), server).toEqual(success ? [400, 400] : [401, 401]);
      }
    }
    expect(services.page.save).not.toHaveBeenCalled();
  });
});

describe('overlays', () => {
  it('a named overlay without an update runs on every operation it selects', async () => {
    generated(
      spec(`  /secret:\n    get: { ${op('Secret', 'read')}, x-middleware: [requireAdmin], ${OK} }`),
      {
        'micro-contracts.config.yaml': `${CONFIG}    overlays: [admin.overlay.yaml]\n`,
        'admin.overlay.yaml': [
          'overlay: 1.0.0',
          'info: { title: admin, version: 1.0.0 }',
          'actions:',
          `  - target: "$.paths[*][*][?(@.x-middleware contains 'requireAdmin')]"`,
          '    x-micro-contracts-overlay-name: requireAdmin',
        ].join('\n'),
      },
    );
    const services = { secret: { read: async () => ({ value: 1 }) } };
    const refuse = { requireAdmin: async () => ({ success: false, error: { status: 403, message: 'Forbidden' } }) };
    const admit = { requireAdmin: async () => ({ success: true }) };

    const refused = await answers(services, [{ url: '/secret' }], refuse);
    expect([refused.fastify[0].status, refused.lambda[0].status]).toEqual([403, 403]);
    const admitted = await answers(services, [{ url: '/secret' }], admit);
    expect([admitted.fastify[0].status, admitted.lambda[0].status]).toEqual([200, 200]);
  });

  it('each operation runs its own overlays, whatever operationId another one has', async () => {
    const action = (name: string) =>
      `  - { target: "$.paths[*][*][?(@.x-middleware contains '${name}')]", update: { x-guard: ${name} } }`;
    // Neither operation has an operationId; the generated default is the same for both paths
    const named = (method: string) => `x-micro-contracts-service: Page, x-micro-contracts-method: ${method}`;
    generated(
      spec([
        `  /admin-x:\n    get: { ${named('admin')}, x-middleware: [requireAuth, requireRole], ${OK} }`,
        `  /adminx:\n    get: { ${named('open')}, x-middleware: [requireAuth], ${OK} }`,
      ].join('\n')),
      {
        'micro-contracts.config.yaml': `${CONFIG}    overlays: [guards.overlay.yaml]\n`,
        'guards.overlay.yaml':
          `overlay: 1.0.0\ninfo: { title: guards, version: 1.0.0 }\nactions:\n${action('requireAuth')}\n` +
          action('requireRole').replace('x-guard', 'x-role'),
      },
    );
    const { fastify, lambda } = await answers(
      { page: { admin: async () => ({}), open: async () => ({}) } },
      [{ url: '/admin-x' }, { url: '/adminx' }],
      {
        requireAuth: async () => ({ success: true }),
        requireRole: async () => ({ success: false, error: { status: 403, message: 'Forbidden' } }),
      },
    );
    expect(fastify.map(a => a.status)).toEqual([403, 200]);
    expect(lambda.map(a => a.status)).toEqual([403, 200]);
  });
});

describe('paths', () => {
  it('serves a path as the contract writes it, on every server', async () => {
    const param = (name: string) => `{ name: ${name}, in: path, required: true, schema: { type: string } }`;
    generated(spec([
      `  /users/{user-id}:\n    get: { ${op('Path', 'user')}, parameters: [${param('user-id')}], ${OK} }`,
      `  /orgs/{org.id}/users/{id}:\n    get: { ${op('Path', 'member')}, parameters: [${param('org.id')}, ${param('id')}], ${OK} }`,
      `  /items/{id}:\n    get: { ${op('Path', 'item')}, parameters: [${param('id')}], ${OK} }`,
      `  /items/{id}:activate:\n    get: { ${op('Path', 'activate')}, parameters: [${param('id')}], ${OK} }`,
      `  /things:batch:\n    get: { ${op('Path', 'batch')}, ${OK} }`,
      `  /range/{from}-{to}:\n    get: { ${op('Path', 'range')}, parameters: [${param('from')}, ${param('to')}], ${OK} }`,
    ].join('\n')));
    const echo = (name: string) => async (input: object) => ({ name, ...input });
    const { fastify, lambda } = await answers(
      { path: { user: echo('user'), member: echo('member'), item: echo('item'), activate: echo('activate'), batch: echo('batch'), range: echo('range') } },
      ['/users/u1', '/orgs/o1/users/u2', '/items/1', '/items/1:activate', '/things:batch', '/thingsZZZ', '/range/1-2-3']
        .map(url => ({ url })),
    );
    expect(fastify.map(a => a.status)).toEqual([200, 200, 200, 200, 200, 404, 200]);
    expect(fastify.filter(a => a.status === 200).map(a => a.body)).toEqual([
      { name: 'user', 'user-id': 'u1' },
      { name: 'member', 'org.id': 'o1', id: 'u2' },
      { name: 'item', id: '1' },
      { name: 'activate', id: '1' },
      { name: 'batch' },
      { name: 'range', from: '1-2', to: '3' },
    ]);
    expect(lambda.map(a => a.status)).toEqual(fastify.map(a => a.status));
    expect(lambda.filter(a => a.status === 200)).toEqual(fastify.filter(a => a.status === 200));
  });

  it('serves the operation whose path says more, in whatever order they are declared', async () => {
    const get = (method: string) => `    get: { ${op('Path', method)}, parameters: [{ name: id, in: path, required: true, schema: { type: string } }], ${OK} }`;
    generated(spec([
      `  /i/{id}:\n${get('alone')}`, `  /i/{id}:run:\n${get('after')}`, `  /i/a{id}:\n${get('before')}`,
      `  /i/all:\n    get: { ${op('Path', 'literal')}, ${OK} }`,
    ].join('\n')));
    const names = ['alone', 'after', 'before', 'literal'];
    const { fastify, lambda } = await answers(
      { path: Object.fromEntries(names.map(name => [name, async () => ({ name })])) },
      ['/i/x', '/i/x:run', '/i/ax:run', '/i/all'].map(url => ({ url })),
    );
    expect(fastify.map(a => (a.body as { name: string }).name)).toEqual(names);
    expect(lambda).toEqual(fastify);
  });

  it('generates the operations of a path item held in components.pathItems', () => {
    generated(spec(
      "  /refd: { $ref: '#/components/pathItems/Refd' }",
      `components:\n  pathItems:\n    Refd:\n      get: { ${op('Ref', 'readRef')}, ${OK} }`,
      '3.1.0',
    ));
    expect(read('server/routes.generated.ts')).toContain("fastify.get('/refd'");
    expect(read('contract/m/services/RefServiceApi.ts')).toContain('readRef(');
  });

  it('reads what is declared beside a path item reference, and refuses what both declare', () => {
    const item = `components:\n  pathItems:\n    Refd:\n      get: { ${op('Ref', 'readRef')}, ${OK} }`;
    const beside = (operation: string) =>
      spec(`  /refd:\n    $ref: '#/components/pathItems/Refd'\n    ${operation}: { ${op('Ref', 'beside')}, ${OK} }`, item, '3.1.0');
    generated(beside('post'));
    expect(read('contract/m/services/RefServiceApi.ts')).toMatch(/readRef\([\s\S]*beside\(/);
    // The document holds the operation once, under its path
    expect(read('contract/m/docs/openapi.generated.yaml').match(/operationId: readRef/g)).toHaveLength(1);

    const { status, output } = generate(beside('get'));
    expect(status, output).toBe(1);
    expect(output).toContain('/refd declares get');
  });

  it('leaves an extension beside the paths as the contract writes it', () => {
    generated(
      spec(`  x-note: hello\n  /p:\n    get: { ${op('Pub', 'pub')}, ${OK} }`),
      {
        'micro-contracts.config.yaml': CONFIG.replace('modules:', '    note: { output: note.txt, template: note.hbs }\nmodules:'),
        'note.hbs': '{{lookup spec.paths "x-note"}}',
      },
    );
    expect(read('note.txt')).toBe('hello');
    expect(cli('lint', 'spec.yaml').status).toBe(0);
  });

  // @verifies FR-203
  it('refuses an operation of a method no route is generated for', () => {
    write({
      'spec.yaml': spec(`  /ping:\n    head: { ${op('Ping', 'ping')}, ${DONE} }`),
      'fine.yaml': spec(`  /ping:\n    get: { ${op('Ping', 'ping')}, ${DONE} }`),
    });
    const { status, output } = cli('lint', 'spec.yaml');
    expect(status, output).toBe(1);
    expect(output).toContain('HEAD /ping');
    expect(cli('lint', 'fine.yaml').status).toBe(0);
  });
});

describe('operations', () => {
  // @verifies FR-202
  it('refuses two operations generated under one name, naming both', () => {
    const path = (at: string, schema: string) =>
      `  ${at}:\n    get: { operationId: get${at.length}, x-micro-contracts-service: Doc, x-micro-contracts-method: get, ` +
      `parameters: [{ name: id, in: path, required: true, schema: ${schema} }], ${OK} }`;
    const two = spec([path('/docs/{id}', '{ type: string }'), path('/admin/docs/{id}', "{ type: string, pattern: '^[0-9]+$' }")].join('\n'));

    for (const args of [[], ['--skip-lint']]) {
      const { status, output } = generate(two, {}, ...args);
      expect(status, output).toBe(1);
      expect(output).toContain('GET /docs/{id}');
      expect(output).toContain('GET /admin/docs/{id}');
    }
    expect(cli('lint', 'spec.yaml').status).toBe(1);
  });

  it('init gives each operation of a document a method of its own', () => {
    const get = (parameters: string[]) =>
      `    get: { parameters: [${parameters.map(name => `{ name: ${name}, in: path, required: true, schema: { type: string } }`).join(', ')}], ${OK} }`;
    write({ 'in.yaml': spec([
      `  /users/{id}/posts:\n${get(['id'])}`,
      `  /users/{id}/posts/{postId}:\n${get(['id', 'postId'])}`,
      `  /users/{id}:\n${get(['id'])}`,
    ].join('\n')) });
    const init = cli('init', 'm', '--openapi', 'in.yaml', '-o', 'spec.yaml');
    expect(init.status, init.output).toBe(0);

    const { paths } = yaml.load(read('spec.yaml')) as { paths: Record<string, { get: Record<string, string> }> };
    const methods = Object.values(paths).map(item => item.get['x-micro-contracts-method']);
    expect(new Set(methods).size).toBe(3);
    generated(read('spec.yaml'));
  });

  // @verifies FR-204
  it('refuses a parameter name declared in two places the input is built from', () => {
    const { status, output } = generate(spec(
      `  /same/{id}:\n    get: { ${op('Same', 'same')}, parameters: [` +
      '{ name: id, in: path, required: true, schema: { type: string } }, { name: id, in: query, schema: { type: string } }], ' +
      `${OK} }`,
    ));
    expect(status, output).toBe(1);
    expect(output).toMatch(/'id'.*GET \/same\/\{id\}/s);
  });
});

describe('the fetch client', () => {
  it('複数の値を連結した区間でもドット区間だけを拒否する', async () => {
    const route = (path: string, method: string) =>
      `  /${path}:\n    get: { ${op('File', method)}, parameters: [{ name: a, in: path, required: true, schema: { type: string } }` +
      (path.includes('{b}') ? ', { name: b, in: path, required: true, schema: { type: string } }' : '') + `], ${DONE} }`;
    generated(spec([route('both/{a}{b}', 'both'), route('fixed/.{a}', 'fixed'), route('safe/{a}.json', 'safe')].join('\n')));
    const calls = await requested(async ({ fileApi }) => {
      await expect(fileApi.both({ a: '.', b: '.' })).rejects.toThrow('would change the URL path');
      await expect(fileApi.fixed({ a: '.' })).rejects.toThrow('would change the URL path');
      await fileApi.safe({ a: '.' });
    });
    expect(calls.map(c => c.url)).toEqual(['/safe/..json']);
  });

  // @verifies FR-120
  it('ドット区間を送信前に値と理由を示して拒否する', async () => {
    generated(spec(`  /files/{name}:\n    get: { ${op('File', 'file')}, parameters: [{ name: name, in: path, required: true, schema: { type: string } }], ${DONE} }`));
    const calls = await requested(async ({ fileApi }) => {
      for (const name of ['.', '..']) {
        await expect.soft(fileApi.file({ name })).rejects.toThrow(`"${name}"`);
      }
      await fileApi.file({ name: 'a.b' });
    });
    expect(calls.map(c => c.url)).toEqual(['/files/a.b']);
  });
  it('sends each value where the contract puts it, whatever characters it holds', async () => {
    generated(spec([
      `  /files/{name}:\n    get: { ${op('File', 'file')}, parameters: [` +
      `{ name: name, in: path, required: true, schema: { type: string } }], ${DONE} }`,
      `  /users/{user-id}:\n    get: { ${op('File', 'user')}, parameters: [` +
      '{ name: user-id, in: path, required: true, schema: { type: string } }, ' +
      `{ name: page-size, in: query, schema: { type: integer } }], ${DONE} }`,
    ].join('\n')));
    expect(typecheck()).toBe('');

    const calls = await requested(async ({ fileApi }) => {
      await fileApi.file({ name: 'a/b?c=d#e' });
      await fileApi.file({ name: 'plain' });
      await fileApi.user({ 'user-id': 'u 1', 'page-size': 10 });
      await fileApi.user({ 'user-id': 'u2' });
    });
    expect(calls.map(c => c.url)).toEqual([
      '/files/a%2Fb%3Fc%3Dd%23e', '/files/plain', '/users/u%201?page-size=10', '/users/u2',
    ]);
  });

  it('sends a list in the query as the generated server reads it', async () => {
    generated(spec(
      `  /list:\n    get: { ${op('List', 'list')}, parameters: [` +
      '{ name: ids, in: query, schema: { type: array, items: { type: string } } }, ' +
      '{ name: csv, in: query, explode: false, schema: { type: array, items: { type: string } } }, ' +
      `{ name: q, in: query, schema: { type: string } }], ${OK} }`,
    ));
    const calls = await requested(async ({ listApi }) => {
      await listApi.list({ ids: ['a', 'b,c'], q: 'x' });
      await listApi.list({ ids: [], csv: ['a', 'b'] });
    });
    expect(calls.map(c => c.url)).toEqual(['/list?ids=a&ids=b%2Cc&q=x', '/list?csv=a%2Cb']);

    const { fastify, lambda } = await answers({ list: { list: async (input: object) => input } }, [{ url: calls[0].url }]);
    expect(fastify[0].body).toEqual({ ids: ['a', 'b,c'], q: 'x' });
    expect(lambda[0].body).toEqual(fastify[0].body);
  });
});

describe('request and response bodies', () => {
  const user = `
components:
  schemas:
    User:
      type: object
      required: [id, name, password]
      properties:
        id: { type: string, readOnly: true }
        name: { type: string }
        password: { type: string, writeOnly: true }
    Team:
      type: object
      required: [users]
      properties: { users: { type: array, items: { $ref: '#/components/schemas/User' } } }`;
  const body = (schema: string, extra = 'required: true, ') =>
    `requestBody: { ${extra}content: { application/json: { schema: { $ref: '#/components/schemas/${schema}' } } } }`;
  const response = (schema: string) =>
    `responses: { '200': { description: ok, content: { application/json: { schema: { $ref: '#/components/schemas/${schema}' } } } } }`;
  const users = [
    `  /users:\n    post: { ${op('User', 'create')}, ${body('User')}, ${response('User')} }`,
    `  /teams:\n    post: { ${op('User', 'createTeam')}, ${body('Team')}, ${response('Team')} }`,
  ].join('\n');

  // @verifies FR-113
  it('requires a readOnly property of a response only, and a writeOnly one of a request only', async () => {
    generated(spec(users, user));
    const services = {
      user: {
        create: async ({ data }: { data: object }) => ({ id: '1', ...data }),
        createTeam: async ({ data }: { data: { users: object[] } }) => ({ users: data.users.map(u => ({ id: '1', ...u })) }),
      },
    };
    const given = { name: 'n', password: 'p' };
    const { fastify, lambda } = await answers(services, [
      { method: 'POST', url: '/users', ...json(given) },
      { method: 'POST', url: '/teams', ...json({ users: [given] }) },
      { method: 'POST', url: '/users', ...json({ name: 'n' }) },
    ]);
    expect(fastify.slice(0, 2)).toEqual([
      { status: 200, body: { id: '1', name: 'n' } },
      { status: 200, body: { users: [{ id: '1', name: 'n' }] } },
    ]);
    expect(fastify[2].status).toBe(400);
    expect(lambda.slice(0, 2)).toEqual(fastify.slice(0, 2));
    expect(lambda[2].status).toBe(400);

    expect(typecheck({
      'use.ts': [
        "import type { UserServiceApi } from './contract/m/services/index.js';",
        "import { userApi } from './frontend/api.generated.js';",
        'export class Users implements UserServiceApi {',
        "  async create({ data }: Parameters<UserServiceApi['create']>[0]) { return { id: data.id ?? '1', name: data.name }; }",
        "  async createTeam() { return { users: [{ id: '1', name: 'n' }] }; }",
        '}',
        "export const created = userApi.create({ data: { name: 'n', password: 'p' } });",
      ].join('\n'),
    })).toBe('');
  });

  it('requires what a composition does not mark, and sends a union member without its writeOnly property', async () => {
    generated(spec([
      `  /made:\n    post: { ${op('Made', 'make')}, ${body('Made')}, ${OK} }`,
      `  /either:\n    get: { ${op('Made', 'either')}, ${response('Either')} }`,
    ].join('\n'), `
components:
  schemas:
    Id: { type: string, readOnly: true }
    Base: { type: object, properties: { id: { $ref: '#/components/schemas/Id' }, name: { type: string } } }
    Made: { allOf: [{ $ref: '#/components/schemas/Base' }, { type: object, required: [id, name] }] }
    Secret:
      type: object
      additionalProperties: false
      required: [kind, token]
      properties: { kind: { type: string, enum: [secret] }, token: { type: string, writeOnly: true } }
    Plain: { type: object, additionalProperties: false, required: [kind], properties: { kind: { type: string, enum: [plain] } } }
    Either: { oneOf: [{ $ref: '#/components/schemas/Secret' }, { $ref: '#/components/schemas/Plain' }] }`));
    const { fastify, lambda } = await answers(
      { made: { make: async () => ({}), either: async () => ({ kind: 'secret', token: 't' }) } },
      [
        { method: 'POST', url: '/made', ...json({ name: 'n' }) },
        { method: 'POST', url: '/made', ...json({}) },
        { url: '/either' },
      ],
    );
    expect(fastify.map(a => a.status)).toEqual([200, 400, 200]);
    expect(fastify[2].body).toEqual({ kind: 'secret' });
    expect(lambda.map(a => a.status)).toEqual([200, 400, 200]);
    expect(lambda[2]).toEqual(fastify[2]);
  });

  it('publishes a schema in the forms its operations use, to the modules depending on it', () => {
    generated(
      spec(users.replaceAll('x-micro-contracts-service', 'x-micro-contracts-published: true, x-micro-contracts-service'), user),
      {
        'micro-contracts.config.yaml': `${CONFIG}  other:\n    openapi: other.yaml\n    outputs:\n` +
          ['routes', 'lambda', 'overlay-adapter', 'client'].map(id => `      ${id}: { enabled: false }`).join('\n') + '\n',
        'other.yaml': spec(`  /o:\n    get: { ${op('Other', 'other')}, ${DONE} }`)
          .replace('version: 1.0.0', 'version: 1.0.0, x-micro-contracts-depend-on: [m.User.create]'),
      },
      '--contracts-only',
    );
    for (const name of ['User', 'UserInRequest', 'UserInResponse']) {
      expect(read('contract-published/m/schemas/types.ts')).toContain(`export interface ${name} {`);
      expect(read('contract/other/deps/m.ts')).toContain(`  ${name},`);
    }
    // The document is the contract as written
    expect(read('contract-published/m/docs/openapi.generated.yaml')).not.toContain('UserIn');
  });

  it('reads readOnly and writeOnly as annotations in OpenAPI 3.1', async () => {
    generated(spec(users, user, '3.1.0'));
    const { fastify, lambda } = await answers({ user: { create: async () => ({}), createTeam: async () => ({}) } }, [
      { method: 'POST', url: '/users', ...json({ name: 'n', password: 'p' }) },
    ]);
    expect([fastify[0].status, lambda[0].status]).toEqual([400, 400]);
  });

  // @verifies FR-112
  it('accepts a request without a body the contract does not require', async () => {
    const note = "components: { schemas: { Note: { type: object, required: [text], properties: { text: { type: string } } } } }";
    const form = 'requestBody: { content: { multipart/form-data: { schema: { type: object, required: [caption], properties: { caption: { type: string } } } } } }';
    generated(spec([
      `  /opt:\n    post: { ${op('Note', 'optional')}, ${body('Note', '')}, ${OK} }`,
      `  /req:\n    post: { ${op('Note', 'required')}, ${body('Note')}, ${OK} }`,
      `  /form:\n    post: { ${op('Note', 'form')}, ${form}, ${OK} }`,
    ].join('\n'), note));
    const echo = async (input: { data?: unknown }) => ({ given: input.data !== undefined, data: input.data ?? 'none' });
    const { fastify, lambda } = await answers({ note: { optional: echo, required: echo, form: echo } }, [
      { method: 'POST', url: '/opt' },
      { method: 'POST', url: '/opt', ...json({ text: 't' }) },
      { method: 'POST', url: '/opt', ...json({}) },
      { method: 'POST', url: '/opt', headers: { 'content-type': 'application/json' } },
      { method: 'POST', url: '/opt', ...json(null) },
      { method: 'POST', url: '/opt', headers: { 'content-type': 'text/plain' }, body: 't' },
      { method: 'POST', url: '/req' },
      { method: 'POST', url: '/form' },
      { method: 'POST', url: '/form', headers: { 'content-type': 'multipart/form-data; boundary=b' }, body: '--b\r\ncontent-disposition: form-data; name="caption"\r\n\r\nc\r\n--b--\r\n' },
    ]);
    expect(fastify.map(a => a.status)).toEqual([200, 200, 400, 400, 400, 400, 400, 200, 200]);
    expect(fastify.filter(a => a.status === 200).map(a => a.body)).toEqual([
      { given: false, data: 'none' }, { given: true, data: { text: 't' } },
      { given: false, data: 'none' }, { given: true, data: { caption: 'c' } },
    ]);
    // Without Fastify's text/plain parser, the Lambda handler answers another content type with 415
    expect(lambda.map(a => a.status)).toEqual([200, 200, 400, 400, 400, 415, 400, 200, 200]);
    expect(lambda.filter(a => a.status === 200)).toEqual(fastify.filter(a => a.status === 200));

    const calls = await requested(async ({ noteApi }) => {
      await noteApi.optional({});
      await noteApi.optional({ data: { text: 't' } });
      await noteApi.form({});
    });
    expect(calls.map(c => c.init?.body)).toEqual([undefined, '{"text":"t"}', undefined]);
    expect(calls[0].init?.headers).toBeUndefined();
    expect(typecheck({
      'use.ts': "import { noteApi } from './frontend/api.generated.js';\nexport const sent = [noteApi.optional({}), noteApi.form({})];",
    })).toBe('');
  });
});

describe('the published contract', () => {
  const published = (service: string, method: string, isPublished: boolean, rest: string) =>
    `{ ${op(service, method)}, x-micro-contracts-published: ${isPublished}, ${rest} }`;
  const inline = (schema: string) =>
    `responses: { '200': { description: ok, content: { application/json: { schema: ${schema} } } } }`;

  it.each([
    ['a non-exportable inline property', '{ type: object, properties: { a: { type: string, x-micro-contracts-non-exportable: true } } }', 'PUBLIC_ENDPOINT_NON_EXPORTABLE'],
    ['a private schema under patternProperties', "{ type: object, patternProperties: { '^x': { type: string, x-private: true } } }", 'PUBLIC_ENDPOINT_PRIVATE_RESPONSE'],
    ['a private schema under prefixItems', '{ type: array, prefixItems: [{ type: string, x-private: true }] }', 'PUBLIC_ENDPOINT_PRIVATE_RESPONSE'],
    ['a reference marked private', "{ type: object, properties: { a: { $ref: '#/components/schemas/A', x-private: true } } }", 'PUBLIC_ENDPOINT_PRIVATE_RESPONSE'],
  ])('refuses %s', (_name, schema, code) => {
    write({ 'spec.yaml': spec(
      `  /p:\n    get: ${published('Pub', 'pub', true, inline(schema))}`,
      'components: { schemas: { A: { type: string } } }', '3.1.0',
    ) });
    const { status, output } = cli('lint', 'spec.yaml');
    expect(status, output).toBe(1);
    expect(output).toContain(code);
  });

  it('accepts a property that is only named like a marker', () => {
    write({ 'spec.yaml': spec(`  /p:\n    get: ${published('Pub', 'pub', true, inline('{ type: object, properties: { x-private: { type: string } } }'))}`) });
    const { status, output } = cli('lint', 'spec.yaml');
    expect(status, output).toBe(0);
  });

  // @verifies FR-303
  it('is removed once no operation of the module is published, leaving what a person wrote', () => {
    const at = (isPublished: boolean) => spec(`  /p:\n    get: ${published('Pub', 'pub', isPublished, inline('{ type: object }'))}`);
    generated(at(true));
    write({ 'contract-published/m/README.md': 'by hand' });
    generated(at(false));
    const left = (fs.readdirSync(path.join(dir, 'contract-published'), { recursive: true, withFileTypes: true }))
      .filter(entry => entry.isFile()).map(entry => entry.name);
    expect(left).toEqual(['README.md']);
  });

  it('keeps the contract of a module that publishes nothing into the directory it gives both packages', () => {
    const files = { 'micro-contracts.config.yaml': CONFIG.replace('contract-published/{module}', 'contract/{module}') };
    const internal = spec(`  /p:\n    get: ${published('Pub', 'pub', false, inline('{ type: object }'))}`);
    generated(internal, files);
    generated(internal, files);
    expect(read('contract/m/services/PubServiceApi.ts')).toContain('pub(');
    expect(read('contract/m/docs/openapi.generated.yaml')).toContain('/p');
  });

  it('refuses what a callback of a published operation reaches', () => {
    const callbacks = "callbacks: { done: { '{$request.query.url}': { post: { requestBody: { content: { application/json: { schema: { $ref: '#/components/schemas/A' } } } }, responses: { '204': { description: ok } } } } } }";
    write({ 'spec.yaml': spec(
      `  /p:\n    get: ${published('Pub', 'pub', true, `${callbacks}, ${inline('{ type: object }')}`)}`,
      'components: { schemas: { A: { type: object, properties: { b: { type: string, x-private: true } } } } }',
    ) });
    const { status, output } = cli('lint', 'spec.yaml');
    expect(status, output).toBe(1);
    expect(output).toContain('schema "A" with x-private properties');
  });

  it('holds the webhooks that are published, checked as its operations are', () => {
    const body = (schema: string) => `requestBody: { content: { application/json: { schema: { $ref: '#/components/schemas/${schema}' } } } }, ${DONE}`;
    const withWebhooks = (webhooks: string) => spec(
      `  /p:\n    get: ${published('Pub', 'pub', true, inline('{ type: object }'))}`,
      `webhooks:\n${webhooks}\ncomponents:\n  schemas:\n    Told: { type: object, properties: { a: { type: string } } }\n` +
      '    Internal: { type: object, properties: { b: { type: string, x-private: true } } }',
      '3.1.0',
    );
    const told = `  told:\n    post: { x-micro-contracts-published: true, ${body('Told')} }`;
    generated(withWebhooks(`${told}\n  internal:\n    post: { ${body('Internal')} }`));
    const document = yaml.load(read('contract-published/m/docs/openapi.generated.yaml')) as { webhooks: object; components: { schemas: object } };
    expect(Object.keys(document.webhooks)).toEqual(['told']);
    expect(Object.keys(document.components.schemas)).toEqual(['Told']);

    const { status, output } = generate(withWebhooks(told.replace("schemas/Told'", "schemas/Internal'")));
    expect(status, output).toBe(1);
    expect(output).toContain('POST webhook told');
  });

  it('holds the security schemes its operations name', () => {
    generated(spec(
      `  /p:\n    get: ${published('Pub', 'pub', true, `security: [{ key: [] }], ${inline('{ type: object }')}`)}\n` +
      `  /q:\n    get: ${published('Pub', 'inherits', true, inline('{ type: object }'))}\n` +
      `  /r:\n    get: ${published('Pub', 'internal', false, `security: [{ staff: [] }], ${inline('{ type: object }')}`)}`,
      'security: [{ session: [] }]\ncomponents:\n  securitySchemes:\n' +
      '    key: { type: apiKey, in: header, name: X-Key }\n' +
      '    session: { type: apiKey, in: cookie, name: s }\n' +
      '    staff: { type: apiKey, in: header, name: X-Staff }',
    ));
    const document = yaml.load(read('contract-published/m/docs/openapi.generated.yaml')) as { components: { securitySchemes: object } };
    expect(Object.keys(document.components.securitySchemes)).toEqual(['key', 'session']);
  });
});

describe('screens', () => {
  // @verifies FR-605
  it('require authentication as OpenAPI reads security: inherited, overridden, or optional', () => {
    const screen = (id: string, security: string) =>
      `  /${id}:\n    get: { operationId: ${id}, x-screen-const: ${id}, x-screen-id: ${id}, x-screen-name: ${id}, ${security}${OK} }`;
    write({
      'spec.yaml': spec([
        screen('inherited', ''), screen('open', 'security: [], '),
        screen('optional', 'security: [{ session: [] }, {}], '), screen('own', 'security: [{ session: [] }], '),
      ].join('\n'), 'security: [{ session: [] }]'),
      'auth.hbs': '{{#each screens}}{{screenId}}={{requiresAuth}} {{/each}}',
      'micro-contracts.config.yaml':
        'modules: { m: { openapi: spec.yaml, screen: true, outputs: { auth: { output: auth.txt, template: auth.hbs } } } }',
    });
    const { status, output } = cli('generate', '--no-manifest');
    expect(status, output).toBe(0);
    expect(read('auth.txt').trim()).toBe('inherited=true open=false optional=false own=true');
  });
});

describe('module names', () => {
  it.each([
    ['generate', '--no-manifest', '-m', 'm,nosuch'],
    ['deps', '--validate', '-m', 'nosuch'],
    ['audit-openapi', '--show-prompt', '-m', 'nosuch'],
    ['review-published', '--show-prompt', '-m', 'nosuch'],
    ['propose-overlays', '--show-prompt', '-m', 'nosuch'],
  ])('%s refuses a module the config does not define', (...args) => {
    generated(spec(`  /p:\n    get: { ${op('Pub', 'pub')}, ${OK} }`));
    const { status, output } = cli(...args);
    expect(status, output).not.toBe(0);
    expect(output).toContain("'nosuch'");
  });

  it('audit-openapi fails when the spec of a module is missing', () => {
    write({ 'micro-contracts.config.yaml': 'modules: { m: { openapi: missing.yaml } }' });
    const { status, output } = cli('audit-openapi', '--show-prompt');
    expect(status, output).not.toBe(0);
    expect(output).toContain('missing.yaml');
  });
});

describe('values of the contract in generated code', () => {
  // @verifies FR-802
  it('stay values: text in comments and strings never ends them', () => {
    const { status, output } = generate(`
openapi: 3.0.3
info: { title: 'All of src/**/*.ts', version: 1.0.0 }
servers: [{ url: "/it's" }]
paths:
  /it's/{id}:
    get:
      operationId: it's
      x-micro-contracts-service: Quote
      x-micro-contracts-method: quote
      summary: a "b" <c>
      parameters:
        - { name: id, in: path, required: true, schema: { type: string } }
        - { name: "o'clock", in: query, schema: { type: string, enum: ["a\\nb", "c'd", 'e\\f', '"g"'] } }
      ${DONE}
`);
    expect(status, output).toBe(0);
    expect(typecheck()).toBe('');
  });

  it('are written as they are in a template of the user, escaped for the output it renders', () => {
    const outputs = (file: string) => `{ output: '${file}', template: t.hbs }`;
    write({
      'spec.yaml': spec(`  /users:\n    get: { ${op('User', 'list')}, summary: 'a "b" <c>', ${OK} }`),
      't.hbs': '{{#each routes}}\n// {{summary}} {{literal summary}}\n{{/each}}\n',
      'micro-contracts.config.yaml':
        `modules: { m: { openapi: spec.yaml, outputs: { code: ${outputs('probe.ts')}, page: ${outputs('probe.html')} } } }`,
    });
    const { status, output } = cli('generate', '--no-manifest');
    expect(status, output).toBe(0);
    expect(read('probe.ts').trim()).toBe(`// a "b" <c> 'a "b" <c>'`);
    expect(read('probe.html')).toContain('a &quot;b&quot; &lt;c&gt;');
  });

  it('are the strings the contract writes, a date included', async () => {
    generated(`
openapi: 3.0.3
info: { title: Dates, version: 2024-01-01 }
paths:
  /days:
    get:
      ${op('Day', 'days').replace(/, /g, '\n      ')}
      parameters:
        - { name: day, in: query, schema: { type: string, enum: [2024-01-01, 2024-01-02], default: 2024-01-02 } }
      ${OK}
components:
  schemas:
    Day: { type: string, example: 2024-01-01 }
`);
    expect(read('contract/m/schemas/types.ts')).toContain("('2024-01-01' | '2024-01-02')");
    const { fastify, lambda } = await answers({ day: { days: async (input: object) => input } }, [
      { url: '/days?day=2024-01-01' }, { url: '/days' }, { url: '/days?day=2024-01-03' },
    ]);
    expect(fastify.map(a => a.status)).toEqual([200, 200, 400]);
    expect(fastify.slice(0, 2).map(a => a.body)).toEqual([{ day: '2024-01-01' }, { day: '2024-01-02' }]);
    expect(lambda.map(a => a.status)).toEqual([200, 200, 400]);
    expect(lambda.slice(0, 2)).toEqual(fastify.slice(0, 2));

    // The generated document is read back as the same strings by a YAML 1.1 reader
    const document = yaml.load(read('contract/m/docs/openapi.generated.yaml')) as { info: { version: unknown }; components: { schemas: { Day: { example: unknown } } } };
    expect([document.info.version, document.components.schemas.Day.example]).toEqual(['2024-01-01', '2024-01-01']);

    write({ 'in.yaml': spec("  /days:\n    get: { responses: { '204': { description: 2024-01-01 } } }") });
    expect(cli('init', 'days', '--openapi', 'in.yaml', '-o', 'out.yaml').status).toBe(0);
    expect(read('out.yaml')).toContain("description: '2024-01-01'");
  });
});

describe('guardrails', () => {
  const git = (...args: string[]) => execFileSync('git', args, { cwd: dir, encoding: 'utf-8', stdio: 'pipe' });
  const GUARDRAILS = [
    "allowed: ['docs/**']", "protected: ['.github/**']", "generated: ['packages/**']",
  ].join('\n');

  beforeEach(() => {
    git('init', '-q', '.');
    git('config', 'user.email', 'test@example.com');
    git('config', 'user.name', 'test');
    write({
      '.gitignore': 'node_modules\n',
      'micro-contracts.guardrails.yaml': GUARDRAILS,
      '.github/workflows/ci.yml': Array.from({ length: 20 }, (_, i) => `line ${i}`).join('\n'),
      'packages/a.ts': 'export {};\n',
    });
    git('add', '-A');
    git('commit', '-q', '-m', 'init');
  });

  it('a protected file moved to an allowed place is a change of the protected file', () => {
    fs.mkdirSync(path.join(dir, 'docs'));
    git('mv', '.github/workflows/ci.yml', 'docs/ci.md');
    const { status, output } = cli('check', '--only', 'allowlist');
    expect(status, output).toBe(1);
    expect(output).toContain('.github/workflows/ci.yml');
  });

  it('files are matched by their names, whatever characters those hold', () => {
    write({ 'docs/手順.md': 'x' });
    const allowed = cli('check', '--only', 'allowlist');
    expect(allowed.status, allowed.output).toBe(0);

    write({ 'packages/生成.ts': 'x' });
    const drift = cli('check', '--only', 'drift', '--generated-dir', 'packages');
    expect(drift.status, drift.output).toBe(1);
    expect(drift.output).toContain('packages/生成.ts');
  });
});
