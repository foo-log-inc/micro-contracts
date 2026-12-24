import type { TypeRef } from '../handlerPlan.js';
import { registry, separator, type Writer } from './common.js';

const isIdentifier = (name: string) => /^[A-Za-z_$][\w$]*$/.test(name);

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

