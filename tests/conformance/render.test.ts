import { readFileSync } from 'node:fs';
import { load } from 'js-yaml';
import { expect, it } from 'vitest';
import { renderTemplate } from '../../src/generator/templateProcessor.js';
import { resolveModuleConfig } from '../../src/types.js';
import { planInputValidation, renderPreset } from '../../src/generator/preset.js';
import { presetHelpers } from '../../src/generator/presetHelpers.js';
import { compileHandlerPlan } from '../../src/generator/handlerTypes.js';
import { inputDeclarations, tsParameter } from '../../src/generator/inputDeclarations.js';
import type { ContextV1 } from '../../src/generated/composition/types.js';

const context = load(readFileSync('tests/fixtures/context/api.expected.yaml', 'utf8')) as ContextV1;

it.each([false, true])('Rust Axum で個別テンプレートの有無に応じて入力 API を揃える（個別=%s）', async custom => {
  const { outputs } = resolveModuleConfig('user', {
    openapi: 'api.yaml', outputs: {
      backend: { preset: 'rust', output: 'gen' },
      ...(custom ? { 'backend.overlay': { template: 'templates/rust/overlay.hbs' } } : {}),
    },
  });
  const files = new Map<string, string>();
  const plans = new Map();
  for (const output of outputs) {
    await renderPreset(output, context, '.', (file, code) => files.set(file, code), plans);
  }
  const input = files.get('gen/input/mod.rs')!;
  const routes = files.get('gen/routes.rs')!;
  expect(files.has('gen/suffix.rs')).toBe(true);
  expect(files.has('gen/input/gen.rs')).toBe(custom);
  expect(routes).toMatch(/app\.my_tab\([\s\S]*app\.activate\([\s\S]*app\.posts\(/);
  expect(routes).not.toMatch(/operation_|QueryValues|param_\d+|\.cloned\(\)/);
  expect(files.get('gen/overlay.rs')).toContain('fn before_my_tab_session(');
  if (custom) {
    expect(input).toBe(readFileSync('src/generated/input/rust/mod.rs', 'utf8').replace('mod ssotcheck;', 'pub(crate) mod ssotcheck;').trimEnd() + '\npub mod json;\n');
    expect(routes).toContain('input::body_media(true,');
  } else {
    expect(input).toContain('fn coerce_number(');
    expect(input).not.toMatch(/fn (coerce|coerce_boolean|wire|json)\(|Decoder/);
    expect(routes).toContain('input::body_media(Some(other))');
  }
});

async function tsContext(source: ContextV1) {
  const inputs = inputDeclarations(source);
  const { plan: handlerPlan } = await compileHandlerPlan(source, 'ts', source.moduleName);
  return {
    ...source, handlerPlan, ...planInputValidation(source, 'ts', () => ''),
    convert: (id: number, local: string, raw: string) => tsParameter(inputs[id], local, raw),
  };
}

it.each(['python', 'php'] as const)('%s の標準テンプレートを context v1 から描画する', async preset => {
  const { outputs } = resolveModuleConfig('user', {
    openapi: 'api.yaml', outputs: { backend: { preset, output: 'gen' } },
  });
  const files = new Map<string, string>();
  const plans = new Map();
  for (const output of outputs) {
    if (output.part !== 'validators') await renderPreset(output, context, '.', (file, code) => files.set(file, code), plans);
  }
  const ext = preset === 'python' ? 'py' : 'php';
  const routes = files.get('gen/routes.' + ext)!;
  expect(routes).toContain('activate');
  expect(routes).toMatch(/['"]myTab['"][\s\S]*['"]posts['"]/);
  expect(files.get('gen/overlay.' + ext)).toContain('session');
});

it.each(['go', 'ts'])('%s の標準テンプレートを context v1 から描画する', async lang => {
  const reserved = load(readFileSync('tables/' + lang + '/reserved.yaml', 'utf8')) as string[];
  const data = lang === "ts" ? await tsContext(context) : context;
  const render = (name: string) => renderTemplate('templates/' + lang + '/' + name + '.hbs', data, name, name, reserved);
  const routes = render('routes');
  expect(routes).toContain('activate');
  if (lang === "go") {
    expect(routes).toMatch(/svc\.MyTab\([\s\S]*svc\.Posts\(/);
  } else expect(routes).toMatch(/['"]myTab['"][\s\S]*['"]posts['"]/);
  expect(render('overlay')).toContain('session');
});

it('ts の必須本文は一度だけ判定し、複数の単値 cookie は hook と handler で各一度だけ読む', async () => {
  const session = context.overlays.find(o => o.name === 'session')!;
  const sid = session.parameters[0];
  const hook = { ...session, parameters: [sid, { ...sid, name: 'other' }] };
  const route = context.routes.find(r => r.operationId === 'activate')!;
  const data = await tsContext({ ...context, overlays: [hook], routes: [{
    ...route, overlays: [hook.key], body: { required: true, content: [{ mediaType: 'application/json', schema: {} }] },
    parameters: [...route.parameters.filter(p => p.in === 'path'), { ...sid, name: 'one' }, { ...sid, name: 'two' }],
  }] });
  const output = renderTemplate('templates/ts/routes.hbs', data, 'routes', 'routes', []);
  expect(output).toContain('if (body === undefined) http.invalidInput();');
  expect(output).not.toContain('if (body !== undefined)');
  expect(output.match(/req\.headers\.cookie/g)).toHaveLength(2);
  expect(output).not.toContain('http.cookie(');
  expect(output).not.toContain('Array.isArray(');
});

it('overlay と同名で位置が異なる引数を残す', () => {
  const route = context.routes.find(r => r.operationId === 'activate')!;
  const query = { ...route.parameters.find(p => p.name === 'sid')!, in: 'query' as const };
  const remaining = presetHelpers([]).remainingParameters({ ...route, parameters: [...route.parameters, query] }, context.overlays);
  expect(remaining.map(p => p.name)).toEqual(['id', 'sid']);
  expect(remaining).toContain(query);
});

it('既定値と複合パスを各言語のリテラルとして扱う', () => {
  const h = presetHelpers([]);
  for (const value of [null, false, 0, '']) expect(h.hasDefault({ default: value })).toBe(true);
  expect(h.hasDefault({})).toBe(false);
  expect(h.phpString("a'$b")).toBe("'a\\'$b'");
  expect(h.goPattern('/v1.0/{id}:activate')).toBe('^/v1\\.0/([^/]+):activate$');
  expect(h.goPathNames('/{org}/{id}:activate')).toEqual(['org', 'id']);
});
