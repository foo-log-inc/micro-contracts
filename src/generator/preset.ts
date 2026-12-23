import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from 'js-yaml';
import type { ContextV1, ParameterV1 } from '../generated/composition/types.js';
import type { ResolvedOutputConfig } from '../types.js';
import { mapSchema } from '../composition/schema.js';
import { pythonHooks, pythonPlan } from './pythonPlan.js';
import { inputDeclarations, tsParameter } from './inputDeclarations.js';
import { paramIndex, presetHelpers } from './presetHelpers.js';
import { directObject, staticRustHelpers } from './staticRustHelpers.js';
import { planStaticServer, type StaticPlan } from './staticServer.js';
import { compileHandlerPlan } from './handlerTypes.js';
import { staticTsHelpers } from './staticTsHelpers.js';
import { renderTemplate } from './templateProcessor.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, path.basename(here) === 'generator' ? '../..' : '..');
const inputs = path.join(root, 'src/generated/input');
const leaf = { go: 'http.go', python: 'http.py', php: 'Http.php', rust: 'http.rs', ts: 'http.ts' };

function parameterSchema(params: ParameterV1[]) {
  const groups = Array.from(new Set(params.map(p => p.in)), location => {
    const fields = params.filter(p => p.in === location);
    const required = fields.filter(p => p.required).map(p => p.name);
    return [location, {
      type: 'object', properties: Object.fromEntries(fields.map(p => [p.name, p.schema])),
      ...(required.length ? { required } : {}),
    }] as const;
  });
  const required = groups.filter(([, group]) => group.required).map(([location]) => location);
  return { type: 'object', properties: Object.fromEntries(groups), ...(required.length ? { required } : {}) };
}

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
}) => string;

// 検査の意味は SSOT が決める。テンプレートは値の式と失敗時の文を指定する。
export function planInputValidation(context: ContextV1, lang: NonNullable<ResolvedOutputConfig['preset']>,
  emitValidation: EmitValidation) {
  function bind(schema: object, prefix: string) {
    const resolved = resolveInputSchema(context, schema);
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

function validationPlan(context: ContextV1, helpers: ReturnType<typeof presetHelpers>) {
  const files: Record<string, string> = {};
  const ids = new Map<string, string>();
  function add(schema: object) {
    const resolved = resolveInputSchema(context, schema);
    const key = JSON.stringify(resolved);
    const known = ids.get(key);
    if (known) return known;
    const id = 'check' + ids.size;
    files['contracts/' + id + '.contract.yaml'] = JSON.stringify({
      id, version: '1.0.0', typeName: 'Check' + ids.size, authority: 'HTTP 入力', schema: resolved,
    });
    const ref = id + '@1.0.0';
    ids.set(key, ref);
    return ref;
  }
  const handlers = context.overlays.map(o => ({ key: o.key, check: add(parameterSchema(o.parameters)) }));
  const requests = context.routes.map(r => {
    const parameters = helpers.remainingParameters(r, context.overlays);
    return {
      op: r.operationId, check: add(parameterSchema(parameters)), hasParameters: parameters.length > 0,
      required: r.body?.required ?? false,
      bodies: r.body?.content.map(c => ({ media: c.mediaType, check: add(c.schema ?? {}) })) ?? [],
    };
  });
  return { files, handlers, requests };
}

export interface PresetPlans {
  tree?: StaticPlan;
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
  if (handlerMode) plans.set(context, shared);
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
  const extraHelpers = handlerMode && lang === 'ts' ? staticTsHelpers(reserved)
    : handlerMode && lang === 'rust' ? staticRustHelpers(reserved) : undefined;
  const data = handlerMode ? { ...context, handlerMode, staticPlan, handlerPlan: compiled?.plan,
    hasHandlerTypes: Boolean(compiled?.output.size) } : context;
  const templates = path.join(root, 'templates', lang);
  let folder: string = variant;
  if (output.part === 'validators') folder = '';
  else if (handlerMode && lang === 'go') folder = output.part === 'overlay' ? 'static' : variant;
  else if (handlerMode && (!variant || lang === 'rust' && output.part === 'overlay')) folder = 'typed';
  const template = output.template ? path.resolve(inputDir, output.template)
    : path.join(templates, folder, output.part + '.hbs');
  if (output.part !== 'validators') {
    if (lang === "ts" && !variant && output.part === "routes") {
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
      const objects = new Map();
      if (lang === 'rust' && staticPlan && handlerMode === 'typed') {
        for (const { route, body } of compiled!.plan.operations) {
          const object = directObject(route, body, emitter.emitValidation);
          if (object) objects.set(route.operationId, object);
        }
      }
      const args = { ...data, modulePath, ...plan, inputs: inputDeclarations(context), objects };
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
      const leafFolder = handlerMode && lang === 'go' ? 'static' : variant;
      const names = [leaf[lang]];
      if (!variant && lang === 'rust' && helpers.hasPathSuffix(context.routes)) names.push('suffix.rs');
      for (const name of names) write(path.join(dir, name), fs.readFileSync(path.join(root, 'leaves', lang, leafFolder, name), 'utf8'));
    }
    return;
  }
  if (lang === "rust" || lang === "go" || lang === "php" || lang === "python") {
    const base = path.join(inputs, lang);
    for (const entry of fs.readdirSync(base, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const file = path.join(entry.parentPath, entry.name);
      const name = path.relative(base, file);
      let source = fs.readFileSync(file, "utf8");
      if (lang === "go") source = source.replace(/"input\//g, "\"" + modulePath + "/input/");
      if (compiled?.output.size && name === "mod.rs") source = source.replace("mod ssotcheck;", "pub(crate) mod ssotcheck;");
      write(lang === "php" || lang === "python" ? path.join(dir, name) : path.join(dir, "input", name), source);
    }
    write(output.output, renderTemplate(template, { ...data, modulePath }, output.id, output.output, reserved, extraHelpers));
    return;
  }
  write(path.join(dir, "input.js"), fs.readFileSync(path.join(inputs, lang, "input.js"), "utf8"));
  if (!variant) {
    write(path.join(dir, 'input.d.ts'), [
      'export declare function coerceNumber(text: string): number | string;',
      'export declare function coerceBoolean(text: string): boolean | string;',
      '',
    ].join('\n'));
    write(output.output, 'export {};\n');
    return;
  }
  const { files, ...plan } = validationPlan(context, helpers);
  const { compileBehaviors, memorySource } = await import('ssot-contracts');
  const source = memorySource({ files, config: { contracts: ['contracts'], instances: [] } });
  const result = await compileBehaviors(source, { out: "checks", lang: "javascript", validatorsOnly: true });
  for (const f of result.files) {
    if (!f.path.endsWith(".d.ts")) write(path.join(dir, f.path), source.readText(f.path));
  }
  write(path.join(dir, "checks/index.d.ts"), "export declare const validators: Record<string, (value: unknown) => readonly { code: string; message: string }[]>;\n");
  write(path.join(dir, "input.d.ts"), "export declare function coerce(kind: string, itemKind: string, present: boolean, value: unknown, hasDefault: boolean, defaultValue: unknown): unknown;\n");
  write(output.output, renderTemplate(template, { ...data, ...plan, modulePath }, output.id, output.output, reserved, extraHelpers));
}
