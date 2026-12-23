use std::borrow::Cow;
use super::json::json_text;
use super::value::{Object, Value};
use super::wire::{BehaviorError, WireList, WireRow, WireValue};

/// The wire value of bc of a JSON value of the runtime: a number is a float (an int position of a module takes an integral one, and rejects one beyond
/// ±(2^53-1) as TypeScript bindJson does), an object a row with its members in their order, an array a list.
pub fn wire_of_json(value: &Value) -> WireValue {
    match value {
        Value::Null => WireValue::Null,
        Value::Bool(b) => WireValue::Bool(*b),
        Value::Number(n) => WireValue::Float(*n),
        Value::String(s) => WireValue::Str(Cow::Owned(s.clone())),
        Value::Array(items) => WireValue::List(WireList {
            items: items.iter().map(wire_of_json).collect(),
        }),
        Value::Object(o) => WireValue::Row(WireRow {
            entries: o
                .iter()
                .map(|(k, v)| (Cow::Owned(k.to_string()), wire_of_json(v)))
                .collect(),
        }),
    }
}

/// The JSON value of the runtime of a wire value of bc: an int and a float are a number, a row an object with its members in their order, a list an array.
pub fn json_of_wire(value: &WireValue) -> Value {
    match value {
        WireValue::Null => Value::Null,
        WireValue::Bool(b) => Value::Bool(*b),
        WireValue::Int(n) => Value::Number(*n as f64),
        WireValue::Float(f) => Value::Number(*f),
        WireValue::Str(s) => Value::string(s.as_ref()),
        WireValue::List(l) => Value::Array(l.items.iter().map(json_of_wire).collect()),
        WireValue::Row(r) => {
            let mut o = Object::new();
            for (k, v) in &r.entries {
                o.set(k.as_ref(), json_of_wire(v));
            }
            Value::object(o)
        }
    }
}

/// One item of a Verdict: the position below the Instance (a JSON Pointer) and why the item violates the invariant.
#[derive(Clone, Debug)]
pub struct VerdictItem {
    pub path: String,
    pub reason: String,
}

/// The result of an invariant: Verdict (`{valid, reason}`) of the module, or VerdictWithItems (`{valid, reason, items}`).
#[derive(Clone, Debug)]
pub struct Verdict {
    pub valid: bool,
    pub reason: String,
    pub items: Vec<VerdictItem>,
}
/// Whether `text` is a JSON Pointer to a position below the root (isNonEmptyPointer of src/json.ts).
fn is_non_empty_pointer(text: &str) -> bool {
    let chars: Vec<char> = text.chars().collect();
    text.starts_with('/')
        && !chars
            .iter()
            .enumerate()
            .any(|(i, &c)| c == '~' && !matches!(chars.get(i + 1), Some('0') | Some('1')))
}

/// Why the items of a verdict are not usable, or `None` when they are (itemsProblem of src/behavior-set.ts).
fn items_problem(verdict: &Verdict) -> Option<String> {
    if verdict.valid && !verdict.items.is_empty() {
        return Some("returned a valid Verdict that has items".to_string());
    }
    verdict.items.iter().enumerate().find(|(_, item)| !is_non_empty_pointer(&item.path)).map(|(i, item)| {
        format!(
            "returned a Verdict whose item {} has the path {}, which is not a JSON Pointer to a position below the Instance",
            i,
            json_text(&Value::string(item.path.as_str()))
        )
    })
}

use super::compiled::CheckViolation;

pub fn report(found: &mut Vec<CheckViolation>, behavior: &str, severity: &str, code: Option<&str>, verdict: Result<Verdict, BehaviorError>) {
    let violation = |severity: &str, path: Option<String>, reason: String| CheckViolation {
        kind: "invariant".to_string(),
        keyword: None,
        code: code.map(str::to_string),
        severity: severity.to_string(),
        behavior: Some(behavior.to_string()),
        path,
        reason,
        dropped: false,
    };
    match verdict {
        Err(e) => found.push(violation(
            "error",
            None,
            format!("{} threw: {}", behavior, e.message),
        )),
        Ok(verdict) => {
            if let Some(problem) = items_problem(&verdict) {
                found.push(violation(
                    "error",
                    None,
                    format!("{} {}", behavior, problem),
                ));
            } else if !verdict.valid {
                if verdict.items.is_empty() {
                    found.push(violation(severity, None, verdict.reason));
                } else {
                    found.extend(verdict.items.into_iter().map(|item| {
                        violation(severity, Some(item.path), item.reason)
                    }));
                }
            }
        }
    }
}
