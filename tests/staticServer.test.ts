import { readFileSync } from 'node:fs';
import { applyOverlays } from '../src/generator/overlayProcessor.js';
import { documentSource } from '../src/generator/specLoader.js';
import { renderPreset } from '../src/generator/preset.js';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadOpenAPISpec, processOverlays } from '../src/index.js';
import { resolveModuleConfig, type OutputConfig } from '../src/types.js';
import { projectApi } from '../src/composition/api.js';
import { int64Bounded } from '../src/generator/handlerTypes.js';
import { planStaticServer } from '../src/generator/staticServer.js';
import { planRoutes } from '../src/generated/routing/index.js';

const root = join(import.meta.dirname, 'fixtures/static-server');
const doc = loadOpenAPISpec(join(root, 'api.yaml'));
const applied = processOverlays(doc, { files: ['overlay.yaml'] }, root);
const context = projectApi(applied.spec, 'example', applied.extensionInfo);
const targets = JSON.parse(readFileSync(join(root, 'outputs.json'), 'utf8')) as Record<'http' | 'integer', OutputConfig>;
const plan = planStaticServer(context, Number(targets.http.config?.bodyLimit));

function withActions(actions: object[]) {
  const source = documentSource();
  const overlay = source.readOverlay(join(root, 'overlay.yaml'), 'overlay.yaml') as { actions: object[] };
  overlay.actions = actions;
  const result = applyOverlays(doc, { files: ['overlay.yaml'] }, root, source);
  return projectApi(result.spec, 'example', result.extensionInfo);
}

describe('型付き整数の範囲', () => {
  const integer = context.routes.flatMap(route => route.parameters).find(p => p.name === 'limit')!;
  const bounds = { minimum: -100, maximum: 100 };
  it('型を共有しても宣言ごとに両端の保証を判定する', () => {
    expect(int64Bounded({ ...integer, schema: bounds }, {})).toBe(true);
    expect(int64Bounded({ ...integer, schema: { $ref: '#/components/schemas/Limit' } }, { Limit: bounds })).toBe(true);
    expect(int64Bounded({ ...integer, kind: 'number', schema: bounds }, {})).toBe(false);
  });
  it('片端だけの制約と丸めで境界を区別できない制約では検査を省略しない', () => {
    for (const schema of [{ minimum: 1 }, { maximum: 1 }, { minimum: 0, maximum: 2 ** 63 },
      { minimum: -(2 ** 63), maximum: 0 }, { minimum: -1e30, maximum: 1e30 }]) {
      expect(int64Bounded({ ...integer, schema }, {})).toBe(false);
    }
  });
});

describe('静的サーバーの生成', () => {
  it('Rust の本文上限と整数境界を別の生成先で試す', () => {
    const preset = 'rust' as const;
    const { outputs } = resolveModuleConfig('example', { openapi: 'api.yaml' }, {
      outputs: { http: { ...targets.http, preset }, integer: { ...targets.integer, preset } },
    });
    expect(new Set(outputs.map(o => o.output)).size).toBe(6);
    for (const output of outputs) {
      const integer = output.id.startsWith('integer.');
      expect(output.config.bodyLimit).toBe(integer ? 32 : 16);
      expect(output.output.startsWith(integer ? 'gen-integer/' : 'gen/')).toBe(true);
    }
  });

  it('設定を3出力へ継承し、明示したテンプレートを維持する', () => {
    const { outputs } = resolveModuleConfig('example', { openapi: 'api.yaml' }, { outputs: {
      backend: { preset: 'rust', server: 'static', output: 'generated' },
      'backend.routes': { template: 'custom.hbs' },
    } });
    expect(outputs).toHaveLength(3);
    for (const output of outputs) expect(output).toMatchObject({ server: 'static', config: { bodyLimit: 1048576, handler: 'typed' } });
    expect(outputs[0].template).toBe('custom.hbs');
  });

  it("Rust の静的接続は hyper を継承し、未対応の接続を拒否する", () => {
    const resolve = (config = {}, child = {}) => resolveModuleConfig("example", { openapi: "api.yaml" }, { outputs: {
      backend: { preset: "rust", server: "static", output: "gen", config },
      "backend.routes": { output: "custom", config: child },
    } }).outputs.map(o => o.config.base);
    expect(resolve()).toEqual(Array(3).fill("hyper"));
    expect(() => resolve({ base: "unknown" })).toThrow(/config.base/);
    expect(() => resolve({}, { base: "unknown" })).toThrow(/config.base/);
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
      expect(() => resolve({ ...normal, preset, server: 'static' })).toThrow(/server/);
    }
    await expect(renderPreset(resolve(normal).outputs[0], context, root, () => {})).rejects.toThrow(/server: static/);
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
