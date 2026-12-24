import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from 'js-yaml';
import { goDeclarations, goType } from "./goBody.js";
import type { ContextV1, ParameterV1, RouteV1, SchemaV1 } from '../generated/composition/types.js';
import { dereference, member, nullableReference, presenceShapes, references, TYPE_REFERENCE, type HandlerPlan, type Member, type OperationResponses, type ResponseVariant, type TypeRef } from './handlerPlan.js';
import { presetHelpers } from './presetHelpers.js';
import { bodyMedia } from '../generated/input/ts/input.js';
import { identifier } from '../generated/routing/index.js';
import { lowestSuccess } from '../types.js';

type Language = 'go' | 'rust' | 'php' | 'python' | 'ts';
const jsonName = { go: 'any', rust: 'serde_json::Value', php: 'mixed', python: 'object', ts: 'unknown' };
const suffix = { go: 'go', rust: 'rs', php: 'php', python: 'py' };
/**
 * 省略と null の両方を許す欄は、どの言語でも型を付ける。言語の型で欠けと null を分けられる言語（TypeScript・Python・PHP）は
 * その型（省略できて null も入る型）で表し、分けられない Go と Rust は leaf の Nullable（欠け・null・値）で表す。
 */
function nativeOptionalNull(lang: Language) {
  return lang === 'ts' || lang === 'python' || lang === 'php';
}

interface ShapeOptions {
  /** 省略と null の両方を許す欄を言語の型で表す（偽なら Nullable の印を付ける） */
  typed?: boolean;
  /** 型を決められずに型の無い値にした所 */
  warn?: (reason: string) => void;
  /**
   * 入れ子の位置の component の型。その component の契約を名指す x-ssot-type を返す（同じ component は 1 つの型になる）。
   * 自分を指す component（作っている途中の component）では undefined を返し、その位置は型の無い値にする。
   */
  component?: (name: string) => SchemaV1 | undefined;
}

// 型を共有するため、検査制約はplanInputValidation に残し、型を決める部分だけを集める。
// 本文に default は補わない。整数の変換では、省略・null をともに許す欄でも元の型を使う。
function shape(schema: SchemaV1, schemas: ContextV1['schemas'], parents = new Set<SchemaV1>(),
  mode: 'parameter' | 'body' | 'integers' = 'parameter', options: ShapeOptions = {}, nested = false): SchemaV1 {
  if (parents.has(schema)) {
    options.warn?.('recursive schema');
    return {};
  }
  const seen = new Set(parents).add(schema);
  if (typeof schema.$ref === 'string' && schema.$ref.startsWith('#/components/schemas/')) {
    const name = schema.$ref.slice(21).replaceAll('~1', '/').replaceAll('~0', '~');
    if (nested && options.component) {
      const reference = options.component(name);
      if (reference) return reference;
      options.warn?.('recursive schema');
      return {};
    }
    return shape(schemas[name] ?? {}, schemas, seen, mode, options, nested);
  }
  if (Array.isArray(schema.allOf) && schema.allOf.length === 1) return shape(schema.allOf[0], schemas, seen, mode, options, nested);
  // null と 1 つの型の anyOf・oneOf は、null を許すその型にする。
  const choices = (schema.anyOf ?? schema.oneOf) as SchemaV1[] | undefined;
  if (Array.isArray(choices) && choices.length === 2 && choices.some(c => c.type === 'null') && mode !== 'integers') {
    const value = shape(choices.find(c => c.type !== 'null')!, schemas, seen, mode, options, nested);
    if (typeof value[TYPE_REFERENCE] === 'string') return { anyOf: [value, { type: 'null' }] };
    return typeof value.type === 'string' ? { ...value, type: [value.type, 'null'] } : value;
  }
  const type = Array.isArray(schema.type) ? schema.type.filter(t => t !== 'null') : [schema.type];
  if (type.length !== 1) return {};
  const declared = mode !== 'parameter' && Array.isArray(schema.type) && schema.type.includes('null') ? [type[0], 'null'] : type[0];
  // 位置ごとに型が違う一覧は、要素の型を決めない。
  if (type[0] === 'array') {
    if (Array.isArray(schema.prefixItems)) options.warn?.('prefixItems');
    return { type: declared, items: Array.isArray(schema.prefixItems) ? {} : shape((schema.items ?? {}) as SchemaV1, schemas, seen, mode, options, true) };
  }
  if (type[0] === 'object' && schema.properties) {
    const properties: SchemaV1 = {};
    const required = new Set(schema.required as string[] | undefined);
    for (const [key, child] of Object.entries(schema.properties as Record<string, SchemaV1>)) {
      const field = shape(child, schemas, seen, mode, options, true);
      const nullable = Array.isArray(field.type) || (Array.isArray(child.type) && child.type.includes('null')) || !!nullableReference(field);
      if (child.default !== undefined && mode === 'parameter') required.add(key);
      const value = nullable && typeof field.type === 'string' ? { ...field, type: [field.type, 'null'] }
        : nullable && typeof field[TYPE_REFERENCE] === 'string' ? { anyOf: [field, { type: 'null' }] } : field;
      if (mode !== 'integers' && !options.typed && nullable && !required.has(key)) {
        // Go と Rust は、省略できて null を許す値として型を作り、欄の型を Nullable に替える（goDeclarations・rustDeclarations）。
        presenceShapes.add(value);
      }
      Object.defineProperty(properties, key, { enumerable: true, value });
    }
    // 宣言した additionalProperties は、応答で rest の欄を書く印として残す。
    const additional = schema.additionalProperties;
    const rest = additional === false ? { additionalProperties: false }
      : additional === undefined || mode === 'integers' ? {}
      : typeof additional === 'object' ? { additionalProperties: shape(additional as SchemaV1, schemas, seen, mode, options, true) }
      : { additionalProperties: true };
    return { type: declared, properties, required: [...required], ...rest };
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
  // PHP の型は二重引用符の文字列で出るため、文字列の逃がし（逆斜線・二重引用符・ドル記号）を戻す。
  const value = lang === 'php' ? phpUnquote(pattern.exec(text)?.[1]) : pattern.exec(text)?.[1];
  if (!value) throw new Error(`Missing ssot Self declaration for ${lang}`);
  return value;
}

// SSOT の出力に現れる型名と欄の対応を、生成時に同じモジュールの中で解決する。欄の省略・null・区切りは structure が決める。
function rustType(text: string, id: string, root: string, schema: SchemaV1, location: string): TypeRef {
  const structs = new Map([...text.matchAll(/^pub struct (\w+) \{\n([^]*?)^\}/gm)].map(m => [m[1], m[2]]));
  const aliases = new Map([...text.matchAll(/^pub type (\w+) = (.+);$/gm)].map(m => [m[1], m[2]]));
  const resolve = (raw: string, given: SchemaV1, path: string): TypeRef => {
    // component の位置は、その component の形で解く。
    const shape = (dereference(given)?.schema ?? given) as SchemaV1;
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
    if (block === undefined && aliases.has(raw)) return resolve(aliases.get(raw)!, given, path);
    if (block === undefined) throw new Error(path + ': SSOT の構造体を解決できません: ' + raw);
    const members: Member[] = [];
    const ref: TypeRef = { name: 'crate::validators::types::' + id + '::' + raw, json: false, members };
    const properties = (shape.properties ?? {}) as Record<string, SchemaV1>;
    for (const match of block.matchAll(/^\s*pub (\S+): (.+), \/\/ (".*")$/gm)) {
      const key = JSON.parse(match[3]);
      if (key === '*' && !Object.hasOwn(properties, key)) {
        ref.rest = match[1];
        // additionalProperties に schema を書いた欄の値は、その型で読み書きする（Go の goType と同じ）。
        const value = /^std::collections::BTreeMap<String, (.+)>$/.exec(match[2])?.[1] ?? '';
        ref.optionalRest = value.startsWith('Option<');
        const extra = shape.additionalProperties;
        // null を許す値は Option<T> のまま解く（読み取りと書き出しは Option の型で扱う）。
        if (value && !value.includes('WireValue') && extra && typeof extra === 'object') ref.restType = resolve(value, extra as SchemaV1, path + '.*');
        continue;
      }
      const child = properties[key];
      if (!child) throw new Error(path + '.' + key + ': SSOT の欄に対応する宣言がありません');
      const inner = match[2].replace(/^Option<(.+)>$/, '$1');
      members.push(member(key, match[1], resolve(inner, child, path + '.' + key)));
    }
    if (members.length !== Object.keys(properties).length) throw new Error(path + ': SSOT の欄と宣言が一致しません');
    return ref;
  };
  return resolve(root, schema, location);
}



// rustType が記録した欄（省略と null の両方を許す欄）の型を、Option<T> から Nullable<T> に替える。
function rustDeclarations(text: string, nullable: Map<string, Set<string>>) {
  if (!nullable.size) return text;
  return text.replace(/^pub struct (\w+) \{\n([^]*?)^\}/gm, (block, name: string) => {
    const keys = nullable.get(name);
    if (!keys) return block;
    return block.replace(/^(\s*pub \S+: )Option<(.+)>(, \/\/ (".*"))$/gm, (line, head, type, tail, key) =>
      keys.has(JSON.parse(key)) ? head + 'crate::input::json::Nullable<' + type + '>' + tail : line);
  });
}

// 構造体の宣言の中の型の名前だけを付け直す。欄名の注記（// "key"）は変えない。
function renameTypes(text: string, names: Map<string, string>) {
  if (!names.size) return text;
  const pattern = new RegExp('\\b(' + [...names.keys()].join('|') + ')\\b', 'g');
  return text.split('\n').map(line => {
    const at = line.indexOf('//');
    const code = at < 0 ? line : line.slice(0, at);
    return code.replace(pattern, raw => names.get(raw)!) + (at < 0 ? '' : line.slice(at));
  }).join('\n');
}

// Go と Rust の構造体に、ssot の型の名前（internal）を入れる。利用者の名前（public）は structure が入れている。
// Go は package generated の別名を使うため、型の名前を public にし、入れ子の型の名前からも package を外す。
function publish(ref: TypeRef, lang: 'go' | 'rust', id: string, nested: TypeRef[]) {
  const prefix = typePrefix(lang, id);
  // null を許す本文は、中の構造体が利用者の名前を持ち、本文の型はその null を許す形（*T・Option<T>）にする。
  if (ref.inner?.members) delete ref.public;
  if (ref.public) ref.internal = ref.name;
  for (const t of walk(ref)) {
    if (t !== ref && t.members && t.public) {
      t.internal = t.name;
      nested.push(t);
    }
    if (lang === 'go') t.name = t.name.replaceAll(prefix, '');
  }
  if (lang === 'go' && ref.public) ref.name = ref.public;
}

const typePrefix = (lang: 'go' | 'rust', id: string) => lang === 'go' ? id + '.' : 'crate::validators::types::' + id + '::';

/** 型の木の TypeRef を、親から子の順に 1 回ずつ並べる。 */
function walk(ref: TypeRef): TypeRef[] {
  const seen = new Set<TypeRef>();
  const visit = (t: TypeRef | undefined): TypeRef[] => {
    if (!t || seen.has(t)) return [];
    seen.add(t);
    return [t, ...(t.members ?? []).flatMap(m => visit(m.type)), ...visit(t.element), ...visit(t.inner), ...visit(t.restType)];
  };
  return visit(ref);
}

/** structure が付けた利用者の名前を、ssot の構造体の名前との対応にする（Go・Rust・Python）。 */
function structNames(ref: TypeRef, prefix: string) {
  const names = new Map<string, string>();
  for (const t of walk(ref)) {
    const raw = t.name.startsWith(prefix) ? t.name.slice(prefix.length) : '';
    if (t.members && t.public && raw && !names.has(raw)) names.set(raw, t.public);
  }
  return names;
}

/** structure が付けた Nullable の印を、構造体ごとの欄の名前にする（goDeclarations・rustDeclarations が使う）。 */
function nullableFields(ref: TypeRef, prefix: string) {
  const fields = new Map<string, Set<string>>();
  for (const t of walk(ref)) {
    const keys = (t.members ?? []).filter(m => m.presence).map(m => m.name);
    if (keys.length && t.name.startsWith(prefix)) fields.set(t.name.slice(prefix.length), new Set(keys));
  }
  return fields;
}

/** Python の ssot の出力の TypedDict を、shape の位置ごとの型の木にする（名前は付けない。名前は structure が付ける）。 */
function pythonType(text: string, schema: SchemaV1, root: string): TypeRef {
  const dicts = new Map([...text.matchAll(/^(\w+) = _bc_typing\.TypedDict\("\w+", \{(.*)\}\)$/gm)].map(m => [m[1], m[2]]));
  const resolve = (type: string, given: SchemaV1): TypeRef => {
    const node = (dereference(given)?.schema ?? given) as SchemaV1;
    const kinds = Array.isArray(node.type) ? node.type : [node.type];
    if (kinds.includes('array')) return { name: '', json: false, element: resolve(type, (node.items ?? {}) as SchemaV1) };
    const raw = [...type.matchAll(/\b\w+\b/g)].map(m => m[0]).find(word => dicts.has(word));
    if (!kinds.includes('object') || !node.properties || !raw) return { name: '', json: false };
    const entries = new Map([...dicts.get(raw)!.matchAll(/"((?:[^"\\]|\\.)*)": (.*?)(?=, "(?:[^"\\]|\\.)*": |$)/g)]
      .map(m => [JSON.parse('"' + m[1] + '"'), m[2]]));
    const properties = node.properties as Record<string, SchemaV1>;
    const extra = node.additionalProperties;
    return { name: raw, json: false,
      members: Object.entries(properties).map(([key, child]) => member(key, key, resolve(entries.get(key) ?? '', child))),
      ...(extra && typeof extra === 'object' ? { restType: resolve(dicts.get(raw)!, extra as SchemaV1) } : {}) };
  };
  // 単位の型が TypedDict でない時（一覧など）は、型の別名（Name = ...）で宣言される。
  return resolve(new RegExp('^' + root + ' = (?!_bc_typing\\.TypedDict)(.+)$', 'm').exec(text)?.[1] ?? root, schema);
}
/** component の位置の型（structure が付ける）。名前の照らしと別名は、その component の単位で行う。 */
const componentRefs = new WeakSet<TypeRef>();
// 欄の並び・省略・null・区切りと値の種類と、入れ子の型の利用者の名前を、shape から一度だけ決める。
// 入れ子の object は親の名前＋欄の名前（pascal）、一覧の要素は親の名前＋Item、additionalProperties の値は親の名前＋Value。
// Go と Rust の欄名と型は SSOT の出力から入っている。
function structure(schema: SchemaV1, ref: TypeRef, name?: string) {
  if (ref.json) return;
  // component の位置は、その component の形と名前で決める（同じ component は 5 言語とも 1 つの型）。
  const found = dereference(schema);
  if (found) {
    if (found.nullable) ref.nullable = true;
    componentRefs.add(ref.inner ?? ref);
    structure(found.schema, ref, found.name);
    return;
  }
  const types = Array.isArray(schema.type) ? schema.type : [schema.type];
  const kind = types.find(t => t !== 'null') as TypeRef['kind'] | undefined;
  const target = ref.inner ?? ref;
  if (!kind) return;
  target.kind = kind;
  ref.kind = kind;
  if (types.includes('null')) ref.nullable = true;
  if (kind === 'array') {
    target.element ??= { name: '', json: false };
    structure((schema.items ?? {}) as SchemaV1, target.element, name && name + 'Item');
    return;
  }
  if (kind !== 'object' || !schema.properties) return;
  if (name) target.public = name;
  const properties = schema.properties as Record<string, SchemaV1>;
  const required = new Set(schema.required as string[] | undefined);
  const known = new Map((target.members ?? []).map(m => [m.name, m]));
  const names = Object.keys(properties);
  const optional = (name: string) => presenceShapes.has(properties[name]) || !required.has(name);
  const first = names.findIndex(name => !optional(name));
  target.members = names.map((key, i) => {
    const child = properties[key];
    const m = known.get(key) ?? member(key, key, Object.keys(child).length ? { name: '', json: false } : { name: '', json: true });
    m.key = JSON.stringify(key) + ':';
    m.optional = optional(key);
    m.nullable = presenceShapes.has(child) || Array.isArray(child.type) || !!nullableReference(child);
    if (presenceShapes.has(child)) m.presence = true;
    m.comma = first < 0 || i < first ? 'written' : i === 0 ? 'none' : i === first ? 'written' : 'always';
    structure(child, m.type, name && name + identifier(key, 'pascal'));
    return m;
  });
  if (first !== 0) target.firstFlag = true;
  const additional = schema.additionalProperties;
  if (additional === true || (additional !== null && typeof additional === 'object')) target.restDeclared = true;
  if (additional !== null && typeof additional === 'object' && Object.keys(additional).length) {
    target.restType ??= { name: '', json: false };
    structure(additional as SchemaV1, target.restType, name && name + 'Value');
  }
}

const NO_CONTENT = new Set([204, 205, 304]);

// @implements FR-124
// 応答の宣言から、返りの形と変種を決める。言語の書き手はこの結果だけを読む。
function planResponses(route: RouteV1, base: string, add: (schema: SchemaV1, name: string) => TypeRef,
  schemas: ContextV1['schemas']): OperationResponses {
  const keys = route.responses.map(r => r.status);
  const success = lowestSuccess(keys) ?? ['2XX', 'default'].find(key => keys.includes(key));
  const fixed = keys.filter(key => /^[1-5][0-9]{2}$/.test(key)).map(Number);
  const variants = route.responses.map(({ status: key, content }): ResponseVariant => {
    const location = `${route.operationId} response ${key}`;
    let variant: Pick<ResponseVariant, 'status' | 'range' | 'suffix'>;
    if (/^[1-5][0-9]{2}$/.test(key)) variant = { status: Number(key), suffix: key };
    else if (/^[1-5]XX$/.test(key)) {
      const min = Number(key[0]) * 100;
      variant = { range: { min, max: min + 99, except: fixed.filter(code => code >= min && code <= min + 99) }, suffix: key };
    } else if (key === 'default') variant = { suffix: 'Default' };
    else throw new Error(`${location}: '${key}' is not a status code, a range (such as 4XX) or default.`);
    if (content.length && variant.status !== undefined && (variant.status < 200 || NO_CONTENT.has(variant.status))) {
      throw new Error(`${location} declares content, which a ${variant.status} response cannot carry. Remove the content.`);
    }
    if (!content.length) return { key, ...variant, body: { kind: 'none' } };
    const single = content.length === 1 ? content[0].mediaType : undefined;
    if (content.some(c => c.streamEvent)) {
      console.warn(`Warning: ${location}: preset does not write a stream; the service returns the framework response.`);
      return { key, ...variant, body: { kind: 'raw', stream: true, ...(single && { mediaType: single }) } };
    }
    const json = content.filter(c => bodyMedia(true, c.mediaType).decoder === 'json');
    if (!json.length) {
      console.warn(`Warning: ${location}: preset does not write ${content.map(c => `'${c.mediaType}'`).join(', ')}; ` +
        'the service returns the framework response.');
      return { key, ...variant, body: { kind: 'raw', stream: false, ...(single && { mediaType: single }) } };
    }
    if (json.some(c => JSON.stringify(c.schema ?? {}) !== JSON.stringify(json[0].schema ?? {}))) {
      console.warn(`Warning: ${location}: preset writes the body as '${json[0].mediaType}', the first of its JSON media types.`);
    }
    const name = base + (key === success ? '' : variant.suffix) + 'Response';
    const type = add(json[0].schema ?? {}, name);
    if (type.json && combines(json[0].schema ?? {}, schemas)) {
      console.warn(`Warning: ${location}: preset cannot type the body; it writes the value as it is.`);
    }
    // Fastify が JSON の media type に charset を足すため、5 言語とも同じ字にする。
    const contentType = /;\s*charset=/i.test(json[0].mediaType) ? json[0].mediaType : json[0].mediaType + '; charset=utf-8';
    return { key, ...variant, body: { kind: 'json', mediaType: json[0].mediaType, contentType, type } };
  });
  if (variants.length === 1) {
    const [only] = variants;
    return { form: 'value', variants: [{ ...only, status: only.status ?? 200, range: undefined }] };
  }
  return { form: 'union', variants };
}

/** 操作の名前。Service をまたいで重なる時だけ Service の名前を前に付け、番号は使わない。 */
function operationNames(routes: RouteV1[]) {
  const pascal = (name: string) => identifier(name, 'pascal');
  const count = new Map<string, number>();
  for (const route of routes) count.set(pascal(route.serviceMethod), (count.get(pascal(route.serviceMethod)) ?? 0) + 1);
  const names = new Map<RouteV1, string>();
  const used = new Map<string, string>();
  for (const route of routes) {
    const own = pascal(route.serviceMethod);
    const name = count.get(own)! > 1 ? pascal(route.service) + own : own;
    const other = used.get(name);
    if (other) throw new Error(`${route.operationId} and ${other} both name the type '${name}'. Rename one of the services or methods.`);
    used.set(name, route.operationId);
    names.set(route, name);
  }
  return names;
}
// 生成コードが公開する名前（利用者が字で書く API の型と関数）は利用者の型の名前に使えない。生成コードが内部で取り込む名前は別名にして重ならないようにする。
const FIXED_NAMES = new Set(['Response', 'Respond', 'Raw', 'Services', 'Service', 'Hooks', 'Handlers', 'Http', 'Error',
  'Result', 'Request', 'Call', 'Outcome', 'Value', 'WireValue', 'NewHandler']);

// ssot・BC と生成コードが型の宣言や検査の文で経路を付けずに使う名前（Rust の Option・Vec、Python の組み込みの例外）。
// micro の側で経路を付けられないため、利用者の型の名前に使えない。
const SSOT_TYPE_NAMES = new Set(['Option', 'Vec', 'Exception', 'ValueError', 'TypeError', 'RecursionError', 'OverflowError']);

const COMPONENT = '#/components/schemas/';
function componentName(schema: SchemaV1): string | undefined {
  const ref = typeof schema.$ref === 'string' ? schema.$ref : undefined;
  if (!ref?.startsWith(COMPONENT) || ref.slice(COMPONENT.length).includes('/')) return undefined;
  return ref.slice(COMPONENT.length).replaceAll('~1', '/').replaceAll('~0', '~');
}


/** 型を 1 つに決められない宣言（oneOf・anyOf・2 つ以上の allOf・複数の型）。自由な object は含めない。 */
function combines(schema: SchemaV1, schemas: ContextV1['schemas']): boolean {
  const name = componentName(schema);
  if (name !== undefined) return combines(schemas[name] ?? {}, schemas);
  const types = Array.isArray(schema.type) ? schema.type.filter(t => t !== 'null') : [];
  return Array.isArray(schema.oneOf) || Array.isArray(schema.anyOf) || types.length > 1 ||
    (Array.isArray(schema.allOf) && schema.allOf.length > 1);
}
function hasObject(schema: SchemaV1): boolean {
  if (dereference(schema)) return true;
  const types = Array.isArray(schema.type) ? schema.type : [schema.type];
  if (types.includes('object')) return true;
  return types.includes('array') && hasObject((schema.items ?? {}) as SchemaV1);
}

export async function compileHandlerPlan(context: ContextV1, lang: Language, modulePath: string) {
  const files: Record<string, string> = {};
  const units = new Map<string, { ref: TypeRef; schema: SchemaV1; id: string; name: string }>();
  const named = new Map<string, string>();
  const opaque = { name: jsonName[lang], json: true };
  const typed = nativeOptionalNull(lang);
  // 作っている途中の component（自分を指す component の位置は型の無い値にする）。
  const building = new Set<string>();
  const unitOf = new Map<TypeRef, { ref: TypeRef; schema: SchemaV1; id: string; name: string }>();
  // 入れ子の位置の component は、その component の単位を名指す x-ssot-type にする（同じ component は 1 つの型）。
  const component = (body: boolean) => (name: string): SchemaV1 | undefined => {
    if (building.has(name)) return undefined;
    const ref = add({ $ref: COMPONENT + name.replaceAll('~', '~0').replaceAll('/', '~1') }, body, name);
    const unit = unitOf.get(ref);
    if (!unit) return {};
    const reference = { [TYPE_REFERENCE]: unit.id + '@1.0.0' };
    references.set(reference, { schema: unit.schema, name: unit.ref.public ?? unit.name });
    return reference;
  };
  // 名前は、外から書く型（object を含む型）だけに付ける。スカラーとその一覧は形だけで寄せる。
  function add(schema: SchemaV1, body = false, given?: string): TypeRef {
    const own = componentName(schema);
    if (own) building.add(own);
    let value: SchemaV1;
    try {
      value = shape(schema, context.schemas, new Set(), body ? 'body' : 'parameter', {
        typed, component: component(body),
        warn: reason => console.warn(`Warning: ${given ?? 'parameter'}: preset cannot type a ${reason}; it carries the value as it is.`),
      });
    } finally {
      if (own) building.delete(own);
    }
    if (!value.type) return opaque;
    const public_ = hasObject(value) ? own ?? given : undefined;
    // Nullable にする欄は、同じ JSON の形でも別の型にする。
    const key = (public_ ?? '') + '\0' + JSON.stringify(value, (_, v) => v && typeof v === 'object' && presenceShapes.has(v) ? { nullable: true, ...v } : v);
    const known = units.get(key);
    if (known) return known.ref;
    const pascal = public_ && identifier(public_, 'pascal');
    if (pascal && FIXED_NAMES.has(pascal)) {
      throw new Error(`The type '${public_}' would be named '${pascal}', which generated code uses. Rename the schema.`);
    }
    if (pascal) {
      // PHP の class の名前は大文字と小文字を区別しないため、名前の重なりも区別せずに比べる。
      const other = named.get(pascal.toLowerCase());
      if (other !== undefined) throw new Error(`The types '${other}' and '${public_}' both name the type '${pascal}' with different shapes. Rename one of them.`);
      named.set(pascal.toLowerCase(), public_!);
    }
    const id = 'field' + units.size;
    // ssot の型の名前は利用者の名前にする（契約の typeName の形に合わない名前と、名前の無い型は番号の名前）。
    const name = pascal && /^[A-Z][A-Za-z0-9]*$/.test(pascal) ? pascal : 'Field' + units.size;
    const ref: TypeRef = { name, json: false, ...(pascal && { public: pascal }) };
    const unit = { ref, schema: value, id, name };
    units.set(key, unit);
    unitOf.set(ref, unit);
    files['contracts/' + id + '.contract.yaml'] = JSON.stringify({
      id, version: '1.0.0', typeName: name, authority: 'HTTP の入力と応答の型', schema: value,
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
  const names = operationNames(context.routes);
  const hookNames = new Map<string, string>();
  for (const o of context.overlays) {
    const typeName = identifier(o.name, 'pascal');
    const other = [...hookNames].find(([, n]) => n === typeName)?.[0];
    if (other !== undefined) throw new Error(`The overlays '${other}' and '${o.key}' both name the hook '${typeName}'. Rename one of them.`);
    hookNames.set(o.key, typeName);
  }
  const plan: HandlerPlan = {
    operations: context.routes.map(route => {
      const base = names.get(route)!;
      return {
        route, name: base, parameters: serviceParameters(route),
        ...(route.body && { body: route.body.content.length === 1 ? add(route.body.content[0].schema ?? {}, true, base + 'Body') : opaque }),
        responses: planResponses(route, base, (schema, name) => add(schema, true, name), context.schemas),
        hooks: route.overlays.map(key => ({ key, name: base + hookNames.get(key)! + 'Hook' })),
      };
    }),
    hooks: context.overlays.map(o => ({
      key: o.key, name: o.name, typeName: hookNames.get(o.key)!, parameters: o.parameters.map(field),
      ...(o.provides && { provides: add(o.provides, false, hookNames.get(o.key)! + 'Provided') }),
    })),
    types: [],
  };
  // @implements FR-124
  // 計画が付ける型の名前（和・変種・前処理の引数）と、利用者の型の名前（component・インライン・入れ子）を、
  // 5 言語の予約語と生成コードの名前に照らす。どれか 1 つの言語と重なれば生成エラーにする（名前を 5 言語で同じにする）。
  function checkNames() {
    const reserved = reservedWords();
    const owner = new Map<string, string>();
    const claim = (name: string, by: string) => {
      const other = owner.get(name.toLowerCase());
      if (other !== undefined && other !== by) throw new Error(`${by} and ${other} both name the type '${name}'. Rename a schema, a property or an operation.`);
      if (FIXED_NAMES.has(name) || SSOT_TYPE_NAMES.has(name)) throw new Error(`${by} would name the type '${name}', which generated code uses. Rename it.`);
      if (reserved.has(name.toLowerCase())) throw new Error(`${by} would name the type '${name}', a reserved word of a generated language. Rename it.`);
      owner.set(name.toLowerCase(), by);
    };
    for (const op of plan.operations) {
      if (op.responses.form === 'union') {
        claim(op.name + 'Result', op.route.operationId);
        for (const v of op.responses.variants) claim(op.name + v.suffix, op.route.operationId);
      }
      for (const hook of op.hooks) claim(hook.name, op.route.operationId);
      // Rust が宣言する入力の型と、前処理が値を渡す型。Service の trait は Service の名前（pascal）。
      claim(op.name + 'Input', op.route.operationId);
      if (op.route.overlays.some(key => plan.hooks.find(h => h.key === key)?.provides)) claim(op.name + 'Provided', op.route.operationId);
      claim(identifier(op.route.service, 'pascal'), 'the service ' + op.route.service);
    }
    for (const hook of plan.hooks) claim(hook.typeName, hook.key);
    for (const { ref, id } of units.values()) {
      // 欄の名前 __proto__ は、5 言語で同じ JSON にできない（JavaScript の object の特別な名前）。予約語と同じく生成エラーにする。
      for (const t of walk(ref)) {
        if (t.members?.some(m => m.name === '__proto__')) throw new Error(`${ref.public ?? id} declares the property '__proto__', which generated code cannot carry in every language. Rename it.`);
      }
      // null を許す本文の単位は、中の構造体が利用者の名前を持つ（publish）。
      const root = ref.public ?? ref.inner?.public;
      if (!root) continue;
      claim(root, root);
      // 同じ単位の中でも、別の位置の 2 つの入れ子が同じ名前になれば重なりとする（例: 欄 bC と、欄 b の中の欄 c）。
      const local = new Map<string, TypeRef>();
      for (const t of walk(ref)) {
        // component の位置の型は、その component の単位の名前として照らす。
        if (t === ref || !t.members || !t.public || t.public === root || componentRefs.has(t)) continue;
        const other = local.get(t.public.toLowerCase());
        if (other && other !== t) throw new Error(`Two nested types in '${root}' both name the type '${t.public}'. Rename a property.`);
        local.set(t.public.toLowerCase(), t);
        claim(t.public, root + ' (' + id + ')');
      }
    }
  }
  const output = new Map<string, string>();
  // 入れ子の構造体のうち、利用者の名前を持つ物（Go と Rust）
  const nested: TypeRef[] = [];
  const finish = () => {
    for (const { ref, schema } of units.values()) structure(schema, ref, ref.public);
    checkNames();
    // 同じ component の型は、どの単位から届いても 1 つの名前で公開する。
    const seen = new Set<string>();
    plan.types = [...[...units.values()].map(u => u.ref).filter(ref => ref.public), ...nested]
      .filter(ref => !seen.has(ref.public!) && seen.add(ref.public!));
    return { plan, output };
  };
  if (!units.size) return finish();
  const { compileBehaviors, contractTypes, memorySource } = await import('ssot-contracts');
  // Go・Rust・Python は、全部の単位を名指す 1 つの契約（module）で型を作り、型の宣言を 1 つの module にまとめる。
  const single = lang === 'go' || lang === 'rust' || lang === 'python';
  if (single) {
    files['contracts/types.contract.yaml'] = JSON.stringify({ id: 'types', version: '1.0.0', typeName: 'Types', authority: 'HTTP の入力と応答の型',
      schema: { type: 'object', properties: Object.fromEntries([...units.values()].map(u => [u.id, { [TYPE_REFERENCE]: u.id + '@1.0.0' }])) } });
  }
  const source = memorySource({ files, config: { contracts: ['contracts'], instances: [] } });
  if (lang === 'ts') {
    output.set('handlerTypes.ts', contractTypes(source));
    for (const { ref, name } of units.values()) ref.name = "import('./handlerTypes.js')." + name;
    return finish();
  }
  const packages = { go: modulePath + '/input', rust: 'crate::input', php: 'Checks', python: undefined };
  await compileBehaviors(source, { out: 'types', lang, package: packages[lang], ...(single && { contract: ['types@1.0.0'] }) });
  const locations = new Map<TypeRef,string>();
  for (const op of [...plan.operations, ...plan.hooks]) {
    const location = 'route' in op ? op.route.operationId : op.key;
    const type = 'route' in op ? op.body : op.provides;
    if (type) locations.set(type, location);
    for (const field of op.parameters) locations.set(field.type, location + '.' + field.parameter.name);
  }
  if (lang === 'php') {
    for (const { ref, name } of units.values()) {
      const text = source.readText(`types/${name}/gen.php`);
      const names = new Map([...text.matchAll(/^\s*"(\w+)" => "(.+)",$/gm)].map(m => [m[1], phpUnquote(m[2])!]));
      const expand = (value: string): string => value.replace(/\b\w+\b(?!\??:)/g, key =>
        names.has(key) ? expand(names.get(key)!) : key);
      ref.name = expand(alias(lang, text));
    }
    return finish();
  }
  const id = 'types';
  const file = `types/${id}/gen.${suffix[lang]}`;
  const prefix = lang === 'python' ? '' : typePrefix(lang, id);
  const resolveUnit = (text: string, unit: { schema: SchemaV1; name: string; ref: TypeRef }) =>
    lang === 'python' ? pythonType(text, unit.schema, unit.name)
      : (lang === 'go' ? goType : rustType)(text, id, unit.name, unit.schema, locations.get(unit.ref) ?? unit.name);
  let text = source.readText(file);
  // 入れ子の構造体の名前を、structure が shape から付けた利用者の名前にする（ssot の番号の名前を出さない）。
  const renames = new Map<string, string>();
  for (const unit of units.values()) {
    if (!unit.ref.public) continue;
    const first = resolveUnit(text, unit);
    structure(unit.schema, first, unit.ref.public);
    for (const [raw, name] of structNames(first, prefix)) if (!renames.has(raw)) renames.set(raw, name);
  }
  text = renameTypes(text, renames);
  const nullable = new Map<string, Set<string>>();
  let typedUnits = 0;
  for (const unit of units.values()) {
    const { ref, schema, name } = unit;
    Object.assign(ref, resolveUnit(text, unit));
    structure(schema, ref, ref.public);
    for (const [struct, keys] of nullableFields(ref, prefix)) nullable.set(struct, new Set([...(nullable.get(struct) ?? []), ...keys]));
    if (lang === 'python') {
      // TypedDict と、その一覧の型だけを Python の module から取り込む（スカラーは Python の型の字のまま）。
      if (!walk(ref).some(t => t.members)) {
        ref.name = pythonScalar(text, name);
        continue;
      }
      ref.module = unit.id;
      ref.name = ref.public ?? name;
      output.set(`types/${unit.id}/gen.py`, `from ..${id}.gen import ${name} as Self\n`);
      typedUnits++;
      continue;
    }
    if (!ref.name.startsWith(prefix) && !ref.name.includes(prefix)) continue;
    ref.module = id;
    typedUnits++;
    publish(ref, lang, id, nested);
  }
  if (!typedUnits) return finish();
  if (lang === 'python') {
    const declarations = reachableDicts(text.split('\n').filter(line => /^\w+ = /.test(line) && !line.startsWith('EXPECTED_')));
    output.set(file, ['import typing as _bc_typing', '', ...declarations, ''].join('\n'));
  } else if (lang === 'go') {
    output.set(file, goDeclarations(text, id, modulePath, nullable));
  } else {
    output.set(file, rustDeclarations(text, nullable));
    output.set('types/mod.rs', `#[path = "${id}/gen.rs"] pub mod ${id};\n`);
  }
  return finish();
}

/** Python の ssot の出力で、TypedDict でない単位の型（スカラーの別名）の型の字。 */
function pythonScalar(text: string, name: string) {
  return new RegExp('^' + name + ' = (.+)$', 'm').exec(text)?.[1] ?? 'object';
}

const tables = path.resolve(path.dirname(fileURLToPath(import.meta.url)), path.basename(path.dirname(fileURLToPath(import.meta.url))) === 'generator' ? '../..' : '..', 'tables');
let reserved: Set<string> | undefined;
/** 5 言語の予約語の和（tables/<lang>/reserved.yaml。小文字で比べる）。 */
function reservedWords() {
  reserved ??= new Set((['go', 'rust', 'php', 'python', 'ts'] as const).flatMap(lang =>
    (load(fs.readFileSync(path.join(tables, lang, "reserved.yaml"), "utf8")) as unknown[]).map(word => String(word).toLowerCase())));
  return reserved;
}

/** Self から届く TypedDict の宣言だけを残す（Python の TypedDict は additionalProperties の値の型を持てず、その値の宣言はどこからも使われない）。 */
function reachableDicts(lines: string[]) {
  const byName = new Map(lines.map(line => [/^(\w+) = /.exec(line)![1], line]));
  const kept = new Set<string>();
  const visit = (name: string) => {
    if (kept.has(name) || !byName.has(name)) return;
    kept.add(name);
    for (const word of byName.get(name)!.slice(name.length + 3).match(/\b\w+\b/g) ?? []) visit(word);
  };
  visit('Self');
  return lines.filter(line => kept.has(/^(\w+) = /.exec(line)![1]));
}

/** PHP の二重引用符の文字列の中身を、元の字にする。 */
function phpUnquote(text: string | undefined) {
  return text?.replace(/\\([\\"$])/g, '$1');
}
