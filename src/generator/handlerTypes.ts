import type { ContextV1, ParameterV1, SchemaV1 } from '../generated/composition/types.js';
import type { HandlerPlan, TypeRef } from './handlerPlan.js';
import { presetHelpers } from './presetHelpers.js';

type Language = 'go' | 'rust' | 'php' | 'python';
const jsonName = { go: 'any', rust: 'serde_json::Value', php: 'mixed', python: 'object' };
const suffix = { go: 'go', rust: 'rs', php: 'php', python: 'py' };

// 型を共有するため、検査制約は既存の validationPlan に残し、型を決める部分だけを集める。
function shape(schema: SchemaV1, schemas: ContextV1['schemas'], parents = new Set<SchemaV1>()): SchemaV1 {
  if (parents.has(schema)) return {};
  const seen = new Set(parents).add(schema);
  if (typeof schema.$ref === 'string' && schema.$ref.startsWith('#/components/schemas/')) {
    const name = schema.$ref.slice(21).replaceAll('~1', '/').replaceAll('~0', '~');
    return shape(schemas[name] ?? {}, schemas, seen);
  }
  if (Array.isArray(schema.allOf) && schema.allOf.length === 1) return shape(schema.allOf[0], schemas, seen);
  const type = Array.isArray(schema.type) ? schema.type.filter(t => t !== 'null') : [schema.type];
  if (type.length !== 1) return {};
  if (type[0] === 'array') return { type: 'array', items: shape((schema.items ?? {}) as SchemaV1, schemas, seen) };
  if (type[0] === 'object' && schema.properties) {
    const properties: SchemaV1 = {};
    const required = new Set(schema.required as string[] | undefined);
    for (const [key, child] of Object.entries(schema.properties as Record<string, SchemaV1>)) {
      const field = shape(child, schemas, seen);
      const nullable = Array.isArray(child.type) && child.type.includes('null');
      if (child.default !== undefined) required.add(key);
      Object.defineProperty(properties, key, { enumerable: true,
        value: nullable && !required.has(key) ? {} : nullable && field.type ? { ...field, type: [field.type, 'null'] } : field });
    }
    return { type: 'object', properties, required: [...required], ...(schema.additionalProperties === false && { additionalProperties: false }) };
  }
  return ['string', 'integer', 'number', 'boolean'].includes(type[0] as string) ? { type: type[0] } : {};
}

// ssot の公開する Self 別名を参照し、言語別の Schema → 型変換表を持たない。
function alias(lang: Language, text: string) {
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

// Schema の数値は既に number。境界そのものに丸まった値は範囲内と断定しない。
export function int64Bounded(parameter: ParameterV1, schemas: ContextV1['schemas']): boolean {
  if (parameter.kind !== 'integer') return false;
  const seen = new Set<SchemaV1>();
  function bounded(schema: SchemaV1): boolean {
    if (seen.has(schema)) return false;
    seen.add(schema);
    const { minimum, maximum, $ref, allOf } = schema;
    if (typeof minimum === 'number' && typeof maximum === 'number' &&
        minimum > -(2 ** 63) && minimum <= maximum && maximum < 2 ** 63) return true;
    if (typeof $ref === 'string' && $ref.startsWith('#/components/schemas/')) {
      const target = schemas[$ref.slice(21).replaceAll('~1', '/').replaceAll('~0', '~')];
      if (target && bounded(target)) return true;
    }
    return Array.isArray(allOf) && allOf.some(child => child && typeof child === 'object' && bounded(child));
  }
  return bounded(parameter.schema);
}

export async function compileHandlerPlan(context: ContextV1, lang: Language, modulePath: string) {
  const files: Record<string, string> = {};
  const units = new Map<string, { ref: TypeRef; schema: SchemaV1; id: string; name: string }>();
  const opaque = { name: jsonName[lang], json: true };
  function add(schema: SchemaV1): TypeRef {
    const value = shape(schema, context.schemas);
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
  const field = (parameter: ParameterV1) => ({
    parameter, type: add(parameter.schema), optional: !parameter.required && !parameter.hasDefault,
    nullable: parameter.nullable, int64Bounded: int64Bounded(parameter, context.schemas),
  });
  const { remainingParameters } = presetHelpers([]);
  const plan: HandlerPlan = {
    operations: context.routes.map(route => ({
      route, parameters: remainingParameters(route, context.overlays).map(field),
      ...(route.body && { body: route.body.content.length === 1 ? add(route.body.content[0].schema ?? {}) : opaque }),
    })),
    hooks: context.overlays.map(o => ({
      key: o.key, name: o.name, parameters: o.parameters.map(field),
      ...(o.provides && { provides: add(o.provides) }),
    })),
  };
  const output = new Map<string, string>();
  if (!units.size) return { plan, output };
  const { compileBehaviors, memorySource } = await import('ssot-contracts');
  const source = memorySource({ files, config: { contracts: ['contracts'], instances: [] } });
  const packages = { go: modulePath + '/checks', rust: 'crate::validators::checks', php: 'Checks', python: undefined };
  await compileBehaviors(source, { out: 'types', lang, package: packages[lang] });
  const modules: string[] = [];
  for (const { ref, schema, id, name } of units.values()) {
    const file = `types/${lang === 'php' ? name : id}/gen.${suffix[lang]}`;
    const text = source.readText(file);
    const type = alias(lang, text);
    if (type !== name) {
      ref.name = type;
      continue;
    }
    if (lang === 'php') {
      ref.name = text.split('"' + name + '" => "')[1]?.split('",\n')[0] ?? opaque.name;
      continue;
    }
    ref.module = id;
    output.set(file, text);
    if (lang === 'go') {
      ref.name = id + '.Self';
      ref.decoder = 'Decode' + name + 'Wire';
    } else if (lang === 'python') {
      ref.name = name;
    } else {
      modules.push(`#[path = "${id}/gen.rs"] pub mod ${id};`);
      ref.name = 'crate::validators::types::' + id + '::Self_';
      const members: NonNullable<TypeRef['members']> = [];
      const required = new Set(schema.required as string[] | undefined);
      const properties = schema.properties as Record<string, SchemaV1>;
      const block = text.split('pub struct ' + name + ' {')[1]?.split('\n}')[0] ?? '';
      for (const match of block.matchAll(/^\s*pub (\S+): (.+), \/\/ (".*")$/gm)) {
        const key = JSON.parse(match[3]);
        if (key === '*' && !Object.hasOwn(properties, key)) { ref.rest = match[1]; continue; }
        const child = properties[key];
        const raw = match[2].replace(/^Option<(.+)>$/, '$1');
        members.push({ name: key, field: match[1], optional: !required.has(key), nullable: Array.isArray(child.type),
          type: { name: raw, json: !child.type } });
      }
      if (members.length !== Object.keys(properties).length) throw new Error('Missing ssot fields for ' + name);
      ref.members = members;
    }
  }
  if (modules.length) output.set('types/mod.rs', modules.join('\n') + '\n');
  return { plan, output };
}
