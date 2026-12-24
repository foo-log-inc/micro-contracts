import type { TypeRef } from '../handlerPlan.js';
import { registry, separator, type Writer } from './common.js';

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
        const typed = type.restType && !type.restType.wire ? type.restType : undefined;
        const read = typed ? 'item := v.' + type.rest + '[key]; ' + value(typed, 'item', !!type.optionalRest)
          : type.optionalRest ? 'if item := v.' + type.rest + '[key]; item == nil { w.Raw("null") } else { w.Any(input.Unwrap(*item)) }'
          : 'w.Any(input.Unwrap(v.' + type.rest + '[key]))';
        if (!typed) uses.wire = true;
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

