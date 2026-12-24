import type { TypeRef } from '../handlerPlan.js';
import { registry, separator, type Writer } from './common.js';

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
