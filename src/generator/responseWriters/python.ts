import type { Member, TypeRef } from '../handlerPlan.js';
import { identifier } from '../../generated/routing/index.js';
import { needsCopy, type Writer } from './common.js';

const WIDTH = 100;

/** 括弧の中身を、行に収まらない時だけ折り返す。indent は最初の行に付いている字下げの幅。 */
export function pythonWrap(head: string, items: string[], tail: string, indent: number): string[] {
  const line = head + items.join(', ') + tail;
  return indent + line.length <= WIDTH || !items.length ? [line] : [head, ...items.map(item => '    ' + item + ','), tail];
}

/** 宣言した欄だけの dict を作り、json の書き出しに渡す。スカラーとその一覧は写さない。 */
export function pythonWriter(): Writer {
  const names = new Map<TypeRef, string>();
  const used = new Set<string>();
  const declarations: string[] = [];
  function value(type: TypeRef, v: string, nullable = false, depth = 0): string {
    if (!needsCopy(type)) return v;
    const item = 'item' + (depth || '');
    const copy = type.kind === 'array'
      ? '[' + value(type.element!, item, !!type.element!.nullable, depth + 1) + ' for ' + item + ' in ' + v + ']'
      : object(type) + '(' + v + ')';
    return nullable ? 'None if ' + v + ' is None else ' + copy : copy;
  }
  function object(type: TypeRef) {
    const known = names.get(type);
    if (known) return known;
    let name = '_write_' + identifier(type.public!, 'snake');
    while (used.has(name)) name += '_';
    used.add(name);
    names.set(type, name);
    const index = declarations.push('') - 1;
    declarations[index] = ['def ' + name + '(v):', ...body(type).map(line => '    ' + line)].join('\n');
    return name;
  }
  function body(type: TypeRef) {
    const members = type.members ?? [];
    const read = (m: Member) => value(m.type, 'v[' + JSON.stringify(m.name) + ']', m.nullable);
    // 最初の省略できる欄までは、1 つの dict にまとめて書く。
    const optional = members.findIndex(m => m.optional);
    const head = optional < 0 ? members : members.slice(0, optional);
    const entries = head.map(m => JSON.stringify(m.name) + ': ' + read(m));
    if (head.length === members.length && !type.restDeclared) return pythonWrap('return {', entries, '}', 4);
    const lines = pythonWrap('out = {', entries, '}', 4);
    for (const m of members.slice(head.length)) {
      const key = JSON.stringify(m.name);
      const set = 'out[' + key + '] = ' + read(m);
      if (m.optional) lines.push('if ' + key + ' in v:', '    ' + set);
      else lines.push(set);
    }
    if (type.restDeclared) {
      const set = 'out[key] = ' + (type.restType ? value(type.restType, 'item', !!type.restType.nullable, 1) : 'item');
      lines.push('for key, item in v.items():');
      if (members.length) lines.push(...pythonWrap('if key not in {', members.map(m => JSON.stringify(m.name)), '}:', 8).map(line => '    ' + line), '        ' + set);
      else lines.push('    ' + set);
    }
    return [...lines, 'return out'];
  }
  return { declarations: () => declarations, value };
}
