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

// axum 0.8 内蔵の matchit 0.8 は /items/{id}:activate を登録できない。
// 末尾にリテラルを持つ経路も同じ木で選び、操作と path 引数をまとめて渡す。
pub fn router<F, Fut>(
    routes: &[(&str, &str, usize)], dispatch: F,
) -> Result<axum::Router, matchit::InsertError>
where
    F: Fn(usize, Value, Request) -> Fut + Clone + Send + Sync + 'static,
    Fut: std::future::Future<Output = Response> + Send,
{
    let mut paths = matchit::Router::new();
    for &(method, path, priority) in routes {
        paths.insert(format!("/{}{path}", method.to_ascii_uppercase()), priority)?;
    }
    let paths = std::sync::Arc::new(paths);
    Ok(axum::Router::new().fallback(move |req: Request| {
        let dispatch = dispatch.clone();
        let paths = paths.clone();
        async move {
            let key = format!("/{}{}", req.method(), req.uri().path());
            let Ok(found) = paths.at(&key) else {
                return StatusCode::NOT_FOUND.into_response();
            };
            let mut params = serde_json::Map::new();
            for (name, value) in found.params.iter() {
                let Ok(decoded) = percent_encoding::percent_decode_str(value).decode_utf8() else {
                    return StatusCode::BAD_REQUEST.into_response();
                };
                params.insert(name.into(), Value::String(decoded.into_owned()));
            }
            dispatch(*found.value, Value::Object(params), req).await
        }
    }))
}
