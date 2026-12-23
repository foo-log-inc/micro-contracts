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
    if present && matches!(kind, "integer" | "number") {
        if let Some(n) = value.as_str().and_then(fast_integer) {
            return n.into();
        }
    }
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

// 1〜15 桁の ASCII の数字（先頭の - は 1 つまで）は i64 にも安全な整数にも必ず入る。標準の変換 1 回で整数にする。
// それ以外は None を返して従来の変換に渡す。
fn fast_integer(text: &str) -> Option<i64> {
    let bytes = text.as_bytes();
    let digits = bytes.strip_prefix(b"-").unwrap_or(bytes);
    if digits.is_empty() || digits.len() > 15 || !digits.iter().all(u8::is_ascii_digit) {
        return None;
    }
    text.parse().ok()
}

pub fn coerce_number(text: &str) -> Value {
    if let Some(n) = fast_integer(text) {
        return n.into();
    }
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
