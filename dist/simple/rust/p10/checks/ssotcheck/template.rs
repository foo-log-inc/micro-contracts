// The template of the message of a violation (src/message-template.ts): `{name}` inserts a value, `{#name}...{/name}` is output when the value exists,
// `{^name}...{/name}` when it does not, `{{` and `}}` are `{` and `}`. A section is not nested.

use std::collections::HashMap;

use super::json::js_string;
use super::value::{Js, JsError, Value};

/// The names that the `message` of an x-ssot-violation declaration may use (`SCHEMA_MESSAGE_NAMES`).
pub const SCHEMA_MESSAGE_NAMES: &[&str] = &["key", "value", "path", "reason", "suggestion"];

enum Part {
    Text(String),
    Insert(String),
    Section {
        name: String,
        present: bool,
        parts: Vec<Part>,
    },
}

fn is_name_start(c: u8) -> bool {
    c.is_ascii_alphabetic() || c == b'_'
}

fn is_name_char(c: u8) -> bool {
    is_name_start(c) || c.is_ascii_digit()
}

fn push_text(list: &mut Vec<Part>, value: &str) {
    if let Some(Part::Text(text)) = list.last_mut() {
        text.push_str(value);
    } else {
        list.push(Part::Text(value.to_string()));
    }
}

/// The parts of `template`, or the reason it is not a template whose names are all in `names` (the positions are those of the UTF-16 code units).
fn parse(template: &str, names: &[&str]) -> Result<Vec<Part>, String> {
    let bytes = template.as_bytes();
    let mut root: Vec<Part> = Vec::new();
    // The open section: its name, whether it is `{#name}`, and its parts.
    let mut open: Option<(String, bool, Vec<Part>)> = None;
    let position = |i: usize| template[..i].encode_utf16().count();
    let at = |i: usize| bytes.get(i).copied().unwrap_or(0);
    let mut i = 0;
    while i < bytes.len() {
        let c = bytes[i];
        let target = match open.as_mut() {
            Some((_, _, parts)) => parts,
            None => &mut root,
        };
        if c == b'}' {
            if at(i + 1) != b'}' {
                return Err(format!(
                    "a '}}' at position {} closes nothing; write '}}}}' for the character",
                    position(i)
                ));
            }
            push_text(target, "}");
            i += 2;
        } else if c != b'{' {
            let size = template[i..].chars().next().map_or(1, char::len_utf8);
            push_text(target, &template[i..i + size]);
            i += size;
        } else if at(i + 1) == b'{' {
            push_text(target, "{");
            i += 2;
        } else {
            let mark = at(i + 1);
            let start = if mark == b'#' || mark == b'^' || mark == b'/' {
                i + 2
            } else {
                i + 1
            };
            let mut end = start;
            if is_name_start(at(end)) {
                end += 1;
                while is_name_char(at(end)) {
                    end += 1;
                }
            }
            if end == start || at(end) != b'}' {
                return Err(format!("the '{{' at position {} does not start '{{name}}', '{{#name}}', '{{^name}}' or '{{/name}}'; write '{{{{' for the character", position(i)));
            }
            let name = &template[start..end];
            i = end + 1;
            if !names.contains(&name) {
                return Err(format!(
                    "the name '{}' is unknown; the names are {}",
                    name,
                    names.join(", ")
                ));
            }
            match mark {
                b'/' => match open.take() {
                    Some((open_name, present, parts)) if open_name == name => {
                        root.push(Part::Section {
                            name: open_name,
                            present,
                            parts,
                        })
                    }
                    other => {
                        let closes = other.map_or_else(
                            || "no section".to_string(),
                            |(open_name, _, _)| format!("the section '{}'", open_name),
                        );
                        return Err(format!("'{{/{}}}' closes {}", name, closes));
                    }
                },
                b'#' | b'^' => {
                    if let Some((open_name, _, _)) = &open {
                        return Err(format!(
                            "the section '{}' is inside the section '{}'; a section is not nested",
                            name, open_name
                        ));
                    }
                    open = Some((name.to_string(), mark == b'#', Vec::new()));
                }
                _ => target.push(Part::Insert(name.to_string())),
            }
        }
    }
    if let Some((name, _, _)) = open {
        return Err(format!("the section '{}' is not closed", name));
    }
    Ok(root)
}

/// Why `template` is not a message template whose names are in `names`; `None` when it is one (`templateError`).
pub fn template_error(template: &str, names: &[&str]) -> Option<String> {
    parse(template, names).err()
}

/// `renderTemplate` of src/message-template.ts: a value that is absent (not in `values`) is empty where it is inserted, and a section of it is output by
/// `{^name}` only. A template that is not one throws.
pub fn render_template(
    template: &str,
    values: &HashMap<&str, String>,
    names: &[&str],
) -> Js<String> {
    let parts = parse(template, names)
        .map_err(|reason| JsError::new(format!("invalid message template: {}", reason)))?;
    fn output(parts: &[Part], values: &HashMap<&str, String>, out: &mut String) {
        for p in parts {
            match p {
                Part::Text(text) => out.push_str(text),
                Part::Insert(name) => {
                    if let Some(v) = values.get(name.as_str()) {
                        out.push_str(v);
                    }
                }
                Part::Section {
                    name,
                    present,
                    parts,
                } => {
                    if values.contains_key(name.as_str()) == *present {
                        output(parts, values, out);
                    }
                }
            }
        }
    }
    let mut out = String::new();
    output(&parts, values, &mut out);
    Ok(out)
}

/// `scalarText` of src/message-template.ts: the text of a string, number, boolean or null; `None` for any other value.
pub(crate) fn scalar_text(v: &Value) -> Option<String> {
    match v {
        Value::Null | Value::Bool(_) | Value::Number(_) | Value::String(_) => Some(js_string(v)),
        _ => None,
    }
}
