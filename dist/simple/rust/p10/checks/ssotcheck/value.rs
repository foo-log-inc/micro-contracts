// The JSON values as JavaScript holds them: the order of the members of an object, the identity of an object, and the exceptions of the TypeScript
// implementation.

use std::borrow::Cow;
use std::collections::HashMap;
use std::fmt;
use std::sync::Arc;

/// A JSON value. An object is shared (`Arc`): a clone of an object value is the same object, as a JavaScript reference is (the processor compares the
/// Schemas of its lookup by identity).
#[derive(Clone, Debug)]
pub enum Value {
    Null,
    Bool(bool),
    Number(f64),
    String(String),
    Array(Vec<Value>),
    Object(Arc<Object>),
}

impl Value {
    /// The object value of `o`.
    pub fn object(o: Object) -> Value {
        Value::Object(Arc::new(o))
    }

    /// The string value of `s`.
    pub fn string(s: impl Into<String>) -> Value {
        Value::String(s.into())
    }

    pub fn as_object(&self) -> Option<&Object> {
        match self {
            Value::Object(o) => Some(o),
            _ => None,
        }
    }

    pub fn as_array(&self) -> Option<&[Value]> {
        match self {
            Value::Array(items) => Some(items),
            _ => None,
        }
    }

    pub fn as_str(&self) -> Option<&str> {
        match self {
            Value::String(s) => Some(s),
            _ => None,
        }
    }

    pub fn as_f64(&self) -> Option<f64> {
        match self {
            Value::Number(n) => Some(*n),
            _ => None,
        }
    }

    pub fn as_bool(&self) -> Option<bool> {
        match self {
            Value::Bool(b) => Some(*b),
            _ => None,
        }
    }

    pub fn is_null(&self) -> bool {
        matches!(self, Value::Null)
    }

    /// The name of the type of the value as the processor names it (`null`, `boolean`, `number`, `string`, `array`, `object`).
    pub fn type_name(&self) -> &'static str {
        match self {
            Value::Null => "null",
            Value::Bool(_) => "boolean",
            Value::Number(_) => "number",
            Value::String(_) => "string",
            Value::Array(_) => "array",
            Value::Object(_) => "object",
        }
    }

    /// Whether the value is `true`.
    pub(crate) fn is_true(&self) -> bool {
        matches!(self, Value::Bool(true))
    }

    /// Whether the value is the string `s`.
    pub(crate) fn is_str(&self, s: &str) -> bool {
        matches!(self, Value::String(t) if t == s)
    }
}

impl From<bool> for Value {
    fn from(b: bool) -> Value {
        Value::Bool(b)
    }
}

impl From<f64> for Value {
    fn from(n: f64) -> Value {
        Value::Number(n)
    }
}

impl From<&str> for Value {
    fn from(s: &str) -> Value {
        Value::String(s.to_string())
    }
}

impl From<String> for Value {
    fn from(s: String) -> Value {
        Value::String(s)
    }
}

impl From<Vec<Value>> for Value {
    fn from(items: Vec<Value>) -> Value {
        Value::Array(items)
    }
}

impl From<Object> for Value {
    fn from(o: Object) -> Value {
        Value::object(o)
    }
}

/// A JSON object whose members are in the order in which JavaScript enumerates the properties of an ordinary object: the names that are array indexes
/// ("0" to "4294967294", without a leading zero) in ascending numeric order, then the other names in the order of their first insertion. Setting a member
/// that exists replaces its value and keeps its position, as a JavaScript assignment does.
#[derive(Clone, Debug, Default)]
pub struct Object {
    entries: Vec<(String, Value)>,
    positions: HashMap<String, usize>,
    // The number of members whose names are array indexes: they are the first entries.
    indexes: usize,
}

impl Object {
    /// An empty object.
    pub fn new() -> Object {
        Object::default()
    }

    /// The value of the member `name`.
    pub fn get(&self, name: &str) -> Option<&Value> {
        self.positions.get(name).map(|&i| &self.entries[i].1)
    }

    /// Whether the object has the member `name` (`Object.hasOwn`).
    pub fn has(&self, name: &str) -> bool {
        self.positions.contains_key(name)
    }

    /// Sets the member `name` to `value`.
    pub fn set(&mut self, name: impl Into<String>, value: Value) {
        let name = name.into();
        if let Some(&i) = self.positions.get(&name) {
            self.entries[i].1 = value;
            return;
        }
        match array_index(&name) {
            None => {
                self.positions.insert(name.clone(), self.entries.len());
                self.entries.push((name, value));
            }
            Some(n) => {
                let at = self.entries[..self.indexes]
                    .partition_point(|(key, _)| array_index(key).unwrap_or(0) < n);
                self.entries.insert(at, (name, value));
                self.indexes += 1;
                for (i, (key, _)) in self.entries.iter().enumerate().skip(at) {
                    self.positions.insert(key.clone(), i);
                }
            }
        }
    }

    /// The number of members.
    pub fn len(&self) -> usize {
        self.entries.len()
    }

    pub fn is_empty(&self) -> bool {
        self.entries.is_empty()
    }

    /// The names of the members in the order of `Object.keys`.
    pub fn keys(&self) -> impl Iterator<Item = &str> {
        self.entries.iter().map(|(key, _)| key.as_str())
    }

    /// The members in the order of `Object.entries`.
    pub fn iter(&self) -> impl Iterator<Item = (&str, &Value)> {
        self.entries
            .iter()
            .map(|(key, value)| (key.as_str(), value))
    }

    /// A new object of the members other than `name`, in the same order (`const { name, ...rest } = o`).
    pub fn without(&self, name: &str) -> Object {
        let mut out = Object::new();
        for (key, value) in self.iter() {
            if key != name {
                out.set(key, value.clone());
            }
        }
        out
    }
}

impl<K: Into<String>> FromIterator<(K, Value)> for Object {
    fn from_iter<I: IntoIterator<Item = (K, Value)>>(iter: I) -> Object {
        let mut o = Object::new();
        for (key, value) in iter {
            o.set(key, value);
        }
        o
    }
}

/// The value of `name` when it is an array index of JavaScript: the canonical decimal text of an integer from 0 to 2^32 - 2.
fn array_index(name: &str) -> Option<u64> {
    if name.is_empty()
        || name.len() > 10
        || (name.len() > 1 && name.starts_with('0'))
        || !name.bytes().all(|c| c.is_ascii_digit())
    {
        return None;
    }
    name.parse::<u64>().ok().filter(|&n| n <= 4_294_967_294)
}

/// Whether two values are the same object (`===` of two objects).
pub(crate) fn same_object(a: &Arc<Object>, b: &Arc<Object>) -> bool {
    Arc::ptr_eq(a, b)
}

/// The key of an object for the records of identity: its address, while the record holds the object.
pub(crate) fn object_key(o: &Arc<Object>) -> usize {
    Arc::as_ptr(o) as usize
}

/// An exception of the JavaScript implementation: the processor and the Leaves throw it, and the functions of this module return it as the error; its
/// message is the `message` of the exception.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct JsError {
    pub message: String,
}

impl JsError {
    pub fn new(message: impl Into<String>) -> JsError {
        JsError {
            message: message.into(),
        }
    }
}

impl fmt::Display for JsError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.message)
    }
}

impl std::error::Error for JsError {}

/// The result of an operation that can throw.
pub type Js<T> = Result<T, JsError>;

/// `v[key]` of JavaScript for a JSON value: the member of an object, the element of an array, the code unit of a string; `None` (undefined) when there is
/// none.
pub(crate) fn member<'a>(v: &'a Value, key: &str) -> Option<Cow<'a, Value>> {
    match v {
        Value::Object(o) => o.get(key).map(Cow::Borrowed),
        Value::Array(items) => index_of_token(key)
            .and_then(|i| items.get(i))
            .map(Cow::Borrowed),
        Value::String(s) => index_of_token(key)
            .and_then(|i| code_unit_at(s, i))
            .map(|c| Cow::Owned(Value::String(c))),
        _ => None,
    }
}

/// The index of a canonical index token (`/^(0|[1-9][0-9]*)$/`).
fn index_of_token(token: &str) -> Option<usize> {
    if super::pointer::is_index_token(token) {
        token.parse().ok()
    } else {
        None
    }
}

/// The string of the UTF-16 code unit `i` of `s` (`s[i]`); a half of a surrogate pair, which a string of this runtime cannot hold alone, is U+FFFD.
pub(crate) fn code_unit_at(s: &str, i: usize) -> Option<String> {
    let mut at = 0;
    for c in s.chars() {
        let n = c.len_utf16();
        if i < at + n {
            return Some(if n == 1 {
                c.to_string()
            } else {
                '\u{FFFD}'.to_string()
            });
        }
        at += n;
    }
    None
}

/// The `length` of a JavaScript string: its UTF-16 code units.
pub(crate) fn utf16_length(s: &str) -> usize {
    s.chars().map(char::len_utf16).sum()
}
