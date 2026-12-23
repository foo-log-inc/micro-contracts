// input:./micro.text@1.0.0.js
var Pure$Direct = class {
  static parseNumber(self) {
    const text = self;
    const integer = /^\s*[+-]?[0-9]+(\.0*)?\s*$/.test(text);
    const hex = /^\s*0[xX][0-9a-fA-F]+\s*$/.test(text);
    const floating = !integer && /^\s*[+-]?([0-9]+(\.[0-9]*)?|\.[0-9]+)([eE][+-]?[0-9]+)?\s*$/.test(text);
    const decimal = Array.from(floating ? text : "").filter((c) => !/\s/.test(c)).join("");
    const digits = Array.from(integer || hex ? text : "").map((c) => c.codePointAt(0));
    const parsed = digits.reduce((a, c) => a < 0 ? a : c === 46 ? 0 - a : c < 48 || c >= 120 || c === 88 ? a : a > 9007199254740991 && (a > (hex ? 576460752303423487n : 922337203685477580n) || a === (hex ? 576460752303423487n : 922337203685477580n) && (c >= 97 ? c - 87 : c >= 65 ? c - 55 : c - 48) > (hex ? 15 : 7)) ? -9223372036854775808n : a * (hex ? 16 : 10) + (c >= 97 ? c - 87 : c >= 65 ? c - 55 : c - 48), 0);
    const wide = parsed === -9223372036854775808n ? !/^\s*-0*9223372036854775808(\.0*)?\s*$/.test(text) : false;
    const n = parsed === -9223372036854775808n ? wide ? 0 : -9223372036854775808n : /^\s*-/.test(text) ? parsed < 0 ? parsed : 0 - parsed : parsed < 0 ? 0 - parsed : parsed;
    const dotted = parsed === -9223372036854775808n ? /\./.test(text) : parsed < 0;
    return { integer: (integer || hex) && !wide ? n : null, decimal, dotted };
  }
  static parseBoolean(self) {
    const text = self;
    return text === "true" ? true : text === "false" ? false : null;
  }
  static decoder(self) {
    return self === "application/json" || /\+json$/.test(self) ? "json" : /^text\//.test(self) ? "text" : "bytes";
  }
};

// node_modules/behavior-contracts/dist/expr-eval.js
var I64_MIN = -(2n ** 63n);
var I64_MAX = 2n ** 63n - 1n;
var WIDEN_EXACT = 2n ** 53n;
function wireTypeCore(v) {
  if (v === null)
    return "null";
  if (typeof v === "boolean")
    return "boolean";
  if (typeof v === "bigint" || typeof v === "number")
    return "number";
  if (typeof v === "string")
    return "string";
  return Array.isArray(v) ? "array" : "object";
}
function wireOfCore(v) {
  return v;
}
function wireStrCore(v) {
  return typeof v === "string" ? v : null;
}
function wireBoolCore(v) {
  return typeof v === "boolean" ? v : null;
}
function wireIntCore(v) {
  if (typeof v === "bigint")
    return v;
  if (typeof v === "number" && Number.isInteger(v) && v >= -(2 ** 63) && v < 2 ** 63)
    return BigInt(v);
  return null;
}
function wireFloatCore(v) {
  if (typeof v === "number")
    return v;
  if (typeof v === "bigint")
    return Number(v);
  return null;
}
function wireArrCore(v) {
  return Array.isArray(v) ? v : null;
}

// node_modules/behavior-contracts/dist/authoring.js
var Wire = {
  /** JSON の型の名前。 */
  typeOf(v) {
    return wireTypeCore(v ?? null);
  },
  /** 文字列ならその値、他は `null`。 */
  asString(v) {
    return wireStrCore(v ?? null);
  },
  /** 真偽値ならその値、他は `null`。 */
  asBool(v) {
    return wireBoolCore(v ?? null);
  },
  /** 小数部の無い数で i64 の範囲ならその整数、他は `null`。 */
  asInt(v) {
    return wireIntCore(v ?? null);
  },
  /** 数なら float、他は `null`。 */
  asFloat(v) {
    return wireFloatCore(v ?? null);
  },
  /** 配列ならその値（要素は不透明な値のまま）、他は `null`。 */
  asArray(v) {
    return wireArrCore(v ?? null);
  },
  /** 値（文字列・数・真偽値・null・配列・object・`WireValue`）から `WireValue` を作る（値はそのまま）。
   * 必須の値として使う optional の入力は、gate・guard または式中の null 検査で絞り込む。 */
  of(v) {
    return wireOfCore(v ?? null);
  }
};

// input:./micro.input@1.0.0.js
var Pure$Direct2 = class {
  static scalar(self) {
    const kind = self.kind;
    const value = self.value;
    const type = Wire.typeOf(value);
    const text = Wire.asString(value) ?? "";
    const numeric = kind === "integer" || kind === "number";
    const integer = numeric && /^\s*[+-]?[0-9]+(\.0*)?\s*$/.test(text);
    const hex = numeric && /^\s*0[xX][0-9a-fA-F]+\s*$/.test(text);
    const floating = numeric && !integer && /^\s*[+-]?([0-9]+(\.[0-9]*)?|\.[0-9]+)([eE][+-]?[0-9]+)?\s*$/.test(text);
    const decimal = Array.from(floating ? text : "").filter((c) => !/\s/.test(c)).join("");
    const digits = Array.from(integer || hex ? text : "").map((c) => c.codePointAt(0));
    const parsed = digits.reduce((a, c) => a < 0 ? a : c === 46 ? 0 - a : c < 48 || c >= 120 || c === 88 ? a : a > 9007199254740991 && (a > (hex ? 576460752303423487n : 922337203685477580n) || a === (hex ? 576460752303423487n : 922337203685477580n) && (c >= 97 ? c - 87 : c >= 65 ? c - 55 : c - 48) > (hex ? 15 : 7)) ? -9223372036854775808n : a * (hex ? 16 : 10) + (c >= 97 ? c - 87 : c >= 65 ? c - 55 : c - 48), 0);
    const wide = parsed === -9223372036854775808n ? !/^\s*-0*9223372036854775808(\.0*)?\s*$/.test(text) : false;
    const n = parsed === -9223372036854775808n ? wide ? 0 : -9223372036854775808n : /^\s*-/.test(text) ? parsed < 0 ? parsed : 0 - parsed : parsed < 0 ? 0 - parsed : parsed;
    const dotted = parsed === -9223372036854775808n ? /\./.test(text) : parsed < 0;
    const boolean = text === "true" || Wire.asInt(value) === 1 ? Wire.of(true) : text === "false" || Wire.asInt(value) === 0 || type === "null" ? Wire.of(false) : value;
    const number = type === "null" || Wire.asBool(value) === false ? Wire.of(0) : Wire.asBool(value) === true ? Wire.of(1) : (integer || hex) && !wide ? Wire.of(n) : value;
    const whole = Wire.asInt(value);
    const string = type === "null" ? Wire.of("") : type === "boolean" ? Wire.of(Wire.asBool(value) === true ? "true" : "false") : whole != null ? Wire.of((whole ?? 0).toString()) : value;
    return { value: numeric ? number : kind === "boolean" ? boolean : kind === "string" ? string : value, decimal };
  }
  static coerce(self) {
    const value = !self.present && self.hasDefault ? self.defaultValue : self.value;
    const items = Wire.asArray(value) ?? [value];
    const array = self.kind === "array";
    const values = array || items.length === 1 ? items : [value];
    return { array, items: values.map((x) => this.scalar__impl({
      kind: array ? self.itemKind : self.kind,
      value: x,
      itemKind: "",
      present: true,
      hasDefault: false,
      defaultValue: Wire.of(null)
    })) };
  }
  static scalar__impl(self) {
    const kind = self.kind;
    const value = self.value;
    const type = Wire.typeOf(value);
    const text = Wire.asString(value) ?? "";
    const numeric = kind === "integer" || kind === "number";
    const integer = numeric && /^\s*[+-]?[0-9]+(\.0*)?\s*$/.test(text);
    const hex = numeric && /^\s*0[xX][0-9a-fA-F]+\s*$/.test(text);
    const floating = numeric && !integer && /^\s*[+-]?([0-9]+(\.[0-9]*)?|\.[0-9]+)([eE][+-]?[0-9]+)?\s*$/.test(text);
    const decimal = Array.from(floating ? text : "").filter((c) => !/\s/.test(c)).join("");
    const digits = Array.from(integer || hex ? text : "").map((c) => c.codePointAt(0));
    const parsed = digits.reduce((a, c) => a < 0 ? a : c === 46 ? 0 - a : c < 48 || c >= 120 || c === 88 ? a : a > 9007199254740991 && (a > (hex ? 576460752303423487n : 922337203685477580n) || a === (hex ? 576460752303423487n : 922337203685477580n) && (c >= 97 ? c - 87 : c >= 65 ? c - 55 : c - 48) > (hex ? 15 : 7)) ? -9223372036854775808n : a * (hex ? 16 : 10) + (c >= 97 ? c - 87 : c >= 65 ? c - 55 : c - 48), 0);
    const wide = parsed === -9223372036854775808n ? !/^\s*-0*9223372036854775808(\.0*)?\s*$/.test(text) : false;
    const n = parsed === -9223372036854775808n ? wide ? 0 : -9223372036854775808n : /^\s*-/.test(text) ? parsed < 0 ? parsed : 0 - parsed : parsed < 0 ? 0 - parsed : parsed;
    const dotted = parsed === -9223372036854775808n ? /\./.test(text) : parsed < 0;
    const boolean = text === "true" || Wire.asInt(value) === 1 ? Wire.of(true) : text === "false" || Wire.asInt(value) === 0 || type === "null" ? Wire.of(false) : value;
    const number = type === "null" || Wire.asBool(value) === false ? Wire.of(0) : Wire.asBool(value) === true ? Wire.of(1) : (integer || hex) && !wide ? Wire.of(n) : value;
    const whole = Wire.asInt(value);
    const string = type === "null" ? Wire.of("") : type === "boolean" ? Wire.of(Wire.asBool(value) === true ? "true" : "false") : whole != null ? Wire.of((whole ?? 0).toString()) : value;
    return { value: numeric ? number : kind === "boolean" ? boolean : kind === "string" ? string : value, decimal };
  }
};

// contracts/input/adapters/input.js
var plain = (value) => typeof value === "bigint" ? Number(value) : value;
var WIDE = /^\s*([+-]?[0-9]+(\.0*)?|0[xX][0-9a-fA-F]+)\s*$/;
function coerce(kind, itemKind, present, value, hasDefault, defaultValue) {
  if (present && (kind === "integer" || kind === "number")) {
    const fast = fastInteger(value);
    if (fast !== null) return fast;
  }
  const result = Pure$Direct2.coerce({ kind, itemKind, present, value, hasDefault, defaultValue });
  const itemType = result.array ? itemKind : kind;
  const numeric = itemType === "integer" || itemType === "number";
  const values = result.items.map((x) => x.decimal ? Number(x.decimal) : numeric && typeof x.value === "string" && WIDE.test(x.value) ? Number(x.value) : plain(x.value));
  return result.array ? values : values[0];
}
function fastInteger(text) {
  if (typeof text !== "string") return null;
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
function coerceNumber(text) {
  const fast = fastInteger(text);
  if (fast !== null) return fast;
  const { integer, decimal } = Pure$Direct.parseNumber(text);
  return integer !== null && integer !== void 0 ? plain(integer) : decimal ? Number(decimal) : WIDE.test(text) ? Number(text) : text;
}
function coerceBoolean(text) {
  return Pure$Direct.parseBoolean(text) ?? text;
}
var BodyMedia = class {
  #present;
  constructor(present, contentType) {
    this.#present = present;
    if (present && contentType !== void 0) {
      const end = contentType.indexOf(";");
      this.media = (end < 0 ? contentType : contentType.slice(0, end)).trim().toLowerCase();
    } else {
      this.media = void 0;
    }
  }
  get decoder() {
    return this.#present ? Pure$Direct.decoder(this.media ?? "") : "none";
  }
};
function bodyMedia(present, contentType) {
  return new BodyMedia(present, contentType);
}
export {
  bodyMedia,
  coerce,
  coerceBoolean,
  coerceNumber
};
