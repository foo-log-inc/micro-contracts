// 応答の書き出し（JsonWriter）と、省略と null の両方を許す欄の型（Nullable）。axum と静的サーバーで同じ物を使う。
// @implements FR-124
#![allow(dead_code)]

/// 省略と null の両方を許す欄の値。欠け・null・値を区別する。
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub enum Nullable<T> {
    #[default]
    Missing,
    Null,
    Value(T),
}

/// 有限でない数は JSON に書けない。経路はこの失敗を 500 にする。
#[derive(Debug)]
pub struct NonFinite;

impl std::fmt::Display for NonFinite {
    fn fmt(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result {
        f.write_str("non-finite number in a response")
    }
}

impl std::error::Error for NonFinite {}

/// 生成した書き出しの関数が応答の本文を直に書く先。
pub struct JsonWriter {
    b: Vec<u8>,
    bad: bool,
}

impl JsonWriter {
    pub fn new() -> Self {
        Self { b: Vec::with_capacity(256), bad: false }
    }

    pub fn finish(self) -> Result<Vec<u8>, NonFinite> {
        if self.bad {
            return Err(NonFinite);
        }
        Ok(self.b)
    }

    pub fn byte(&mut self, c: u8) {
        self.b.push(c);
    }

    pub fn raw(&mut self, text: &[u8]) {
        self.b.extend_from_slice(text);
    }

    pub fn bool(&mut self, v: bool) {
        self.raw(if v { b"true" } else { b"false" });
    }

    pub fn int(&mut self, v: i64) {
        let mut digits = [0u8; 20];
        let mut at = digits.len();
        let mut n = v.unsigned_abs();
        loop {
            at -= 1;
            digits[at] = b'0' + (n % 10) as u8;
            n /= 10;
            if n == 0 {
                break;
            }
        }
        if v < 0 {
            self.b.push(b'-');
        }
        self.b.extend_from_slice(&digits[at..]);
    }

    /// 最短の往復表記。指数の形にする範囲は他の言語と同じ（1e-6 未満と 1e21 以上）。
    pub fn number(&mut self, v: f64) {
        use std::io::Write;
        if !v.is_finite() {
            self.bad = true;
            return;
        }
        let abs = v.abs();
        // Vec への書き込みは失敗しない。
        let _ = if abs != 0.0 && !(1e-6..1e21).contains(&abs) {
            write!(self.b, "{v:e}")
        } else {
            write!(self.b, "{v}")
        };
    }

    /// `"`・`\`・U+0000〜U+001F だけを逃がす。
    pub fn string(&mut self, s: &str) {
        const HEX: &[u8; 16] = b"0123456789abcdef";
        self.b.push(b'"');
        let bytes = s.as_bytes();
        let mut start = 0;
        for (i, &c) in bytes.iter().enumerate() {
            if c >= 0x20 && c != b'"' && c != b'\\' {
                continue;
            }
            self.b.extend_from_slice(&bytes[start..i]);
            start = i + 1;
            match c {
                b'"' => self.raw(br#"\""#),
                b'\\' => self.raw(br"\\"),
                0x08 => self.raw(br"\b"),
                0x0c => self.raw(br"\f"),
                b'\n' => self.raw(br"\n"),
                b'\r' => self.raw(br"\r"),
                b'\t' => self.raw(br"\t"),
                _ => {
                    self.raw(br"\u00");
                    self.byte(HEX[usize::from(c >> 4)]);
                    self.byte(HEX[usize::from(c & 0xf)]);
                }
            }
        }
        self.b.extend_from_slice(&bytes[start..]);
        self.b.push(b'"');
    }
}

impl Default for JsonWriter {
    fn default() -> Self {
        Self::new()
    }
}
