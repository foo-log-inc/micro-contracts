use super::{http, input, overlay::{self, Handlers}, validators};
use axum::{extract::Request, http::StatusCode, response::{IntoResponse, Response}, Router};
use serde_json::{json, Value};
use std::sync::Arc;

// 先行フックが params に注入した値は、引数なしのフックには渡さない。
#[allow(dead_code)]
static EMPTY: std::sync::LazyLock<Value> = std::sync::LazyLock::new(||
    json!({"path": {}, "query": {}, "header": {}, "cookie": {}}));

pub fn router(handlers: impl Handlers) -> Router {
    let handlers = Arc::new(handlers);
    use super::http::router as register;
    register(&[
        ("get", "/users/{id}", 0),
        ("get", "/ping", 1),
        ("get", "/json", 2),
        ("get", "/query", 3),
        ("post", "/body", 4),
        ("get", "/hooks", 5),
        ("get", "/z6", 6),
        ("get", "/z7", 7),
        ("get", "/z8", 8),
        ("get", "/z9", 9),
    ], move |id, path, req| {
        let handlers = handlers.clone();
        async move {
            dispatch(handlers.as_ref(), id, path, req).await.unwrap_or_else(|res| res)
        }
    })
}

async fn dispatch(handlers: &impl Handlers, id: usize, path: Value, req: Request)
    -> Result<Response, Response>
{
    match id {
        0 => operation_0(handlers, path, req).await,
        1 => operation_1(handlers, path, req).await,
        2 => operation_2(handlers, path, req).await,
        3 => operation_3(handlers, path, req).await,
        4 => operation_4(handlers, path, req).await,
        5 => operation_5(handlers, path, req).await,
        6 => operation_6(handlers, path, req).await,
        7 => operation_7(handlers, path, req).await,
        8 => operation_8(handlers, path, req).await,
        9 => operation_9(handlers, path, req).await,
        _ => unreachable!(),
    }
}

#[allow(unused_variables, unused_mut)]
async fn operation_0(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "users";
        if let Some(text) = path.get("id").and_then(Value::as_str) {
            params["path"]["id"] = input::coerce_number(text);
        }
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    validators::validate_request(op, &params, body.as_ref(), media.as_deref())
        .map_err(|_| StatusCode::BAD_REQUEST.into_response())?;
    Ok(handlers.service(op, "A", "users", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_1(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "ping";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "ping", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_2(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "json";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "json", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_3(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "query";
        let mut query_0 = http::QueryValues::default();
        let mut query_1 = http::QueryValues::default();
        if let Some(query) = req.uri().query() {
            for (key, value) in form_urlencoded::parse(query.as_bytes()) {
                match key.as_ref() {
                    "n" => query_0.push(value),
                    "sort" => query_1.push(value),
                    _ => (),
                }
            }
        }
        let value = query_0.convert(input::param_1);
        if let Some(value) = value {
            params["query"]["n"] = value;
        }
        let value = query_1.convert(input::param_2);
        if let Some(value) = value {
            params["query"]["sort"] = value;
        }
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    validators::validate_request(op, &params, body.as_ref(), media.as_deref())
        .map_err(|_| StatusCode::BAD_REQUEST.into_response())?;
    Ok(handlers.service(op, "A", "query", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_4(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "body";
    let content_type = req.headers().get("content-type").cloned();
    let body = http::json_body(req).await.map_err(|status| status.into_response())?;
    let media = input::body_media(body.is_some(), content_type.as_ref().and_then(|v| v.to_str().ok())).media;
    validators::validate_request(op, &params, body.as_ref(), media.as_deref())
        .map_err(|_| StatusCode::BAD_REQUEST.into_response())?;
    Ok(handlers.service(op, "A", "body", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_5(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "hooks";
    {
        overlay::apply_0(handlers, op, &EMPTY).await?;
    }
    {
        overlay::apply_1(handlers, op, &EMPTY).await?;
    }
    {
        overlay::apply_2(handlers, op, &EMPTY).await?;
    }
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "hooks", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_6(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z6";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z6", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_7(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z7";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z7", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_8(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z8";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z8", params, body).await)
}
#[allow(unused_variables, unused_mut)]
async fn operation_9(handlers: &impl Handlers, path: Value, req: Request)
    -> Result<Response, Response>
{
    let mut params = json!({"path": {}, "query": {}, "header": {}, "cookie": {}});
    let op = "z9";
    let (body, media): (Option<Value>, Option<String>) = (None, None);
    Ok(handlers.service(op, "A", "z9", params, body).await)
}
