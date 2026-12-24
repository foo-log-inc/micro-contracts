import { readFileSync } from 'node:fs';
import { applyOverlays } from '../src/generator/overlayProcessor.js';
import { documentSource } from '../src/generator/specLoader.js';
import { renderPreset } from '../src/generator/preset.js';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { loadOpenAPISpec, processOverlays } from '../src/index.js';
import { resolveModuleConfig, type OutputConfig } from '../src/types.js';
import { projectApi } from '../src/composition/api.js';
import { planStaticServer } from '../src/generator/staticServer.js';
import { planRoutes } from '../src/generated/routing/index.js';
import { planInputValidation } from '../src/generator/preset.js';
import { paramIndex } from '../src/generator/presetHelpers.js';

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
    for (const output of outputs) expect(output).toMatchObject({ server: 'static', config: { bodyLimit: 1048576 } });
    expect(outputs[0].template).toBe('custom.hbs');
  });

  it('子の静的指定は親の Rust preset を継承する', () => {
    const { outputs } = resolveModuleConfig('m', { openapi: 'api.yaml', outputs: {
      backend: { preset: 'rust', output: 'gen' }, 'backend.routes': { server: 'static' },
    } });
    expect(outputs[0]).toMatchObject({ preset: 'rust', server: 'static' });
  });

  // @verifies FR-707
  it.each([
    ['headerTimeoutSeconds', 0], ['headerTimeoutSeconds', 1.5],
    ['headerLimit', 8191], ['headerLimit', '65536'],
  ] as const)('静的サーバーの %s に %j を指定すると拒否する', (key, value) => {
    expect(() => resolveModuleConfig('m', { openapi: 'api.yaml', outputs: {
      backend: { preset: 'rust', server: 'static', output: 'out', config: { [key]: value } },
    } })).toThrow(key);
  });

  // @verifies FR-707
  it('経路木を共有しても接続設定は出力ごとに反映する', async () => {
    const plans = new Map();
    for (const [config, seconds, limit] of [
      [{}, 30, 65536],
      [{ headerTimeoutSeconds: 1, headerLimit: 8192 }, 1, 8192],
    ] as const) {
      const { outputs } = resolveModuleConfig('example', { openapi: 'api.yaml', outputs: {
        backend: { preset: 'rust', server: 'static', output: 'gen', config },
      } });
      const files = new Map<string, string>();
      await renderPreset(outputs[0], context, root, (file, code) => files.set(file, code), plans);
      const routes = files.get('gen/routes.rs')!;
      expect(routes).toContain(`.header_read_timeout(Duration::from_secs(${seconds}))`);
      expect(routes).toContain(`.max_buf_size(${limit})`);
      expect(routes).toContain('socket.set_nodelay(true)');
    }
  });

  // @verifies FR-706
  it.each([0, -1, 1.5, '1', null, false])('上限 %j を拒否する', bodyLimit => {
    expect(() => resolveModuleConfig('m', { openapi: 'api.yaml' }, { outputs: {
      backend: { preset: 'rust', server: 'static', output: 'out', config: { bodyLimit } },
    } })).toThrow(/bodyLimit/);
  });

  const invalid: { id: string; actions: object[]; error: string }[] =
    JSON.parse(readFileSync(join(root, 'invalid.json'), 'utf8'));
  // @verifies FR-705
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

  // @verifies FR-706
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

  // @verifies FR-704
  it('同じ区間の複数引数とストリームを拒否する', () => {
    const route = context.routes[0];
    expect(() => planStaticServer({ ...context, routes: [{ ...route, path: '/{a}-{b}' }] }, 16)).toThrow(/multiple/);
    expect(() => planStaticServer({ ...context, routes: [{ ...route, responses: [
      { status: '200', content: [{ mediaType: 'text/event-stream', streamEvent: {} }] },
    ] }] }, 16)).toThrow(/streamEvent/);
  });

  it('multipart/form-data の本文は preset で警告を 1 回出し、静的サーバーでは生成を断る', async () => {
    const route = { ...context.routes.find(r => r.operationId === 'submit')!, overlays: [], body: { required: true,
      content: [{ mediaType: 'multipart/form-data', schema: { type: 'object', properties: { a: { type: 'string' } } } }] } };
    const api = { ...context, routes: [route], overlays: [] };
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const { outputs } = resolveModuleConfig('example', { openapi: 'api.yaml', outputs: {
        backend: { preset: 'rust', output: 'gen' },
      } });
      for (const output of outputs) await renderPreset(output, api, root, () => {}, new Map());
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0][0])).toMatch(/^Warning: submit: preset does not read a multipart\/form-data body/);
    } finally {
      warn.mockRestore();
    }
    expect(() => planStaticServer(api, 16)).toThrow('submit: static server does not support multipart/form-data');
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

describe('整数の範囲の生成', () => {
  const preset = join(import.meta.dirname, 'fixtures/context/preset');
  const api = projectApi(...(() => {
    const doc = loadOpenAPISpec(join(preset, 'api.yaml'));
    const applied = processOverlays(doc, { files: ['ov.yaml'] }, preset);
    return [applied.spec, 'preset', applied.extensionInfo] as const;
  })());
  /** postSecure の本文の schema（検査の生成へ渡す形）。 */
  function bodySchema(lang: 'ts' | 'go' | 'python' | 'php' | 'rust') {
    const schemas: Record<string, unknown>[] = [];
    planInputValidation(api, lang, (schema) => { schemas.push(schema); return ''; }).requests
      .find(r => r.op === 'postSecure')!.bodies[0].emit('v', 'return');
    const { $defs } = schemas.at(-1) as { $defs: Record<string, any> };
    return { properties: $defs.Post.properties as Record<string, Record<string, any>>, $defs };
  }
  const safe = Number.MAX_SAFE_INTEGER;

  // @verifies FR-105
  it('TypeScript の整数に ±(2^53−1) の範囲を足し、契約の範囲が狭ければ残す', () => {
    const { properties: p } = bodySchema('ts');
    expect(p.n).toMatchObject({ type: 'integer', minimum: -safe, maximum: safe });
    expect(p.narrow).toMatchObject({ maximum: 100, minimum: -safe });
    expect(p.open).toMatchObject({ exclusiveMaximum: 9007199254740992, maximum: safe, minimum: -safe });
  });

  it('否定・排他・条件そのもの・contains の中には範囲を足さず、then の中には足す', () => {
    const { properties: p } = bodySchema('ts');
    expect(p.excluded.not).toEqual({ type: 'integer' });
    expect(p.either.oneOf[0]).toEqual({ type: 'integer' });
    expect(p.either.oneOf[0]).not.toHaveProperty('maximum');
    // then の中は否定ではないので、範囲を足す。条件そのもの（if）には足さない。
    expect(p.conditional.then.properties.inner).toMatchObject({ type: 'integer', minimum: -safe, maximum: safe });
    expect(p.conditional.if).toEqual({ type: 'object' });
  });

  it('範囲を足す側と足さない側から指される部品だけ、範囲を足した写しを置く', () => {
    const { properties: p, $defs } = bodySchema('ts');
    expect(p.plain.$ref).toBe('#/$defs/Ten.integer');
    expect(p.negated.not.$ref).toBe('#/$defs/Ten');
    expect($defs.Ten).toEqual({ type: 'integer' });
    expect($defs['Ten.integer']).toMatchObject({ type: 'integer', minimum: -safe, maximum: safe });
    // 範囲を足す側だけから指される部品は、元の名前のまま範囲を持つ。
    expect(p.nested.allOf[0].allOf[0].$ref).toBe('#/$defs/Limit');
    expect($defs.Limit).toMatchObject({ minimum: 1, maximum: safe });
    expect($defs).not.toHaveProperty('Limit.integer');
  });

  it('TypeScript 以外の本文には範囲を足さず、部品の写しも作らない', () => {
    for (const lang of ['go', 'rust'] as const) {
      const { properties: p, $defs } = bodySchema(lang);
      expect(p.n).toEqual({ type: 'integer' });
      expect(p.plain.$ref).toBe('#/$defs/Ten');
      expect($defs).not.toHaveProperty('Ten.integer');
    }
  });
});

describe('Python・PHP の本文の整数の範囲の生成', () => {
  const preset = join(import.meta.dirname, 'fixtures/context/preset');
  const doc = loadOpenAPISpec(join(preset, 'api.yaml'));
  const applied = processOverlays(doc, { files: ['ov.yaml'] }, preset);
  const api = projectApi(applied.spec, 'preset', applied.extensionInfo);
  const limit = 2 ** 63;
  function schemas(lang: 'python' | 'php') {
    const captured: Record<string, any>[] = [];
    const plan = planInputValidation(api, lang, schema => { captured.push(schema); return ''; });
    plan.requests.find(r => r.op === 'postSecure')!.bodies[0].emit('v', 'return');
    const body = captured.at(-1)!.$defs.Post.properties;
    captured.length = 0;
    const lim = api.routes.find(r => r.operationId === 'q')!.parameters.find(p => p.name === 'lim')!;
    plan.fieldChecks[paramIndex(lim, api)].emit('v', 'return', 'integer');
    return { body, parameter: captured.at(-1)!.$defs.Limit };
  }

  it('Python は minimum と exclusiveMaximum を足し、契約の境界は残す', () => {
    const { body, parameter } = schemas('python');
    expect(body.n).toEqual({ type: 'integer', minimum: -limit, exclusiveMaximum: limit });
    // 契約に maximum だけがある時は exclusiveMaximum を足して両方を残す。
    expect(body.narrow).toEqual({ type: 'integer', maximum: 100, minimum: -limit, exclusiveMaximum: limit });
    // 契約の境界が狭ければ、その境界を残す。
    expect(body.open).toMatchObject({ exclusiveMaximum: 9007199254740992, minimum: -limit });
    expect(body.excluded.not).toEqual({ type: 'integer' });
    expect(parameter).toEqual({ type: 'integer', minimum: 1 });
  });

  it('PHP は exclusiveMinimum と exclusiveMaximum を足す', () => {
    const { body, parameter } = schemas('php');
    expect(body.n).toEqual({ type: 'integer', exclusiveMinimum: -limit, exclusiveMaximum: limit });
    expect(body.narrow).toEqual({ type: 'integer', maximum: 100, exclusiveMinimum: -limit, exclusiveMaximum: limit });
    expect(body.open).toMatchObject({ exclusiveMaximum: 9007199254740992, exclusiveMinimum: -limit });
    expect(body.either.oneOf[0]).toEqual({ type: 'integer' });
    expect(parameter).toEqual({ type: 'integer', minimum: 1 });
  });
});
