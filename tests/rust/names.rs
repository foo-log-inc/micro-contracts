// tests/fixtures/rust-names/api.yaml を Rust の preset（module user）で生成し、RUST_PRESET_DIR に指定する。
// 生成コードが取り込む名前と同じ component があっても build でき、配列の欄が往復することを確認する。
mod routes { include!(concat!(env!("RUST_PRESET_DIR"), "/routes.rs")); }
pub mod overlay { include!(concat!(env!("RUST_PRESET_DIR"), "/overlay.rs")); }
pub mod http { include!(concat!(env!("RUST_PRESET_DIR"), "/http.rs")); }
mod input { include!(concat!(env!("RUST_PRESET_DIR"), "/input/mod.rs")); }
mod validators { include!(concat!(env!("RUST_PRESET_DIR"), "/validators.rs")); }

use axum::{body::Body, extract::Request};
use overlay::*;
use tower::ServiceExt;

struct App;

impl A for App {
    async fn future(&self, p: FutureInput) -> Result<Future> {
        Ok(p.body)
    }
    async fn status_code(&self, p: StatusCodeInput) -> Result<StatusCode> {
        Ok(p.body)
    }
    async fn header_map(&self, p: HeaderMapInput) -> Result<HeaderMap> {
        Ok(p.body)
    }
    async fn router(&self, p: RouterInput) -> Result<Router> {
        Ok(p.body)
    }
    async fn arc(&self, p: ArcInput) -> Result<Arc> {
        Ok(p.body)
    }
}

impl Handlers for App {}

#[tokio::test]
async fn components_named_like_imports() {
    for path in ["/future", "/status-code", "/header-map", "/router", "/arc"] {
        let body = r#"{"a":"x","l":["p","q"]}"#;
        let request = Request::post(path).header("content-type", "application/json").body(Body::from(body)).unwrap();
        let response = routes::router(App).oneshot(request).await.unwrap();
        assert_eq!(response.status(), 200, "{path}");
        let bytes = axum::body::to_bytes(response.into_body(), usize::MAX).await.unwrap();
        assert_eq!(bytes, body.as_bytes(), "{path}");
    }
}
