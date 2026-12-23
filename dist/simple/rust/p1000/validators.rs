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
        "z10" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z11" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z12" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z13" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z14" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z15" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z16" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z17" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z18" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z19" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z20" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z21" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z22" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z23" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z24" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z25" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z26" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z27" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z28" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z29" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z30" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z31" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z32" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z33" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z34" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z35" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z36" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z37" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z38" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z39" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z40" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z41" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z42" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z43" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z44" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z45" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z46" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z47" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z48" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z49" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z50" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z51" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z52" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z53" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z54" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z55" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z56" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z57" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z58" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z59" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z60" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z61" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z62" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z63" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z64" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z65" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z66" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z67" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z68" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z69" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z70" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z71" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z72" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z73" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z74" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z75" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z76" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z77" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z78" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z79" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z80" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z81" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z82" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z83" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z84" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z85" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z86" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z87" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z88" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z89" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z90" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z91" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z92" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z93" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z94" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z95" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z96" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z97" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z98" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z99" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z100" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z101" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z102" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z103" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z104" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z105" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z106" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z107" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z108" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z109" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z110" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z111" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z112" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z113" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z114" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z115" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z116" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z117" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z118" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z119" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z120" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z121" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z122" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z123" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z124" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z125" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z126" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z127" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z128" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z129" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z130" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z131" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z132" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z133" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z134" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z135" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z136" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z137" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z138" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z139" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z140" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z141" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z142" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z143" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z144" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z145" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z146" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z147" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z148" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z149" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z150" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z151" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z152" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z153" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z154" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z155" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z156" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z157" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z158" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z159" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z160" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z161" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z162" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z163" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z164" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z165" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z166" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z167" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z168" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z169" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z170" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z171" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z172" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z173" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z174" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z175" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z176" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z177" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z178" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z179" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z180" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z181" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z182" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z183" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z184" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z185" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z186" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z187" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z188" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z189" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z190" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z191" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z192" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z193" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z194" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z195" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z196" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z197" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z198" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z199" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z200" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z201" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z202" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z203" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z204" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z205" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z206" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z207" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z208" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z209" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z210" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z211" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z212" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z213" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z214" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z215" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z216" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z217" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z218" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z219" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z220" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z221" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z222" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z223" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z224" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z225" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z226" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z227" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z228" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z229" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z230" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z231" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z232" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z233" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z234" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z235" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z236" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z237" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z238" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z239" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z240" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z241" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z242" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z243" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z244" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z245" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z246" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z247" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z248" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z249" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z250" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z251" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z252" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z253" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z254" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z255" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z256" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z257" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z258" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z259" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z260" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z261" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z262" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z263" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z264" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z265" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z266" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z267" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z268" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z269" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z270" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z271" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z272" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z273" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z274" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z275" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z276" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z277" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z278" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z279" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z280" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z281" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z282" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z283" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z284" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z285" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z286" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z287" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z288" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z289" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z290" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z291" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z292" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z293" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z294" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z295" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z296" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z297" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z298" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z299" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z300" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z301" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z302" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z303" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z304" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z305" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z306" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z307" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z308" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z309" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z310" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z311" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z312" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z313" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z314" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z315" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z316" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z317" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z318" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z319" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z320" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z321" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z322" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z323" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z324" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z325" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z326" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z327" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z328" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z329" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z330" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z331" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z332" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z333" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z334" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z335" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z336" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z337" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z338" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z339" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z340" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z341" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z342" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z343" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z344" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z345" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z346" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z347" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z348" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z349" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z350" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z351" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z352" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z353" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z354" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z355" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z356" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z357" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z358" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z359" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z360" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z361" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z362" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z363" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z364" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z365" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z366" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z367" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z368" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z369" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z370" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z371" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z372" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z373" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z374" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z375" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z376" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z377" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z378" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z379" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z380" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z381" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z382" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z383" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z384" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z385" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z386" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z387" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z388" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z389" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z390" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z391" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z392" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z393" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z394" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z395" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z396" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z397" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z398" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z399" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z400" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z401" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z402" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z403" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z404" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z405" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z406" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z407" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z408" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z409" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z410" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z411" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z412" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z413" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z414" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z415" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z416" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z417" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z418" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z419" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z420" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z421" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z422" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z423" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z424" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z425" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z426" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z427" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z428" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z429" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z430" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z431" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z432" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z433" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z434" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z435" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z436" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z437" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z438" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z439" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z440" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z441" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z442" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z443" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z444" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z445" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z446" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z447" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z448" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z449" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z450" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z451" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z452" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z453" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z454" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z455" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z456" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z457" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z458" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z459" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z460" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z461" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z462" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z463" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z464" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z465" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z466" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z467" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z468" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z469" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z470" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z471" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z472" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z473" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z474" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z475" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z476" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z477" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z478" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z479" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z480" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z481" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z482" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z483" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z484" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z485" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z486" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z487" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z488" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z489" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z490" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z491" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z492" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z493" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z494" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z495" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z496" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z497" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z498" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z499" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z500" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z501" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z502" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z503" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z504" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z505" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z506" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z507" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z508" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z509" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z510" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z511" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z512" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z513" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z514" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z515" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z516" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z517" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z518" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z519" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z520" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z521" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z522" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z523" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z524" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z525" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z526" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z527" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z528" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z529" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z530" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z531" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z532" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z533" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z534" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z535" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z536" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z537" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z538" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z539" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z540" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z541" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z542" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z543" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z544" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z545" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z546" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z547" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z548" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z549" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z550" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z551" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z552" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z553" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z554" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z555" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z556" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z557" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z558" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z559" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z560" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z561" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z562" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z563" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z564" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z565" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z566" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z567" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z568" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z569" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z570" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z571" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z572" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z573" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z574" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z575" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z576" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z577" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z578" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z579" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z580" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z581" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z582" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z583" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z584" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z585" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z586" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z587" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z588" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z589" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z590" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z591" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z592" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z593" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z594" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z595" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z596" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z597" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z598" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z599" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z600" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z601" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z602" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z603" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z604" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z605" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z606" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z607" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z608" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z609" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z610" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z611" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z612" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z613" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z614" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z615" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z616" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z617" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z618" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z619" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z620" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z621" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z622" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z623" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z624" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z625" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z626" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z627" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z628" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z629" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z630" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z631" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z632" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z633" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z634" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z635" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z636" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z637" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z638" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z639" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z640" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z641" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z642" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z643" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z644" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z645" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z646" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z647" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z648" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z649" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z650" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z651" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z652" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z653" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z654" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z655" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z656" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z657" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z658" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z659" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z660" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z661" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z662" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z663" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z664" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z665" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z666" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z667" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z668" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z669" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z670" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z671" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z672" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z673" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z674" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z675" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z676" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z677" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z678" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z679" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z680" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z681" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z682" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z683" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z684" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z685" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z686" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z687" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z688" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z689" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z690" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z691" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z692" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z693" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z694" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z695" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z696" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z697" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z698" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z699" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z700" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z701" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z702" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z703" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z704" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z705" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z706" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z707" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z708" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z709" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z710" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z711" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z712" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z713" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z714" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z715" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z716" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z717" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z718" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z719" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z720" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z721" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z722" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z723" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z724" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z725" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z726" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z727" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z728" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z729" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z730" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z731" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z732" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z733" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z734" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z735" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z736" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z737" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z738" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z739" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z740" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z741" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z742" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z743" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z744" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z745" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z746" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z747" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z748" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z749" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z750" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z751" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z752" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z753" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z754" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z755" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z756" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z757" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z758" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z759" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z760" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z761" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z762" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z763" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z764" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z765" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z766" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z767" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z768" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z769" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z770" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z771" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z772" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z773" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z774" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z775" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z776" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z777" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z778" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z779" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z780" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z781" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z782" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z783" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z784" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z785" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z786" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z787" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z788" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z789" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z790" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z791" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z792" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z793" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z794" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z795" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z796" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z797" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z798" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z799" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z800" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z801" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z802" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z803" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z804" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z805" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z806" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z807" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z808" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z809" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z810" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z811" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z812" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z813" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z814" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z815" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z816" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z817" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z818" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z819" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z820" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z821" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z822" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z823" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z824" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z825" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z826" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z827" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z828" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z829" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z830" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z831" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z832" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z833" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z834" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z835" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z836" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z837" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z838" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z839" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z840" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z841" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z842" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z843" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z844" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z845" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z846" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z847" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z848" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z849" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z850" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z851" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z852" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z853" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z854" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z855" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z856" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z857" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z858" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z859" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z860" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z861" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z862" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z863" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z864" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z865" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z866" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z867" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z868" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z869" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z870" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z871" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z872" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z873" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z874" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z875" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z876" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z877" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z878" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z879" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z880" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z881" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z882" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z883" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z884" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z885" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z886" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z887" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z888" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z889" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z890" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z891" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z892" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z893" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z894" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z895" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z896" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z897" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z898" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z899" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z900" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z901" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z902" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z903" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z904" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z905" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z906" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z907" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z908" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z909" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z910" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z911" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z912" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z913" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z914" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z915" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z916" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z917" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z918" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z919" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z920" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z921" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z922" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z923" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z924" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z925" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z926" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z927" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z928" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z929" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z930" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z931" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z932" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z933" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z934" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z935" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z936" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z937" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z938" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z939" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z940" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z941" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z942" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z943" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z944" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z945" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z946" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z947" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z948" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z949" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z950" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z951" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z952" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z953" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z954" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z955" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z956" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z957" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z958" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z959" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z960" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z961" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z962" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z963" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z964" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z965" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z966" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z967" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z968" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z969" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z970" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z971" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z972" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z973" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z974" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z975" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z976" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z977" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z978" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z979" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z980" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z981" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z982" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z983" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z984" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z985" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z986" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z987" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z988" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z989" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z990" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z991" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z992" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z993" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z994" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z995" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z996" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z997" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z998" => {
            if !params.is_object() {
                check("check0@1.0.0", params)?;
            }
            match (body, media) {
                (None, _) => Ok(()),
                _ => Err(op.to_owned()),
            }
        }
        "z999" => {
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
