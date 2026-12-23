#[path = "checks/mod.rs"]
#[allow(dead_code, unused_imports)]
pub mod checks;
use serde_json::Value;

use checks::ssotcheck::{self, request::{Json, Members}};

impl Members<Value> for serde_json::Map<String, Value> {
    fn len(&self) -> usize { self.len() }
    fn get(&self, key: &str) -> Option<&Value> { self.get(key) }
    fn keys(&self) -> impl Iterator<Item = &str> { self.keys().map(String::as_str) }
}

impl Json for Value {
    type Map = serde_json::Map<String, Value>;
    fn is_null(&self) -> bool { self.is_null() }
    fn as_str(&self) -> Option<&str> { self.as_str() }
    fn as_bool(&self) -> Option<bool> { self.as_bool() }
    fn as_f64(&self) -> Option<f64> { self.as_f64() }
    fn as_object(&self) -> Option<&Self::Map> { self.as_object() }
    fn as_array(&self) -> Option<&[Self]> { self.as_array().map(Vec::as_slice) }
    fn type_name(&self) -> &'static str {
        match self {
            Value::Null => "null",
            Value::Bool(_) => "boolean",
            Value::Number(_) => "number",
            Value::String(_) => "string",
            Value::Array(_) => "array",
            Value::Object(_) => "object",
        }
    }
    fn diagnostic_value(&self) -> ssotcheck::Value {
        match self {
            Value::Null => ssotcheck::Value::Null,
            Value::Bool(b) => ssotcheck::Value::Bool(*b),
            Value::Number(n) => ssotcheck::Value::Number(n.as_f64().unwrap()),
            Value::String(s) => ssotcheck::Value::string(s),
            Value::Array(items) => ssotcheck::Value::Array(items.iter().map(Json::diagnostic_value).collect()),
            Value::Object(map) => {
                let mut out = ssotcheck::Object::new();
                for (k, v) in map { out.set(k, v.diagnostic_value()); }
                ssotcheck::Value::object(out)
            }
        }
    }
}

fn check(key: &str, value: &Value) -> Result<(), String> {
    if checks::valid_request(key, value) { Ok(()) } else { Err(key.to_owned()) }
}

pub fn validate_overlay(_op: &str, key: &str, params: &Value) -> Result<(), String> {
    match key {
        "a" => check("check0@1.0.0", params),
        "b" => check("check0@1.0.0", params),
        "c" => check("check0@1.0.0", params),
        _ => Err(key.to_owned()),
    }
}

pub fn validate_request(op: &str, params: &Value, body: Option<&Value>, media: Option<&str>) -> Result<(), String> {
    match op {
        "ping" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "json" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "users" => {
            check("check1@1.0.0", params)?;
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "query" => {
            check("check2@1.0.0", params)?;
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "body" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (Some(value), Some("application/json")) => check("check3@1.0.0", value),
                _ => Err(op.to_owned()),
            }
        }
        "hooks" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z6" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z7" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z8" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z9" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        _ => Err(op.to_owned()),
    }
}
