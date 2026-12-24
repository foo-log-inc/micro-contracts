import type { Member, TypeRef } from './handlerPlan.js';

// @implements FR-124
// 応答の本文を、plan の欄の並び・欄名の字・区切りだけから書く。値の検査は足さない。
// TypeScript・Go・Rust は JSON の字を直に書き、Python・PHP は宣言した欄だけを写して言語の JSON 化に渡す。

type Writer = { declarations(): string[]; value(type: TypeRef, value: string, nullable?: boolean): string };

const isIdentifier = (name: string) => /^[A-Za-z_$][\w$]*$/.test(name);

/** 型ごとに 1 つの関数を作る。同じ TypeRef は同じ関数を使う。 */
function registry(prefix: string) {
  const names = new Map<TypeRef, string>();
  const declarations: string[] = [];
  return {
    declarations,
    name(type: TypeRef, render: (name: string) => string) {
      let name = names.get(type);
      if (!name) {
        name = prefix + names.size;
        names.set(type, name);
        declarations.push('');
        const index = declarations.length - 1;
        declarations[index] = render(name);
      }
      return name;
    },
  };
}

const separator = (m: Member, comma: string, flag: string) =>
  m.comma === 'none' ? '' : m.comma === 'always' ? comma : flag;

export function tsWriter(): Writer {
  const fns = registry('routes_write');
  function value(type: TypeRef, v: string, nullable = false): string {
    let e: string;
    if (type.json || !type.kind) e = 'http.json(' + v + ')';
    else if (type.kind === 'integer' || type.kind === 'number') e = 'http.number(' + v + ')';
    else if (type.kind === 'string' || type.kind === 'boolean') e = 'http.json(' + v + ')';
    else if (type.kind === 'array') {
      const element = type.element!;
      e = 'http.list(' + v + ', (item: any) => ' + value(element, 'item', !!element.nullable) + ')';
    } else e = object(type) + '(' + v + ')';
    return nullable ? '(' + v + ' === null ? \'null\' : ' + e + ')' : e;
  }
  function object(type: TypeRef) {
    return fns.name(type, name => {
      const lines = ['function ' + name + '(v: any): string {', "  let out = '{';"];
      if (type.firstFlag) lines.push('  let first = true;');
      for (const m of type.members ?? []) {
        const access = 'v' + (isIdentifier(m.name) ? '.' + m.name : '[' + JSON.stringify(m.name) + ']');
        const sep = separator(m, "','", "(first ? '' : ',')");
        const piece = (sep ? sep + ' + ' : '') + JSON.stringify(m.key) + ' + ' + value(m.type, access, m.nullable);
        const body = ['out += ' + piece + ';', ...(type.firstFlag ? ['first = false;'] : [])];
        if (m.optional) lines.push('  if (' + access + ' !== undefined) { ' + body.join(' ') + ' }');
        else lines.push('  ' + body.join(' '));
      }
      if (type.restDeclared) {
        const declared = JSON.stringify(Object.fromEntries((type.members ?? []).map(m => [m.name, true])));
        lines.push('  for (const key in v) {',
          '    if (Object.hasOwn(' + declared + ', key) || v[key] === undefined) continue;',
          "    out += " + (type.firstFlag ? "(first ? '' : ',')" : "','") + ' + JSON.stringify(key) + \':\' + ' +
            value(type.restType ?? { name: '', json: true }, 'v[key]', !!type.restType?.nullable) + ';',
          ...(type.firstFlag ? ['    first = false;'] : []), '  }');
      }
      lines.push("  return out + '}';", '}');
      return lines.join('\n');
    });
  }
  return { declarations: () => fns.declarations, value };
}

/** Python と PHP: 宣言した欄だけを写した値を作る。スカラーとその一覧はそのまま渡す。 */
function needsCopy(type: TypeRef): boolean {
  return !type.json && (type.kind === 'object' ? !!type.members || !!type.restDeclared : type.kind === 'array' && needsCopy(type.element!));
}

export function pythonWriter(): Writer {
  const fns = registry('_write_');
  function value(type: TypeRef, v: string, nullable = false): string {
    if (!needsCopy(type)) return v;
    const e = type.kind === 'array'
      ? '[' + value(type.element!, '_item', !!type.element!.nullable) + ' for _item in ' + v + ']'
      : object(type) + '(' + v + ')';
    return nullable ? '(None if ' + v + ' is None else ' + e + ')' : e;
  }
  function object(type: TypeRef) {
    return fns.name(type, name => {
      const lines = ['def ' + name + '(v):', '    out = {}'];
      for (const m of type.members ?? []) {
        const access = 'v[' + JSON.stringify(m.name) + ']';
        const set = 'out[' + JSON.stringify(m.name) + '] = ' + value(m.type, access, m.nullable);
        if (m.optional) lines.push('    if ' + JSON.stringify(m.name) + ' in v:', '        ' + set);
        else lines.push('    ' + set);
      }
      if (type.restDeclared) {
        const declared = '{' + (type.members ?? []).map(m => JSON.stringify(m.name)).join(', ') + '}';
        lines.push('    for _key, _value in v.items():',
          '        if _key not in ' + (type.members?.length ? declared : '()') + ':',
          '            out[_key] = ' + value(type.restType ?? { name: '', json: true }, '_value', !!type.restType?.nullable));
      }
      lines.push('    return out');
      return lines.join('\n');
    });
  }
  return { declarations: () => fns.declarations, value };
}

export function phpWriter(quote: (s: string) => string): Writer {
  const fns = registry('');
  function value(type: TypeRef, v: string, nullable = false): string {
    if (!needsCopy(type)) return v;
    const e = type.kind === 'array'
      ? 'array_map(static fn ($item) => ' + value(type.element!, '$item', !!type.element!.nullable) + ', ' + v + ')'
      : '$write[' + object(type) + '](' + v + ')';
    return nullable ? '(' + v + ' === null ? null : ' + e + ')' : e;
  }
  function object(type: TypeRef) {
    return fns.name(type, name => {
      const lines = ['$write[' + name + '] = static function (object $v) use (&$write): \\stdClass {', '    $out = new \\stdClass();'];
      for (const m of type.members ?? []) {
        const access = '$v->{' + quote(m.name) + '}';
        const set = '$out->{' + quote(m.name) + '} = ' + value(m.type, access, m.nullable) + ';';
        // 省略できる欄は、null を「欄が無い」にしないため property_exists で分ける。
        if (m.optional) lines.push('    if (property_exists($v, ' + quote(m.name) + ')) ' + set);
        else lines.push('    ' + set);
      }
      if (type.restDeclared) {
        const declared = '[' + (type.members ?? []).map(m => quote(m.name) + ' => true').join(', ') + ']';
        lines.push('    foreach ($v as $key => $item) {',
          '        if (!isset(' + declared + '[$key])) $out->{$key} = ' + value(type.restType ?? { name: '', json: true }, '$item', !!type.restType?.nullable) + ';',
          '    }');
      }
      lines.push('    return $out;', '};');
      return lines.join('\n');
    });
  }
  return { declarations: () => fns.declarations, value };
}

/** Go: jsonWriter（leaves/go/http.go）に直に書く。値は宣言の型で受ける。 */
export function goWriter(): Writer & { uses: { wire: boolean; sort: boolean } } {
  const fns = registry('writeResponse');
  const uses = { wire: false, sort: false };
  function scalar(type: TypeRef, v: string): string {
    if (type.wire) { uses.wire = true; return 'w.Any(input.Unwrap(' + v + '))'; }
    if (type.json || !type.kind) return 'w.Any(' + v + ')';
    switch (type.kind) {
      case 'string': return 'w.String(' + v + ')';
      case 'integer': return 'w.Int(' + v + ')';
      case 'number': return 'w.Number(' + v + ')';
      case 'boolean': return 'w.Bool(' + v + ')';
      case 'array': {
        const element = type.element!;
        const item = element.inner ? nullable(element.inner, 'item') : value(element, 'item');
        return 'w.Byte(\'[\'); for i, item := range ' + v + ' { if i > 0 { w.Byte(\',\') }; ' + item + ' }; w.Byte(\']\')';
      }
      default: return object(type) + '(w, &' + v + ')';
    }
  }
  function nullable(inner: TypeRef, v: string) {
    return 'if ' + v + ' == nil { w.Raw("null") } else { ' + scalar(inner, '*' + v) + ' }';
  }
  function value(type: TypeRef, v: string, isNull = false): string {
    if (type.inner) return nullable(type.inner, v);
    return isNull ? nullable(type, v) : scalar(type, v);
  }
  function object(type: TypeRef) {
    return fns.name(type, name => {
      const lines = ['func ' + name + '(w *jsonWriter, v *' + type.name + ') {', '\tw.Byte(\'{\')'];
      if (type.firstFlag) lines.push('\tfirst := true');
      for (const m of type.members ?? []) {
        const access = 'v.' + m.field;
        const sep = separator(m, "w.Byte(',');", "if !first { w.Byte(',') };");
        const flag = type.firstFlag ? ' first = false;' : '';
        const key = 'w.Raw(' + JSON.stringify(m.key) + ');';
        if (m.presence) lines.push('\tif ' + access + '.Set { ' + sep + ' ' + key + ' ' + nullable(m.type, access + '.Value') + ';' + flag + ' }');
        else if (m.type.wire) lines.push('\tif ' + access + ' != nil { ' + sep + ' ' + key + ' ' + scalar(m.type, '*' + access) + ';' + flag + ' }');
        else if (m.optional) lines.push('\tif ' + access + ' != nil { ' + sep + ' ' + key + ' ' + scalar(m.type, '*' + access) + ';' + flag + ' }');
        else if (m.nullable) lines.push('\t' + sep + ' ' + key + ' ' + nullable(m.type, access) + ';' + flag);
        else lines.push('\t' + sep + ' ' + key + ' ' + scalar(m.type, access) + ';' + flag);
      }
      if (type.restDeclared && type.rest) {
        uses.sort = true;
        uses.wire = true;
        const read = type.optionalRest ? 'if item := v.' + type.rest + '[key]; item == nil { w.Raw("null") } else { w.Any(input.Unwrap(*item)) }'
          : 'w.Any(input.Unwrap(v.' + type.rest + '[key]))';
        lines.push('\tkeys := make([]string, 0, len(v.' + type.rest + '))',
          '\tfor key := range v.' + type.rest + ' { keys = append(keys, key) }',
          '\tsort.Strings(keys)',
          '\tfor _, key := range keys { ' + (type.firstFlag ? "if !first { w.Byte(',') }; first = false;" : "w.Byte(',');") +
            ' w.String(key); w.Byte(\':\'); ' + read + ' }');
      }
      lines.push('\tw.Byte(\'}\')', '}');
      return lines.join('\n');
    });
  }
  return { declarations: () => fns.declarations, value, uses };
}

/** Rust: json::JsonWriter（leaves/rust/json.rs）に直に書く。値は宣言の型で受ける。 */
export function rustWriter(): Writer & { uses: { wire: boolean } } {
  const fns = registry('write_response_');
  const uses = { wire: false };
  function scalar(type: TypeRef, v: string): string {
    if (type.wire) { uses.wire = true; return 'write_wire(w, ' + v + ')'; }
    if (type.json || !type.kind) return 'w.value(' + v + ')';
    switch (type.kind) {
      case 'string': return 'w.string(' + v + ')';
      case 'integer': return 'w.int(*' + v + ')';
      case 'number': return 'w.number(*' + v + ')';
      case 'boolean': return 'w.bool(*' + v + ')';
      case 'array': {
        const element = type.element!;
        return "w.byte(b'['); for (i, item) in " + v + '.iter().enumerate() { if i > 0 { w.byte(b\',\'); } ' +
          value(element, 'item') + "; } w.byte(b']')";
      }
      default: return object(type) + '(w, ' + v + ')';
    }
  }
  function nullable(inner: TypeRef, v: string) {
    return 'match ' + v + ' { None => w.raw(b"null"), Some(value) => ' + scalar(inner, 'value') + ' }';
  }
  function value(type: TypeRef, v: string, isNull = false): string {
    if (type.inner) return nullable(type.inner, v);
    return isNull ? nullable(type, v) : scalar(type, v);
  }
  function object(type: TypeRef) {
    return fns.name(type, name => {
      const lines = ['fn ' + name + '(w: &mut json::JsonWriter, v: &' + type.name + ') {', "    w.byte(b'{');"];
      if (type.firstFlag) lines.push('    let mut first = true;');
      for (const m of type.members ?? []) {
        const access = '&v.' + m.field;
        const sep = separator(m, "w.byte(b',');", "if !first { w.byte(b','); }");
        const flag = type.firstFlag ? ' first = false;' : '';
        const key = 'w.raw(' + rustBytes(m.key) + ');';
        if (m.presence) lines.push('    match &v.' + m.field + ' { crate::input::json::Nullable::Missing => {} crate::input::json::Nullable::Null => { ' + sep + ' ' + key + ' w.raw(b"null");' + flag + ' } crate::input::json::Nullable::Value(value) => { ' + sep + ' ' + key + ' ' + scalar(m.type, 'value') + ';' + flag + ' } }');
        else if (m.optional) lines.push('    if let Some(value) = ' + access + ' { ' + sep + ' ' + key + ' ' + scalar(m.type, 'value') + ';' + flag + ' }');
        else if (m.nullable) lines.push('    ' + sep + ' ' + key + ' ' + nullable(m.type, access) + ';' + flag);
        else lines.push('    ' + sep + ' ' + key + ' ' + scalar(m.type, access) + ';' + flag);
      }
      if (type.restDeclared && type.rest) {
        uses.wire = true;
        const read = type.optionalRest ? 'match item { None => w.raw(b"null"), Some(item) => write_wire(w, item) }' : 'write_wire(w, item)';
        lines.push('    for (key, item) in &v.' + type.rest + ' { ' + (type.firstFlag ? "if !first { w.byte(b','); } first = false;" : "w.byte(b',');") +
          " w.string(key); w.byte(b':'); " + read + '; }');
      }
      lines.push("    w.byte(b'}');", '}');
      return lines.join('\n');
    });
  }
  return { declarations: () => fns.declarations, value, uses };
}

/** Rust のバイト列の字。Rust の文字列の表記で逃がす。 */
function rustBytes(text: string) {
  const escaped = [...text].map(c => c === '"' || c === '\\' ? '\\' + c
    : /[\x20-\x7e]/.test(c) ? c : '\\u{' + c.codePointAt(0)!.toString(16) + '}').join('');
  return '"' + escaped + '".as_bytes()';
}
