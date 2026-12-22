// /items/{id}:activate などを含む場合だけ、全パスを末尾の固定文字に対応する木に登録する。
// メソッド選択（HEAD・405・Allow を含む）は通常と同じ axum に任せる。
use axum::{extract::Request, http::StatusCode, response::{IntoResponse, Response}, routing::MethodRouter};
use serde_json::Value;
use tower::ServiceExt;

pub fn router<F, Fut>(routes: &[(&str, &str, usize)], dispatch: F) -> axum::Router
where
    F: Fn(usize, Value, Request) -> Fut + Clone + Send + Sync + 'static,
    Fut: std::future::Future<Output = Response> + Send,
{
    let mut methods = std::collections::HashMap::new();
    for &(verb, path, id) in routes {
        let call = dispatch.clone();
        let handler = move |axum::Extension(Params(params)), req: Request| call(id, params, req);
        let entry = methods.entry(path).or_insert_with(MethodRouter::new);
        *entry = std::mem::take(entry).on(super::http::method(verb), handler);
    }
    let mut paths = matchit::Router::new();
    for (path, router) in methods {
        paths.insert(path, router).expect("経路を登録できない");
    }
    let paths = std::sync::Arc::new(paths);
    axum::Router::new().fallback(move |mut req: Request| {
        let paths = paths.clone();
        async move {
            let Ok(found) = paths.at(req.uri().path()) else {
                return StatusCode::NOT_FOUND.into_response();
            };
            let mut params = serde_json::Map::new();
            for (name, value) in found.params.iter() {
                let Ok(value) = percent_encoding::percent_decode_str(value).decode_utf8() else {
                    return StatusCode::BAD_REQUEST.into_response();
                };
                params.insert(name.into(), Value::String(value.into_owned()));
            }
            let router = found.value.clone();
            req.extensions_mut().insert(Params(Value::Object(params)));
            router.oneshot(req).await.unwrap()
        }
    })
}

#[derive(Clone)]
struct Params(Value);
