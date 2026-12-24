import type { TypeRef } from '../handlerPlan.js';
import { needsCopy, registry, type Writer } from './common.js';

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

