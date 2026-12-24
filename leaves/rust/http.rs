// axum と生成コードの境界。欠落と明示的な null の区別は変換まで保つ。
use axum::{
    extract::{FromRequest, Request},
    http::{header::COOKIE, StatusCode},
    response::{IntoResponse, Response},
    Json,
};
use serde_json::Value;
use std::borrow::Cow;

pub fn header_text<'a>(req: &'a Request, name: &str) -> Option<Cow<'a, str>> {
    let raw = req.headers().get(name)?;
    Some(String::from_utf8_lossy(raw.as_bytes()))
}

pub fn header(req: &Request, name: &str) -> Option<Value> {
    header_text(req, name).map(|v| Value::String(v.into_owned()))
}

pub fn cookies(req: &Request) -> impl Iterator<Item = (&str, &str)> {
    req.headers().get_all(COOKIE).iter()
        .filter_map(|v| v.to_str().ok())
        .flat_map(|v| v.split(';'))
        .filter_map(|pair| pair.trim().split_once('='))
}

pub fn cookie(req: &Request, name: &str) -> Option<Value> {
    cookies(req).find(|(key, _)| *key == name)
        .map(|(_, value)| Value::String(value.into()))
}

pub fn query(req: &Request, name: &str) -> Option<Value> {
    let mut values = form_urlencoded::parse(req.uri().query()?.as_bytes())
        .filter(|(key, _)| key == name)
        .map(|(_, value)| Value::String(value.into_owned()));
    let first = values.next()?;
    match values.next() {
        None => Some(first),
        Some(second) => Some(Value::Array([first, second].into_iter().chain(values).collect())),
    }
}

pub fn split_query_array(value: Value) -> Value {
    match value {
        Value::String(s) => Value::Array(s.split(',').map(Value::from).collect()),
        other => other,
    }
}

// overlay の完了まで Request を消費しない。
pub async fn json_body(req: Request) -> Result<Option<Value>, StatusCode> {
    let bytes = axum::body::Bytes::from_request(req, &()).await
        .map_err(|error| error.status())?;
    if bytes.is_empty() {
        return Ok(None);
    }
    serde_json::from_slice(&bytes).map(Some).map_err(|_| StatusCode::BAD_REQUEST)
}

pub fn json(status: StatusCode, content_type: &'static str, body: Vec<u8>) -> Response {
    let mut response = Response::new(axum::body::Body::from(body));
    *response.status_mut() = status;
    response.headers_mut().insert(axum::http::header::CONTENT_TYPE, axum::http::HeaderValue::from_static(content_type));
    response
}

pub fn status(code: StatusCode) -> Response {
    code.into_response()
}

pub fn response(status: StatusCode, body: Option<Value>) -> Response {
    match body {
        Some(value) => (status, Json(value)).into_response(),
        None => status.into_response(),
    }
}

pub fn method(name: &str) -> axum::routing::MethodFilter {
    use axum::routing::MethodFilter as M;
    match name {
        "get" => M::GET,
        "post" => M::POST,
        "put" => M::PUT,
        "patch" => M::PATCH,
        "delete" => M::DELETE,
        _ => unreachable!(),
    }
}
