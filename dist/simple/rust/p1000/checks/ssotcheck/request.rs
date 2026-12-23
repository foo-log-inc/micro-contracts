//! 生成済みの検査が JSON 値を借用するためのインターフェイス。
use super::{parse_json, Js, Object, Value};

pub trait Members<V> {
    fn len(&self) -> usize;
    fn get(&self, name: &str) -> Option<&V>;
    fn keys(&self) -> impl Iterator<Item = &str>;
    fn has(&self, name: &str) -> bool {
        self.get(name).is_some()
    }
}

pub trait Json: Sized {
    type Map: Members<Self>;
    fn is_null(&self) -> bool;
    fn as_str(&self) -> Option<&str>;
    fn as_bool(&self) -> Option<bool>;
    fn as_f64(&self) -> Option<f64>;
    fn as_object(&self) -> Option<&Self::Map>;
    fn as_array(&self) -> Option<&[Self]>;
    fn type_name(&self) -> &'static str;
    fn diagnostic_value(&self) -> Value;
}

impl Members<Value> for Object {
    fn len(&self) -> usize {
        self.len()
    }
    fn get(&self, name: &str) -> Option<&Value> {
        self.get(name)
    }
    fn keys(&self) -> impl Iterator<Item = &str> {
        self.keys()
    }
}

impl Json for Value {
    type Map = Object;
    fn is_null(&self) -> bool {
        self.is_null()
    }
    fn as_str(&self) -> Option<&str> {
        self.as_str()
    }
    fn as_bool(&self) -> Option<bool> {
        self.as_bool()
    }
    fn as_f64(&self) -> Option<f64> {
        self.as_f64()
    }
    fn as_object(&self) -> Option<&Object> {
        self.as_object()
    }
    fn as_array(&self) -> Option<&[Self]> {
        self.as_array()
    }
    fn type_name(&self) -> &'static str {
        self.type_name()
    }
    fn diagnostic_value(&self) -> Value {
        self.clone()
    }
}

fn same<A: Json, B: Json>(a: &A, b: &B) -> bool {
    if let Some(x) = a.as_array() {
        return b
            .as_array()
            .is_some_and(|y| x.len() == y.len() && x.iter().zip(y).all(|(i, j)| same(i, j)));
    }
    if let Some(x) = a.as_object() {
        return b.as_object().is_some_and(|y| {
            x.len() == y.len()
                && x.keys()
                    .all(|k| y.get(k).is_some_and(|v| same(x.get(k).unwrap(), v)))
        });
    }
    if let Some(n) = a.as_f64() {
        return b.as_f64() == Some(n);
    }
    if let Some(s) = a.as_str() {
        return b.as_str() == Some(s);
    }
    if let Some(t) = a.as_bool() {
        return b.as_bool() == Some(t);
    }
    a.is_null() && b.is_null()
}

pub fn equal<V: Json>(value: &V, text: &str) -> Js<bool> {
    Ok(same(value, &parse_json(text)?))
}

pub fn duplicate<V: Json>(items: &[V]) -> Option<[usize; 2]> {
    for (i, a) in items.iter().enumerate() {
        for (j, b) in items.iter().enumerate().skip(i + 1) {
            if same(a, b) {
                return Some([i, j]);
            }
        }
    }
    None
}
