// The JSON text as JavaScript reads and writes it (`JSON.parse`, `JSON.stringify`, `String(n)`), and the conversions of JavaScript that the processor
// applies to the values of a Schema (`String`, `Number`, truthiness, `===`).

use super::value::{same_object, Js, JsError, Object, Value};

/// Reads a JSON text as `JSON.parse` does: the members of an object in the order of `Object`, a member given twice keeps the position of its first
/// occurrence and the value of its last, and a number is the nearest IEEE 754 double. A string of this runtime is a Rust string, which cannot hold a lone
/// surrogate: an escape of a lone surrogate (`"\ud800"`), which `JSON.parse` accepts, is an error here.
pub fn parse_json(text: &str) -> Js<Value> {
    let mut p = Parser {
        data: text.as_bytes(),
        pos: 0,
    };
    p.space();
    let v = p.value()?;
    p.space();
    if p.pos != p.data.len() {
        return Err(p.fail("unexpected data after the JSON value"));
    }
    Ok(v)
}

struct Parser<'a> {
    data: &'a [u8],
    pos: usize,
}

impl Parser<'_> {
    fn fail(&self, reason: &str) -> JsError {
        JsError::new(format!("invalid JSON at byte {}: {}", self.pos, reason))
    }

    fn peek(&self) -> Option<u8> {
        self.data.get(self.pos).copied()
    }

    fn space(&mut self) {
        while let Some(b' ' | b'\t' | b'\n' | b'\r') = self.peek() {
            self.pos += 1;
        }
    }

    fn literal(&mut self, text: &str, v: Value) -> Js<Value> {
        if !self.data[self.pos..].starts_with(text.as_bytes()) {
            return Err(self.fail("unexpected character"));
        }
        self.pos += text.len();
        Ok(v)
    }

    fn value(&mut self) -> Js<Value> {
        match self.peek() {
            None => Err(self.fail("unexpected end")),
            Some(b'{') => {
                self.pos += 1;
                let mut o = Object::new();
                self.space();
                if self.peek() == Some(b'}') {
                    self.pos += 1;
                    return Ok(Value::object(o));
                }
                loop {
                    self.space();
                    if self.peek() != Some(b'"') {
                        return Err(self.fail("expected a member name"));
                    }
                    let name = self.string()?;
                    self.space();
                    if self.peek() != Some(b':') {
                        return Err(self.fail("expected ':'"));
                    }
                    self.pos += 1;
                    self.space();
                    let v = self.value()?;
                    o.set(name, v);
                    self.space();
                    match self.peek() {
                        Some(b',') => self.pos += 1,
                        Some(b'}') => {
                            self.pos += 1;
                            return Ok(Value::object(o));
                        }
                        _ => return Err(self.fail("expected ',' or '}'")),
                    }
                }
            }
            Some(b'[') => {
                self.pos += 1;
                let mut items = Vec::new();
                self.space();
                if self.peek() == Some(b']') {
                    self.pos += 1;
                    return Ok(Value::Array(items));
                }
                loop {
                    self.space();
                    items.push(self.value()?);
                    self.space();
                    match self.peek() {
                        Some(b',') => self.pos += 1,
                        Some(b']') => {
                            self.pos += 1;
                            return Ok(Value::Array(items));
                        }
                        _ => return Err(self.fail("expected ',' or ']'")),
                    }
                }
            }
            Some(b'"') => Ok(Value::String(self.string()?)),
            Some(b't') => self.literal("true", Value::Bool(true)),
            Some(b'f') => self.literal("false", Value::Bool(false)),
            Some(b'n') => self.literal("null", Value::Null),
            Some(b'-' | b'0'..=b'9') => self.number(),
            Some(_) => Err(self.fail("unexpected character")),
        }
    }

    fn digits(&mut self) -> usize {
        let start = self.pos;
        while let Some(b'0'..=b'9') = self.peek() {
            self.pos += 1;
        }
        self.pos - start
    }

    fn number(&mut self) -> Js<Value> {
        let start = self.pos;
        if self.peek() == Some(b'-') {
            self.pos += 1;
        }
        if self.peek() == Some(b'0') {
            self.pos += 1;
        } else if self.digits() == 0 {
            return Err(self.fail("expected a digit"));
        }
        if self.peek() == Some(b'.') {
            self.pos += 1;
            if self.digits() == 0 {
                return Err(self.fail("expected a digit"));
            }
        }
        if let Some(b'e' | b'E') = self.peek() {
            self.pos += 1;
            if let Some(b'+' | b'-') = self.peek() {
                self.pos += 1;
            }
            if self.digits() == 0 {
                return Err(self.fail("expected a digit"));
            }
        }
        // The text is ASCII; `parse` rounds to the nearest double and gives an infinity beyond the range, as JSON.parse does.
        let text = std::str::from_utf8(&self.data[start..self.pos])
            .map_err(|_| self.fail("invalid number"))?;
        text.parse::<f64>()
            .map(Value::Number)
            .map_err(|e| self.fail(&e.to_string()))
    }

    fn hex4(&self, at: usize) -> Option<u32> {
        let digits = self.data.get(at..at + 4)?;
        let mut v = 0;
        for &c in digits {
            v = v * 16 + (c as char).to_digit(16)?;
        }
        Some(v)
    }

    fn string(&mut self) -> Js<String> {
        self.pos += 1;
        let mut out: Vec<u8> = Vec::new();
        loop {
            let c = match self.peek() {
                None => return Err(self.fail("unterminated string")),
                Some(c) => c,
            };
            match c {
                b'"' => {
                    self.pos += 1;
                    // The bytes are those of the text (UTF-8) and of the escapes written as UTF-8.
                    return String::from_utf8(out).map_err(|_| self.fail("invalid UTF-8"));
                }
                0..=0x1F => return Err(self.fail("control character in a string")),
                b'\\' => {}
                _ => {
                    out.push(c);
                    self.pos += 1;
                    continue;
                }
            }
            self.pos += 1;
            let e = match self.peek() {
                None => return Err(self.fail("unterminated string")),
                Some(e) => e,
            };
            self.pos += 1;
            let unescaped = match e {
                b'"' | b'\\' | b'/' => e as char,
                b'b' => '\u{8}',
                b'f' => '\u{c}',
                b'n' => '\n',
                b'r' => '\r',
                b't' => '\t',
                b'u' => {
                    let unit = self
                        .hex4(self.pos)
                        .ok_or_else(|| self.fail("invalid unicode escape"))?;
                    self.pos += 4;
                    let code_point = if (0xD800..=0xDBFF).contains(&unit)
                        && self.data.get(self.pos..self.pos + 2) == Some(b"\\u")
                    {
                        match self.hex4(self.pos + 2) {
                            Some(low @ 0xDC00..=0xDFFF) => {
                                self.pos += 6;
                                0x10000 + ((unit - 0xD800) << 10) + (low - 0xDC00)
                            }
                            _ => unit,
                        }
                    } else {
                        unit
                    };
                    char::from_u32(code_point).ok_or_else(|| self.fail("a lone surrogate is not a Unicode scalar value, which a string of this runtime holds"))?
                }
                _ => return Err(self.fail("invalid escape")),
            };
            let mut buf = [0u8; 4];
            out.extend_from_slice(unescaped.encode_utf8(&mut buf).as_bytes());
        }
    }
}

/// The text of a number as JavaScript writes it (Number::toString, `String(n)`).
pub fn number_text(f: f64) -> String {
    if f.is_nan() {
        return "NaN".to_string();
    }
    if f == 0.0 {
        return "0".to_string();
    }
    if f.is_infinite() {
        return if f > 0.0 { "Infinity" } else { "-Infinity" }.to_string();
    }
    if f < 0.0 {
        return format!("-{}", number_text(-f));
    }
    // The shortest digits that give f back, and the exponent: f = 0.d1d2...dk × 10^n.
    let e = format!("{:e}", f);
    let (mantissa, exponent) = e.split_once('e').unwrap_or((&e, "0"));
    let digits: String = mantissa.chars().filter(|&c| c != '.').collect();
    let exp: i64 = exponent.parse().unwrap_or(0);
    let k = digits.len() as i64;
    let n = exp + 1;
    if k <= n && n <= 21 {
        return format!("{}{}", digits, "0".repeat((n - k) as usize));
    }
    if 0 < n && n <= 21 {
        return format!("{}.{}", &digits[..n as usize], &digits[n as usize..]);
    }
    if -6 < n && n <= 0 {
        return format!("0.{}{}", "0".repeat((-n) as usize), digits);
    }
    let sign = if n - 1 < 0 { "-" } else { "+" };
    let abs = (n - 1).abs();
    if k == 1 {
        return format!("{}e{}{}", digits, sign, abs);
    }
    format!("{}.{}e{}{}", &digits[..1], &digits[1..], sign, abs)
}

/// The JSON text of a JSON value as `JSON.stringify` writes it: no space, the members of an object in their order, a number as `number_text` (a number
/// that is not finite as null), and a string escaped as `JSON.stringify` escapes it.
pub fn json_text(v: &Value) -> String {
    let mut out = String::new();
    write_json(&mut out, v);
    out
}

fn write_json(out: &mut String, v: &Value) {
    match v {
        Value::Null => out.push_str("null"),
        Value::Bool(b) => out.push_str(if *b { "true" } else { "false" }),
        Value::Number(n) => {
            if n.is_finite() {
                out.push_str(&number_text(*n));
            } else {
                out.push_str("null");
            }
        }
        Value::String(s) => write_json_string(out, s),
        Value::Array(items) => {
            out.push('[');
            for (i, item) in items.iter().enumerate() {
                if i > 0 {
                    out.push(',');
                }
                write_json(out, item);
            }
            out.push(']');
        }
        Value::Object(o) => {
            out.push('{');
            for (i, (key, value)) in o.iter().enumerate() {
                if i > 0 {
                    out.push(',');
                }
                write_json_string(out, key);
                out.push(':');
                write_json(out, value);
            }
            out.push('}');
        }
    }
}

const LOWER_HEX: &[u8; 16] = b"0123456789abcdef";

pub(crate) fn write_json_string(out: &mut String, s: &str) {
    out.push('"');
    for c in s.chars() {
        match c {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\u{8}' => out.push_str("\\b"),
            '\u{c}' => out.push_str("\\f"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            c if (c as u32) < 0x20 => {
                let r = c as usize;
                out.push_str("\\u00");
                out.push(LOWER_HEX[r >> 4] as char);
                out.push(LOWER_HEX[r & 0xF] as char);
            }
            c => out.push(c),
        }
    }
    out.push('"');
}

/// The text of a value as JavaScript's `String` gives it (an array is its elements joined by ",", null elements empty; an object `[object Object]`).
pub(crate) fn js_string(v: &Value) -> String {
    match v {
        Value::Null => "null".to_string(),
        Value::Bool(b) => b.to_string(),
        Value::Number(n) => number_text(*n),
        Value::String(s) => s.clone(),
        Value::Array(items) => items
            .iter()
            .map(|item| {
                if item.is_null() {
                    String::new()
                } else {
                    js_string(item)
                }
            })
            .collect::<Vec<_>>()
            .join(","),
        Value::Object(_) => "[object Object]".to_string(),
    }
}

/// The number of a value as JavaScript's `Number` gives it.
pub(crate) fn js_number(v: &Value) -> f64 {
    match v {
        Value::Null => 0.0,
        Value::Bool(b) => {
            if *b {
                1.0
            } else {
                0.0
            }
        }
        Value::Number(n) => *n,
        Value::String(s) => string_number(s),
        Value::Array(_) => string_number(&js_string(v)),
        Value::Object(_) => f64::NAN,
    }
}

/// Whether `c` is white space or a line terminator of ECMAScript (what `String.prototype.trim` removes and `\s` matches).
pub(crate) fn is_js_space(c: char) -> bool {
    matches!(
        c,
        '\t' | '\n'
            | '\u{b}'
            | '\u{c}'
            | '\r'
            | ' '
            | '\u{a0}'
            | '\u{1680}'
            | '\u{2028}'
            | '\u{2029}'
            | '\u{202f}'
            | '\u{205f}'
            | '\u{3000}'
            | '\u{feff}'
            | '\u{2000}'..='\u{200a}'
    )
}

/// StringToNumber of ECMAScript.
pub(crate) fn string_number(s: &str) -> f64 {
    let s = s.trim_matches(is_js_space);
    if s.is_empty() {
        return 0.0;
    }
    match s {
        "Infinity" | "+Infinity" => return f64::INFINITY,
        "-Infinity" => return f64::NEG_INFINITY,
        _ => {}
    }
    let bytes = s.as_bytes();
    if bytes.len() > 2 && bytes[0] == b'0' {
        let base = match bytes[1] {
            b'x' | b'X' => 16,
            b'o' | b'O' => 8,
            b'b' | b'B' => 2,
            _ => 0,
        };
        if base != 0 {
            let mut f = 0.0;
            for c in s[2..].chars() {
                match c.to_digit(base) {
                    Some(d) if c.is_ascii() => f = f * base as f64 + d as f64,
                    _ => return f64::NAN,
                }
            }
            return f;
        }
    }
    // A StrDecimalLiteral: [+-] (digits [. [digits]] | . digits) [(e|E) [+-] digits].
    let mut i = 0;
    if bytes[i] == b'+' || bytes[i] == b'-' {
        i += 1;
    }
    let digits = |i: &mut usize| {
        let start = *i;
        while *i < bytes.len() && bytes[*i].is_ascii_digit() {
            *i += 1;
        }
        *i - start
    };
    let whole = digits(&mut i);
    let mut fraction = 0;
    if i < bytes.len() && bytes[i] == b'.' {
        i += 1;
        fraction = digits(&mut i);
    }
    if whole == 0 && fraction == 0 {
        return f64::NAN;
    }
    if i < bytes.len() && (bytes[i] == b'e' || bytes[i] == b'E') {
        i += 1;
        if i < bytes.len() && (bytes[i] == b'+' || bytes[i] == b'-') {
            i += 1;
        }
        if digits(&mut i) == 0 {
            return f64::NAN;
        }
    }
    if i != bytes.len() {
        return f64::NAN;
    }
    // Rust reads "1." and ".5" as ECMAScript does; a leading "+" too.
    s.parse::<f64>().unwrap_or(f64::NAN)
}

/// Whether a value is truthy in JavaScript (`None` is undefined).
pub(crate) fn js_truthy(v: Option<&Value>) -> bool {
    match v {
        None | Some(Value::Null) => false,
        Some(Value::Bool(b)) => *b,
        Some(Value::Number(n)) => *n != 0.0 && !n.is_nan(),
        Some(Value::String(s)) => !s.is_empty(),
        Some(_) => true,
    }
}

/// `===` of JavaScript for JSON values: an object equals only itself. The arrays of a JSON value are never compared by identity where the processor
/// compares them (a comparison of arrays goes on with `deep_compare_strict`), so an array equals no value here.
pub(crate) fn strict_equals(a: &Value, b: &Value) -> bool {
    match (a, b) {
        (Value::Null, Value::Null) => true,
        (Value::Bool(x), Value::Bool(y)) => x == y,
        (Value::Number(x), Value::Number(y)) => x == y,
        (Value::String(x), Value::String(y)) => x == y,
        (Value::Object(x), Value::Object(y)) => same_object(x, y),
        _ => false,
    }
}

/// `a < b` of JavaScript for a number `a` and a JSON value `b`.
pub(crate) fn js_less(a: f64, b: &Value) -> bool {
    a < js_number(b)
}

/// `a > b` of JavaScript for a number `a` and a JSON value `b`.
pub(crate) fn js_greater(a: f64, b: &Value) -> bool {
    a > js_number(b)
}
