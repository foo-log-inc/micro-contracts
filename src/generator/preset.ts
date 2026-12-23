import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from 'js-yaml';
import type { ContextV1, ParameterV1 } from '../generated/composition/types.js';
import type { ResolvedOutputConfig } from '../types.js';
import { mapSchema } from '../composition/schema.js';
import { presetHelpers } from './presetHelpers.js';
import { planStaticServer, type StaticPlan } from './staticServer.js';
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

function validationPlan(context: ContextV1, helpers: ReturnType<typeof presetHelpers>) {
  const files: Record<string, string> = {};
  const ids = new Map<string, string>();
  function add(schema: object) {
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
  const requests = context.routes.map(r => ({
    op: r.operationId, check: add(parameterSchema(helpers.remainingParameters(r, context.overlays))),
    required: r.body?.required ?? false,
    bodies: r.body?.content.map(c => ({ media: c.mediaType, check: add(c.schema ?? {}) })) ?? [],
  }));
  return { files, handlers, requests };
}

export async function renderPreset(output: ResolvedOutputConfig, context: ContextV1, inputDir: string,
  write: (file: string, content: string) => void, plans = new Map<ContextV1, StaticPlan>()) {
  const lang = output.preset!;
  const dir = path.dirname(output.output);
  const reserved = load(fs.readFileSync(path.join(root, 'tables', lang, 'reserved.yaml'), 'utf8')) as string[];
  const helpers = presetHelpers(reserved);
  const variant = output.server ?? '';
  let staticPlan: StaticPlan | undefined;
  if (variant) {
    const bodyLimit = (output.config.bodyLimit ?? 1048576) as number;
    const cached = plans.get(context);
    staticPlan = cached ? (cached.bodyLimit === bodyLimit ? cached : { ...cached, bodyLimit })
      : planStaticServer(context, bodyLimit);
    if (!cached) plans.set(context, staticPlan);
  } else if (context.overlays.some(o => o.after !== undefined || o.provides || o.uses)) {
    throw new Error(`${output.id}: overlay after, provides and uses require server: static`);
  }
  const extraHelpers = staticPlan && lang === 'ts' ? staticTsHelpers(reserved) : undefined;
  const data = staticPlan ? { ...context, staticPlan } : context;
  const template = output.template ? path.resolve(inputDir, output.template)
    : path.join(root, 'templates', lang, output.part === 'validators' ? '' : variant, output.part + '.hbs');
  const modulePath = String(output.config.modulePath ?? context.moduleName);
  if (output.part !== 'validators') {
    write(output.output, renderTemplate(template, { ...data, modulePath }, output.id, output.output, reserved, extraHelpers));
    if (output.part === 'routes') {
      const names = [leaf[lang]];
      if (!variant && lang === 'rust' && helpers.hasPathSuffix(context.routes)) names.push('suffix.rs');
      for (const name of names) write(path.join(dir, name), fs.readFileSync(path.join(root, 'leaves', lang, variant, name), 'utf8'));
    }
    return;
  }
  const { files, ...plan } = validationPlan(context, helpers);
  const { compileBehaviors, memorySource } = await import('ssot-contracts');
  const source = memorySource({ files, config: { contracts: ['contracts'], instances: [] } });
  const packages = { go: 'checks', rust: 'crate::validators::checks', php: 'Checks', ts: undefined, python: undefined };
  const options = { out: 'checks', lang: lang === 'ts' ? 'javascript' : lang,
    validatorsOnly: true, package: packages[lang] } as const;
  const result = await compileBehaviors(source, options);
  function emit(name: string, text: string) {
    if (lang === 'go') text = text.replace(/"(input|checks)\//g, '"' + modulePath + '/$1/');
    write(path.join(dir, name), text);
  }
  for (const f of result.files) {
    if (lang === "ts" && f.path.endsWith(".d.ts")) continue;
    emit(f.path, source.readText(f.path));
  }
  if (lang === "ts") {
    emit("checks/index.d.ts", "export declare const validators: Record<string, (value: unknown) => readonly { code: string; message: string }[]>;\n");
    emit("input.d.ts", "export declare function coerce(kind: string, itemKind: string, present: boolean, value: unknown, hasDefault: boolean, defaultValue: unknown): unknown;\n");
  }
  const base = path.join(inputs, lang);
  for (const entry of fs.readdirSync(base, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = path.join(entry.parentPath, entry.name);
    const name = path.relative(base, file);
    emit(lang === 'go' || lang === 'rust' ? path.join('input', name) : name, fs.readFileSync(file, 'utf8'));
  }
  write(output.output, renderTemplate(template, { ...data, ...plan, modulePath }, output.id, output.output, reserved, extraHelpers));
}
