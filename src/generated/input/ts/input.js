// input:./micro.text@1.0.0.js
var Pure$Direct = class {
  static magnitude(self) {
    const text = self;
    const raw = Array.from(text).reduce((a, ch) => a < 0 ? a : ch.codePointAt(0) === 46 ? -a - 1 : ch.codePointAt(0) < 48 || ch.codePointAt(0) >= 120 ? a : a * 10 + (ch.codePointAt(0) - 48), 0);
    return raw < 0 ? -raw - 1 : raw;
  }
  static parseNumber(self) {
    const text = self;
    const scan = Array.from(text).map((ch) => ch.codePointAt(0)).reduce((a, c) => ({
      k: a.k === 3 && c >= 48 && c <= 57 ? 3 : c >= 9 && c <= 13 || c === 32 || c === 160 || c === 5760 || c >= 8192 && c <= 8202 || c === 8232 || c === 8233 || c === 8239 || c === 8287 || c === 12288 || c === 65279 ? a.k === 0 ? 0 : a.k === 2 || a.k === 3 || a.k === 6 || a.k === 12 ? 12 : a.k === 7 || a.k === 11 || a.k === 13 ? 13 : a.k === 5 || a.k === 15 ? 15 : 14 : a.k === 4 || a.k === 5 ? c >= 48 && c <= 57 || c >= 65 && c <= 70 || c >= 97 && c <= 102 ? 5 : 14 : c >= 48 && c <= 57 ? a.k === 0 && c === 48 ? 2 : a.k <= 3 ? 3 : a.k === 6 && c === 48 ? 6 : a.k <= 8 ? 7 : a.k <= 11 ? 11 : 14 : c === 45 || c === 43 ? a.k === 0 ? 1 : a.k === 9 ? 10 : 14 : c === 46 ? a.k <= 1 ? 8 : a.k <= 3 ? 6 : 14 : (c === 88 || c === 120) && a.k === 2 ? 4 : (c === 69 || c === 101) && (a.k === 2 || a.k === 3 || a.k === 6 || a.k === 7) ? 9 : 14,
      n: a.k <= 3 && c >= 48 && c <= 57 && a.n < 1e15 ? a.n * 10 + (c - 48) : a.n,
      neg: a.neg || a.k === 0 && c === 45
    }), { k: 0, n: 0, neg: false });
    const integer = scan.k === 2 || scan.k === 3 || scan.k === 6 || scan.k === 12;
    const hex = scan.k === 5 || scan.k === 15;
    const floating = scan.k === 7 || scan.k === 11 || scan.k === 13;
    const large = integer && scan.n >= 1e15;
    const decimal = floating ? Array.from(text).reduce((a, ch) => ch.codePointAt(0) >= 43 && ch.codePointAt(0) <= 101 ? a + ch : a, "") : "";
    const n = hex ? Array.from(text).reduce((a, ch) => ch.codePointAt(0) < 48 || ch.codePointAt(0) >= 120 || ch.codePointAt(0) === 88 ? a : a * 16 + (ch.codePointAt(0) >= 97 ? ch.codePointAt(0) - 87 : ch.codePointAt(0) >= 65 ? ch.codePointAt(0) - 55 : ch.codePointAt(0) - 48), 0) : large ? this.magnitude__impl(self) : scan.n;
    return { integer: integer || hex ? scan.neg ? -n : n : null, decimal };
  }
  static parseBoolean(self) {
    const text = self;
    return text === "true" ? true : text === "false" ? false : null;
  }
  static decoder(self) {
    return self === "application/json" || /\+json$/.test(self) ? "json" : /^text\//.test(self) ? "text" : "bytes";
  }
  static magnitude__impl(self) {
    const text = self;
    const raw = Array.from(text).reduce((a, ch) => a < 0 ? a : ch.codePointAt(0) === 46 ? -a - 1 : ch.codePointAt(0) < 48 || ch.codePointAt(0) >= 120 ? a : a * 10 + (ch.codePointAt(0) - 48), 0);
    return raw < 0 ? -raw - 1 : raw;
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
  static magnitude(self) {
    const text = Wire.asString(self.value) ?? "";
    const raw = Array.from(text).reduce((a, ch) => a < 0 ? a : ch.codePointAt(0) === 46 ? -a - 1 : ch.codePointAt(0) < 48 || ch.codePointAt(0) >= 120 ? a : a * 10 + (ch.codePointAt(0) - 48), 0);
    return raw < 0 ? -raw - 1 : raw;
  }
  static scalar(self) {
    const kind = self.kind;
    const value = self.value;
    const type = Wire.typeOf(value);
    const text = Wire.asString(value) ?? "";
    const numeric = kind === "integer" || kind === "number";
    const scan = Array.from(numeric ? text : "").map((ch) => ch.codePointAt(0)).reduce((a, c) => ({
      k: a.k === 3 && c >= 48 && c <= 57 ? 3 : c >= 9 && c <= 13 || c === 32 || c === 160 || c === 5760 || c >= 8192 && c <= 8202 || c === 8232 || c === 8233 || c === 8239 || c === 8287 || c === 12288 || c === 65279 ? a.k === 0 ? 0 : a.k === 2 || a.k === 3 || a.k === 6 || a.k === 12 ? 12 : a.k === 7 || a.k === 11 || a.k === 13 ? 13 : a.k === 5 || a.k === 15 ? 15 : 14 : a.k === 4 || a.k === 5 ? c >= 48 && c <= 57 || c >= 65 && c <= 70 || c >= 97 && c <= 102 ? 5 : 14 : c >= 48 && c <= 57 ? a.k === 0 && c === 48 ? 2 : a.k <= 3 ? 3 : a.k === 6 && c === 48 ? 6 : a.k <= 8 ? 7 : a.k <= 11 ? 11 : 14 : c === 45 || c === 43 ? a.k === 0 ? 1 : a.k === 9 ? 10 : 14 : c === 46 ? a.k <= 1 ? 8 : a.k <= 3 ? 6 : 14 : (c === 88 || c === 120) && a.k === 2 ? 4 : (c === 69 || c === 101) && (a.k === 2 || a.k === 3 || a.k === 6 || a.k === 7) ? 9 : 14,
      n: a.k <= 3 && c >= 48 && c <= 57 && a.n < 1e15 ? a.n * 10 + (c - 48) : a.n,
      neg: a.neg || a.k === 0 && c === 45
    }), { k: 0, n: 0, neg: false });
    const integer = scan.k === 2 || scan.k === 3 || scan.k === 6 || scan.k === 12;
    const hex = scan.k === 5 || scan.k === 15;
    const floating = scan.k === 7 || scan.k === 11 || scan.k === 13;
    const large = integer && scan.n >= 1e15;
    const decimal = floating ? Array.from(text).reduce((a, ch) => ch.codePointAt(0) >= 43 && ch.codePointAt(0) <= 101 ? a + ch : a, "") : "";
    const n = hex ? Array.from(text).reduce((a, ch) => ch.codePointAt(0) < 48 || ch.codePointAt(0) >= 120 || ch.codePointAt(0) === 88 ? a : a * 16 + (ch.codePointAt(0) >= 97 ? ch.codePointAt(0) - 87 : ch.codePointAt(0) >= 65 ? ch.codePointAt(0) - 55 : ch.codePointAt(0) - 48), 0) : large ? this.magnitude__impl(self) : scan.n;
    const boolean = text === "true" || Wire.asInt(value) === 1 ? Wire.of(true) : text === "false" || Wire.asInt(value) === 0 || type === "null" ? Wire.of(false) : value;
    const number = type === "null" || Wire.asBool(value) === false ? Wire.of(0) : Wire.asBool(value) === true ? Wire.of(1) : integer || hex ? Wire.of(scan.neg ? -n : n) : value;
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
  static magnitude__impl(self) {
    const text = Wire.asString(self.value) ?? "";
    const raw = Array.from(text).reduce((a, ch) => a < 0 ? a : ch.codePointAt(0) === 46 ? -a - 1 : ch.codePointAt(0) < 48 || ch.codePointAt(0) >= 120 ? a : a * 10 + (ch.codePointAt(0) - 48), 0);
    return raw < 0 ? -raw - 1 : raw;
  }
  static scalar__impl(self) {
    const kind = self.kind;
    const value = self.value;
    const type = Wire.typeOf(value);
    const text = Wire.asString(value) ?? "";
    const numeric = kind === "integer" || kind === "number";
    const scan = Array.from(numeric ? text : "").map((ch) => ch.codePointAt(0)).reduce((a, c) => ({
      k: a.k === 3 && c >= 48 && c <= 57 ? 3 : c >= 9 && c <= 13 || c === 32 || c === 160 || c === 5760 || c >= 8192 && c <= 8202 || c === 8232 || c === 8233 || c === 8239 || c === 8287 || c === 12288 || c === 65279 ? a.k === 0 ? 0 : a.k === 2 || a.k === 3 || a.k === 6 || a.k === 12 ? 12 : a.k === 7 || a.k === 11 || a.k === 13 ? 13 : a.k === 5 || a.k === 15 ? 15 : 14 : a.k === 4 || a.k === 5 ? c >= 48 && c <= 57 || c >= 65 && c <= 70 || c >= 97 && c <= 102 ? 5 : 14 : c >= 48 && c <= 57 ? a.k === 0 && c === 48 ? 2 : a.k <= 3 ? 3 : a.k === 6 && c === 48 ? 6 : a.k <= 8 ? 7 : a.k <= 11 ? 11 : 14 : c === 45 || c === 43 ? a.k === 0 ? 1 : a.k === 9 ? 10 : 14 : c === 46 ? a.k <= 1 ? 8 : a.k <= 3 ? 6 : 14 : (c === 88 || c === 120) && a.k === 2 ? 4 : (c === 69 || c === 101) && (a.k === 2 || a.k === 3 || a.k === 6 || a.k === 7) ? 9 : 14,
      n: a.k <= 3 && c >= 48 && c <= 57 && a.n < 1e15 ? a.n * 10 + (c - 48) : a.n,
      neg: a.neg || a.k === 0 && c === 45
    }), { k: 0, n: 0, neg: false });
    const integer = scan.k === 2 || scan.k === 3 || scan.k === 6 || scan.k === 12;
    const hex = scan.k === 5 || scan.k === 15;
    const floating = scan.k === 7 || scan.k === 11 || scan.k === 13;
    const large = integer && scan.n >= 1e15;
    const decimal = floating ? Array.from(text).reduce((a, ch) => ch.codePointAt(0) >= 43 && ch.codePointAt(0) <= 101 ? a + ch : a, "") : "";
    const n = hex ? Array.from(text).reduce((a, ch) => ch.codePointAt(0) < 48 || ch.codePointAt(0) >= 120 || ch.codePointAt(0) === 88 ? a : a * 16 + (ch.codePointAt(0) >= 97 ? ch.codePointAt(0) - 87 : ch.codePointAt(0) >= 65 ? ch.codePointAt(0) - 55 : ch.codePointAt(0) - 48), 0) : large ? this.magnitude__impl(self) : scan.n;
    const boolean = text === "true" || Wire.asInt(value) === 1 ? Wire.of(true) : text === "false" || Wire.asInt(value) === 0 || type === "null" ? Wire.of(false) : value;
    const number = type === "null" || Wire.asBool(value) === false ? Wire.of(0) : Wire.asBool(value) === true ? Wire.of(1) : integer || hex ? Wire.of(scan.neg ? -n : n) : value;
    const whole = Wire.asInt(value);
    const string = type === "null" ? Wire.of("") : type === "boolean" ? Wire.of(Wire.asBool(value) === true ? "true" : "false") : whole != null ? Wire.of((whole ?? 0).toString()) : value;
    return { value: numeric ? number : kind === "boolean" ? boolean : kind === "string" ? string : value, decimal };
  }
};

// contracts/input/adapters/input.js
function coerce(kind, itemKind, present, value, hasDefault, defaultValue) {
  const result = Pure$Direct2.coerce({ kind, itemKind, present, value, hasDefault, defaultValue });
  const values = result.items.map((x) => x.decimal ? Number(x.decimal) : x.value);
  return result.array ? values : values[0];
}
function coerceNumber(text) {
  const { integer, decimal } = Pure$Direct.parseNumber(text);
  return integer ?? (decimal ? Number(decimal) : text);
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
