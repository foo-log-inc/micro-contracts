// tests/fixtures/context/preset の api.yaml と ov.yaml から生成したモジュールを使う。
mod routes { include!(concat!(env!("RUST_PRESET_DIR"), "/routes.rs")); }
pub mod overlay { include!(concat!(env!("RUST_PRESET_DIR"), "/overlay.rs")); }
pub mod http { include!(concat!(env!("RUST_PRESET_DIR"), "/http.rs")); }
mod input { include!(concat!(env!("RUST_PRESET_DIR"), "/input/mod.rs")); }
mod validators { include!(concat!(env!("RUST_PRESET_DIR"), "/validators.rs")); }

use axum::{body::Body, extract::Request, http::StatusCode, response::Response};
use serde_json::{json, Value};
use std::sync::{Arc, Mutex};
use tower::ServiceExt;

#[derive(Default)]
struct Trace {
    calls: Vec<String>,
    overlays: Value,
    service: Option<Value>,
}

#[derive(Clone, Default)]
struct App(Arc<Mutex<Trace>>);

impl App {
    fn record(&self, name: &str, params: &Value) {
        let mut trace = self.0.lock().unwrap();
        trace.calls.push(name.into());
        trace.overlays[name] = params.clone();
    }
}

impl overlay::Handlers for App {
    async fn overlay_first_0(&self, _: &str, params: &Value) -> Result<(), Response> {
        self.record("first", params);
        if params["header"]["X-Key"] == "deny" {
            return Err(http::response(StatusCode::UNAUTHORIZED, None));
        }
        Ok(())
    }

    async fn overlay_second_1(&self, _: &str, params: &Value) -> Result<(), Response> {
        self.record("second", params);
        if params["header"]["X-Ten"] == 9 {
            return Err(http::response(StatusCode::FORBIDDEN, None));
        }
        Ok(())
    }

    async fn overlay_injected_2(&self, _: &str, params: &Value) -> Result<(), Response> {
        self.record("injected", params);
        Ok(())
    }

    async fn service(&self, op: &str, _: &str, _: &str, params: Value, _: Option<Value>) -> Response {
        let mut trace = self.0.lock().unwrap();
        trace.calls.push(op.into());
        trace.service = Some(params);
        http::response(StatusCode::NO_CONTENT, None)
    }
}

fn check_fields(actual: &Value, expected: &Value) {
    if let Some(fields) = expected.as_object() {
        for (key, value) in fields {
            check_fields(actual.get(key).unwrap_or_else(|| panic!("{key} がない: {actual}")), value);
        }
    } else {
        assert_eq!(actual, expected);
    }
}

#[tokio::test]
async fn preset_http() {
    let app = App::default();
    let router = routes::router(app.clone());
    let cases: Vec<Value> = serde_json::from_str(include_str!("../fixtures/context/preset/http.json")).unwrap();
    for case in cases {
        let mut req = Request::builder().method(case["method"].as_str().unwrap()).uri(case["url"].as_str().unwrap());
        if let Some(headers) = case["headers"].as_object() {
            for (key, value) in headers {
                req = req.header(key, value.as_str().unwrap());
            }
        }
        let body = Body::from(case["body"].as_str().unwrap_or_default().to_owned());
        let res = router.clone().oneshot(req.body(body).unwrap()).await.unwrap();
        let trace = std::mem::take(&mut *app.0.lock().unwrap());
        if case["notCalled"] == true {
            assert!(trace.service.is_none(), "{case}");
            continue;
        }
        assert_eq!(json!(res.status().as_u16()), case["status"], "{case}");
        assert_eq!(json!(trace.calls), case["calls"], "{case}");
        if let Some(expected) = case.get("overlayParams") {
            check_fields(&trace.overlays, expected);
        }
        if let Some(expected) = case.get("params") {
            let params = trace.service.unwrap();
            check_fields(&params, expected);
            assert!(params["header"].get("X-Key").is_none() && params["header"].get("X-Ten").is_none(), "{case}");
        }
    }
}

#[test]
fn empty_parameter_schema_accepts_only_objects() {
    let validate = |params: &Value| validators::validate_request("sharedValues", params, None, None);
    assert!(validate(&json!({"path": {}, "query": {"values": [1]}, "header": {}, "cookie": {}})).is_ok());
    assert!(validate(&json!([])).is_err());
}
