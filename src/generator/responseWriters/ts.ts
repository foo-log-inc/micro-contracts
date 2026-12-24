import type { TypeRef } from '../handlerPlan.js';
import { registry, separator, type Writer } from './common.js';

const isIdentifier = (name: string) => /^[A-Za-z_$][\w$]*$/.test(name);
// object が元から持つ名前の欄は、`!== undefined` では欄の有無を見分けられない。
const inherited = new Set(Object.getOwnPropertyNames(Object.prototype));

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
        const present = inherited.has(m.name) ? 'Object.hasOwn(v, ' + JSON.stringify(m.name) + ')' : access + ' !== undefined';
        if (m.optional) lines.push('  if (' + present + ') { ' + body.join(' ') + ' }');
        else lines.push('  ' + body.join(' '));
      }
      if (type.restDeclared) {
        lines.unshift('const ' + name + '_declared = new Set(' + JSON.stringify((type.members ?? []).map(m => m.name)) + ');');
        lines.push('  for (const key in v) {',
          '    if (' + name + '_declared.has(key) || v[key] === undefined) continue;',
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

