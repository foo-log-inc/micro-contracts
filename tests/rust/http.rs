#[path = "../../leaves/rust/suffix.rs"]
mod suffix;
#[path = "../../leaves/rust/http.rs"]
mod http;

use axum::{
    body::{to_bytes, Body},
    extract::Request,
    http::StatusCode,
};
use serde_json::json;
use tower::ServiceExt;

#[test]
fn query_preserves_missing_empty_and_repeated_values() {
    let mut values = http::QueryValues::default();
    let _ = values.convert(|raw| {
        assert!(raw.is_none());
        None
    });
    values.push("".into());
    let _ = values.convert(|raw| {
        assert_eq!(raw.unwrap(), [""]);
        None
    });
    for (_, value) in form_urlencoded::parse(b"q=a+b&q=c%2Bd") {
        values.push(value);
    }
    let _ = values.convert(|raw| {
        assert_eq!(raw.unwrap(), ["", "a b", "c+d"]);
        None
    });
}

#[tokio::test]
async fn axum_request_response() {
    let app = test_router(true, &[("post", "/items/{id}:activate", 0)],
        |_, path, req| async move {
            assert_eq!(path["id"], "1");
            assert_eq!(http::cookie(&req, "sid"), Some(json!("a=b")));
            assert_eq!(http::header(&req, "x-tenant"), Some(json!("2")));
            assert_eq!(http::query(&req, "q"), Some(json!(["a b", "c+d"])));
            assert_eq!(http::query(&req, "empty"), Some(json!("")));
            assert_eq!(http::query(&req, "absent"), None);
            assert_eq!(http::query(&req, "ids").map(http::split_query_array), Some(json!(["1", "2"])));
            http::response(StatusCode::OK, http::json_body(req).await.unwrap())
        },
    );
    let req = Request::post("/items/1:activate?q=a+b&q=c%2Bd&empty=&ids=1,2")
        .header("Cookie", "other=1; sid=a=b")
        .header("X-Tenant", "2")
        .body(Body::from("null")).unwrap();
    let res = app.oneshot(req).await.unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    assert_eq!(to_bytes(res.into_body(), 4).await.unwrap(), "null");
}

#[tokio::test]
async fn empty_and_invalid_bodies() {
    assert_eq!(http::json_body(Request::new(Body::empty())).await, Ok(None));
    assert_eq!(http::json_body(Request::new(Body::from("{"))).await, Err(StatusCode::BAD_REQUEST));
    let res = http::response(StatusCode::NO_CONTENT, None);
    assert_eq!(res.status(), StatusCode::NO_CONTENT);
    assert!(to_bytes(res.into_body(), 0).await.unwrap().is_empty());
}

#[tokio::test]
async fn overlapping_paths() {
    let routes = [
        ("get", "/users/me/{tab}", 0),
        ("get", "/users/{id}/posts", 1),
        ("get", "/admin/{page}", 2),
        ("get", "/{org}/settings", 3),
        ("post", "/items/{id}:activate", 4),
    ];
    let dispatch = |index: usize, path, req: Request| async move {
        if matches!(index, 0 | 2) && http::cookie(&req, "sid") != Some(json!("ok")) {
            return http::response(StatusCode::UNAUTHORIZED, None);
        }
        http::response(StatusCode::OK, Some(json!([index, path])))
    };
    for app in [test_router(false, &routes[..4], dispatch), test_router(true, &routes, dispatch)] {
        for (url, expected, protected) in [
            ("/users/me/posts", json!([0, {"tab": "posts"}]), true),
            ("/users/a%2Fb/posts", json!([1, {"id": "a/b"}]), false),
            ("/admin/settings", json!([2, {"page": "settings"}]), true),
            ("/acme/settings", json!([3, {"org": "acme"}]), false),
        ] {
            for sid in ["ok", "deny"] {
                let req = Request::get(url).header("Cookie", format!("sid={sid}")).body(Body::empty()).unwrap();
                let res = app.clone().oneshot(req).await.unwrap();
                if protected && sid == "deny" {
                    assert_eq!(res.status(), 401);
                } else {
                    assert_eq!(res.status(), 200);
                    let bytes = to_bytes(res.into_body(), 128).await.unwrap();
                    assert_eq!(serde_json::from_slice::<serde_json::Value>(&bytes).unwrap(), expected);
                }
            }
        }
    }
}

#[tokio::test]
async fn unknown_path_and_wrong_method() {
    let paths = [("get", "/users/{id}/posts", 0), ("post", "/items/{id}:activate", 1)];
    let unexpected = |_, _, _| async { panic!("未登録の操作が実行された") };
    for app in [test_router(false, &paths[..1], unexpected), test_router(true, &paths, unexpected)] {
        for (url, status) in [("/unknown", 404), ("/users/u1/posts", 405)] {
            let req = Request::post(url).body(Body::empty()).unwrap();
            let res = app.clone().oneshot(req).await.unwrap();
            assert_eq!(res.status(), status);
            if status == 405 {
                assert_eq!(res.headers()["allow"], "GET,HEAD");
            }
        }
    }
}

// 経路選択だけを両方のルーターで確かめる。試験中の動的パスはすべて引数が一つ。
fn test_router<F, Fut>(suffix: bool, routes: &[(&str, &'static str, usize)], call: F) -> axum::Router
where
    F: Fn(usize, serde_json::Value, Request) -> Fut + Clone + Send + Sync + 'static,
    Fut: std::future::Future<Output = axum::response::Response> + Send,
{
    let mut app = axum::Router::new();
    let mut methods = Vec::new();
    for &(verb, path, index) in routes {
        let name = path.split_once('{').unwrap().1.split_once('}').unwrap().0;
        let handler = call.clone();
        if suffix {
            let route = axum::routing::on(http::method(verb), move |mut req: Request| {
                let path = req.extensions_mut().remove::<suffix::Params>().unwrap();
                handler(index, json!({(name): path.0[0]}), req)
            });
            methods.push((path, route));
        } else {
            app = app.route(path, axum::routing::on(http::method(verb),
                move |axum::extract::Path(value): axum::extract::Path<String>, req: Request| {
                    handler(index, json!({(name): value}), req)
                }));
        }
    }
    if suffix { suffix::router(methods) } else { app }
}
