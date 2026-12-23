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

function resolveInputSchema(context: ContextV1, schema: object) {
  const defs: Record<string, unknown> = Object.create(null);
  function resolveRef(node: Record<string, unknown>) {
    const item = node.$ref;
    if (typeof item !== 'string' || !item.startsWith('#/components/schemas/')) return node;
    const ref = item.slice('#/components/schemas/'.length);
    const name = ref.split('/')[0].replaceAll('~1', '/').replaceAll('~0', '~');
    if (!Object.hasOwn(defs, name)) {
      defs[name] = null;
      defs[name] = mapSchema(context.schemas[name], resolveRef);
    }
    return { ...node, $ref: '#/$defs/' + ref };
  }
  const resolved = mapSchema(schema, resolveRef);
  if (Object.keys(defs).length) resolved.$defs = { ...(resolved.$defs as object), ...defs };
  return resolved;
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
  function bind(schema: object, prefix: string) {
    const resolved = resolveInputSchema(context, schema);
    return (value: string, invalid: string, knownType?: string) => {
      let limited = false;
      const code = emitValidation(resolved, {
        lang: lang === 'ts' ? 'javascript' : lang, value, invalid, prefix,
        ...(typeof knownType === 'string' ? { knownType } : {}),
        limit: () => { limited = true; },
      });
      return limited ? limitGuards[lang]!(code, invalid) : code;
    };
  }
  const fieldChecks: { id: number; emit: ReturnType<typeof bind> }[] = [];
  for (const group of [context.overlays, context.routes]) {
    for (const { parameters } of group) {
      for (const parameter of parameters) {
        const id = paramIndex(parameter, context);
        fieldChecks[id] ??= { id, emit: bind(parameter.schema, 'field' + id) };
      }
    }
  }
  const requests = context.routes.map(route => ({
    op: route.operationId,
    required: route.body?.required ?? false,
    bodies: route.body?.content.map((content, i) => ({
      media: content.mediaType, emit: bind(content.schema ?? {}, 'body' + i),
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
