import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadOpenAPISpec, processOverlays } from '../src/index.js';
import { resolveModuleConfig } from '../src/types.js';
import { projectApi } from '../src/composition/api.js';
import { planStaticServer } from '../src/generator/staticServer.js';
import { planRoutes } from '../src/generated/routing/index.js';

const root = join(import.meta.dirname, 'fixtures/static-server');
const doc = loadOpenAPISpec(join(root, 'api.yaml'));
const applied = processOverlays(doc, { files: ['overlay.yaml'] }, root);
const context = projectApi(applied.spec, 'example', applied.extensionInfo, true);
const plan = planStaticServer(context, 16);

describe('静的サーバーの生成', () => {
  it('設定を3出力へ継承し、明示したテンプレートを維持する', () => {
    const { outputs } = resolveModuleConfig('example', { openapi: 'api.yaml' }, { outputs: {
      backend: { preset: 'go', server: 'static', output: 'generated' },
      'backend.routes': { template: 'custom.hbs' },
    } });
    expect(outputs).toHaveLength(3);
    for (const output of outputs) expect(output).toMatchObject({ server: 'static', config: { bodyLimit: 1048576 } });
    expect(outputs[0].template).toBe('custom.hbs');
  });

  it.each([0, -1, 1.5, '1', null, false])('上限 %j を拒否する', bodyLimit => {
    expect(() => resolveModuleConfig('m', { openapi: 'api.yaml' }, { outputs: {
      backend: { preset: 'ts', server: 'static', output: 'out', config: { bodyLimit } },
    } })).toThrow(/bodyLimit/);
  });

  it('同名の query と cookie を別々に保持し、平坦な入力の診断を残す', () => {
    const params = context.routes.find(r => r.path === '/input')!.parameters;
    expect(params.filter(p => p.name === 'tag').map(p => p.in)).toEqual(['query', 'cookie']);
    expect(() => projectApi(applied.spec, 'flat', applied.extensionInfo)).toThrow(/both in query and in cookie/);
  });

  it('操作で先行する提供元を参照する', () => {
    expect(plan.operations.find(o => o.route.operationId === 'submit')?.hooks).toMatchObject([
      { key: 'x-middleware:session', after: true, uses: [], provides: { type: 'string' } },
      { key: 'x-middleware:tenant', after: true, uses: ['x-middleware:session'] },
    ]);
  });

  it('同じ区間の複数引数とストリームを拒否する', () => {
    const route = context.routes[0];
    expect(() => planStaticServer({ ...context, routes: [{ ...route, path: '/{a}-{b}' }] }, 16)).toThrow(/multiple/);
    expect(() => planStaticServer({ ...context, routes: [{ ...route, responses: [
      { status: '200', content: [{ mediaType: 'text/event-stream', streamEvent: {} }] },
    ] }] }, 16)).toThrow(/streamEvent/);
  });

  it('乱数で生成した経路木の最初の一致と全候補の最小優先順位が一致する', () => {
    let seed = 20261223;
    function pick<T>(values: T[]) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return values[seed % values.length];
    }
    const segment = () => pick(['a', 'b', 'ax', 'axz', 'a{x}', '{x}z', 'a{x}z', '{x}', 'ax{x}', '']);
    const paths = new Set(Array.from({ length: 150 }, () => '/' + [segment(), segment(), segment()].join('/')));
    const routes = [...paths].map(path => ({ ...context.routes[0], path, overlays: [] }));
    const { methods, nodes } = planStaticServer({ ...context, routes }, 16);
    const all = planRoutes(routes).map(({ route }) => new RegExp('^' + route.path.replaceAll('{x}', '[^/]+') + '$'));
    function match(id: number, parts: string[]): number | undefined {
      const node = nodes[id];
      if (node.depth === parts.length) return node.operation;
      const text = parts[node.depth];
      const fixed = node.fixed.find(f => f.text === text);
      if (fixed) {
        const found = match(fixed.next, parts);
        if (found !== undefined) return found;
      }
      for (const { prefix, suffix, next } of node.params) {
        if (text.length <= prefix.length + suffix.length || !text.startsWith(prefix) || !text.endsWith(suffix)) continue;
        const found = match(next, parts);
        if (found !== undefined) return found;
      }
    }
    for (const path of paths) {
      const url = path.replaceAll('{x}', () => pick(['a', 'ax', 'xz', 'z', '']));
      expect(match(methods[0].root, url.slice(1).split('/')) ?? -1).toBe(all.findIndex(re => re.test(url)));
    }
  });
});
