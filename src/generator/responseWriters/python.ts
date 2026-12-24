import type { TypeRef } from '../handlerPlan.js';
import { needsCopy, registry, type Writer } from './common.js';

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

