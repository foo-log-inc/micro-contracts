#[path = "../../leaves/rust/http.rs"]
mod http;

use axum::{
    body::{to_bytes, Body},
    extract::Request,
    http::StatusCode,
};
use serde_json::json;
use tower::ServiceExt;

#[tokio::test]
async fn axum_request_response() {
    let app = http::router(&[("post", "/items/{id}:activate", 0)],
        |_, path, req| async move {
            assert_eq!(path["id"], "1");
            assert_eq!(http::cookie(&req, "sid"), Some(json!("a=b")));
            assert_eq!(http::header(&req, "x-tenant"), Some(json!("2")));
            assert_eq!(http::query(&req, "q"), Some(json!(["a b", "c+d"])));
            assert_eq!(http::query(&req, "empty"), Some(json!("")));
            assert_eq!(http::query(&req, "absent"), None);
            http::response(StatusCode::OK, http::json_body(req).await.unwrap())
        },
    ).unwrap();
    let req = Request::post("/items/1:activate?q=a+b&q=c%2Bd&empty=")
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
    let app = http::router(&[
        ("get", "/users/{id}/posts", 0),
        ("get", "/users/me/{tab}", 1),
        ("get", "/admin/{page}", 2),
        ("get", "/{org}/settings", 3),
    ], |index, path, _| async move {
        http::response(StatusCode::OK, Some(json!([index, path])))
    }).unwrap();
    for (url, expected) in [
        ("/users/me/posts", json!([1, {"tab": "posts"}])),
        ("/users/a%2Fb/posts", json!([0, {"id": "a/b"}])),
        ("/admin/settings", json!([2, {"page": "settings"}])),
        ("/acme/settings", json!([3, {"org": "acme"}])),
    ] {
        let res = app.clone().oneshot(Request::get(url).body(Body::empty()).unwrap()).await.unwrap();
        let bytes = to_bytes(res.into_body(), 128).await.unwrap();
        assert_eq!(serde_json::from_slice::<serde_json::Value>(&bytes).unwrap(), expected);
    }
}
