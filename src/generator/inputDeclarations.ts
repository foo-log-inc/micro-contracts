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

function goConstant(value: unknown): string {
  if (value === null) return 'nil';
  if (Array.isArray(value)) return '[]any{' + value.map(goConstant).join(', ') + '}';
  if (typeof value === 'object') {
    return 'map[string]any{' + Object.entries(value).map(([k, v]) => JSON.stringify(k) + ': ' + goConstant(v)).join(', ') + '}';
  }
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) ? 'int64(' + value + ')' : 'float64(' + value + ')';
  }
  return JSON.stringify(value);
}

function goParameter(p: Declaration) {
  const path = p.location === 'path';
  const scalar = (v: string) => p.conversion === 'number' ? 'CoerceNumber(' + v + ')'
    : p.conversion === 'boolean' ? 'CoerceBoolean(' + v + ')' : v;
  const numeric = p.conversion === 'number';
  // 戻り値は変換結果、存在、数値の範囲外。配列は変換中に判定する。
  const lines = ['func Param' + p.id + '(raw ' + (path ? 'string' : '[]string') + ') (any, bool, bool) {'];
  if (!path) {
    const missing = p.fallback === undefined ? 'nil, false' : goConstant(p.fallback) + ', true';
    lines.push('\tif len(raw) == 0 { return ' + missing + ', false }');
  }
  if (p.emptyAsNull) {
    lines.push('\tif ' + (path ? 'raw' : 'len(raw) == 1 && raw[0]') + ' == "" { return nil, true, false }');
  }
  if (path) {
    const v = numeric ? 'n' : scalar('raw');
    if (numeric) lines.push('\tn := CoerceNumber(raw)', '\tif overflow(n) { return nil, true, true }');
    lines.push('\treturn ' + (p.array ? '[]any{' + v + '}' : v) + ', true, false');
  } else {
    if (!p.array) lines.push(numeric
      ? '\tif len(raw) == 1 { n := CoerceNumber(raw[0]); return n, true, overflow(n) }'
      : '\tif len(raw) == 1 { return ' + scalar('raw[0]') + ', true, false }');
    if (p.split) lines.push('\traw = strings.Split(strings.Join(raw, ","), ",")');
    // 単一宣言に複数届いた値は文字列の配列のまま検査へ渡す。
    lines.push('\titems := make([]any, len(raw))',
      '\tfor i, value := range raw { items[i] = ' + (p.array ? scalar('value') : 'value') +
        (p.array && numeric ? '; if overflow(items[i]) { return nil, true, true }' : '') + ' }',
      '\treturn items, true, false');
  }
  return lines.join('\n') + '\n}\n';
}

export function goParameters(entries: Declaration[]) {
  if (!entries.length) return '';
  const imports = entries.some(p => p.split) ? '\nimport "strings"\n' : '';
  const numbers = entries.some(p => p.conversion === 'number') ? `
import "math"

func overflow(value any) bool {
	n, ok := value.(float64)
	return ok && math.IsInf(n, 0)
}
` : '';
  return 'package input\n' + imports + numbers + '\n' + entries.map(goParameter).join('\n');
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

// 引数ごとの変換を呼び出し位置に展開する。型の検査は SSOT が続けて出力する。
export function tsParameter(p: Declaration, name: string, raw: string) {
  const convert = p.conversion === 'number' ? 'input.coerceNumber' : 'input.coerceBoolean';
  if (p.location === 'path' && !p.array && !p.emptyAsNull && p.fallback === undefined) {
    return `const ${name} = ${p.conversion === 'identity' ? raw : convert + '(' + raw + ')'};`;
  }
  const lines = [`let ${name}: unknown = ${raw};`];
  if (p.fallback !== undefined) lines.push(`if (${name} === undefined) ${name} = ${JSON.stringify(p.fallback)};`);
  let branch = p.fallback !== undefined ? 'else ' : '';
  if (p.emptyAsNull && !p.split) {
    lines.push(`${branch}if (${name} === '') ${name} = null;`);
    branch = 'else ';
  }
  if (p.array) {
    lines.push(`${branch}if (${name} !== undefined && ${name} !== null) {`);
    if (p.split) lines.push(`  if (typeof ${name} === 'string') ${name} = ${name}.split(',');`);
    if (p.conversion === 'identity') {
      lines.push(`  if (!Array.isArray(${name})) ${name} = [${name}];`);
    } else {
      lines.push(`  if (Array.isArray(${name})) {`,
        `    const converted = [];`,
        `    for (const item of ${name}) converted.push(${convert}(item));`,
        `    ${name} = converted;`,
        `  } else ${name} = [${convert}(${name} as string)];`);
    }
    lines.push('}');
  } else {
    if (p.location !== 'cookie') lines.push(`${branch}if (Array.isArray(${name}) && ${name}.length === 1) ${name} = ${name}[0];`);
    if (p.conversion !== 'identity') lines.push(`if (typeof ${name} === 'string') ${name} = ${convert}(${name});`);
  }
  return lines.join('\n        ');
}

export function rustParameters(entries: Declaration[]) {
  return entries.map(p => {
    const query = p.location === 'query';
    const scalar = (v: string) => p.conversion === 'identity' ? 'Value::from(' + v + ')' : 'coerce_' + p.conversion + '(' + v + ')';
    const missing = p.fallback === undefined ? 'None' : 'Some(serde_json::json!(' + JSON.stringify(p.fallback) + '))';
    const lines = ['', 'pub fn param_' + p.id + '(raw: Option<' + (query ? '&[&str]' : '&str') + '>) -> Option<Value> {',
      '    let Some(raw) = raw else { return ' + missing + '; };'];
    if (query) {
      lines.push('    if raw.is_empty() { return ' + missing + '; }');
      lines.push('    if raw.len() > 1 {',
        '        return Some(Value::Array(raw.iter().map(|&v| ' + (p.array ? scalar('v') : 'Value::from(v)') + ').collect()));',
        '    }', '    let raw = raw[0];');
    }
    if (p.emptyAsNull && !p.split) lines.push('    if raw.is_empty() { return Some(Value::Null); }');
    const value = p.split ? "Value::Array(raw.split(',').map(|v| " + scalar('v') + ').collect())'
      : p.array ? 'Value::Array(vec![' + scalar('raw') + '])' : scalar('raw');
    return lines.join('\n') + '\n    Some(' + value + ')\n}\n';
  }).join('');
}
