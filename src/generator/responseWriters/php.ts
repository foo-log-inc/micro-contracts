import type { Member, TypeRef } from '../handlerPlan.js';
import { identifier } from '../../generated/routing/index.js';
import { needsCopy, type Writer } from './common.js';

const WIDTH = 120;

/** 括弧の中身を、行に収まらない時だけ折り返す。indent は最初の行に付いている字下げの幅。 */
export function phpWrap(head: string, items: string[], tail: string, indent: number): string[] {
  const line = head + items.join(', ') + tail;
  return indent + line.length <= WIDTH || !items.length ? [line] : [head, ...items.map(item => '    ' + item + ','), tail];
}

/** 宣言した欄だけの object を作り、json_encode に渡す。スカラーとその一覧は写さない。 */
export function phpWriter(quote: (s: string) => string): Writer {
  const names = new Map<TypeRef, string>();
  // PHP の関数の名前は大文字と小文字を区別しない。
  const used = new Set<string>();
  const declarations: string[] = [];
  const property = (owner: string, name: string) =>
    owner + '->' + (/^[A-Za-z_][A-Za-z0-9_]*$/.test(name) ? name : '{' + quote(name) + '}');
  // missing は、値が null か無い時に代わりに評価する式。
  function value(type: TypeRef, v: string, nullable = false, missing = ''): string {
    if (!needsCopy(type)) return v + (missing && ' ?? ' + missing);
    if (nullable) return 'isset(' + v + ') ? ' + value(type, v) + ' : ' + (missing || 'null');
    const source = v + (missing && ' ?? ' + missing);
    if (type.kind === 'object') return object(type) + '(' + source + ')';
    const element = type.element!;
    const each = element.kind === 'object' && !element.nullable ? object(element) + '(...)'
      : 'static fn ($item) => ' + value(element, '$item', !!element.nullable);
    return 'array_map(' + each + ', ' + source + ')';
  }
  function object(type: TypeRef) {
    const known = names.get(type);
    if (known) return known;
    let name = 'write' + identifier(type.public!, 'pascal');
    while (used.has(name.toLowerCase())) name += '_';
    used.add(name.toLowerCase());
    names.set(type, name);
    const index = declarations.push('') - 1;
    declarations[index] = ['function ' + name + '(object $v): \\stdClass', '{', ...body(type).map(line => '    ' + line), '}'].join('\n');
    return name;
  }
  function body(type: TypeRef) {
    const members = type.members ?? [];
    const required = (m: Member) => value(m.type, property('$v', m.name), m.nullable, 'Http::required($v, ' + quote(m.name) + ')');
    // 最初の省略できる欄までは、1 つの配列にまとめて書く。
    const optional = members.findIndex(m => m.optional);
    const head = optional < 0 ? members : members.slice(0, optional);
    const entries = head.map(m => quote(m.name) + ' => ' + required(m));
    if (head.length && head.length === members.length && !type.restDeclared) return phpWrap('return (object) [', entries, '];', 4);
    const lines = head.length ? phpWrap('$out = (object) [', entries, '];', 4) : ['$out = new \\stdClass();'];
    for (const m of members.slice(head.length)) {
      const set = property('$out', m.name) + ' = ';
      // 省略できる欄は、null を「欄が無い」にしないため property_exists で分ける。
      if (m.optional) lines.push('if (property_exists($v, ' + quote(m.name) + ')) {', '    ' + set + value(m.type, property('$v', m.name), m.nullable) + ';', '}');
      else lines.push(set + required(m) + ';');
    }
    if (type.restDeclared) {
      const set = '$out->{$key} = ' + (type.restType ? value(type.restType, '$item', !!type.restType.nullable) : '$item') + ';';
      lines.push('foreach ($v as $key => $item) {');
      if (members.length) lines.push(...phpWrap('if (!\\in_array($key, [', members.map(m => quote(m.name)), '], true)) {', 8).map(line => '    ' + line), '        ' + set, '    }');
      else lines.push('    ' + set);
      lines.push('}');
    }
    return [...lines, 'return $out;'];
  }
  return { declarations: () => declarations, value };
}
