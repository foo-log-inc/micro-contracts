//! regex_dialect.rs — BC の正規表現の方言（expression-ir.md §3.3。5 言語のエンジンで同じ判定になる正準形）の
//! Rust の検査器と一致判定の唯一の実装。
//!
//! guard と参照評価器（reTest）が使い、`bc generate --lang rust-typed-native --regex-dialect-out <file>` が
//! このファイルをそのまま利用者の生成物に出力する（実行時に与えられた pattern の検査と一致の判定）。そのため、
//! このファイルは std と `regex` crate だけに依存し、crate の他の module を参照しない。
//!
//! 検査の順と理由の文言は TS の検査器（ts/src/regex-dialect.ts の assertCanonicalRegex）と同じ。
//! conformance/regex-dialect/vectors.json の試験（rust/tests/regex_dialect.rs）が判定・理由・一致の結果を照合する。
//!
//! 正準形の文法:
//!
//! ```text
//! canonical := '^'? alt '$'?          ← '^' は先頭だけ・'$' は末尾だけ（エスケープされていない物）
//! alt       := seq ('|' seq)*
//! seq       := item*
//! item      := atom quant?
//! atom      := char | '\' meta | class | '(?:' alt ')'
//! meta      := \ ^ $ . | ? * + ( ) [ ] { } のどれか 1 文字
//! char      := meta 以外・U+0000 以外の任意の code point
//! class     := '[' '^'? citem+ ']'
//! citem     := cchar ('-' cchar)?     ← 範囲は lo ≤ hi（code point）
//! cchar     := \ ] [ ^ - | 以外・U+0000 以外の任意の code point | '\' に続く \ ] [ ^ - | のどれか 1 文字
//! 追加の制約: クラスの中にエスケープされていない `&&`・`~~` を置かない（regex crate が集合演算子と解釈する）
//! quant     := '*' | '+' | '?' | '{' N '}' | '{' N ',}' | '{' N ',' N '}'
//! N         := '0' | [1-9][0-9]*      ← 値は 1000 以下。{n,m} は n ≤ m
//! 追加の制約: 入れ子の反復の上限の積が 1000 以下（`{n}` `{n,}` は n・`{n,m}` は m・`*` `+` `?` と 0 は 1 として数える）
//! 追加の制約: グループの入れ子の深さが 200 以下
//! ```

use std::collections::HashMap;
use std::fmt;
use std::sync::{Mutex, OnceLock};

/// 反復回数の上限（`{n}` `{n,}` `{n,m}` の n・m と、入れ子の反復の上限の積）。
pub const REGEX_MAX_REPEAT: usize = 1000;

/// グループの入れ子の深さの上限（5 言語で同じ値）。
pub const REGEX_MAX_DEPTH: usize = 200;

/// pattern が正準形の文法に合わない誤り。`message` は TS の RegexDialectError と同じ文言。
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct RegexDialectError {
    pub message: String,
}

impl fmt::Display for RegexDialectError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.message)
    }
}

impl std::error::Error for RegexDialectError {}

/// [`compile_canonical_regex`]・[`match_canonical_regex`] の誤り: 正準形でない（理由付き）か、エンジンが拒否した。
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum CanonicalRegexError {
    Dialect(RegexDialectError),
    Engine(String),
}

impl fmt::Display for CanonicalRegexError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            CanonicalRegexError::Dialect(e) => f.write_str(&e.message),
            CanonicalRegexError::Engine(m) => f.write_str(m),
        }
    }
}

impl std::error::Error for CanonicalRegexError {}

/// `p` が正準形の文法に合うかを検査する。合わなければ理由付きの [`RegexDialectError`]、合えば末尾の `$`
/// （エスケープされていない物）の有無を返す。
pub fn check_canonical_regex(p: &str) -> Result<bool, RegexDialectError> {
    let mut r = ReChecker {
        src: p,
        cps: p.chars().collect(),
        i: 0,
        last_raw: None,
    };
    if r.peek() == Some('^') {
        r.i += 1;
    }
    r.alt(0)?;
    let mut anchored = false;
    if r.peek() == Some('$') {
        r.i += 1;
        anchored = true;
    }
    if r.i != r.cps.len() {
        return Err(r.bad("trailing input"));
    }
    Ok(anchored)
}

/// [`check_canonical_regex`] の Option 版（guard と参照評価器が使う）。文法違反は `None`、合えば末尾の `$` の有無。
pub fn canonical_regex_anchored(p: &str) -> Option<bool> {
    check_canonical_regex(p).ok()
}

fn canonical_regex_cache() -> &'static Mutex<HashMap<String, regex::Regex>> {
    static CACHE: OnceLock<Mutex<HashMap<String, regex::Regex>>> = OnceLock::new();
    CACHE.get_or_init(Default::default)
}

/// 正準形の `p` を検査して regex crate に渡す（pattern ごとに 1 回だけ。結果はキャッシュする）。
pub fn compile_canonical_regex(p: &str) -> Result<regex::Regex, CanonicalRegexError> {
    let mut cache = canonical_regex_cache()
        .lock()
        .unwrap_or_else(|e| e.into_inner());
    if let Some(re) = cache.get(p) {
        return Ok(re.clone());
    }
    check_canonical_regex(p).map_err(CanonicalRegexError::Dialect)?;
    let re = regex::Regex::new(p).map_err(|e| CanonicalRegexError::Engine(e.to_string()))?;
    cache.insert(p.to_string(), re.clone());
    Ok(re)
}

/// 実行の時に与えられた pattern（データの値）を正準形の文法で検査し、`s` が一致する部分を持つかを返す
/// （TS の matchCanonicalRegex と同じ判定）。正準形でなければ理由（TS と同じ文言）付きの誤り。
pub fn match_canonical_regex(pattern: &str, s: &str) -> Result<bool, CanonicalRegexError> {
    Ok(compile_canonical_regex(pattern)?.is_match(s))
}

struct ReChecker<'a> {
    src: &'a str,
    cps: Vec<char>,
    i: usize,
    /// クラスの中で直前に読んだエスケープされていない文字（`&&` `~~` の検出用）。
    last_raw: Option<char>,
}

type Step<T> = Result<T, RegexDialectError>;

fn is_meta(c: char) -> bool {
    "\\^$.|?*+()[]{}".contains(c)
}

fn is_class_meta(c: char) -> bool {
    "\\][^-|".contains(c)
}

impl ReChecker<'_> {
    fn peek(&self) -> Option<char> {
        self.cps.get(self.i).copied()
    }

    fn bad(&self, msg: &str) -> RegexDialectError {
        RegexDialectError {
            message: format!("{msg} at code point {} of {}", self.i, json_quote(self.src)),
        }
    }

    fn usable(&self, c: char) -> Step<()> {
        if c == '\0' {
            return Err(RegexDialectError {
                message: format!(
                    "at code point {}: U+0000 cannot appear in a pattern",
                    self.i
                ),
            });
        }
        Ok(())
    }

    fn number(&mut self) -> Step<usize> {
        let start = self.i;
        while matches!(self.peek(), Some('0'..='9')) {
            self.i += 1;
        }
        let digits: String = self.cps[start..self.i].iter().collect();
        if digits.is_empty() {
            return Err(self.bad("expected a repeat count"));
        }
        if digits.len() > 1 && digits.starts_with('0') {
            return Err(self.bad("a repeat count has no leading zero"));
        }
        match digits.parse::<usize>() {
            Ok(n) if digits.len() <= 4 && n <= REGEX_MAX_REPEAT => Ok(n),
            _ => Err(self.bad(&format!("a repeat count exceeds {REGEX_MAX_REPEAT}"))),
        }
    }

    /// 量指定子を読み、入れ子の積に掛ける係数を返す（量指定子が無ければ 1。0 も 1 として数える）。
    fn quant(&mut self) -> Step<usize> {
        match self.peek() {
            Some('*' | '+' | '?') => {
                self.i += 1;
                return Ok(1);
            }
            Some('{') => {}
            _ => return Ok(1),
        }
        self.i += 1;
        let lo = self.number()?;
        if self.peek() == Some('}') {
            self.i += 1;
            return Ok(lo.max(1));
        }
        if self.peek() != Some(',') {
            return Err(self.bad("malformed repeat count"));
        }
        self.i += 1;
        if self.peek() == Some('}') {
            self.i += 1;
            return Ok(lo.max(1));
        }
        let hi = self.number()?;
        if self.peek() != Some('}') {
            return Err(self.bad("malformed repeat count"));
        }
        self.i += 1;
        if lo > hi {
            return Err(self.bad("a repeat range must have n <= m"));
        }
        Ok(hi.max(1))
    }

    fn class_char(&mut self) -> Step<char> {
        let c = match self.peek() {
            None => return Err(self.bad("unterminated character class")),
            Some(c) => c,
        };
        if c == '\\' {
            self.i += 1;
            let e = match self.peek() {
                Some(e) if is_class_meta(e) => e,
                _ => {
                    return Err(
                        self.bad("only \\ ] [ ^ - | can be escaped inside a character class")
                    )
                }
            };
            self.i += 1;
            self.last_raw = None;
            return Ok(e);
        }
        if is_class_meta(c) {
            return Err(self.bad(&format!("'{c}' must be escaped inside a character class")));
        }
        if (c == '&' || c == '~') && self.last_raw == Some(c) {
            return Err(self.bad(&format!(
                "an unescaped '{c}{c}' inside a character class is a set operator in some engines"
            )));
        }
        self.usable(c)?;
        self.i += 1;
        self.last_raw = Some(c);
        Ok(c)
    }

    fn class(&mut self) -> Step<()> {
        self.i += 1; // '['
        self.last_raw = None;
        if self.peek() == Some('^') {
            self.i += 1;
        }
        let mut items = 0;
        while self.peek() != Some(']') {
            let lo = self.class_char()?;
            if self.peek() == Some('-') {
                self.i += 1;
                self.last_raw = None;
                let hi = self.class_char()?;
                if lo > hi {
                    return Err(self.bad("a character-class range must have lo <= hi"));
                }
            }
            items += 1;
        }
        if items == 0 {
            return Err(self.bad("an empty character class"));
        }
        self.i += 1; // ']'
        Ok(())
    }

    /// alt を読み、内部の入れ子の反復の上限の積の最大値（量指定子が無ければ 1）を返す。
    fn alt(&mut self, depth: usize) -> Step<usize> {
        if depth > REGEX_MAX_DEPTH {
            return Err(self.bad(&format!(
                "groups are nested more than {REGEX_MAX_DEPTH} deep"
            )));
        }
        let mut max_product = 1;
        loop {
            loop {
                let c = match self.peek() {
                    None | Some('|') => break,
                    Some(c) => c,
                };
                if c == ')' {
                    if depth == 0 {
                        return Err(self.bad("unbalanced ')'"));
                    }
                    break;
                }
                if c == '$' {
                    if depth != 0 || self.i != self.cps.len() - 1 {
                        return Err(self.bad("'$' may only be the last code point of the pattern"));
                    }
                    break;
                }
                if c == '^' {
                    return Err(self.bad("'^' may only be the first code point of the pattern"));
                }
                if matches!(c, '*' | '+' | '?' | '{' | '}' | ']' | '.') {
                    return Err(
                        self.bad(&format!("'{c}' must be escaped (or is not allowed here)"))
                    );
                }
                let mut inner = 1;
                match c {
                    '\\' => {
                        self.i += 1;
                        if !self.peek().is_some_and(is_meta) {
                            return Err(self.bad(
                                "only a meta character can be escaped outside a character class",
                            ));
                        }
                        self.i += 1;
                    }
                    '[' => self.class()?,
                    '(' => {
                        if self.cps.get(self.i + 1) != Some(&'?')
                            || self.cps.get(self.i + 2) != Some(&':')
                        {
                            return Err(self.bad("only the non-capturing group '(?:' is allowed"));
                        }
                        self.i += 3;
                        inner = self.alt(depth + 1)?;
                        if self.peek() != Some(')') {
                            return Err(self.bad("unterminated group"));
                        }
                        self.i += 1;
                    }
                    _ => {
                        self.usable(c)?;
                        self.i += 1;
                    }
                }
                let product = inner * self.quant()?;
                if product > REGEX_MAX_REPEAT {
                    return Err(self.bad(&format!(
                        "the product of nested repeat counts exceeds {REGEX_MAX_REPEAT}"
                    )));
                }
                max_product = max_product.max(product);
                if matches!(self.peek(), Some('*' | '+' | '?' | '{')) {
                    return Err(self.bad(
                        "a quantifier cannot follow a quantifier (lazy / stacked quantifiers are not allowed)",
                    ));
                }
            }
            if self.peek() == Some('|') {
                self.i += 1;
                continue;
            }
            return Ok(max_product);
        }
    }
}

/// 文字列を JavaScript の JSON.stringify と同じ形で引用符で囲む（理由の文言を TS と同じにするため）。
fn json_quote(s: &str) -> String {
    let mut out = String::with_capacity(s.len() + 2);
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
            c if (c as u32) < 0x20 => out.push_str(&format!("\\u{:04x}", c as u32)),
            c => out.push(c),
        }
    }
    out.push('"');
    out
}

// ── 正準化（ECMAScript の正規表現の本文 → 正準形）─────────────────────────────────────────

type ReRange = (u32, u32);

/// JS の `\s` と同じ集合。
const RE_SPACE_RANGES: &[ReRange] = &[
    (0x09, 0x0d),
    (0x20, 0x20),
    (0xa0, 0xa0),
    (0x1680, 0x1680),
    (0x2000, 0x200a),
    (0x2028, 0x2029),
    (0x202f, 0x202f),
    (0x205f, 0x205f),
    (0x3000, 0x3000),
    (0xfeff, 0xfeff),
];
const RE_DIGIT_RANGES: &[ReRange] = &[(0x30, 0x39)];
const RE_WORD_RANGES: &[ReRange] = &[(0x30, 0x39), (0x41, 0x5a), (0x5f, 0x5f), (0x61, 0x7a)];
/// JS の `.`（`s` フラグ無し）が一致しない文字。
const RE_LINE_TERMINATOR_RANGES: &[ReRange] = &[(0x0a, 0x0a), (0x0d, 0x0d), (0x2028, 0x2029)];

fn re_class_escape_ranges(e: char) -> Option<&'static [ReRange]> {
    match e {
        'd' | 'D' => Some(RE_DIGIT_RANGES),
        'w' | 'W' => Some(RE_WORD_RANGES),
        's' | 'S' => Some(RE_SPACE_RANGES),
        _ => None,
    }
}

fn re_simple_escape(e: char) -> Option<char> {
    match e {
        'n' => Some('\n'),
        't' => Some('\t'),
        'r' => Some('\r'),
        'f' => Some('\u{c}'),
        'v' => Some('\u{b}'),
        _ => None,
    }
}

fn re_emit_class_char(cp: u32, out: &mut String) {
    let c = char::from_u32(cp).unwrap_or('\u{fffd}');
    if is_class_meta(c) {
        out.push('\\');
    }
    out.push(c);
}

/// 文字クラスを正準形で書く（code point の昇順・重なる/隣接する範囲を併合。各 code point は 1 回だけ現れる）。
fn re_emit_class(ranges: &[ReRange], negate: bool) -> String {
    let mut sorted = ranges.to_vec();
    sorted.sort();
    let mut merged: Vec<ReRange> = Vec::new();
    for (lo, hi) in sorted {
        match merged.last_mut() {
            Some(last) if lo <= last.1 + 1 => last.1 = last.1.max(hi),
            _ => merged.push((lo, hi)),
        }
    }
    let mut out = String::from("[");
    if negate {
        out.push('^');
    }
    for (lo, hi) in merged {
        re_emit_class_char(lo, &mut out);
        if lo != hi {
            out.push('-');
            re_emit_class_char(hi, &mut out);
        }
    }
    out.push(']');
    out
}

enum ClassAtom {
    Char(u32),
    Ranges(&'static [ReRange]),
}

struct ReCanon<'a> {
    body: &'a str,
    cps: Vec<char>,
    i: usize,
}

impl ReCanon<'_> {
    fn peek(&self) -> Option<char> {
        self.cps.get(self.i).copied()
    }

    fn bad(&self, msg: &str) -> RegexDialectError {
        RegexDialectError {
            message: format!("{msg} (at code point {} of /{}/)", self.i, self.body),
        }
    }

    fn usable(c: char, at: usize) -> Step<()> {
        if c == '\0' {
            return Err(RegexDialectError {
                message: format!("at code point {at}: U+0000 cannot appear in a pattern"),
            });
        }
        Ok(())
    }

    fn count(&mut self) -> Step<usize> {
        let start = self.i;
        while matches!(self.peek(), Some('0'..='9')) {
            self.i += 1;
        }
        if self.i == start {
            return Err(self.bad("a '{' that is not a quantifier must be escaped"));
        }
        let mut n = 0usize;
        for d in &self.cps[start..self.i] {
            n = n * 10 + (*d as usize - '0' as usize);
            if n > REGEX_MAX_REPEAT {
                return Err(self.bad(&format!("a repeat count exceeds {REGEX_MAX_REPEAT}")));
            }
        }
        Ok(n)
    }

    fn quant(&mut self) -> Step<String> {
        let q = match self.peek() {
            Some(c @ ('*' | '+' | '?')) => {
                self.i += 1;
                c.to_string()
            }
            Some('{') => {
                self.i += 1;
                let lo = self.count()?;
                match self.peek() {
                    Some('}') => {
                        self.i += 1;
                        format!("{{{lo}}}")
                    }
                    Some(',') => {
                        self.i += 1;
                        if self.peek() == Some('}') {
                            self.i += 1;
                            format!("{{{lo},}}")
                        } else {
                            let hi = self.count()?;
                            if self.peek() != Some('}') {
                                return Err(self.bad("malformed quantifier"));
                            }
                            self.i += 1;
                            if lo > hi {
                                return Err(self.bad("a quantifier range must have n <= m"));
                            }
                            format!("{{{lo},{hi}}}")
                        }
                    }
                    _ => return Err(self.bad("malformed quantifier")),
                }
            }
            _ => return Ok(String::new()),
        };
        match self.peek() {
            Some('?') => Err(self.bad("lazy (shortest-match) quantifiers are not portable")),
            Some('*' | '+' | '{') => Err(self.bad("a quantifier cannot follow a quantifier")),
            _ => Ok(q),
        }
    }

    fn escape_outside_class(&mut self) -> Step<String> {
        let e = match self.peek() {
            None => return Err(self.bad("a pattern cannot end with a backslash")),
            Some(e) => e,
        };
        self.i += 1;
        if let Some(ranges) = re_class_escape_ranges(e) {
            return Ok(re_emit_class(ranges, matches!(e, 'D' | 'W' | 'S')));
        }
        if let Some(c) = re_simple_escape(e) {
            return Ok(c.to_string());
        }
        if is_meta(e) {
            return Ok(format!("\\{e}"));
        }
        Err(self.bad(&match e {
            '/' => return Ok("/".to_string()),
            'b' | 'B' => "word-boundary assertions (\\b \\B) are not portable".to_string(),
            'p' | 'P' => "Unicode property escapes (\\p{…}) are not portable".to_string(),
            '0'..='9' => "back-references and \\0 are not portable".to_string(),
            'k' => "named back-references are not portable".to_string(),
            _ => format!("the escape '\\{e}' is not portable (character codes such as \\x \\u \\c are not accepted — write the character itself)"),
        }))
    }

    fn class_atom(&mut self) -> Step<ClassAtom> {
        let c = match self.peek() {
            None => return Err(self.bad("unterminated character class")),
            Some(c) => c,
        };
        self.i += 1;
        if c != '\\' {
            Self::usable(c, self.i - 1)?;
            return Ok(ClassAtom::Char(c as u32));
        }
        let e = match self.peek() {
            None => return Err(self.bad("a pattern cannot end with a backslash")),
            Some(e) => e,
        };
        self.i += 1;
        match e {
            'd' | 'w' | 's' => {
                return Ok(ClassAtom::Ranges(re_class_escape_ranges(e).unwrap_or(&[])))
            }
            'D' | 'W' | 'S' => {
                return Err(self.bad(&format!(
                    "'\\{e}' inside a character class is not portable (use a negated class outside)"
                )))
            }
            _ => {}
        }
        if let Some(c) = re_simple_escape(e) {
            return Ok(ClassAtom::Char(c as u32));
        }
        if is_meta(e) || e == '/' || e == '-' {
            return Ok(ClassAtom::Char(e as u32));
        }
        Err(self.bad(&format!(
            "the escape '\\{e}' inside a character class is not portable"
        )))
    }

    fn class(&mut self) -> Step<String> {
        self.i += 1; // '['
        let mut negate = false;
        if self.peek() == Some('^') {
            negate = true;
            self.i += 1;
        }
        let mut ranges: Vec<ReRange> = Vec::new();
        while self.peek() != Some(']') {
            match self.class_atom()? {
                ClassAtom::Ranges(rs) => {
                    if self.peek() == Some('-') && self.cps.get(self.i + 1) != Some(&']') {
                        return Err(
                            self.bad("a class escape (\\d \\w \\s) cannot be a range endpoint")
                        );
                    }
                    ranges.extend_from_slice(rs);
                }
                ClassAtom::Char(first) => {
                    let next = self.cps.get(self.i + 1).copied();
                    if self.peek() == Some('-') && next != Some(']') && next.is_some() {
                        self.i += 1;
                        let second = match self.class_atom()? {
                            ClassAtom::Ranges(_) => {
                                return Err(self.bad(
                                    "a class escape (\\d \\w \\s) cannot be a range endpoint",
                                ))
                            }
                            ClassAtom::Char(cp) => cp,
                        };
                        if first > second {
                            return Err(self.bad("a character-class range must have lo <= hi"));
                        }
                        ranges.push((first, second));
                    } else {
                        ranges.push((first, first));
                    }
                }
            }
        }
        self.i += 1; // ']'
        if ranges.is_empty() {
            return Err(self.bad("an empty character class ([] / [^]) is not portable"));
        }
        Ok(re_emit_class(&ranges, negate))
    }

    fn alt(&mut self, depth: usize) -> Step<String> {
        if depth > REGEX_MAX_DEPTH {
            return Err(self.bad(&format!(
                "groups are nested more than {REGEX_MAX_DEPTH} deep"
            )));
        }
        let mut alts: Vec<String> = Vec::new();
        let mut seq = String::new();
        loop {
            let c = self.peek();
            if c.is_none() || c == Some('|') || (c == Some(')') && depth > 0) {
                alts.push(std::mem::take(&mut seq));
                if c == Some('|') {
                    self.i += 1;
                    continue;
                }
                return Ok(alts.join("|"));
            }
            let c = c.unwrap_or('\0');
            if c == ')' {
                return Err(self.bad("unbalanced ')'"));
            }
            if c == '$' {
                if depth != 0 || self.i != self.cps.len() - 1 {
                    return Err(self.bad("'$' may only be the last code point of the pattern"));
                }
                alts.push(seq);
                return Ok(alts.join("|"));
            }
            if c == '^' {
                return Err(self.bad("'^' may only be the first code point of the pattern"));
            }
            let atom = match c {
                '\\' => {
                    self.i += 1;
                    self.escape_outside_class()?
                }
                '[' => self.class()?,
                '(' => {
                    self.i += 1;
                    if self.peek() == Some('?') {
                        if self.cps.get(self.i + 1) != Some(&':') {
                            return Err(self.bad(
                                "lookahead / lookbehind / named groups are not portable — only '(?:' is accepted",
                            ));
                        }
                        self.i += 2;
                    }
                    let inner = self.alt(depth + 1)?;
                    if self.peek() != Some(')') {
                        return Err(self.bad("unterminated group"));
                    }
                    self.i += 1;
                    format!("(?:{inner})")
                }
                '.' => {
                    self.i += 1;
                    re_emit_class(RE_LINE_TERMINATOR_RANGES, true)
                }
                '*' | '+' | '?' => return Err(self.bad(&format!("nothing to repeat before '{c}'"))),
                '{' | '}' | ']' => return Err(self.bad(&format!("'{c}' must be escaped"))),
                _ => {
                    Self::usable(c, self.i)?;
                    self.i += 1;
                    c.to_string()
                }
            };
            seq.push_str(&atom);
            seq.push_str(&self.quant()?);
        }
    }
}

/// ECMAScript の正規表現リテラルの本文 `body` と `flags` を正準形の pattern へ書き換える（TS の canonicalizeRegexSource と
/// 同じ結果: 書き換えの規則・受理しない構文・誤りの文言）。データが持つ pattern（JSON Schema の `pattern` など）を正準形に
/// してから [`match_canonical_regex`] に渡すための関数。
pub fn canonicalize_regex_source(body: &str, flags: &str) -> Result<String, RegexDialectError> {
    if !flags.is_empty() && flags != "u" {
        return Err(RegexDialectError {
            message: format!("flags '{flags}' are not portable — only no flags or 'u' are accepted (i / m / s / g / y / d / v differ across engines)"),
        });
    }
    let mut c = ReCanon {
        body,
        cps: body.chars().collect(),
        i: 0,
    };
    let mut head = "";
    if c.peek() == Some('^') {
        head = "^";
        c.i += 1;
    }
    let inner = c.alt(0)?;
    let mut tail = "";
    if c.i + 1 == c.cps.len() && c.cps[c.i] == '$' {
        tail = "$";
        c.i += 1;
    }
    if c.i != c.cps.len() {
        return Err(c.bad("trailing input"));
    }
    let canonical = format!("{head}{inner}{tail}");
    // 自分の出力が文法に合うこと（積の上限などは検査器が決める）
    check_canonical_regex(&canonical)?;
    Ok(canonical)
}
