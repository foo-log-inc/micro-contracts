import { TextInput } from './micro.text@1.0.0.js';
import { InputValue } from './micro.input@1.0.0.js';

export function coerce(kind, itemKind, present, value, hasDefault, defaultValue) {
  const result = InputValue.coerce({ kind, itemKind, present, value, hasDefault, defaultValue });
  const values = result.items.map(x => x.decimal ? Number(x.decimal) : x.value);
  return result.array ? values : values[0];
}

export function coerceNumber(text) {
  const { integer, decimal } = TextInput.parseNumber(text);
  return integer ?? (decimal ? Number(decimal) : text);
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
