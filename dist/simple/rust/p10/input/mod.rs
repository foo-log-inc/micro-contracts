mod r#gen;
mod ssotcheck;
mod text;

use serde_json::Value;
use ssotcheck::{WireList, WireRow, WireValue as W};

fn wire(value: Value) -> W {
    match value {
        Value::Null => W::Null,
        Value::Bool(b) => W::Bool(b),
        Value::Number(n) => n
            .as_i64()
            .map(W::Int)
            .unwrap_or_else(|| W::Float(n.as_f64().unwrap())),
        Value::String(s) => W::Str(s.into()),
        Value::Array(a) => W::List(WireList {
            items: a.into_iter().map(wire).collect(),
        }),
        Value::Object(o) => W::Row(WireRow {
            entries: o.into_iter().map(|(k, v)| (k.into(), wire(v))).collect(),
        }),
    }
}

fn json(value: W) -> Value {
    match value {
        W::Null => Value::Null,
        W::Bool(b) => b.into(),
        W::Int(n) => n.into(),
        W::Float(n) => n.into(),
        W::Str(s) => s.into_owned().into(),
        W::List(a) => Value::Array(a.items.into_iter().map(json).collect()),
        W::Row(o) => Value::Object(
            o.entries
                .into_iter()
                .map(|(k, v)| (k.into_owned(), json(v)))
                .collect(),
        ),
    }
}

pub fn coerce(
    kind: &str,
    item_kind: &str,
    present: bool,
    value: Value,
    has_default: bool,
    default_value: Value,
) -> Value {
    let input = r#gen::InputValue {
        kind: kind.into(),
        itemKind: item_kind.into(),
        present,
        value: wire(value),
        hasDefault: has_default,
        defaultValue: wire(default_value),
        ..Default::default()
    };
    let Ok(result) = r#gen::coerce(input) else {
        return Value::Null;
    };
    let mut values = result.items.into_iter().map(|x| {
        if x.decimal.is_empty() {
            json(x.value)
        } else {
            Value::from(x.decimal.parse::<f64>().unwrap())
        }
    });
    if result.array {
        Value::Array(values.collect())
    } else {
        values.next().unwrap()
    }
}

pub fn coerce_number(text: &str) -> Value {
    let Ok(parsed) = text::parseNumber(text.into()) else {
        return Value::Null;
    };
    if let Some(n) = parsed.integer {
        n.into()
    } else if !parsed.decimal.is_empty() {
        Value::from(parsed.decimal.parse::<f64>().unwrap())
    } else {
        text.into()
    }
}

pub fn coerce_boolean(text: &str) -> Value {
    match text::parseBoolean(text.into()) {
        Ok(Some(b)) => b.into(),
        Ok(None) => text.into(),
        Err(_) => Value::Null,
    }
}

#[derive(Debug, PartialEq, Eq)]
pub enum Decoder {
    None,
    Json,
    Text,
    Bytes,
}

pub struct BodyMedia {
    pub media: Option<String>,
    pub decoder: Decoder,
}

pub fn body_media(present: bool, content_type: Option<&str>) -> BodyMedia {
    let media = content_type.map(|value| {
        value.split(';').next().unwrap_or_default().trim().to_ascii_lowercase()
    });
    BodyMedia {
        media,
        decoder: if present { Decoder::Json } else { Decoder::None },
    }
}

pub fn param_0(raw: Option<&str>) -> Option<Value> {
    let Some(raw) = raw else { return None; };
    Some(coerce_number(raw))
}

pub fn param_1(raw: Option<&[&str]>) -> Option<Value> {
    let Some(raw) = raw else { return Some(serde_json::json!(5)); };
    if raw.is_empty() { return Some(serde_json::json!(5)); }
    if raw.len() > 1 {
        return Some(Value::Array(raw.iter().map(|&v| Value::from(v)).collect()));
    }
    let raw = raw[0];
    Some(coerce_number(raw))
}

pub fn param_2(raw: Option<&[&str]>) -> Option<Value> {
    let Some(raw) = raw else { return Some(serde_json::json!("asc")); };
    if raw.is_empty() { return Some(serde_json::json!("asc")); }
    if raw.len() > 1 {
        return Some(Value::Array(raw.iter().map(|&v| Value::from(v)).collect()));
    }
    let raw = raw[0];
    Some(Value::from(raw))
}
