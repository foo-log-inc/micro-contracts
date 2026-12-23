import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from 'js-yaml';
import type { ContextV1, ParameterV1 } from '../generated/composition/types.js';
import type { ResolvedOutputConfig } from '../types.js';
import { mapSchema } from '../composition/schema.js';
import { goParameters, inputDeclarations, phpParameters, pythonParameters, rustParameters, tsParameter } from './inputDeclarations.js';
import { paramIndex, presetHelpers } from './presetHelpers.js';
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
  write: (file: string, content: string) => void) {
  const lang = output.preset!;
  const dir = path.dirname(output.output);
  const reserved = load(fs.readFileSync(path.join(root, 'tables', lang, 'reserved.yaml'), 'utf8')) as string[];
  const helpers = presetHelpers(reserved);
  const template = output.template ? path.resolve(inputDir, output.template)
    : path.join(root, 'templates', lang, output.part + '.hbs');
  const modulePath = String(output.config.modulePath ?? context.moduleName);
  if (output.part !== 'validators') {
    const render = (plan = {}) => renderTemplate(template, { ...context, ...plan, modulePath }, output.id, output.output, reserved);
    if (lang === 'ts' && output.part === 'routes') {
      const inputs = inputDeclarations(context);
      write(output.output, await validationModule(context, output.part, plan => render({
        ...plan, convert: (id: number, local: string, raw: string) => tsParameter(inputs[id], local, raw),
      })));
    } else write(output.output, render());
    if (output.part === 'routes') {
      const names = [leaf[lang]];
      if (lang === 'rust' && helpers.hasPathSuffix(context.routes)) names.push('suffix.rs');
      for (const name of names) write(path.join(dir, name), fs.readFileSync(path.join(root, 'leaves', lang, name), 'utf8'));
    }
    return;
  }
  if (lang === 'ts') {
    write(path.join(dir, 'input.js'), fs.readFileSync(path.join(inputs, lang, 'input.js'), 'utf8'));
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
  const packages = { go: 'checks', rust: 'crate::validators::checks', php: 'Checks', ts: undefined, python: undefined };
  const options = { out: 'checks', lang,
    validatorsOnly: true, package: packages[lang] } as const;
  const result = await compileBehaviors(source, options);
  function emit(name: string, text: string) {
    if (lang === 'go') text = text.replace(/"(input|checks)\//g, '"' + modulePath + '/$1/');
    write(path.join(dir, name), text);
  }
  for (const f of result.files) {
    emit(f.path, source.readText(f.path));
  }
  const declarations = inputDeclarations(context);
  if (lang === 'go') {
    const parameters = goParameters(declarations);
    if (parameters) emit('input/parameters.go', parameters);
  }
  const base = path.join(inputs, lang);
  for (const entry of fs.readdirSync(base, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = path.join(entry.parentPath, entry.name);
    const name = path.relative(base, file);
    let content = fs.readFileSync(file, 'utf8');
    if (lang === 'rust' && name === 'mod.rs') content += rustParameters(declarations);
    if (lang === 'python' && name === 'input.py') {
      content += pythonParameters(declarations);
    }
    if (lang === 'php' && name === 'Input.php') {
      const methods = phpParameters(declarations, helpers.phpValue);
      content = content.replace(/}\s*$/, () => methods + '}\n');
    }
    emit(lang === 'go' || lang === 'rust' ? path.join('input', name) : name, content);
  }
  write(output.output, renderTemplate(template, { ...context, ...plan, modulePath }, output.id, output.output, reserved));
}
