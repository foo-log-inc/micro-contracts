// RUST_PRESET_DIR は生成した Rust モジュールの絶対パス。末尾固定文字ありは --features suffix。
mod routes { include!(concat!(env!("RUST_PRESET_DIR"), "/routes.rs")); }
pub mod overlay { include!(concat!(env!("RUST_PRESET_DIR"), "/overlay.rs")); }
pub mod http { include!(concat!(env!("RUST_PRESET_DIR"), "/http.rs")); }
mod input { include!(concat!(env!("RUST_PRESET_DIR"), "/input/mod.rs")); }
mod validators { include!(concat!(env!("RUST_PRESET_DIR"), "/validators.rs")); }
#[cfg(feature = "suffix")]
mod suffix { include!(concat!(env!("RUST_PRESET_DIR"), "/suffix.rs")); }

use axum::{body::Body, extract::Request, http::StatusCode, response::Response};
use serde_json::{json, Value};
use std::sync::{Arc, Mutex};
use tower::ServiceExt;

#[derive(Clone, Default)]
struct App(Arc<Mutex<Vec<String>>>);

#[tokio::test]
async fn generated_http() {
    let trace = App::default();
    let app = routes::router(trace.clone());
    let cases: Vec<Value> = serde_json::from_str(include_str!("../fixtures/context/http.json")).unwrap();
    for case in cases {
        if !cfg!(feature = "suffix") && case["operationId"] == "activate" { continue; }
        let mut req = Request::builder().method(case["method"].as_str().unwrap()).uri(case["url"].as_str().unwrap());
        if let Some(sid) = case["cookie"]["sid"].as_str() {
            req = req.header("Cookie", format!("sid={sid}"));
        }
        if let Some(tenant) = case["headers"]["x-tenant"].as_str() {
            req = req.header("x-tenant", tenant);
        }
        let body = case["body"].as_str().unwrap_or("");
        if !body.is_empty() { req = req.header("Content-Type", "application/json"); }
        let res = app.clone().oneshot(req.body(Body::from(body.to_owned())).unwrap()).await.unwrap();
        assert_eq!(json!(res.status().as_u16()), case["status"], "{case}");
        let calls = std::mem::take(&mut *trace.0.lock().unwrap());
        assert_eq!(json!(calls), case["calls"], "{case}");
    }
}

#[tokio::test]
async fn generated_status_and_authentication() {
    let trace = App::default();
    let app = routes::router(trace.clone());
    for (method, url, status, calls) in [
        ("POST", "/users/u1/posts", 405, json!([])),
        ("HEAD", "/users/u1/posts", 200, json!(["posts"])),
        ("GET", "/unknown", 404, json!([])),
        ("GET", "/users/me/posts", 401, json!(["session"])),
        ("GET", "/users/u1/posts", 200, json!(["posts"])),
        ("GET", "/admin/settings", 401, json!(["session"])),
        ("GET", "/acme/settings", 204, json!(["orgSettings"])),
    ] {
        let req = Request::builder().method(method).uri(url).header("Cookie", "sid=deny")
            .body(Body::empty()).unwrap();
        let res = app.clone().oneshot(req).await.unwrap();
        assert_eq!(res.status(), status, "{method} {url}");
        if status == 405 { assert_eq!(res.headers()["allow"], "GET,HEAD"); }
        if method == "HEAD" { assert!(axum::body::to_bytes(res.into_body(), 16).await.unwrap().is_empty()); }
        assert_eq!(json!(std::mem::take(&mut *trace.0.lock().unwrap())), calls);
    }
}

use overlay::*;

type HookResult = overlay::Result<std::result::Result<(), Response>>;

impl App {
    fn session(&self, sid: &str) -> HookResult {
        self.0.lock().unwrap().push("session".into());
        if sid == "deny" {
            return Ok(Err(http::response(StatusCode::UNAUTHORIZED, None)));
        }
        assert_eq!(sid, "ok");
        Ok(Ok(()))
    }
}

impl Handlers for App {
    async fn before_my_tab_session(&self, p: MyTabSessionHook) -> HookResult {
        self.session(&p.cookie_sid)
    }

    #[cfg(feature = "suffix")]
    async fn before_activate_session(&self, p: ActivateSessionHook) -> HookResult {
        self.session(&p.cookie_sid)
    }

    #[cfg(feature = "suffix")]
    async fn before_activate_tenant(&self, p: ActivateTenantHook) -> HookResult {
        self.0.lock().unwrap().push("tenant".into());
        assert_eq!(p.header_x_tenant, 2);
        Ok(Ok(()))
    }

    async fn before_admin_page_session(&self, p: AdminPageSessionHook) -> HookResult {
        self.session(&p.cookie_sid)
    }
}

#[cfg(feature = "suffix")]
impl Item for App {
    async fn activate(&self, input: ActivateInput) -> overlay::Result<ActivateResult> {
        self.0.lock().unwrap().push("activate".into());
        assert_eq!(input.path_id, "1");
        assert_eq!(input.cookie_sid, "ok");
        assert_eq!(input.body.title, "ok");
        Ok(ActivateResult::S204)
    }
}

impl User for App {
    async fn my_tab(&self, input: MyTabInput) -> overlay::Result<MyTabResult> {
        assert_eq!(input.cookie_sid, "ok");
        self.0.lock().unwrap().push("myTab".into());
        Ok(MyTabResult::S204)
    }

    async fn posts(&self, input: PostsInput) -> overlay::Result<PostsResponse> {
        self.0.lock().unwrap().push("posts".into());
        assert_eq!(input.path_id, "u1");
        assert_eq!(input.query_limit, 10);
        Ok(Vec::new())
    }

    async fn admin_page(&self, _: AdminPageInput) -> overlay::Result<AdminPageResult> {
        self.0.lock().unwrap().push("adminPage".into());
        Ok(AdminPageResult::S204)
    }

    async fn org_settings(&self, _: OrgSettingsInput) -> overlay::Result<()> {
        self.0.lock().unwrap().push("orgSettings".into());
        Ok(())
    }
}
