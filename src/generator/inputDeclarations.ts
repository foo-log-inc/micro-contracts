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

function pythonConstant(value: unknown): string {
  if (value === null) return 'None';
  if (typeof value === 'boolean') return value ? 'True' : 'False';
  if (Array.isArray(value)) return '[' + value.map(pythonConstant).join(', ') + ']';
  if (typeof value === 'object') {
    return '{' + Object.entries(value).map(([k, v]) => JSON.stringify(k) + ': ' + pythonConstant(v)).join(', ') + '}';
  }
  return JSON.stringify(value);
}

export function pythonParameters(entries: Declaration[]) {
  return entries.map(p => {
    const query = p.location === 'query';
    const scalar = (v: string) => p.conversion === 'identity' ? v : 'coerce_' + p.conversion + '(' + v + ')';
    const missing = p.fallback === undefined ? 'False, None' : 'True, ' + pythonConstant(p.fallback);
    const lines = ['', '', 'def param_' + p.id + '(raw, present=None):',
      '    if present is False or ' + (query ? 'not raw' : '(present is None and raw is None)') + ':',
      '        return ' + missing];
    if (!query) lines.push('    if raw is None:', '        return True, ' + pythonConstant(p.explicitNull()));
    if (p.emptyAsNull) {
      lines.push('    if ' + (query ? 'len(raw) == 1 and raw[0]' : 'raw') + ' == "":', '        return True, None');
    }
    if (query && p.array) {
      const values = p.split ? 'for part in raw for v in part.split(",")' : 'for v in raw';
      lines.push('    return True, ' + (p.conversion === 'identity' && !p.split ? 'raw' : '[' + scalar('v') + ' ' + values + ']'));
    } else if (query) {
      lines.push('    return True, ' + scalar('raw[0]') + ' if len(raw) == 1 else raw');
    } else {
      lines.push('    return True, ' + (p.array ? '[' + scalar('raw') + ']' : scalar('raw')));
    }
    return lines.join('\n') + '\n';
  }).join('');
}

export function phpParameters(entries: Declaration[], literal: (value: unknown) => string) {
  return entries.map(p => {
    const scalar = (v: string) => p.conversion === 'identity' ? v
      : 'self::' + (p.conversion === 'number' ? 'coerceNumber' : 'coerceBoolean') + '(' + v + ')';
    const missing = p.fallback === undefined ? 'false, null' : 'true, ' + literal(p.fallback);
    const lines = ['', '    public static function param' + p.id + '(mixed $raw, ?bool $present = null): array',
      '    {', '        if (!($present ?? ($raw !== null))) return [' + missing + '];',
      '        if ($raw === null) return [true, ' + literal(p.explicitNull()) + '];'];
    if (p.emptyAsNull) lines.push("        if ($raw === '') return [true, null];");
    if (p.array) {
      const single = p.split ? "explode(',', $raw)" : '[$raw]';
      lines.push('        $items = is_array($raw) ? $raw : ' + single + ';');
      if (p.conversion !== 'identity') lines.push('        foreach ($items as $i => $v) $items[$i] = ' + scalar('$v') + ';');
      lines.push('        return [true, $items];');
    } else {
      const value = p.conversion === 'identity' ? '$raw' : 'is_array($raw) ? $raw : ' + scalar('$raw');
      lines.push('        return [true, ' + value + '];');
    }
    return lines.join('\n') + '\n    }\n';
  }).join('');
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
