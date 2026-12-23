import { TextInput } from './micro.text@1.0.0.js';
import { InputValue } from './micro.input@1.0.0.js';

// i64 の下限だけが bigint で返る。number に戻す。
const plain = value => typeof value === 'bigint' ? Number(value) : value;
// i64 に入らない整数の表記は、TypeScript では number として受ける。範囲は生成した検査が判定する。
const WIDE = /^\s*([+-]?[0-9]+(\.0*)?|0[xX][0-9a-fA-F]+)\s*$/;

export function coerce(kind, itemKind, present, value, hasDefault, defaultValue) {
  if (present && (kind === 'integer' || kind === 'number')) {
    const fast = fastInteger(value);
    if (fast !== null) return fast;
  }
  const result = InputValue.coerce({ kind, itemKind, present, value, hasDefault, defaultValue });
  const itemType = result.array ? itemKind : kind;
  const numeric = itemType === 'integer' || itemType === 'number';
  const values = result.items.map(x => x.decimal ? Number(x.decimal)
    : numeric && typeof x.value === 'string' && WIDE.test(x.value) ? Number(x.value) : plain(x.value));
  return result.array ? values : values[0];
}

// 1〜15 桁の ASCII の数字（先頭の - は 1 つまで）は i64 にも安全な整数にも必ず入る。標準の変換 1 回で整数にする。
// それ以外は null を返して従来の変換に渡す。"-0" は 0 の符号を変えないため従来の変換に渡す。
function fastInteger(text) {
  if (typeof text !== 'string') return null;
  const length = text.length;
  const negative = text.charCodeAt(0) === 45;
  const digits = negative ? length - 1 : length;
  if (digits < 1 || digits > 15) return null;
  for (let i = negative ? 1 : 0; i < length; i++) {
    const c = text.charCodeAt(i);
    if (c < 48 || c > 57) return null;
  }
  const n = Number(text);
  return negative && n === 0 ? null : n;
}

export function coerceNumber(text) {
  const fast = fastInteger(text);
  if (fast !== null) return fast;
  const { integer, decimal } = TextInput.parseNumber(text);
  return integer !== null && integer !== undefined ? plain(integer) : decimal ? Number(decimal) : WIDE.test(text) ? Number(text) : text;
}

export function coerceBoolean(text) {
  return TextInput.parseBoolean(text) ?? text;
}

// Fastify が本文を復号済みの場合は媒体型だけを参照する。
class BodyMedia {
  #present;

  constructor(present, contentType) {
    this.#present = present;
    if (present && contentType !== undefined) {
      const end = contentType.indexOf(';');
      this.media = (end < 0 ? contentType : contentType.slice(0, end)).trim().toLowerCase();
    } else {
      this.media = undefined;
    }
  }

  get decoder() {
    return this.#present ? TextInput.decoder(this.media ?? '') : 'none';
  }
}

export function bodyMedia(present, contentType) {
  return new BodyMedia(present, contentType);
}
