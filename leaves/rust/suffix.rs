// /items/{id}:activate などを含む場合だけ、全パスを末尾の固定文字に対応する木に登録する。
// メソッド選択（HEAD・405・Allow を含む）は通常と同じ axum に任せる。
use axum::{extract::Request, http::StatusCode, response::{IntoResponse, Response}, routing::MethodRouter};
use tower::ServiceExt;

pub fn router(routes: Vec<(&'static str, MethodRouter)>) -> axum::Router {
    let mut methods = std::collections::HashMap::new();
    for (path, router) in routes {
        let entry = methods.entry(path).or_insert_with(MethodRouter::new);
        *entry = std::mem::take(entry).merge(router);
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
            let mut params = Vec::with_capacity(found.params.len());
            for (_, value) in found.params.iter() {
                let Ok(value) = percent_encoding::percent_decode_str(value).decode_utf8() else {
                    return StatusCode::BAD_REQUEST.into_response();
                };
                params.push(value.into_owned());
            }
            let router = found.value.clone();
            if !params.is_empty() { req.extensions_mut().insert(Params(params)); }
            router.oneshot(req).await.unwrap()
        }
    })
}

#[derive(Clone)]
pub struct Params(pub Vec<String>);
