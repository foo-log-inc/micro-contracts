import type { ContextV1, ParameterV1 } from '../generated/composition/types.js';
import { coerce } from '../generated/input/ts/input.js';
import { paramIndex } from './presetHelpers.js';

// 宣言と生のヘッダーの一致で正規化を省略できるのは、正規化しても変わらない宣言だけ。
export function canonicalMedia(media: string) {
  return media.length > 0 && !/[^!-~]|[A-Z;]/.test(media);
}

// HTTP 層は取得した値を渡す。型・既定値・単複・空文字の扱いは宣言ごとに確定する。
function declaration(p: ParameterV1, id: number, nullDefault: boolean) {
  const array = p.kind === 'array';
  const kind = array ? p.itemKind : p.kind;
  return {
    id, array, location: p.in,
    headerArray: p.in === 'header' && p.name.toLowerCase() === 'set-cookie',
    // integer の引数は、小数・指数の形の整数の範囲を入口の変換が判定する。
    integer: kind === 'integer',
    conversion: kind === 'integer' || kind === 'number' ? 'number' : kind === 'boolean' ? 'boolean' : 'identity',
    split: array && p.in === 'query' && !p.effectiveExplode,
    emptyAsNull: p.nullable && p.kind !== 'string',
    explicitNull: () => coerce(p.kind, p.itemKind, true, null, false, null),
    fallback: !p.hasDefault ? undefined : nullDefault && p.nullable && p.defaultValue === null ? null
      : coerce(p.kind, p.itemKind, false, null, true, p.defaultValue),
  };
}

type Declaration = ReturnType<typeof declaration>;

// nullDefault: null を許す引数の既定値 null を、型の値に変換せず null のまま渡す。
export function inputDeclarations(context: ContextV1, nullDefault = false) {
  const entries: Declaration[] = [];
  for (const group of [context.overlays, context.routes]) {
    for (const { parameters } of group) {
      for (const p of parameters) {
        const id = paramIndex(p, context);
        entries[id] ??= declaration(p, id, nullDefault);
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
    if (p.location === 'query' || (p.location === 'header' && p.headerArray))
      lines.push(`${branch}if (Array.isArray(${name}) && ${name}.length === 1) ${name} = ${name}[0];`);
    if (p.conversion !== 'identity') lines.push(`if (typeof ${name} === 'string') ${name} = ${convert}(${name});`);
  }
  return lines.join('\n        ');
}
