import type { HandlerPlan, ResponseVariant, TypeRef } from '../handlerPlan.js';
import type { RouteV1 } from '../../generated/composition/types.js';
import { registry, separator, type Writer } from './common.js';

/** Rust: json::JsonWriter（leaves/rust/json.rs）に直に書く。値は宣言の型で受ける。 */
function rustWriter(): Writer & { uses: { wire: boolean; value: boolean } } {
  const fns = registry('write_response_');
  const uses = { wire: false, value: false };
  function scalar(type: TypeRef, v: string): string {
    if (type.wire) { uses.wire = true; return 'write_wire(w, ' + v + ')'; }
    if (type.json || !type.kind) { uses.value = true; return 'write_value(w, ' + v + ')'; }
    switch (type.kind) {
      case 'string': return 'w.string(' + v + ')';
      case 'integer': return 'w.int(' + deref(v) + ')';
      case 'number': return 'w.number(' + deref(v) + ')';
      case 'boolean': return 'w.bool(' + deref(v) + ')';
      case 'array': {
        const element = type.element!;
        // & を付けたまま iter() を呼ぶと、結合が &(v.iter()) になる。
        return "w.byte(b'['); for (i, item) in " + v.replace(/^&/, '') + '.iter().enumerate() { if i > 0 { w.byte(b\',\'); } ' +
          value(element, 'item') + "; } w.byte(b']')";
      }
      default: return object(type) + '(w, ' + v + ')';
    }
  }
  const deref = (v: string) => v.startsWith('&') ? v.slice(1) : '*' + v;
  function nullable(inner: TypeRef, v: string) {
    return 'match ' + v + ' { None => w.raw(b"null"), Some(value) => ' + scalar(inner, 'value') + ' }';
  }
  function value(type: TypeRef, v: string, isNull = false): string {
    if (type.inner) return nullable(type.inner, v);
    return isNull ? nullable(type, v) : scalar(type, v);
  }
  function object(type: TypeRef) {
    return fns.name(type, name => {
      // 区切りの真偽値は、最後の欄の後では読まれない。
      const lines = [...(type.firstFlag ? ['#[allow(unused_assignments, unused_mut)]'] : []),
        'fn ' + name + '(w: &mut crate::input::json::JsonWriter, v: &' + type.name + ') {', "    w.byte(b'{');"];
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
        // 値の型が決まる追加の欄は型のまま書く。決まらない値は WireValue のまま書く。
        const typed = type.restType?.name ? type.restType : undefined;
        if (!typed) uses.wire = true;
        const read = typed ? value(typed, 'item') : type.optionalRest ? 'match item { None => w.raw(b"null"), Some(item) => write_wire(w, item) }' : 'write_wire(w, item)';
        lines.push('    for (key, item) in &v.' + type.rest + ' { ' + (type.firstFlag ? "if !first { w.byte(b','); } first = false;" : "w.byte(b',');") +
          " w.string(key); w.byte(b':'); " + read + '; }');
      }
      lines.push("    w.byte(b'}');", '}');
      return lines.join('\n');
    });
  }
  return { declarations: () => fns.declarations, value, uses };
}

type Operation = HandlerPlan['operations'][number];
type RustResponse = { returns: string; variants: string[]; body: string };

// @implements FR-124
// plan の変種を、Service の返りの型と、経路が応答を書く文にする。
export function rustResponses(operations: Operation[], rustName: (type: TypeRef) => string, fn: (name: string) => string,
  status: string) {
  const writer = rustWriter();
  const byRoute = new Map<RouteV1, RustResponse>(operations.map(op => [op.route, response(op)]));
  function response({ name, responses: { form, variants } }: Operation): RustResponse {
    const call = 'app.' + fn(name) + '(input).await?';
    const statusCode = (code: number | string) => status + '::from_u16(' + code + ')?';
    const answer = (value: string) => 'Ok::<Response, Error>(' + value + ')';
    const write = (v: ResponseVariant, status: string): string[] => {
      switch (v.body.kind) {
        case 'none': return [answer('http::status(' + status + ')')];
        case 'raw': return [
          // 範囲と default の status は、Service の Response の値を使う。
          ...(v.status !== undefined ? ['*result.status_mut() = ' + status + ';'] : []),
          ...(v.body.mediaType ? ['result.headers_mut().insert("content-type", ' + JSON.stringify(v.body.mediaType) + '.parse()?);'] : []),
          answer('result')];
        case 'json': return ['let v = &result;', 'let mut out = crate::input::json::JsonWriter::new();', 'let w = &mut out;',
          writer.value(v.body.type, 'v', !!v.body.type.nullable && !v.body.type.inner) + ';',
          answer('http::json(' + status + ', ' + JSON.stringify(v.body.contentType) + ', out.finish()?)')];
      }
    };
    const bodyType = (v: ResponseVariant) => v.body.kind === 'json' ? rustName(v.body.type)
      : v.body.kind === 'raw' ? 'Response' : undefined;
    const binding = (v: ResponseVariant) => v.body.kind === 'raw' ? 'mut result' : 'result';
    if (form === 'value') {
      const [v] = variants;
      const type = bodyType(v);
      const receive = type ? 'let ' + binding(v) + ' = ' + call + ';' : call + ';';
      return { returns: type ?? '()', variants: [], body: [receive, ...write(v, statusCode(v.status!))].join('\n    ') };
    }
    const result = name + 'Result';
    const declarations: string[] = [];
    const lines = ['match ' + call + ' {'];
    for (const v of variants) {
      const variant = /^\d/.test(v.suffix) ? 'S' + v.suffix : v.suffix;
      const type = bodyType(v);
      // 中身の Response が status を持つ変種は、status を別に受けない。
      const ownStatus = v.status === undefined && v.body.kind !== 'raw';
      let pattern = result + '::' + variant;
      if (ownStatus) {
        declarations.push(variant + ' { status: u16' + (type ? ', body: ' + type : '') + ' }');
        pattern += type ? ' { status, body: result }' : ' { status }';
      } else {
        declarations.push(variant + (type ? '(' + type + ')' : ''));
        if (type) pattern += '(' + binding(v) + ')';
      }
      const guard = ownStatus ? ['if !(100..=599).contains(&status) { return Err("response status out of range".into()); }'] : [];
      const status = v.status !== undefined ? statusCode(v.status) : ownStatus ? statusCode('status') : '';
      lines.push('    ' + pattern + ' => {', ...[...guard, ...write(v, status)].map(line => '        ' + line), '    }');
    }
    lines.push('}');
    return { returns: result, variants: declarations, body: lines.join('\n    ') };
  }
  const helpers = [
    ...(writer.uses.value ? [VALUE] : []),
    ...(writer.uses.wire ? [WIRE] : []),
  ];
  return { byRoute, declarations: [...helpers, ...writer.declarations()] };
}

const VALUE = `fn write_value(w: &mut crate::input::json::JsonWriter, v: &serde_json::Value) {
    // Value の JSON 化は失敗しない。
    w.raw(&serde_json::to_vec(v).unwrap_or_default());
}`;

const WIRE = `fn write_wire(w: &mut crate::input::json::JsonWriter, v: &crate::input::ssotcheck::WireValue) {
    use crate::input::ssotcheck::WireValue as W;
    match v {
        W::Null => w.raw(b"null"),
        W::Bool(v) => w.bool(*v),
        W::Int(v) => w.int(*v),
        W::Float(v) => w.number(*v),
        W::Str(v) => w.string(v),
        W::List(v) => {
            w.byte(b'[');
            for (i, item) in v.items.iter().enumerate() {
                if i > 0 {
                    w.byte(b',');
                }
                write_wire(w, item);
            }
            w.byte(b']');
        }
        W::Row(v) => {
            w.byte(b'{');
            for (i, (key, item)) in v.entries.iter().enumerate() {
                if i > 0 {
                    w.byte(b',');
                }
                w.string(key);
                w.byte(b':');
                write_wire(w, item);
            }
            w.byte(b'}');
        }
    }
}`;

/** Rust のバイト列の字。Rust の文字列の表記で逃がす。 */
function rustBytes(text: string) {
  const escaped = [...text].map(c => c === '"' || c === '\\' ? '\\' + c
    : /[\x20-\x7e]/.test(c) ? c : '\\u{' + c.codePointAt(0)!.toString(16) + '}').join('');
  return '"' + escaped + '".as_bytes()';
}
