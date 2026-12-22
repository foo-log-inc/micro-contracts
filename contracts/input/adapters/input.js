import { InputValue } from './micro.input@1.0.0.js';

export function coerce(kind, itemKind, present, value, hasDefault, defaultValue) {
  const result = InputValue.coerce({ kind, itemKind, present, value, hasDefault, defaultValue });
  const values = result.items.map(x => x.decimal ? Number(x.decimal) : x.value);
  return result.array ? values : values[0];
}
