import type { planInputValidation } from './preset.js';
import type { SchemaV1 } from '../generated/composition/types.js';
import { member, presenceShapes, type TypeRef } from './handlerPlan.js';
import type { directObject } from './staticRustHelpers.js';
import { identifier } from '../generated/routing/index.js';

// 生成された Go の型名と欄名をそのまま使う。欠落と null の扱いは共通の shape が決める。
export function goType(text: string, id: string, root: string, schema: SchemaV1, location: string,
  nullable = new Map<string, Set<string>>(), names = new Map<string, string>(), typeName?: string): TypeRef {
  const structs = new Map([...text.matchAll(/^type (\w+) struct \{\n([^]*?)^\}/gm)].map(m => [m[1], m[2]]));
  // typeName は利用者の名前。入れ子の構造体は、親の名前と欄の名前（一覧の要素は Item）で名前を付ける。
  function resolve(raw: string, shape: SchemaV1, path: string, typeName?: string): TypeRef {
    if (raw.startsWith('*')) {
      const inner = resolve(raw.slice(1), shape, path, typeName);
      return { name: '*' + inner.name, json: false, inner };
    }
    if (raw.startsWith('[]')) {
      const element = resolve(raw.slice(2), (shape.items ?? {}) as SchemaV1, path + '[]', typeName && typeName + 'Item');
      return { name: '[]' + element.name, json: false, element };
    }
    if (raw === 'ssotcheck.WireValue') return { name: raw, json: false, wire: true };
    if (['string', 'bool', 'int64', 'float64'].includes(raw)) return { name: raw, json: false };
    const block = structs.get(raw);
    if (block === undefined) throw new Error(path + ': Go の型が見つかりません ' + raw);
    if (typeName && !names.has(raw)) names.set(raw, typeName);
    const members: NonNullable<TypeRef['members']> = [];
    const ref: TypeRef = { name: id + '.' + raw, json: false, members };
    const props = (shape.properties ?? {}) as Record<string, SchemaV1>;
    for (const [,field,type,key] of block.matchAll(/^\s*(\w+)\s+(\S+)\s+\/\/ (".*")$/gm)) {
      const name = JSON.parse(key);
      if (name === '*' && type.startsWith('map[')) {
        ref.rest = field;
        ref.optionalRest = type.startsWith('map[string]*');
        // additionalProperties に schema を書いた欄の値は、その型で読み書きする。
        const value = type.slice('map[string]'.length).replace(/^\*/, '');
        const extra = shape.additionalProperties;
        if (value !== 'ssotcheck.WireValue' && extra && typeof extra === 'object') ref.restType = resolve(value, extra as SchemaV1, path + '.*');
        continue;
      }
      if (!Object.hasOwn(props, name)) throw new Error(path + ': Go の欄に対応する宣言がありません ' + name);
      if (presenceShapes.has(props[name])) nullable.set(raw, (nullable.get(raw) ?? new Set()).add(name));
      members.push(member(name, field, resolve(type.replace(/^\*/, ''), props[name], path + '.' + name,
        typeName && typeName + identifier(name, 'pascal'))));
    }
    if (members.length !== Object.keys(props).length) throw new Error(path + ': Go の欄と宣言が一致しません');
    return ref;
  }
  return resolve(root, schema, location, typeName);
}

const invalid = 'return result, http.StatusBadRequest';

// このパッケージから使うのは SSOT が決めた構造体と公開別名だけ。
// goType が記録した欄（省略と null の両方を許す欄）の型を、必須で null を許す型 *T から input.Nullable[T] に替える。
export function goDeclarations(text: string, id: string, modulePath: string, nullable = new Map<string, Set<string>>()) {
  const types = text.match(/^type \w+ struct \{\n[^]*?^\}|^type Self = .+$/gm)!.map(block => {
    const keys = nullable.get(/^type (\w+) struct/.exec(block)?.[1] ?? '');
    if (!keys) return block;
    return block.replace(/^(\s*\w+\s+)(\S+)(\s+\/\/ (".*"))$/gm, (line, head, type, tail, key) =>
      keys.has(JSON.parse(key)) ? head + 'input.Nullable[' + type.replace(/^\*/, '') + ']' + tail : line);
  }).join('\n\n');
  const imports = [types.includes('ssotcheck.') && modulePath + '/input/ssotcheck', nullable.size > 0 && modulePath + '/input']
    .filter(Boolean).map(path => 'import ' + JSON.stringify(path) + '\n').join('');
  return 'package ' + id + '\n\n' + (imports ? imports + '\n' : '') + types + '\n';
}

type Validation = ReturnType<typeof planInputValidation>['requests'][number]['bodies'][number]['emit'];

// 構造の取り出しと型の確定は一度だけ行う。値の制約と複合条件は SSOT で生成する。
function assemble(type: TypeRef, validation: Validation) {
  const { resolved } = validation;
  const defs = resolved.$defs as Record<string, SchemaV1> | undefined;
  let seq = 0;
  function check(schema: SchemaV1, value: string, knownType?: string) {
    if (!Object.keys(schema).some(k => !['$defs', 'description', 'title', 'default'].includes(k))) return '';
    return validation(value, invalid, knownType, defs ? { ...schema, $defs: defs } : schema, '_' + seq++);
  }
  function assign(t: TypeRef, schema: SchemaV1, src: string, dst: string): string {
    const n = seq++;
    const local = 'v' + n;
    if (t.wire) return `${check(schema, src)}
      ${local}, ok := input.Wire(${src})
      if !ok { ${invalid} }
      ${dst} = ${local}`;
    if (typeof schema.$ref === 'string' && schema.$ref.startsWith('#/$defs/')) {
      const { $ref, ...siblings } = schema;
      const target = defs?.[$ref.slice(8).replaceAll('~1', '/').replaceAll('~0', '~')];
      if (target) return check(siblings, src) + '\n' + assign(t, target, src, dst);
    }
    if (Array.isArray(schema.allOf) && schema.allOf.length === 1) {
      const { allOf, ...siblings } = schema;
      return check(siblings, src) + '\n' + assign(t, allOf[0], src, dst);
    }
    const { type: kind, ...constraints } = schema;
    if (t.inner) {
      const nonNull = Array.isArray(kind) ? kind.find(k => k !== 'null') : kind;
      // null にはオブジェクト・配列・数・文字列固有の制約を適用しない。
      const onNull = check(Object.fromEntries(Object.entries(constraints).filter(([key]) =>
        ['enum', 'const', 'allOf', 'anyOf', 'oneOf', 'not', 'if', 'then', 'else', '$ref'].includes(key))), src);
      return `if ${src} != nil {
        var inner${n} ${t.inner.name}
        ${assign(t.inner, { ...schema, type: nonNull }, src, 'inner' + n)}
        ${dst} = &inner${n}
      }${onNull ? ' else {\n' + onNull + '\n}' : ''}`;
    }
    const read = t.members ? src + '.(map[string]any)' : t.element ? src + '.([]any)' :
      t.name === 'int64' ? 'bodyInteger(' + src + ')' : t.name === 'float64' ? 'bodyNumber(' + src + ')' : src + '.(' + t.name + ')';
    const start = `${local}, ok := ${read}
      if !ok { ${invalid} }`;
    if (t.element) {
      const { items, ...rest } = constraints;
      const item = 'item' + n;
      return `${start}
        ${check(rest, local, 'array')}
        ${dst} = make(${t.name}, len(${local}))
        for i${n}, ${item} := range ${local} {
          ${assign(t.element, (items ?? {}) as SchemaV1, item, dst + '[i' + n + ']')}
        }`;
    }
    if (!t.members) return `${start}
      ${check(constraints, local, kind as string)}
      ${dst} = ${local}`;
    const { properties, required, additionalProperties, ...rest } = constraints;
    const props = properties as Record<string, SchemaV1>;
    const remaining = (required as string[] | undefined)?.filter(k => !Object.hasOwn(props, k));
    if (remaining?.length) rest.required = remaining;
    const dynamicKeys = rest.patternProperties !== undefined || rest.unevaluatedProperties !== undefined;
    if (dynamicKeys) {
      rest.properties = Object.fromEntries(Object.keys(props).map(k => [k, {}]));
      if (additionalProperties !== undefined) rest.additionalProperties = additionalProperties;
    }
    // map のキーは一意なので、必須欄は出現数だけで判定できる。
    const needed = t.members.filter(m => !m.optional).length;
    const item = 'item' + n;
    const fields = t.members.map(m => {
      const target = dst + '.' + m.field;
      const field = m.nullable ? { name: '*' + m.type.name, json: false, inner: m.type } : m.type;
      // 省略と null の両方を許す欄は、欄があれば Set を立て、null なら Value を nil のままにする。
      const put = m.presence ? `${target}.Set = true
        ${assign(field, props[m.name], item, target + ".Value")}` : m.optional ? `var member${n} ${m.type.name}
        ${assign(m.type, props[m.name], item, 'member' + n)}
        ${target} = &member${n}` : `seen${n}++
        ${assign(field, props[m.name], item, target)}`;
      return `case ${JSON.stringify(m.name)}:
        ${put}`;
    });
    const init = [start, check(rest, local, 'object')];
    if (needed) init.push(`seen${n} := 0`);
    if (t.rest && t.restType) {
      // additionalProperties の schema の型で読む。null を許す値は *T にする。
      const value = t.optionalRest ? { name: '*' + t.restType.name, json: false, inner: t.restType } : t.restType;
      init.push(`${dst}.${t.rest} = make(map[string]${value.name})`);
      fields.push(`default:
        var member${n} ${value.name}
        ${assign(value, additionalProperties as SchemaV1, item, 'member' + n)}
        ${dst}.${t.rest}[key] = member${n}`);
    } else if (t.rest) {
      init.push(`${dst}.${t.rest} = make(map[string]${t.optionalRest ? '*' : ''}ssotcheck.WireValue)`);
      const extra = !dynamicKeys && typeof additionalProperties === 'object' ? check(additionalProperties as SchemaV1, item) : '';
      fields.push(`default:
        ${extra}
        value, ok := input.Wire(${item})
        if !ok { ${invalid} }
        ${dst}.${t.rest}[key] = ${t.optionalRest ? '&' : ''}value`);
    } else if (!dynamicKeys && additionalProperties === false) {
      if (!fields.length) return [...init, `if len(${local}) != 0 { ${invalid} }`].join('\n');
      fields.push('default: ' + invalid);
    }
    if (fields.length) init.push(`for key, ${item} := range ${local} {
      switch key {
        ${fields.join('\n')}
      }
    }`);
    if (needed) init.push(`if seen${n} != ${needed} { ${invalid} }`);
    return init.join('\n');
  }
  return assign(type, resolved, 'raw', 'result');
}

type Direct = NonNullable<ReturnType<typeof directObject>>;

function fastBody(method: string, object: Direct) {
  const fields = object.fields.map(f => f.field + ' *' + f.type.name + ' ' + JSON.stringify('json:' + JSON.stringify(f.name)));
  const checks = object.fields.map(f => `if raw.${f.field} == nil { return result, false }
    {
      v := *raw.${f.field}
      ${f.check}
      result.${f.field} = v
    }`);
  return `func fast${method}(data []byte) (result ${object.name}, ok bool) {
    var raw struct {
      ${fields.join('\n')}
    }
    if bytes.Contains(data, []byte("null")) || jsonv2.Unmarshal(data, &raw, rejectUnknown) != nil { return result, false }
    ${checks.join('\n')}
    ${object.rest ? 'result.' + object.rest + ' = make(map[string]' + (object.optionalRest ? '*' : '') + 'ssotcheck.WireValue' + ')' : ''}
    return result, true
  }`;
}

export function goBody(method: string, type: TypeRef, validation: Validation, object?: Direct) {
  const fast = object ? fastBody(method, object) : '';
  const generic = `func decode${method}(data []byte) (result ${type.name}, status int) {
    decoder := json.NewDecoder(bytes.NewReader(data))
    decoder.UseNumber()
    var raw any
    if decoder.Decode(&raw) != nil || len(bytes.Trim(data[decoder.InputOffset():], " \\t\\r\\n")) != 0 { ${invalid} }
    ${assemble(type, validation)}
    return result, 0
  }`;
  return { fast, generic };
}
