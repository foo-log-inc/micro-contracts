import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { lintSpec, loadOpenAPISpec, processOverlays } from '../../src/index.js';
import { projectApi } from '../../src/composition/api.js';

const fixtures = join(import.meta.dirname, '../fixtures/context');

it('Path Item の直接記述・内部参照・外部参照で handler と診断が変わらず、webhooks は対象外になる', () => {
  const dir = mkdtempSync(join(tmpdir(), 'path-item-'));
  try {
    const base = loadOpenAPISpec(join(fixtures, 'api.yaml'));
    const path = '/users/me/{tab}';
    const item = base.paths[path];
    const components = { pathItems: { Tab: item } };
    const file = join(dir, 'api.json');
    writeFileSync(join(dir, 'external.json'), JSON.stringify({ components }));
    for (const source of ['direct', 'local', 'external']) {
      const ref = source === 'direct' ? item : {
        $ref: (source === 'local' ? '' : 'external.json') + '#/components/pathItems/Tab',
      };
      writeFileSync(file, JSON.stringify({
        ...base, paths: { ...base.paths, [path]: ref }, webhooks: { notify: ref },
        components: { ...base.components, ...(source === 'local' && components) },
      }));
      const input = loadOpenAPISpec(file);
      expect(lintSpec(input)).toEqual({ valid: true, errors: [], warnings: [] });
      const result = processOverlays(input, { files: ['handlers.yaml'] }, fixtures);
      expect(result.spec.webhooks?.notify).toEqual(item);
      expect(result.log.map(row => [row.path, row.method])).toEqual([
        [path, 'get'], ['/items/{id}:activate', 'post'], ['/admin/{page}', 'get'], ['/items/{id}:activate', 'post'],
      ]);
      const routes = projectApi(result.spec, 'user', result.extensionInfo).routes;
      expect(routes.find(route => route.path === path)?.overlays).toEqual(['x-middleware:session']);
      expect(routes.find(route => route.operationId === 'posts')?.overlays).toEqual([]);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('画面モードは service と method の診断だけを省き、公開の診断と警告の重大度を保つ', () => {
  const doc = loadOpenAPISpec(join(fixtures, 'screen.yaml'));
  const get = doc.paths['/detail/{id}'].get!;
  get['x-events'] = [];
  get['x-micro-contracts-published'] = true;
  get['x-micro-contracts-non-exportable'] = true;
  const api = lintSpec(doc);
  const view = lintSpec(doc, { screen: true });
  expect(view.errors.map(e => e.code)).toEqual(['SCREEN_CONFLICTING_EVENT_DEFS', 'PUBLIC_ENDPOINT_NON_EXPORTABLE']);
  expect(view.warnings.map(e => e.code)).toEqual(['SCREEN_DEPRECATED_X_EVENTS']);
  expect(api.errors.filter(e => !['MISSING_X_METHOD', 'MISSING_X_SERVICE'].includes(e.code))).toEqual(view.errors);
  expect(api.warnings).toEqual(view.warnings);
  delete get['x-event'];
  delete get['x-micro-contracts-non-exportable'];
  expect(lintSpec(doc, { screen: true }).valid).toBe(true);
  expect(lintSpec(doc, { screen: true, strict: true }).valid).toBe(false);
});

it('公開 webhook だけの OpenAPI 3.1 では route と overlay を生成しない', () => {
  const dir = mkdtempSync(join(tmpdir(), 'webhook-'));
  try {
    const file = join(dir, 'hook.json');
    const hook = { 'x-micro-contracts-published': true, 'x-middleware': ['auth'],
      responses: { '204': { description: 'No content' } } };
    writeFileSync(file, JSON.stringify({ openapi: '3.1.0', info: { title: 'hook', version: '1' },
      webhooks: { notify: { post: hook } } }));
    const input = loadOpenAPISpec(file);
    const result = processOverlays(input, { files: ['handlers.yaml'] }, fixtures);
    expect(result.spec.webhooks?.notify.post).toEqual(hook);
    expect(result.log).toEqual([]);
    expect(projectApi(result.spec, 'hooks', result.extensionInfo)).toMatchObject({
      routes: [], overlays: [], services: [],
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
