import type { SchemaV1 } from '../generated/composition/types.js';
import type { TypeRef } from './handlerPlan.js';
import type { directObject } from './staticRustHelpers.js';

// 生成された Go の型名と欄名をそのまま使う。欠落と null の扱いは共通の shape が決める。
export function goType(text: string, id: string, root: string, schema: SchemaV1, location: string): TypeRef {
  const structs = new Map([...text.matchAll(/^type (\w+) struct \{\n([^]*?)^\}/gm)].map(m => [m[1], m[2]]));
  function resolve(raw: string, shape: SchemaV1, path: string): TypeRef {
    if (raw.startsWith('*')) {
      const inner = resolve(raw.slice(1), shape, path);
      return { name: '*' + inner.name, json: false, inner };
    }
    if (raw.startsWith('[]')) {
      const element = resolve(raw.slice(2), (shape.items ?? {}) as SchemaV1, path + '[]');
      return { name: '[]' + element.name, json: false, element };
    }
    if (raw === 'ssotcheck.WireValue') return { name: raw, json: false, wire: true };
    if (['string', 'bool', 'int64', 'float64'].includes(raw)) return { name: raw, json: false };
    const block = structs.get(raw);
    if (block === undefined) throw new Error(path + ': Go の型が見つかりません ' + raw);
    const members: NonNullable<TypeRef['members']> = [];
    const ref: TypeRef = { name: id + '.' + raw, json: false, members };
    const props = (shape.properties ?? {}) as Record<string, SchemaV1>;
    const required = new Set(shape.required as string[] | undefined);
    for (const [,field,type,key] of block.matchAll(/^\s*(\w+)\s+(\S+)\s+\/\/ (".*")$/gm)) {
      const name = JSON.parse(key);
      if (name === '*' && type.startsWith('map[')) {
        ref.rest = field;
        ref.optionalRest = type.startsWith('map[string]*');
        continue;
      }
      if (!Object.hasOwn(props, name)) throw new Error(path + ': Go の欄に対応する宣言がありません ' + name);
      members.push({ field, name, optional: !required.has(name), nullable: Array.isArray(props[name].type),
        type: resolve(type.replace(/^\*/, ''), props[name], path + '.' + name) });
    }
    if (members.length !== Object.keys(props).length) throw new Error(path + ': Go の欄と宣言が一致しません');
    return ref;
  }
  return resolve(root, schema, location);
}

const invalid = 'return result, http.StatusBadRequest';
const mismatch = 'return result, http.StatusInternalServerError';

// 宣言のない値も組み立ての途中で数を変換する。復号した木を事前に走査しない。
function assign(type: TypeRef, src: string, dst: string, depth = 0): string {
  const put = (value: string) => dst + ' = ' + value;
  if (type.inner) return `if ${src} != nil {
    var inner ${type.inner.name}
    ${assign(type.inner, src, 'inner', depth + 1)}
    ${put('&inner')}
  }`;
  if (type.element) return `items, ok := ${src}.([]any)
    if !ok { ${mismatch} }
    values${depth} := make(${type.name}, len(items))
    for i${depth}, item := range items {
      ${assign(type.element, 'item', 'values' + depth + '[i' + depth + ']', depth + 1)}
    }
    ${put('values' + depth)}`;
  if (type.members) {
    const fields = type.members.map(m => {
      const target = 'record' + depth + '.' + m.field;
      const pointer = m.optional || m.nullable;
      const convert = pointer ? `var field ${m.type.name}
        ${assign(m.type, 'item', 'field', depth + 1)}
        ${target} = &field` : assign(m.type, 'item', target, depth + 1);
      return `case ${JSON.stringify(m.name)}:
        ${m.nullable ? 'if item != nil { ' + convert + ' }' : convert}`;
    });
    if (type.rest) fields.push(`default:
      extra, ok := input.Wire(item)
      if !ok { ${invalid} }
      record${depth}.${type.rest}[key] = ${type.optionalRest ? '&' : ''}extra`);
    return `object, ok := ${src}.(map[string]any)
      if !ok { ${mismatch} }
      var record${depth} ${type.name}
      ${type.rest ? 'record' + depth + '.' + type.rest + ' = make(map[string]' + (type.optionalRest ? '*' : '') + 'ssotcheck.WireValue)' : ''}
      for key, item := range object {
        switch key {
          ${fields.join('\n')}
        }
      }
      ${put('record' + depth)}`;
  }
  const read = type.wire ? 'input.Wire(' + src + ')' : type.name === 'int64' ? 'bodyInteger(' + src + ')'
    : type.name === 'float64' ? 'bodyNumber(' + src + ')' : src + '.(' + type.name + ')';
  return `value, ok := ${read}
    if !ok { ${type.wire || type.name === 'int64' || type.name === 'float64' ? invalid : mismatch} }
    ${put('value')}`;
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

export function goBody(method: string, type: TypeRef, check: string, object?: Direct) {
  const fast = object ? fastBody(method, object) : '';
  const generic = `func decode${method}(data []byte) (result ${type.name}, status int) {
    decoder := json.NewDecoder(bytes.NewReader(data))
    decoder.UseNumber()
    var raw any
    if decoder.Decode(&raw) != nil || len(bytes.Trim(data[decoder.InputOffset():], " \\t\\r\\n")) != 0 { ${invalid} }
    ${check}
    ${assign(type, 'raw', 'result')}
    return result, 0
  }`;
  return { fast, generic };
}
