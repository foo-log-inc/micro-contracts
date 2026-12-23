import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from 'js-yaml';
import type { ContextV1 } from '../generated/composition/types.js';
import type { ResolvedOutputConfig } from '../types.js';
import { mapSchema } from '../composition/schema.js';
import { pythonHooks, pythonPlan } from './pythonPlan.js';
import { inputDeclarations, tsParameter } from './inputDeclarations.js';
import { paramIndex, presetHelpers } from './presetHelpers.js';
import { directObject, staticRustHelpers, rustUsage } from './staticRustHelpers.js';
import { planStaticServer, type StaticPlan } from './staticServer.js';
import { compileHandlerPlan } from './handlerTypes.js';
import { renderTemplate } from './templateProcessor.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, path.basename(here) === 'generator' ? '../..' : '..');
const inputs = path.join(root, 'src/generated/input');
const leaf = { go: 'http.go', python: 'http.py', php: 'Http.php', rust: 'http.rs', ts: 'http.ts' };

type Bound = 'minimum' | 'maximum' | 'exclusiveMinimum' | 'exclusiveMaximum';
type IntegerRange = Partial<Record<Bound, number>>;

// 値の判定が正確にできる整数の範囲を、生成時に schema へ足す。実行時の検査は足さない。
// TypeScript の整数は number なので ±(2^53−1) までで、引数も本文も同じ範囲にする。
// Python・PHP の本文は 64 bit に限る。±2^63 は number で正確に表せるが 2^63−1 は表せないので、上端は exclusiveMaximum 2^63 にする。
// Python は int の −2^63 を受けるので minimum、PHP は範囲外の値が float の −2^63 になるので exclusiveMinimum を使う。
// 引数は変換の段で範囲を判定し、Go・Rust の本文は型付きの Handler が扱う。
const SAFE_INTEGER = Number.MAX_SAFE_INTEGER;
const INT64_LIMIT = 2 ** 63;
// @implements FR-105
function integerRange(lang: NonNullable<ResolvedOutputConfig['preset']>, scope: 'parameter' | 'body'): IntegerRange | undefined {
  if (lang === 'ts') return { minimum: -SAFE_INTEGER, maximum: SAFE_INTEGER };
  if (scope !== 'body') return undefined;
  if (lang === 'python') return { minimum: -INT64_LIMIT, exclusiveMaximum: INT64_LIMIT };
  return lang === 'php' ? { exclusiveMinimum: -INT64_LIMIT, exclusiveMaximum: INT64_LIMIT } : undefined;
}

// 否定・排他・条件そのもの・contains の中では範囲を足さない。意味が逆になる（not の中で足すと、範囲外の整数を通してしまう）。then・else は否定ではないので足す。
const NEGATED = new Set(['not', 'if', 'oneOf', 'contains']);

// 契約の境界が狭ければ残し、広ければ範囲に置き換える。別の形の境界（minimum と exclusiveMinimum）は両方を残す。
function bounded(node: Record<string, unknown>, range: IntegerRange) {
  const types = [node.type].flat();
  if (!types.includes('integer') || types.includes('number')) return node;
  for (const [key, limit] of Object.entries(range) as [Bound, number][]) {
    const declared = node[key];
    const lower = key === 'minimum' || key === 'exclusiveMinimum';
    if (typeof declared !== 'number' || (lower ? declared < limit : declared > limit)) node[key] = limit;
  }
  return node;
}

function resolveInputSchema(context: ContextV1, schema: object, range?: IntegerRange) {
  // 範囲を足す側と足さない側から同じ部品が指される時だけ、範囲を足した写しを別の名前で置く。
  const variants: Record<string, { plain?: unknown; bound?: unknown }> = Object.create(null);
  const refs: { node: Record<string, unknown>; ref: string; name: string; bound: boolean }[] = [];
  function project(node: Record<string, unknown>, within: boolean) {
    const item = node.$ref;
    if (typeof item !== 'string' || !item.startsWith('#/components/schemas/')) {
      return range && within ? bounded(node, range) : node;
    }
    const ref = item.slice('#/components/schemas/'.length);
    const name = ref.split('/')[0].replaceAll('~1', '/').replaceAll('~0', '~');
    const key = range && within ? 'bound' : 'plain';
    const entry = variants[name] ??= {};
    if (!(key in entry)) {
      entry[key] = null;
      entry[key] = mapSchema(context.schemas[name], project, key === 'bound', child => !NEGATED.has(child));
    }
    const result = { ...node };
    refs.push({ node: result, ref, name, bound: key === 'bound' });
    return result;
  }
  const resolved = mapSchema(schema, project, true, child => !NEGATED.has(child));
  const defs: Record<string, unknown> = Object.create(null);
  const copies = new Map<string, string>();
  for (const [name, { plain, bound }] of Object.entries(variants)) {
    if (plain !== undefined && bound !== undefined) {
      let copy = name + '.integer';
      while (Object.hasOwn(variants, copy) || Object.hasOwn(context.schemas, copy)) copy += '_';
      defs[name] = plain;
      defs[copy] = bound;
      copies.set(name, copy);
    } else {
      defs[name] = plain ?? bound;
    }
  }
  for (const { node, ref, name, bound } of refs) {
    const copy = bound ? copies.get(name) : undefined;
    const segment = ref.split('/')[0];
    node.$ref = '#/$defs/' + (copy === undefined ? ref : copy.replaceAll('~', '~0').replaceAll('/', '~1') + ref.slice(segment.length));
  }
  if (Object.keys(defs).length) resolved.$defs = { ...(resolved.$defs as object), ...defs };
  return resolved;
}

type EmitValidation = (schema: Record<string, unknown>, options: {
  lang: 'javascript' | 'go' | 'rust' | 'python' | 'php';
  value: string;
  invalid: string;
  prefix: string;
  knownType?: string;
}) => string;

// 検査の意味は SSOT が決める。テンプレートは値の式と失敗時の文を指定する。
export function planInputValidation(context: ContextV1, lang: NonNullable<ResolvedOutputConfig['preset']>,
  emitValidation: EmitValidation) {
  function bind(schema: object, prefix: string, scope: 'parameter' | 'body') {
    const resolved = resolveInputSchema(context, schema, integerRange(lang, scope));
    return (value: string, invalid: string, knownType?: string) => emitValidation(resolved, {
      lang: lang === 'ts' ? 'javascript' : lang, value, invalid, prefix,
      ...(typeof knownType === 'string' ? { knownType } : {}),
    });
  }
  const fieldChecks: { id: number; emit: ReturnType<typeof bind> }[] = [];
  for (const group of [context.overlays, context.routes]) {
    for (const { parameters } of group) {
      for (const parameter of parameters) {
        const id = paramIndex(parameter, context);
        fieldChecks[id] ??= { id, emit: bind(parameter.schema, 'field' + id, 'parameter') };
      }
    }
  }
  const requests = context.routes.map(route => ({
    op: route.operationId,
    required: route.body?.required ?? false,
    bodies: route.body?.content.map((content, i) => ({
      media: content.mediaType, emit: bind(content.schema ?? {}, 'body' + i, 'body'),
    })) ?? [],
  }));
  return { fieldChecks, requests };
}

export interface PresetPlans {
  tree?: StaticPlan;
  rust?: ReturnType<typeof rustUsage>;
  handlers?: Map<string, Awaited<ReturnType<typeof compileHandlerPlan>>>;
}

async function validationModule(context: ContextV1, scope: string,
  render: (plan: ReturnType<typeof planInputValidation>) => string) {
  const ssot = await import('ssot-contracts');
  const { createValidationEmitter } = ssot as typeof ssot & {
    createValidationEmitter(options: { lang: 'javascript'; scope: string }): {
      emitValidation: EmitValidation; finish(): { imports: string; declarations: string };
    };
  };
  const emitter = createValidationEmitter({ lang: 'javascript', scope });
  const body = render(planInputValidation(context, 'ts', emitter.emitValidation));
  const { imports, declarations } = emitter.finish();
  return [imports, declarations, body].filter(Boolean).join('\n');
}

// @implements CR-001
export async function renderPreset(output: ResolvedOutputConfig, context: ContextV1, inputDir: string,
  write: (file: string, content: string) => void, plans = new Map<ContextV1, PresetPlans>()) {
  const lang = output.preset!;
  const dir = path.dirname(output.output);
  const reserved = load(fs.readFileSync(path.join(root, 'tables', lang, 'reserved.yaml'), 'utf8')) as string[];
  const helpers = presetHelpers(reserved);
  const variant = output.server ?? '';
  const modulePath = String(output.config.modulePath ?? context.moduleName);
  const handlerMode = output.config.handler ?? (variant ? 'typed' : undefined);
  const shared: PresetPlans = plans.get(context) ?? {};
  if (handlerMode || lang === 'rust') plans.set(context, shared);
  let staticPlan: StaticPlan | undefined;
  if (variant) {
    // @implements FR-101
    const bodyLimit = (output.config.bodyLimit ?? 1048576) as number;
    const cached = shared.tree;
    staticPlan = cached ? (cached.bodyLimit === bodyLimit ? cached : { ...cached, bodyLimit })
      : planStaticServer(context, bodyLimit);
    shared.tree ??= staticPlan;
  } else if (context.overlays.some(o => o.after !== undefined || o.provides || o.uses)) {
    throw new Error(`${output.id}: overlay after, provides and uses require server: static`);
  }
  let compiled: Awaited<ReturnType<typeof compileHandlerPlan>> | undefined;
  if (handlerMode && lang !== 'ts') {
    const key = lang === 'go' ? lang + ':' + modulePath : lang;
    const cache = shared.handlers ??= new Map();
    compiled = cache.get(key);
    if (!compiled) {
      compiled = await compileHandlerPlan(context, lang, modulePath);
      cache.set(key, compiled);
    }
  }
  const extraHelpers = handlerMode && lang === "rust" ? staticRustHelpers(reserved) : undefined;
  const fullRustInput = output.fullRustInput || (!staticPlan && !!output.template);
  const rust = lang === "rust" && !fullRustInput ? shared.rust ??= rustUsage(context) : undefined;
  const data = handlerMode ? { ...context, handlerMode, staticPlan, rust, handlerPlan: compiled?.plan,
    hasHandlerTypes: Boolean(compiled?.output.size) } : context;
  const templates = path.join(root, 'templates', lang);
  let folder: string = variant;
  if (output.part === 'validators') folder = '';
  else if (handlerMode && lang === 'go') folder = output.part === 'overlay' ? 'static' : variant;
  else if (handlerMode && (!variant || lang === 'rust' && output.part === 'overlay')) folder = 'typed';
  const template = output.template ? path.resolve(inputDir, output.template)
    : path.join(templates, folder, output.part + '.hbs');
  if (output.part !== 'validators') {
    if (lang === "ts" && output.part === "routes") {
      const inputs = inputDeclarations(context);
      write(output.output, await validationModule(context, output.part, plan => renderTemplate(template, {
        ...data, ...plan, modulePath,
        convert: (id: number, local: string, raw: string) => tsParameter(inputs[id], local, raw),
      }, output.id, output.output, reserved, extraHelpers)));
    } else if (lang === "php" && output.part === "routes") {
      const ssot = await import("ssot-contracts");
      const { createValidationEmitter } = ssot as typeof ssot & {
        createValidationEmitter(options: { lang: "php"; scope: string }): {
          emitValidation: EmitValidation; finish(): { imports: string; declarations: string };
        };
      };
      const emitter = createValidationEmitter({ lang, scope: "request" });
      const plan = planInputValidation(context, lang, emitter.emitValidation);
      const direct = helpers.phpPreset({ ...context, ...plan, inputs: inputDeclarations(context) });
      write(output.output, renderTemplate(template, { ...data, modulePath, direct, support: emitter.finish() },
        output.id, output.output, reserved, extraHelpers));
    } else if ((lang === "rust" || lang === "go" || lang === "python") && output.part === "routes") {
      const ssot = await import("ssot-contracts");
      const { createValidationEmitter } = ssot as typeof ssot & {
        createValidationEmitter(options: { lang: "rust" | "go" | "python"; scope: string }): {
          emitValidation: EmitValidation; finish(): { imports: string; declarations: string };
        };
      };
      const emitter = createValidationEmitter({ lang, scope: "request" });
      const plan = planInputValidation(context, lang, emitter.emitValidation);
      const objects = new Map<string, NonNullable<ReturnType<typeof directObject>>>();
      const visitors = new Set<string>();
      if (lang === 'rust' && staticPlan && handlerMode === 'typed') {
        for (const { route, body } of compiled!.plan.operations) {
          const object = directObject(route, body, emitter.emitValidation);
          if (object) {
            objects.set(route.operationId, object);
            for (const field of object.fields) visitors.add(field.kind);
          }
        }
      }
      const valueBody = lang === "rust" && handlerMode && context.routes.some(r => r.body && !objects.has(r.operationId));
      const args = { ...data, modulePath, ...plan, inputs: inputDeclarations(context), objects, visitors: [...visitors], valueBody, fullRustInput };
      const direct = lang === "go" ? helpers.goDirect(args) : lang === 'python' ? pythonPlan(args, reserved) : handlerMode ? helpers.rustPlan(args) : undefined;
      const routes = renderTemplate(template, { ...args, direct }, output.id, output.output, reserved, extraHelpers,
        output.template || lang !== 'rust' ? '' : fs.readFileSync(path.join(templates, 'inputs.hbs'), 'utf8'));
      const support = emitter.finish();
      if (lang === "go") {
        const imports = support.imports.split("\n").filter(line => line && !routes.includes(line));
        write(output.output, ["package generated", ...imports, routes, support.declarations].join("\n"));
      } else {
        write(output.output, [support.imports, support.declarations, routes].filter(Boolean).join("\n"));
      }
    } else {
      const hooks = lang === 'python' ? pythonHooks(context, reserved) : undefined;
      write(output.output, renderTemplate(template, { ...data, modulePath, hooks }, output.id, output.output, reserved, extraHelpers));
    }
    if (output.part === 'routes' && lang !== 'python') {
      for (const [name, text] of compiled?.output ?? []) write(path.join(dir, name), text);
      if (handlerMode === 'adapter') {
        const file = path.join(dir, 'adapter' + path.extname(leaf[lang]));
        write(file, renderTemplate(path.join(templates, 'typed', 'adapter.hbs'), { ...data, modulePath },
          output.id, file, reserved, extraHelpers));
      }
      if (rust && staticPlan) {
        const captures = staticPlan.operations.some(op => op.captures.length > 0);
        write(path.join(dir, 'http.rs'), renderTemplate(path.join(templates, 'static/http.hbs'), { ...rust, captures }, output.id));
        return;
      }
      const leafFolder = handlerMode && lang === 'go' ? 'static' : variant;
      const names = [leaf[lang]];
      if (!variant && lang === 'rust' && helpers.hasPathSuffix(context.routes)) names.push('suffix.rs');
      for (const name of names) write(path.join(dir, name), fs.readFileSync(path.join(root, 'leaves', lang, leafFolder, name), 'utf8'));
    }
    return;
  }
  if (lang === "rust" || lang === "go" || lang === "php" || lang === "python") {
    const base = path.join(inputs, lang);
    if (rust) {
      const wire = rust.text || !!compiled?.output.size;
      write(path.join(dir, 'input/mod.rs'), renderTemplate(path.join(templates, 'input.hbs'), { ...rust, wire }, output.id));
      for (const name of [rust.text && 'text.rs', wire && 'ssotcheck.rs']) {
        if (name) write(path.join(dir, 'input', name), fs.readFileSync(path.join(base, name), 'utf8'));
      }
    } else {
      for (const entry of fs.readdirSync(base, { recursive: true, withFileTypes: true })) {
        if (!entry.isFile()) continue;
        const file = path.join(entry.parentPath, entry.name);
        const name = path.relative(base, file);
        let source = fs.readFileSync(file, "utf8");
        if (lang === "go") source = source.replace(/"input\//g, "\"" + modulePath + "/input/");
        if (compiled?.output.size && name === "mod.rs") source = source.replace("mod ssotcheck;", "pub(crate) mod ssotcheck;");
        write(lang === "php" || lang === "python" ? path.join(dir, name) : path.join(dir, "input", name), source);
      }
    }
    write(output.output, renderTemplate(template, { ...data, modulePath }, output.id, output.output, reserved, extraHelpers));
    return;
  }
  write(path.join(dir, "input.js"), fs.readFileSync(path.join(inputs, lang, "input.js"), "utf8"));
  write(path.join(dir, 'input.d.ts'), [
    'export declare function coerceNumber(text: string): number | string;',
    'export declare function coerceBoolean(text: string): boolean | string;',
    '',
  ].join('\n'));
  write(output.output, 'export {};\n');
}
