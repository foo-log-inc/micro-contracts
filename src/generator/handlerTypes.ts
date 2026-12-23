import { goDeclarations, goType } from "./goBody.js";
import type { ContextV1, ParameterV1, SchemaV1 } from '../generated/composition/types.js';
import type { HandlerPlan, TypeRef } from './handlerPlan.js';
import { presetHelpers } from './presetHelpers.js';

type Language = 'go' | 'rust' | 'php' | 'python' | 'ts';
const jsonName = { go: 'any', rust: 'serde_json::Value', php: 'mixed', python: 'object', ts: 'unknown' };
const suffix = { go: 'go', rust: 'rs', php: 'php', python: 'py' };

// 型を共有するため、検査制約はplanInputValidation に残し、型を決める部分だけを集める。
// 本文に default は補わない。整数の変換では、省略・null をともに許す欄でも元の型を使う。
function shape(schema: SchemaV1, schemas: ContextV1['schemas'], parents = new Set<SchemaV1>(), mode: 'parameter' | 'body' | 'integers' = 'parameter'): SchemaV1 {
  if (parents.has(schema)) return {};
  const seen = new Set(parents).add(schema);
  if (typeof schema.$ref === 'string' && schema.$ref.startsWith('#/components/schemas/')) {
    const name = schema.$ref.slice(21).replaceAll('~1', '/').replaceAll('~0', '~');
    return shape(schemas[name] ?? {}, schemas, seen, mode);
  }
  if (Array.isArray(schema.allOf) && schema.allOf.length === 1) return shape(schema.allOf[0], schemas, seen, mode);
  const type = Array.isArray(schema.type) ? schema.type.filter(t => t !== 'null') : [schema.type];
  if (type.length !== 1) return {};
  const declared = mode !== 'parameter' && Array.isArray(schema.type) && schema.type.includes('null') ? [type[0], 'null'] : type[0];
  // 位置ごとに型が違う一覧は、要素の型を決めない。
  if (type[0] === 'array') return { type: declared, items: Array.isArray(schema.prefixItems) ? {} : shape((schema.items ?? {}) as SchemaV1, schemas, seen, mode) };
  if (type[0] === 'object' && schema.properties) {
    const properties: SchemaV1 = {};
    const required = new Set(schema.required as string[] | undefined);
    for (const [key, child] of Object.entries(schema.properties as Record<string, SchemaV1>)) {
      const field = shape(child, schemas, seen, mode);
      const nullable = Array.isArray(field.type) || (Array.isArray(child.type) && child.type.includes('null'));
      if (child.default !== undefined && mode === 'parameter') required.add(key);
      Object.defineProperty(properties, key, { enumerable: true,
        value: mode !== 'integers' && nullable && !required.has(key) ? {} : nullable && typeof field.type === 'string' ? { ...field, type: [field.type, 'null'] } : field });
    }
    return { type: declared, properties, required: [...required], ...(schema.additionalProperties === false && { additionalProperties: false }) };
  }
  return ['string', 'integer', 'number', 'boolean'].includes(type[0] as string) ? { type: declared } : {};
}

// @implements FR-105
// 検査済みの JSON のうち、integer を含む経路だけを生成する。省略と null はそのまま残す。
export function bodyIntegers(schema: SchemaV1, schemas: ContextV1['schemas'], phpQuote?: (key: string) => string) {
  const php = !!phpQuote;
  const block = (test: string, lines: string[], loop = false) => {
    const start = php ? (loop ? 'for' : 'if') + ' (' + test + ') {' : (loop ? 'for ' : 'if ') + test + ':';
    return [start, ...lines.map(line => '    ' + line), ...(php ? ['}'] : [])];
  };
  function visit(node: SchemaV1, path: string, depth: number, optional: boolean, target = path): string[] {
    const [kind, nullable] = Array.isArray(node.type) ? node.type : [node.type];
    let lines: string[] = [];
    if (kind === 'integer') {
      if (php) return block('is_float(' + path + (optional ? ' ?? null' : '') + ')', [path + ' = (int) ' + path + ';']);
      lines = block('type(' + path + ') is float', [target + ' = int(' + path + ')']);
    } else if (kind === 'object' && node.properties) {
      const required = new Set(node.required as string[]);
      for (const [key, child] of Object.entries(node.properties as Record<string, SchemaV1>)) {
        const accessor = phpQuote ? '->{' + phpQuote(key) + '}' : '[' + JSON.stringify(key) + ']';
        const sub = visit(child, path + accessor, depth, !required.has(key));
        if (sub.length) lines.push(...(!php && !required.has(key) ? block(JSON.stringify(key) + ' in ' + path, sub) : sub));
      }
    } else if (kind === 'array') {
      const items = node.items as SchemaV1;
      const i = (php ? '$' : '') + '_bodyIndex' + depth;
      const item = '_bodyItem' + depth;
      const slot = path + '[' + i + ']';
      const sub = visit(items, php ? slot : item, depth + 1, false, slot);
      if (!sub.length) return [];
      // スカラーの値だけは、変換した要素を同じ位置に書き戻す。
      if (php) lines = block(i + ' = 0; ' + i + ' < count(' + path + '); ++' + i, sub, true);
      else if ((Array.isArray(items.type) ? items.type[0] : items.type) === 'integer') {
        lines = block(i + ', ' + item + ' in enumerate(' + path + ')', sub, true);
      } else lines = block(item + ' in ' + path, sub, true);
    }
    if (lines.length && kind !== 'integer' && (nullable || (php && optional))) {
      return block(php ? 'isset(' + path + ')' : path + ' is not None', lines);
    }
    return lines;
  }
  return visit(shape(schema, schemas, new Set(), 'integers'), php ? '$body' : 'body', 0, false);
}

// ssot の公開する Self 別名を参照し、言語別の Schema → 型変換表を持たない。
function alias(lang: Exclude<Language, 'ts'>, text: string) {
  const pattern = {
    go: /^type Self = (.+)$/m,
    rust: /^pub type Self_ = (.+);$/m,
    python: /^Self = (.+)$/m,
    php: /^\s*"Self" => "(.+)",$/m,
  }[lang];
  const value = pattern.exec(text)?.[1];
  if (!value) throw new Error(`Missing ssot Self declaration for ${lang}`);
  return value;
}

// SSOT の出力に現れる型名と欄の対応を、生成時に同じモジュールの中で解決する。
function rustType(text: string, id: string, root: string, schema: SchemaV1, location: string): TypeRef {
  const structs = new Map([...text.matchAll(/^pub struct (\w+) \{\n([^]*?)^\}/gm)].map(m => [m[1], m[2]]));
  const resolve = (raw: string, shape: SchemaV1, path: string): TypeRef => {
    const option = /^Option<(.+)>$/.exec(raw);
    if (option) {
      const inner = resolve(option[1], shape, path);
      return { name: 'Option<' + inner.name + '>', json: false, inner };
    }
    const vector = /^Vec<(.+)>$/.exec(raw);
    if (vector) {
      const element = resolve(vector[1], (shape.items ?? {}) as SchemaV1, path + '[]');
      return { name: 'Vec<' + element.name + '>', json: false, element };
    }
    if (raw === 'WireValue') return { name: 'crate::input::ssotcheck::WireValue', json: false, wire: true };
    if (['String', 'bool', 'i64', 'f64'].includes(raw)) return { name: raw, json: false };
    const block = structs.get(raw);
    if (block === undefined) throw new Error(path + ': SSOT の構造体を解決できません: ' + raw);
    const members: NonNullable<TypeRef['members']> = [];
    const ref: TypeRef = { name: 'crate::validators::types::' + id + '::' + raw, json: false, members };
    const required = new Set(shape.required as string[] | undefined);
    const properties = (shape.properties ?? {}) as Record<string, SchemaV1>;
    for (const match of block.matchAll(/^\s*pub (\S+): (.+), \/\/ (".*")$/gm)) {
      const key = JSON.parse(match[3]);
      if (key === '*' && !Object.hasOwn(properties, key)) {
        ref.rest = match[1];
        ref.optionalRest = match[2].endsWith(', Option<WireValue>>');
        continue;
      }
      const child = properties[key];
      if (!child) throw new Error(path + '.' + key + ': SSOT の欄に対応する宣言がありません');
      const inner = match[2].replace(/^Option<(.+)>$/, '$1');
      members.push({ name: key, field: match[1], optional: !required.has(key), nullable: Array.isArray(child.type),
        type: resolve(inner, child, path + '.' + key) });
    }
    if (members.length !== Object.keys(properties).length) throw new Error(path + ': SSOT の欄と宣言が一致しません');
    return ref;
  };
  return resolve(root, schema, location);
}

export async function compileHandlerPlan(context: ContextV1, lang: Language, modulePath: string) {
  const files: Record<string, string> = {};
  const units = new Map<string, { ref: TypeRef; schema: SchemaV1; id: string; name: string }>();
  const opaque = { name: jsonName[lang], json: true };
  function add(schema: SchemaV1, body = false): TypeRef {
    const value = shape(schema, context.schemas, new Set(), body ? 'body' : 'parameter');
    if (!value.type) return opaque;
    const key = JSON.stringify(value);
    const known = units.get(key);
    if (known) return known.ref;
    const id = 'field' + units.size;
    const name = 'Field' + units.size;
    const ref: TypeRef = { name, json: false };
    units.set(key, { ref, schema: value, id, name });
    files['contracts/' + id + '.contract.yaml'] = JSON.stringify({
      id, version: '1.0.0', typeName: name, authority: 'HTTP 入力の型', schema: value,
    });
    return ref;
  }
  function parameterType({ kind, itemKind, schema }: ParameterV1) {
    if (kind === 'array' && itemKind && itemKind !== 'object' && itemKind !== 'array' && !schema.prefixItems) {
      return add({ type: 'array', items: { type: itemKind } });
    }
    return add(kind && kind !== 'array' && kind !== 'object' ? { type: kind } : schema);
  }
  const field = (parameter: ParameterV1) => ({
    parameter, type: parameterType(parameter), optional: !parameter.required && !parameter.hasDefault,
    nullable: parameter.nullable,
  });
  const { remainingParameters } = presetHelpers([]);
  const overlays = new Map(context.overlays.map(o => [o.key, o]));
  function serviceParameters(route: ContextV1['routes'][number]) {
    const forwarded = new Map<string, ParameterV1>();
    for (const key of route.overlays) {
      for (const p of overlays.get(key)!.parameters) {
        if (p.in !== 'header') forwarded.set(p.in + ':' + p.name, p);
      }
    }
    return [...remainingParameters(route, context.overlays), ...forwarded.values()].map(field);
  }
  const plan: HandlerPlan = {
    operations: context.routes.map(route => ({
      route, parameters: serviceParameters(route),
      ...(route.body && { body: route.body.content.length === 1 ? add(route.body.content[0].schema ?? {}, true) : opaque }),
    })),
    hooks: context.overlays.map(o => ({
      key: o.key, name: o.name, parameters: o.parameters.map(field),
      ...(o.provides && { provides: add(o.provides) }),
    })),
  };
  const output = new Map<string, string>();
  if (!units.size) return { plan, output };
  const { compileBehaviors, contractTypes, memorySource } = await import('ssot-contracts');
  const source = memorySource({ files, config: { contracts: ['contracts'], instances: [] } });
  if (lang === 'ts') {
    output.set('handlerTypes.ts', contractTypes(source));
    for (const { ref, name } of units.values()) ref.name = "import('./handlerTypes.js')." + name;
    return { plan, output };
  }
  const packages = { go: modulePath + '/input', rust: 'crate::input', php: 'Checks', python: undefined };
  await compileBehaviors(source, { out: 'types', lang, package: packages[lang] });
  const locations = new Map<TypeRef,string>();
  for (const op of [...plan.operations, ...plan.hooks]) {
    const location = 'route' in op ? op.route.operationId : op.key;
    const type = 'route' in op ? op.body : op.provides;
    if (type) locations.set(type, location);
    for (const field of op.parameters) locations.set(field.type, location + '.' + field.parameter.name);
  }
  const modules: string[] = [];
  for (const { ref, schema, id, name } of units.values()) {
    const file = `types/${lang === 'php' ? name : id}/gen.${suffix[lang]}`;
    const text = source.readText(file);
    const type = alias(lang, text);
    if (lang === 'rust') {
      Object.assign(ref, rustType(text, id, type, schema, locations.get(ref) ?? id));
      if (!ref.members && !type.includes('WireValue') && !text.includes('pub struct ')) continue;
    } else if (lang === 'php') {
      const names = new Map([...text.matchAll(/^\s*"(\w+)" => "(.+)",$/gm)].map(m => [m[1], m[2]]));
      const expand = (value: string): string => value.replace(/\b\w+\b(?!\??:)/g, key =>
        names.has(key) ? expand(names.get(key)!) : key);
      ref.name = expand(type);
      continue;
    } else if (lang === 'go') {
      Object.assign(ref, goType(text, id, type, schema, locations.get(ref) ?? id));
      if (!ref.name.includes(id + '.')) continue;
    } else if (type !== name && !(lang === 'python' && text.includes('_bc_typing.TypedDict('))) {
      ref.name = type;
      continue;
    }
    ref.module = id;
    if (lang === 'python') {
      const declarations = text.split('\n').filter(line => /^\w+ = _bc_typing\.TypedDict\(/.test(line) || line.startsWith('Self = '));
      output.set(file, ['import typing as _bc_typing', '', ...declarations, ''].join('\n'));
    } else output.set(file, lang === 'go' ? goDeclarations(text, id, modulePath) : text);
    if (lang === 'go') {
      if (ref.members) ref.name = id + '.Self';
    } else if (lang === 'python') {
      ref.name = name;
    } else {
      modules.push(`#[path = "${id}/gen.rs"] pub mod ${id};`);
      if (ref.members) ref.name = 'crate::validators::types::' + id + '::Self_';
    }
  }
  if (modules.length) output.set('types/mod.rs', modules.join('\n') + '\n');
  return { plan, output };
}
