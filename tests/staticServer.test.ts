import { readFileSync } from 'node:fs';
import { applyOverlays } from '../src/generator/overlayProcessor.js';
import { documentSource } from '../src/generator/specLoader.js';
import { renderPreset } from '../src/generator/preset.js';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadOpenAPISpec, processOverlays } from '../src/index.js';
import { resolveModuleConfig, type OutputConfig } from '../src/types.js';
import { projectApi } from '../src/composition/api.js';
import { planStaticServer } from '../src/generator/staticServer.js';
import { planRoutes } from '../src/generated/routing/index.js';

const root = join(import.meta.dirname, 'fixtures/static-server');
const doc = loadOpenAPISpec(join(root, 'api.yaml'));
const applied = processOverlays(doc, { files: ['overlay.yaml'] }, root);
const context = projectApi(applied.spec, 'example', applied.extensionInfo);
const plan = planStaticServer(context, 16);

function withActions(actions: object[]) {
  const source = documentSource();
  const overlay = source.readOverlay(join(root, 'overlay.yaml'), 'overlay.yaml') as { actions: object[] };
  overlay.actions = actions;
  const result = applyOverlays(doc, { files: ['overlay.yaml'] }, root, source);
  return projectApi(result.spec, 'example', result.extensionInfo);
}

describe('静的サーバーの生成', () => {
  it('設定を3出力へ継承し、明示したテンプレートを維持する', () => {
    const { outputs } = resolveModuleConfig('example', {
      openapi: 'api.yaml', outputs: { 'backend.routes': { template: 'custom.hbs' } },
    }, { outputs: {
      backend: { preset: 'rust', server: 'static', output: 'generated' },
    } });
    expect(outputs).toHaveLength(3);
    for (const output of outputs) expect(output).toMatchObject({ server: 'static', config: { bodyLimit: 1048576, handler: 'typed' } });
    expect(outputs[0].template).toBe('custom.hbs');
  });

  it('子の静的指定は親の Rust preset を継承する', () => {
    const { outputs } = resolveModuleConfig('m', { openapi: 'api.yaml', outputs: {
      backend: { preset: 'rust', output: 'gen' }, 'backend.routes': { server: 'static' },
    } });
    expect(outputs[0]).toMatchObject({ preset: 'rust', server: 'static' });
  });

  it('型付きと移行用の設定を区別し、未指定時は既存の設定を保つ', () => {
    const resolve = (config: Record<string, unknown>) => resolveModuleConfig('m', { openapi: 'api.yaml' }, {
      outputs: { backend: { preset: 'python', output: 'gen', config } },
    }).outputs;
    expect(resolve({})[0].config).not.toHaveProperty('handler');
    for (const handler of ['typed', 'adapter']) {
      expect(resolve({ handler }).map(o => o.config.handler)).toEqual([handler, handler, handler]);
    }
    expect(() => resolve({ handler: 'unknown' })).toThrow(/config.handler/);
  });

  it.each([0, -1, 1.5, '1', null, false])('上限 %j を拒否する', bodyLimit => {
    expect(() => resolveModuleConfig('m', { openapi: 'api.yaml' }, { outputs: {
      backend: { preset: 'rust', server: 'static', output: 'out', config: { bodyLimit } },
    } })).toThrow(/bodyLimit/);
  });

  const invalid: { id: string; actions: object[]; error: string }[] =
    JSON.parse(readFileSync(join(root, 'invalid.json'), 'utf8'));
  it.each(invalid)('フックの不正な宣言を拒否する $id', ({ actions, error }) => {
    expect(() => planStaticServer(withActions(actions), 16)).toThrow(error);
  });

  it('同じキーで一致する値と補完する値をまとめる', () => {
    const action = { target: '$.paths[*][*]', 'x-micro-contracts-overlay-name': 'common' };
    const after = { ...action, 'x-micro-contracts-overlay-after': true };
    const merged = withActions([after, after, { ...action, 'x-micro-contracts-overlay-provides': { type: 'integer' } }]);
    expect(merged.overlays).toEqual([{ key: 'common', name: 'common', parameters: [], after: true, provides: { type: 'integer' } }]);
  });

  it('異なる操作では同名の提供元を別々に使える', () => {
    const overlays = ['x-a', 'x-b'].map(key => ({ ...context.overlays[0], key: key + ':session' }));
    const routes = overlays.map((o, i) => ({ ...context.routes[i], overlays: [o.key] }));
    const result = planStaticServer({ ...context, routes, overlays }, 16);
    for (const op of result.operations) expect(op.hooks[0].key).toBe(op.route.overlays[0]);
  });

  it('通常の出力で静的サーバー専用の設定と拡張を拒否する', async () => {
    const normal = { preset: 'go' as const, output: 'gen' };
    const resolve = (backend: OutputConfig) => resolveModuleConfig('m', { openapi: 'api.yaml' }, { outputs: { backend } });
    expect(() => resolve({ ...normal, config: { bodyLimit: 1 } })).toThrow(/bodyLimit/);
    for (const preset of ['go', 'ts', 'php', 'python'] as const) {
      // @ts-expect-error 設定ファイルから渡る未検査の組み合わせも拒否する。
      expect(() => resolve({ ...normal, preset, server: 'static' })).toThrow(/server/);
      expect(() => resolveModuleConfig('m', { openapi: 'api.yaml', outputs: {
        backend: { ...normal, preset }, 'backend.routes': { server: 'static' },
      } })).toThrow(/backend.routes.server/);
    }
    await expect(renderPreset(resolve(normal).outputs[0], context, root, () => {})).rejects.toThrow(/server: static/);
  });

  it('Rust の静的出力は宣言した型ごとに直接読み、未使用の変換を含めない', async () => {
    const properties = { a: { type: 'string' }, b: { type: 'boolean' }, n: { type: 'number' },
      i: { type: 'integer' }, j: { type: 'integer' } };
    const schema = { type: 'object', required: Object.keys(properties), properties };
    const route = { ...context.routes.find(r => r.operationId === 'submit')!, parameters: [], overlays: [],
      body: { required: true, content: [{ mediaType: 'application/json', schema }] } };
    const api = { ...context, routes: [route], overlays: [] };
    const { outputs } = resolveModuleConfig('example', { openapi: 'api.yaml', outputs: {
      backend: { preset: 'rust', server: 'static', output: 'gen' },
    } });
    const files = new Map<string, string>();
    const plans = new Map();
    for (const output of outputs) {
      await renderPreset(output, api, root, (file, code) => files.set(file, code), plans);
    }
    const routes = files.get('gen/routes.rs')!;
    for (const kind of ['String', 'Boolean', 'Number', 'Integer']) {
      expect(routes.split('struct Read' + kind + ';')).toHaveLength(2);
      expect(routes).toContain('map.next_value_seed(Read' + kind + ')');
    }
    expect(routes).not.toMatch(/fn (text_)?integer\(|use serde_json::Value/);
    expect(files.get('gen/input/mod.rs')).not.toMatch(/fn coerce|mod text/);
    expect(files.get('gen/http.rs')).not.toMatch(/fn (capture|cookies|header_text)\(/);
    expect(files.get('gen/overlay.rs')).toContain('Request, Response, Error');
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
