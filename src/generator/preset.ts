import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from 'js-yaml';
import type { ContextV1 } from '../generated/composition/types.js';
import type { ResolvedOutputConfig } from '../types.js';
import { integerRange, resolveInputSchema, type ComponentRefs } from './integerRange.js';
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

const COMPONENT = '#/components/schemas/';
function componentRefs(context: ContextV1): ComponentRefs {
  return {
    parse(ref) {
      if (!ref.startsWith(COMPONENT)) return undefined;
      const path = ref.slice(COMPONENT.length);
      const segment = path.split('/')[0];
      return { name: segment.replaceAll('~1', '/').replaceAll('~0', '~'), segment, rest: path.slice(segment.length) };
    },
    component: name => Object.hasOwn(context.schemas, name) ? context.schemas[name] : undefined,
  };
}

type EmitValidation = (schema: Record<string, unknown>, options: {
  lang: 'javascript' | 'go' | 'rust' | 'python' | 'php';
  value: string;
  invalid: string;
  prefix: string;
  knownType?: string;
  limit?: () => void;
}) => string;

// 解析器・実行環境の上限の例外は、検査の文の外側で受けて検査の失敗にする。検査の中の不一致にはしない。Go と Rust の検査は例外を上げない。
const indented = (code: string) => code.trimEnd().split('\n').map(line => line && '    ' + line).join('\n');
const limitGuards: Partial<Record<NonNullable<ResolvedOutputConfig['preset']>, (code: string, invalid: string) => string>> = {
  ts: (code, invalid) => `try {\n${indented(code)}\n} catch (limit) {\n    if (!(limit instanceof RangeError && limit.message.startsWith('Maximum call stack size exceeded'))) throw limit;\n    ${invalid}\n}`,
  python: (code, invalid) => `try:\n${indented(code)}\nexcept (RecursionError, OverflowError):\n    ${invalid}`,
  php: (code, invalid) => `try {\n${indented(code)}\n} catch (\\RuntimeException $limit) {\n    // PCRE の失敗の例外だけを受ける。\n    if (preg_last_error() === PREG_NO_ERROR || !str_contains($limit->getMessage(), preg_last_error_msg())) throw $limit;\n    ${invalid}\n}`,
};

// 検査の意味は SSOT が決める。テンプレートは値の式と失敗時の文を指定する。
export function planInputValidation(context: ContextV1, lang: NonNullable<ResolvedOutputConfig['preset']>,
  emitValidation: EmitValidation) {
  function bind(schema: object, prefix: string, scope: 'parameter' | 'body') {
    const { resolved } = resolveInputSchema(componentRefs(context), schema, integerRange(lang, scope));
    const emit = (value: string, invalid: string, knownType?: string, target = resolved, suffix = "") => {
      let limited = false;
      const code = emitValidation(target, {
        lang: lang === 'ts' ? 'javascript' : lang, value, invalid, prefix: prefix + suffix,
        ...(typeof knownType === 'string' ? { knownType } : {}),
        limit: () => { limited = true; },
      });
      return limited ? limitGuards[lang]!(code, invalid) : code;
    };
    return Object.assign(emit, { resolved });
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
  const requests = context.routes.map(route => {
    if (route.body?.content.some(content => content.mediaType === 'multipart/form-data')) {
      console.warn(`Warning: ${route.operationId}: preset does not read a multipart/form-data body; ` +
        `receive it with the Form Bodies output or your own route.`);
    }
    return {
      op: route.operationId,
      required: route.body?.required ?? false,
      bodies: route.body?.content.map((content, i) => ({
        media: content.mediaType, emit: bind(content.schema ?? {}, 'body' + i, 'body'),
      })) ?? [],
    };
  });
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
  const shared: PresetPlans = plans.get(context) ?? {};
  plans.set(context, shared);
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
  const key = lang === 'go' ? lang + ':' + modulePath : lang;
  const cache = shared.handlers ??= new Map();
  let compiled = cache.get(key);
  if (!compiled) {
    compiled = await compileHandlerPlan(context, lang, modulePath);
    cache.set(key, compiled);
  }
  const extraHelpers = lang === "rust" ? staticRustHelpers(reserved) : undefined;
  const fullRustInput = output.fullRustInput || (!staticPlan && !!output.template);
  const rust = lang === "rust" && !fullRustInput ? shared.rust ??= rustUsage(context) : undefined;
  const data = { ...context, staticPlan, rust, handlerPlan: compiled.plan,
    hasHandlerTypes: Boolean(compiled.output.size) };
  const templates = path.join(root, 'templates', lang);
  const folder = output.part === 'routes' ? variant : '';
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
      const direct = helpers.phpPreset({ ...data, ...plan, inputs: inputDeclarations(context, true) });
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
      if (lang === 'go' || (lang === 'rust' && staticPlan)) {
        for (const { route, body } of compiled.plan.operations) {
          const object = directObject(route, body, emitter.emitValidation, lang);
          if (object) {
            objects.set(route.operationId, object);
            for (const field of object.fields) visitors.add(field.kind);
          }
        }
      }
      const valueBody = lang === "rust" && context.routes.some(r => r.body && !objects.has(r.operationId));
      const args = { ...data, modulePath, ...plan, inputs: inputDeclarations(context, true), objects, visitors: [...visitors], valueBody, fullRustInput };
      const direct = lang === "go" ? helpers.goDirect(args) : lang === 'python' ? pythonPlan(args, reserved) : helpers.rustPlan(args);
      const routes = renderTemplate(template, { ...args, direct,
        ...(staticPlan && { headerTimeoutSeconds: output.config.headerTimeoutSeconds ?? 30,
          headerLimit: output.config.headerLimit ?? 65536 }),
      }, output.id, output.output, reserved, extraHelpers,
        output.template || lang !== 'rust' ? '' : fs.readFileSync(path.join(templates, 'inputs.hbs'), 'utf8'));
      const support = emitter.finish();
      if (lang === "go") {
        const imports = support.imports.split("\n").filter(line => line && !routes.includes(line));
        write(output.output, ["package generated", ...imports, routes, support.declarations].join("\n"));
      } else {
        write(output.output, [support.imports, support.declarations, routes].filter(Boolean).join("\n"));
      }
    } else {
      const hookPlan = lang === 'python' ? pythonHooks(data, reserved) : undefined;
      write(output.output, renderTemplate(template, { ...data, modulePath, hooks: hookPlan?.hooks, hookTyping: hookPlan?.typing, hookImports: hookPlan?.imports }, output.id, output.output, reserved, extraHelpers));
    }
    if (output.part === 'routes') {
      for (const [name, text] of compiled.output) write(path.join(dir, name), text);
      if (lang === 'python') return;
      if (rust && staticPlan) {
        const captures = staticPlan.operations.some(op => op.captures.length > 0);
        write(path.join(dir, 'http.rs'), renderTemplate(path.join(templates, 'static/http.hbs'), { ...rust, captures }, output.id));
        return;
      }
      const names = [leaf[lang]];
      if (!variant && lang === 'rust' && helpers.hasPathSuffix(context.routes)) names.push('suffix.rs');
      for (const name of names) write(path.join(dir, name), fs.readFileSync(path.join(root, 'leaves', lang, variant, name), 'utf8'));
    }
    return;
  }
  if (lang === "rust" || lang === "go" || lang === "php" || lang === "python") {
    const base = path.join(inputs, lang);
    if (rust) {
      const wire = rust.text || !!compiled.output.size;
      write(path.join(dir, 'input/mod.rs'), rustJson(renderTemplate(path.join(templates, 'input.hbs'), { ...rust, wire }, output.id)));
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
        if (compiled.output.size && name === "mod.rs") source = source.replace("mod ssotcheck;", "pub(crate) mod ssotcheck;");
        if (lang === "rust" && name === "mod.rs") source = rustJson(source);
        write(lang === "php" || lang === "python" ? path.join(dir, name) : path.join(dir, "input", name), source);
      }
      // 省略と null の両方を許す欄の型（Nullable）は、型の宣言と同じ input の package に置く。
      if (lang === "go") write(path.join(dir, "input", "nullable.go"), fs.readFileSync(path.join(root, "leaves/go/nullable.go"), "utf8"));
    }
    // 応答の書き出しと Nullable（leaves/rust/json.rs）は、axum と静的サーバーで同じ 1 つの元から input に置く。
    if (lang === "rust") write(path.join(dir, "input", "json.rs"), fs.readFileSync(path.join(root, "leaves/rust/json.rs"), "utf8"));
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

/** Rust の input の module に、leaves/rust/json.rs の module を足す。 */
function rustJson(mod: string) {
  return mod.trimEnd() + '\npub mod json;\n';
}
