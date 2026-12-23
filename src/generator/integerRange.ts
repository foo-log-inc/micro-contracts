/**
 * The range of an integer a generated validator judges, added to the schema of
 * a request at generation: the one place that decides which integers get a
 * range, which schemas do not, and how a shared component is carried.
 * Nothing is checked at run time beyond the validator the schema makes.
 */

import { mapSchema } from '../composition/schema.js';

type Bound = 'minimum' | 'maximum' | 'exclusiveMinimum' | 'exclusiveMaximum';
export type IntegerRange = Partial<Record<Bound, number>>;
export type RangeLanguage = 'ts' | 'go' | 'python' | 'php' | 'rust';

// 値の判定が正確にできる整数の範囲を、生成時に schema へ足す。実行時の検査は足さない。
// TypeScript の整数は number なので ±(2^53−1) までで、引数も本文も同じ範囲にする。
// Python・PHP の本文は 64 bit に限る。±2^63 は number で正確に表せるが 2^63−1 は表せないので、上端は exclusiveMaximum 2^63 にする。
// Python は int の −2^63 を受けるので minimum、PHP は範囲外の値が float の −2^63 になるので exclusiveMinimum を使う。
// 引数は変換の段で範囲を判定し、Go・Rust の本文は型付きの Handler が扱う。
const SAFE_INTEGER = Number.MAX_SAFE_INTEGER;
const INT64_LIMIT = 2 ** 63;
// @implements FR-105
export function integerRange(lang: RangeLanguage, scope: 'parameter' | 'body'): IntegerRange | undefined {
  if (lang === 'ts') return { minimum: -SAFE_INTEGER, maximum: SAFE_INTEGER };
  if (scope !== 'body') return undefined;
  if (lang === 'python') return { minimum: -INT64_LIMIT, exclusiveMaximum: INT64_LIMIT };
  return lang === 'php' ? { exclusiveMinimum: -INT64_LIMIT, exclusiveMaximum: INT64_LIMIT } : undefined;
}

// 否定・排他・条件そのもの・contains の中では範囲を足さない。意味が逆になる（not の中で足すと、範囲外の整数を通してしまう）。then・else は否定ではないので足す。
const NEGATED = new Set(['not', 'if', 'oneOf', 'contains']);

// 契約の境界が狭ければ残し、広ければ範囲に置き換える。別の形の境界（minimum と exclusiveMinimum）は両方を残す。
// 範囲を足した時は真を返す。
function bounded(node: Record<string, unknown>, range: IntegerRange): boolean {
  const types = [node.type].flat();
  if (!types.includes('integer') || types.includes('number')) return false;
  let changed = false;
  for (const [key, limit] of Object.entries(range) as [Bound, number][]) {
    const declared = node[key];
    const lower = key === 'minimum' || key === 'exclusiveMinimum';
    if (typeof declared !== 'number' || (lower ? declared < limit : declared > limit)) {
      node[key] = limit;
      changed = true;
    }
  }
  return changed;
}

/** How a schema names a shared component, and where the component is held */
export interface ComponentRefs {
  /** The component a `$ref` names, the first segment of its pointer as written, and the rest of the pointer */
  parse(ref: string): { name: string; segment: string; rest: string } | undefined;
  component(name: string): object | undefined;
}

const escapePointer = (name: string) => name.replaceAll('~', '~0').replaceAll('/', '~1');

/**
 * `schema` with the range added to its integers, and each shared component it
 * reaches carried in `$defs`. A component reached from a side that takes the
 * range and from a side that does not (a negation, say) is carried twice, the
 * copy with the range under another name. `ranged` counts the integers that
 * got a range.
 */
export function resolveInputSchema(refs: ComponentRefs, schema: object, range?: IntegerRange) {
  // 範囲を足す側と足さない側から同じ部品が指される時だけ、範囲を足した写しを別の名前で置く。
  const variants: Record<string, { plain?: unknown; bound?: unknown }> = Object.create(null);
  const pending: { node: Record<string, unknown>; segment: string; rest: string; name: string; bound: boolean }[] = [];
  let ranged = 0;
  function project(node: Record<string, unknown>, within: boolean) {
    const item = typeof node.$ref === 'string' ? refs.parse(node.$ref) : undefined;
    if (item === undefined) {
      if (range && within && bounded(node, range)) ranged++;
      return node;
    }
    const { name, segment, rest } = item;
    const key = range && within ? 'bound' : 'plain';
    const entry = variants[name] ??= {};
    if (!(key in entry)) {
      entry[key] = null;
      const component = refs.component(name);
      if (component === undefined) throw new Error(`$ref '${node.$ref}' does not resolve: no component '${name}'.`);
      entry[key] = mapSchema(component, project, key === 'bound', child => !NEGATED.has(child));
    }
    const result = { ...node };
    pending.push({ node: result, segment, rest, name, bound: key === 'bound' });
    return result;
  }
  const resolved = mapSchema(schema, project, true, child => !NEGATED.has(child));
  const defs: Record<string, unknown> = Object.create(null);
  const copies = new Map<string, string>();
  for (const [name, { plain, bound }] of Object.entries(variants)) {
    if (plain !== undefined && bound !== undefined) {
      let copy = name + '.integer';
      while (Object.hasOwn(variants, copy) || refs.component(copy) !== undefined) copy += '_';
      defs[name] = plain;
      defs[copy] = bound;
      copies.set(name, copy);
    } else {
      defs[name] = plain ?? bound;
    }
  }
  for (const { node, segment, rest, name, bound } of pending) {
    const copy = bound ? copies.get(name) : undefined;
    node.$ref = '#/$defs/' + (copy === undefined ? segment : escapePointer(copy)) + rest;
  }
  if (Object.keys(defs).length) resolved.$defs = { ...(resolved.$defs as object), ...defs };
  return { resolved, ranged };
}
