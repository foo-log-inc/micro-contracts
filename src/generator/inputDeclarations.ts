import type { ContextV1, ParameterV1 } from '../generated/composition/types.js';
import { coerce } from '../generated/input/ts/input.js';
import { paramIndex } from './presetHelpers.js';

// HTTP 層は取得した値を渡す。型・既定値・単複・空文字の扱いは宣言ごとに確定する。
function declaration(p: ParameterV1, id: number) {
  const array = p.kind === 'array';
  const kind = array ? p.itemKind : p.kind;
  return {
    id, array, location: p.in,
    conversion: kind === 'integer' || kind === 'number' ? 'number' : kind === 'boolean' ? 'boolean' : 'identity',
    split: array && p.in === 'query' && !p.effectiveExplode,
    emptyAsNull: p.nullable && p.kind !== 'string',
    explicitNull: () => coerce(p.kind, p.itemKind, true, null, false, null),
    fallback: p.hasDefault ? coerce(p.kind, p.itemKind, false, null, true, p.defaultValue) : undefined,
  };
}

type Declaration = ReturnType<typeof declaration>;

export function inputDeclarations(context: ContextV1) {
  const entries: Declaration[] = [];
  for (const group of [context.overlays, context.routes]) {
    for (const { parameters } of group) {
      for (const p of parameters) {
        const id = paramIndex(p, context);
        entries[id] ??= declaration(p, id);
      }
    }
  }
  return entries;
}

export function pythonConstant(value: unknown): string {
  if (value === null) return 'None';
  if (typeof value === 'boolean') return value ? 'True' : 'False';
  if (Array.isArray(value)) return '[' + value.map(pythonConstant).join(', ') + ']';
  if (typeof value === 'object') {
    return '{' + Object.entries(value).map(([k, v]) => JSON.stringify(k) + ': ' + pythonConstant(v)).join(', ') + '}';
  }
  return JSON.stringify(value);
}


export function tsParameters(entries: Declaration[]) {
  return entries.map(p => {
    const scalar = (v: string) => p.conversion === 'number' ? 'coerceNumber(' + v + ')'
      : p.conversion === 'boolean' ? 'coerceBoolean(' + v + ')' : v;
    const lines = ['', 'export function param' + p.id + '(raw) {',
      '  if (raw === undefined) return ' + (p.fallback === undefined ? 'undefined' : JSON.stringify(p.fallback)) + ';'];
    if (p.emptyAsNull && !p.split) lines.push("  if (raw === '') return null;");
    if (p.split) lines.push("  if (typeof raw === 'string') raw = raw.split(',');");
    if (p.array) {
      lines.push('  const values = Array.isArray(raw) ? raw : [raw];');
      lines.push('  return ' + (p.conversion === 'identity' ? 'values' : 'values.map(value => ' + scalar('value') + ')') + ';');
    } else {
      lines.push('  if (Array.isArray(raw) && raw.length === 1) raw = raw[0];');
      lines.push('  return ' + (p.conversion === 'identity' ? 'raw' : "typeof raw === 'string' ? " + scalar('raw') + ' : raw') + ';');
    }
    return lines.join('\n') + '\n}\n';
  }).join('');
}
