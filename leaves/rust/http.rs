// axum と生成コードの境界。欠落と明示的な null の区別は変換まで保つ。
use axum::{
    extract::{FromRequest, Request},
    http::{header::COOKIE, StatusCode},
    response::{IntoResponse, Response},
    Json,
};
use serde_json::Value;

pub fn header(req: &Request, name: &str) -> Option<Value> {
    let raw = req.headers().get(name)?;
    Some(Value::String(String::from_utf8_lossy(raw.as_bytes()).into_owned()))
}

pub fn cookie(req: &Request, name: &str) -> Option<Value> {
    req.headers().get_all(COOKIE).iter()
        .filter_map(|v| v.to_str().ok())
        .flat_map(|v| v.split(';'))
        .filter_map(|pair| pair.trim().split_once('='))
        .find(|(key, _)| *key == name)
        .map(|(_, value)| Value::String(value.into()))
}

pub fn push_query(slot: &mut Option<Value>, value: String) {
    let value = Value::String(value);
    match slot {
        None => *slot = Some(value),
        Some(Value::Array(values)) => values.push(value),
        Some(first) => *first = Value::Array(vec![first.take(), value]),
    }
}

pub fn query(req: &Request, name: &str) -> Option<Value> {
    let mut slot = None;
    for (key, value) in form_urlencoded::parse(req.uri().query()?.as_bytes()) {
        if key == name {
            push_query(&mut slot, value.into_owned());
        }
    }
    slot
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

pub fn router<F, Fut>(routes: &[(&str, &str, usize)], dispatch: F) -> axum::Router
where
    F: Fn(usize, Value, Request) -> Fut + Clone + Send + Sync + 'static,
    Fut: std::future::Future<Output = Response> + Send,
{
    use axum::{extract::Path, routing::on};
    routes.iter().fold(axum::Router::new(), |app, &(verb, path, id)| {
        let call = dispatch.clone();
        app.route(path, on(method(verb), move |Path(params): Path<serde_json::Map<String, Value>>, req: Request| {
            call(id, Value::Object(params), req)
        }))
    })
}
