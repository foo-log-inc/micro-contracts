// 生成した検査と汎用検査の値操作と診断。
use std::collections::HashSet;
use super::json::{strict_equals, number_text, parse_json, string_number};
use super::pointer::{value_at, pointer_tokens, pointer_of, escape_pointer};
use super::template::scalar_text;
use super::value::{Js, Value, Object};
/// `deepCompareStrict` of the processor.
pub(crate) fn deep_compare_strict(a: &Value, b: &Value) -> bool {
    match (a, b) {
        (Value::Array(x), Value::Array(y)) => {
            x.len() == y.len() && x.iter().zip(y).all(|(p, q)| deep_compare_strict(p, q))
        }
        (Value::Array(_), _) | (_, Value::Array(_)) => false,
        (Value::Object(x), Value::Object(y)) => {
            x.len() == y.len()
                && x.iter()
                    .all(|(k, v)| y.get(k).is_some_and(|w| deep_compare_strict(v, w)))
        }
        // typeof is "object" for both an object and null.
        (Value::Object(_), Value::Null) | (Value::Null, Value::Object(_)) => false,
        _ => strict_equals(a, b),
    }
}

/// The coefficient and the exponent of the decimal text of |value| (`decimalInteger` of the processor). The coefficient of a finite double has at most
/// 21 digits.
fn decimal_integer(value: f64) -> (u128, i64) {
    let text = number_text(value.abs());
    let (coefficient, exponent) = text.split_once('e').unwrap_or((&text, "0"));
    let exp = exponent.parse::<i64>().unwrap_or(0);
    let fraction = coefficient
        .find('.')
        .map_or(0, |point| coefficient.len() - point - 1) as i64;
    let digits: String = coefficient.chars().filter(|&c| c != '.').collect();
    (digits.parse::<u128>().unwrap_or(0), exp - fraction)
}

/// `isMultipleOf` of the processor, in the exact integer arithmetic of its BigInts.
pub(crate) fn is_multiple_of(instance: f64, divisor: &Value) -> bool {
    let Some(d) = divisor.as_f64() else {
        return false;
    };
    if !instance.is_finite() || !d.is_finite() || d <= 0.0 {
        return false;
    }
    let (ic, ie) = decimal_integer(instance);
    let (dc, de) = decimal_integer(d);
    let diff = ie - de;
    if diff >= 0 {
        // (ic × 10^diff) mod dc, step by step: every remainder is below dc (< 10^21), so a step stays within u128.
        let mut r = ic % dc;
        for _ in 0..diff {
            r = (r * 10) % dc;
        }
        return r == 0;
    }
    // ic mod (dc × 10^-diff): a divisor beyond u128 is beyond ic, which is then the remainder.
    let mut right = dc;
    for _ in 0..-diff {
        match right.checked_mul(10) {
            Some(next) => right = next,
            None => return ic == 0,
        }
    }
    ic % right == 0
}
/// A violation of a value against a Schema (`SchemaViolation` of src/schema-validate.ts).
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct SchemaViolation {
    /// The JSON Pointer of the position in the value (`""` is the value itself).
    pub pointer: String,
    /// The message of the declaration filled in, else the wording of the processor.
    pub reason: String,
    /// The keyword that failed (`false` for a member that a Schema false forbids).
    pub keyword: String,
    /// The code that the Schema declares.
    pub code: Option<String>,
    /// The severity that the Schema declares; `error` when it declares none.
    pub severity: String,
    /// The declaration has `drop: true`.
    pub drop: bool,
    /// `dropped_value` removed the value at `pointer`.
    pub dropped: bool,
}
fn edit_distance(a: &[char], b: &[char]) -> usize {
    let mut row: Vec<usize> = (0..=b.len()).collect();
    for i in 1..=a.len() {
        let mut next = vec![i];
        for j in 1..=b.len() {
            let d = if a[i - 1] == b[j - 1] {
                row[j - 1]
            } else {
                1 + row[j - 1].min(row[j]).min(next[j - 1])
            };
            next.push(d);
        }
        row = next;
    }
    row[b.len()]
}

/// The name of `names` nearest to `key` within max(1, min(2, floor(code points of `key` / 2))) edits, the first at the same distance (`nearestName`).
pub(crate) fn nearest_name(key: &str, names: &[&str]) -> Option<String> {
    let target: Vec<char> = key.chars().collect();
    let mut best: Option<(&str, usize)> = None;
    for &name in names {
        let distance = edit_distance(&target, &name.chars().collect::<Vec<_>>());
        if best.is_none_or(|(_, d)| distance < d) {
            best = Some((name, distance));
        }
    }
    best.filter(|&(_, d)| d <= 1.max(2.min(target.len() / 2)))
        .map(|(name, _)| name.to_string())
}

/// The position of a value as `positionOf` gives it: the position that a position of a value with positions removed has in the value as written.
pub type PositionOf<'a> = &'a dyn Fn(&[String]) -> Vec<String>;

/// The judge of a value that `dropped_value` calls: the violations of the value, at the positions that `position_of` gives (`schemaViolations` with a Schema).
pub type Judge<'a> = &'a dyn Fn(&Value, Option<PositionOf>) -> Js<Vec<SchemaViolation>>;

/// Whether a violation of the Schema fails the value: its severity is `error` (`failsSchema`).
pub fn fails_schema(violations: &[SchemaViolation]) -> bool {
    violations.iter().any(|v| v.severity == "error")
}

/// `value` without the positions of `removed` (JSON Pointers into `value`): an element leaves its array, a member its object (`withoutPositions`).
fn without_positions(value: &Value, removed: &HashSet<String>, pointer: &str) -> Value {
    match value {
        Value::Array(items) => Value::Array(
            items
                .iter()
                .enumerate()
                .filter_map(|(i, item)| {
                    let at = format!("{}/{}", pointer, i);
                    (!removed.contains(&at)).then(|| without_positions(item, removed, &at))
                })
                .collect(),
        ),
        Value::Object(o) => {
            let mut out = Object::new();
            for (key, member) in o.iter() {
                let at = format!("{}{}", pointer, pointer_of(&[key]));
                if !removed.contains(&at) {
                    out.set(key, without_positions(member, removed, &at));
                }
            }
            Value::object(out)
        }
        _ => value.clone(),
    }
}

/// The position in `value` of the position `tokens` of `without_positions(value, removed)`: an index of an array counts the elements that were kept
/// (`positionBefore`).
fn position_before(value: &Value, removed: &HashSet<String>, tokens: &[String]) -> Vec<String> {
    let mut result = Vec::with_capacity(tokens.len());
    let mut node = Some(value);
    let mut pointer = String::new();
    for token in tokens {
        let mut step = token.clone();
        if let Some(Value::Array(items)) = node {
            let want = string_number(token);
            let mut kept = -1.0;
            for i in 0..items.len() {
                if !removed.contains(&format!("{}/{}", pointer, i)) {
                    kept += 1.0;
                    if kept == want {
                        step = i.to_string();
                        break;
                    }
                }
            }
        }
        pointer.push_str(&pointer_of(&[&step]));
        node = node.and_then(|n| value_at(n, std::slice::from_ref(&step)));
        result.push(step);
    }
    result
}

/// The value of an Instance as the Behaviors take it, with its violations (`droppedValue`): the value at the position of each violation whose declaration
/// has `drop: true` is removed (not the value itself), and the value is judged again until no such violation is left. The violations are those removed
/// (`dropped`), in the order found, then those of the value given; all at their positions in `value`. The error of `judge` is the error.
pub fn dropped_value(judge: Judge, value: &Value) -> Js<(Value, Vec<SchemaViolation>)> {
    let mut removed: HashSet<String> = HashSet::new();
    let mut dropped: Vec<SchemaViolation> = Vec::new();
    let mut current = value.clone();
    loop {
        let found = if removed.is_empty() {
            judge(&current, None)?
        } else {
            let position_of = |tokens: &[String]| position_before(value, &removed, tokens);
            judge(&current, Some(&position_of))?
        };
        let drops: Vec<SchemaViolation> = found
            .iter()
            .filter(|v| v.drop && !v.pointer.is_empty())
            .cloned()
            .collect();
        if drops.is_empty() {
            if removed.is_empty() {
                return Ok((current, found));
            }
            dropped.extend(found);
            return Ok((current, dropped));
        }
        for mut v in drops {
            removed.insert(v.pointer.clone());
            v.dropped = true;
            dropped.push(v);
        }
        current = without_positions(value, &removed, "");
    }
}

/// A violation of one value (`CheckedViolation` of src/value-check.ts): of the Schema (`kind` "schema", `keyword` is the keyword that failed) or of an
/// invariant of the Contract (`kind` "invariant", `behavior`). `path` is the JSON Pointer into the value, `None` for an invariant violation of the value
/// itself.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct CheckViolation {
    pub kind: String,
    pub keyword: Option<String>,
    pub code: Option<String>,
    pub severity: String,
    pub behavior: Option<String>,
    pub path: Option<String>,
    pub reason: String,
    pub dropped: bool,
}

impl CheckViolation {
    /// The violation as the JSON object of the TypeScript implementation, with its members in the same order and without the members that have no value.
    pub fn to_json(&self) -> Value {
        let mut o = Object::new();
        o.set("kind", Value::string(self.kind.as_str()));
        if self.kind == "schema" {
            o.set(
                "keyword",
                Value::string(self.keyword.clone().unwrap_or_default()),
            );
            if let Some(code) = &self.code {
                o.set("code", Value::string(code.as_str()));
            }
            o.set("severity", Value::string(self.severity.as_str()));
        } else {
            o.set("severity", Value::string(self.severity.as_str()));
            if let Some(code) = &self.code {
                o.set("code", Value::string(code.as_str()));
            }
            o.set(
                "behavior",
                Value::string(self.behavior.clone().unwrap_or_default()),
            );
        }
        if let Some(path) = &self.path {
            o.set("path", Value::string(path.as_str()));
        }
        o.set("reason", Value::string(self.reason.as_str()));
        if self.dropped {
            o.set("dropped", Value::Bool(true));
        }
        Value::object(o)
    }
}

/// The check of one value: the value that the check judged (the value without the positions that a declaration drops) and the violations.
#[derive(Clone, Debug)]
pub struct CheckResult {
    pub value: Value,
    pub violations: Vec<CheckViolation>,
}

impl CheckResult {
    /// Whether no violation has the severity `error`.
    pub fn valid(&self) -> bool {
        !self.violations.iter().any(|v| v.severity == "error")
    }
}

pub type Marks = HashSet<String>;
type Message = fn(Option<&str>, Option<&str>, Option<&str>, Option<&str>, Option<&str>) -> String;
#[derive(Clone, Copy)]
pub struct Decl(pub Option<&'static str>, pub &'static str, pub bool, pub Option<Message>, pub &'static [&'static str]);
/// A violation that the generated code reported: its position relative to the base that reported it, the keyword, the reason, the declaration, and the
/// positions of the bases above it (the position of the holder and the name or index), kept without building a string, innermost first.
pub struct Hit(pub String, pub &'static str, pub Option<String>, pub Option<Decl>, pub Vec<(String, Option<String>)>);

/// Keeps the position of a base (the position of its holder and its name or index `key`) with the violations from `start`; `finish` writes it.
pub fn under(errors: &mut [Hit], start: usize, pointer: &str, key: Option<&str>) {
    if pointer.is_empty() && key.is_none() { return; }
    for hit in &mut errors[start..] { hit.4.push((pointer.to_owned(), key.map(str::to_owned))); }
}

pub fn esc(key: &str) -> String {
    format!("/{}", escape_pointer(key))
}

pub fn multiple(value: f64, divisor: f64) -> bool {
    is_multiple_of(value, &Value::Number(divisor))
}

pub fn format(name: &str, text: &str) -> bool {
    super::format::check_format(name, text).unwrap_or(true)
}

pub fn equal(value: &Value, text: &str) -> Js<bool> {
    Ok(deep_compare_strict(value, &parse_json(text)?))
}

pub fn duplicate(values: &[Value]) -> Option<[usize; 2]> {
    for (i, a) in values.iter().enumerate() {
        for (j,b) in values.iter().enumerate().skip(i+1) {
            if deep_compare_strict(a,b) { return Some([i,j]); }
        }
    }
    None
}

pub fn finish(errors: Vec<Hit>, root: &Value, pos: Option<PositionOf>) -> Js<Vec<SchemaViolation>> {
    let mut seen = HashSet::new();
    let mut result = Vec::new();
    for Hit(mut pointer, keyword, reason, declaration, bases) in errors {
        for (base, key) in bases {
            pointer = format!("{}{}{}", base, key.map_or(String::new(), |k| esc(&k)), pointer);
        }
        let Decl(code, severity, drop, message, names) = declaration.unwrap_or(Decl(None, "error", false, None, &[]));
        let here = if pos.is_some() || message.is_some() { pointer_tokens(&pointer, false)? } else { Vec::new() };
        let original = pos.map(|f| f(&here));
        let path = original.as_ref().map_or(pointer, |p| pointer_of(p));
        let mut reason = reason.unwrap_or_else(|| format!("The value at '{}' is not allowed (False boolean schema).", path));
        if !seen.insert(format!("{} {}", path, reason)) { continue; }
        if let Some(render) = message {
            let last = original.as_ref().unwrap_or(&here).last().map(String::as_str);
            let suggestion = nearest_name(last.unwrap_or(""), names);
            let text = value_at(root, &here).and_then(scalar_text);
            reason = render(last, text.as_deref(), Some(&path), Some(&reason), suggestion.as_deref());
        }
        result.push(SchemaViolation { pointer: path, reason, keyword: keyword.into(), code: code.map(str::to_owned), severity: severity.into(), drop, dropped: false });
    }
    Ok(result)
}

include!("json_problem.rs");

// Value の型で保証されない非有限数だけを調べる。位置の復元は違反時だけ行う。
fn json_problems(value: &Value, position: &dyn Fn(&mut Vec<String>), found: &mut Vec<CheckViolation>) {
    match value {
        Value::Number(n) if !n.is_finite() => {
            let mut tokens = Vec::new();
            position(&mut tokens);
            found.push(CheckViolation {
                kind: PROBLEM_KIND.into(), keyword: Some(PROBLEM_KEYWORD.into()), code: Some(PROBLEM_CODE.into()),
                severity: PROBLEM_SEVERITY.into(), behavior: None, path: Some(pointer_of(&tokens)),
                reason: PROBLEM_NUMBER.replace("%s", &format!("/{}", tokens.join("/"))), dropped: false,
            });
        }
        Value::Array(items) => {
            for (i, item) in items.iter().enumerate() {
                json_problems(item, &|tokens| { position(tokens); tokens.push(i.to_string()); }, found);
            }
        }
        Value::Object(obj) => {
            for (key, item) in obj.iter() {
                json_problems(item, &|tokens| { position(tokens); tokens.push(key.into()); }, found);
            }
        }
        _ => {}
    }
}

pub fn checked(judge: Judge, doc: &Value) -> Js<CheckResult> {
    let mut violations = Vec::new();
    json_problems(doc, &|_| {}, &mut violations);
    if !violations.is_empty() {
        return Ok(CheckResult { value: doc.clone(), violations });
    }
    let (value, found) = dropped_value(judge, doc)?;
    let violations = found.into_iter().map(|v| CheckViolation {
        kind: "schema".into(), keyword: Some(v.keyword), code: v.code, severity: v.severity,
        behavior: None, path: Some(v.pointer), reason: v.reason, dropped: v.dropped,
    }).collect();
    Ok(CheckResult {value, violations})
}
