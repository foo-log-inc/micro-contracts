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
    // 言語ごとに結果が異なる行は overrides.rust で置き換える。
    let cases: Vec<Value> = serde_json::from_str::<Vec<Value>>(include_str!("../fixtures/context/preset/http.json")).unwrap()
        .into_iter().map(|mut case| {
            if let Some(over) = case["overrides"]["rust"].as_object().cloned() {
                case.as_object_mut().unwrap().extend(over);
            }
            case
        }).collect();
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
        if let Some(expected) = case.get("params").filter(|v| !v.is_null()) {
            let params = trace.service.unwrap();
            check_fields(&params, expected);
            assert!(params["header"].get("X-Key").is_none() && params["header"].get("X-Ten").is_none(), "{case}");
        }
    }
}

impl App {
    fn service(&self, op: &str, params: Value) -> Response {
        let mut trace = self.0.lock().unwrap();
        trace.calls.push(op.into());
        trace.service = Some(params);
        http::response(StatusCode::NO_CONTENT, None)
    }
}

impl overlay::Handlers for App {
    async fn before_first(&self, key: &String) -> Result<(), Response> {
        self.record("first", &json!({"header":{"X-Key":key}}));
        if key == "deny" {
            return Err(http::response(StatusCode::UNAUTHORIZED, None));
        }
        Ok(())
    }

    async fn before_second(&self, ten: &i64) -> Result<(), Response> {
        self.record("second", &json!({"header":{"X-Ten":ten}}));
        if *ten == 9 {
            return Err(http::response(StatusCode::FORBIDDEN, None));
        }
        Ok(())
    }

    async fn before_injected(&self, ten: &i64, injected: &Option<i64>, sid: &Option<String>,
        values: &Option<Vec<i64>>, forwarded: &Option<Option<Vec<String>>>) -> Result<(), Response> {
        self.record("injected", &json!({"header":{"X-Ten":ten},"query":{"injected":injected,
            "values":values,"forwarded":forwarded},"cookie":{"sid":sid}}));
        Ok(())
    }

    async fn get_secure(&self, id: String) -> Response {
        self.service("getSecure", json!({"path":{"id":id}}))
    }

    async fn post_secure(&self, id: String, _: Option<Value>) -> Response {
        self.service("postSecure", json!({"path":{"id":id}}))
    }

    async fn open_op(&self, id: String, limit: Option<i64>) -> Response {
        self.service("openOp", json!({"path":{"id":id},"header":{"X-Limit":limit}}))
    }

    async fn get_extra(&self, id: String, injected: Option<i64>, sid: Option<String>,
        values: Option<Vec<i64>>, forwarded: Option<Option<Vec<String>>>) -> Response {
        self.service("getExtra", json!({"path":{"id":id},"query":{"injected":injected,
            "values":values,"forwarded":forwarded},"cookie":{"sid":sid}}))
    }

    async fn shared_values(&self, injected: Option<i64>, sid: Option<String>,
        values: Option<Vec<i64>>, forwarded: Option<Option<Vec<String>>>) -> Response {
        self.service("sharedValues", json!({"query":{"injected":injected,
            "values":values,"forwarded":forwarded},"cookie":{"sid":sid}}))
    }

    async fn q(&self, ids: Option<Vec<i64>>, lim: Option<i64>, opt: Option<Option<i64>>,
        composed: Option<Option<i64>>, maybe: Option<Option<i64>>, choice: Option<Option<i64>>,
        single: Option<Option<i64>>, mixed: Option<i64>, mode: Option<Value>, serial: Option<Value>,
        modes: Option<Vec<Value>>, choices: Option<Vec<i64>>, flag: Option<bool>,
        user_name: Option<i64>, s: Option<String>, x_num: Option<i64>, ratio: Option<f64>) -> Response {
        self.service("q", json!({"query":{"ids":ids,"lim":lim,"opt":opt,"composed":composed,
            "maybe":maybe,"choice":choice,"single":single,"mixed":mixed,"mode":mode,"serial":serial,
            "modes":modes,"choices":choices,"flag":flag,"user.name":user_name,"s":s,"ratio":ratio},"header":{"X-Num":x_num}}))
    }

    async fn extra(&self, ids: Option<Vec<i64>>, csv: Option<Option<Vec<String>>>,
        repeated: Option<Option<Vec<String>>>, numbers: Option<Option<Vec<i64>>>,
        integers: Option<Option<Vec<i64>>>, limit: i64, code: Option<String>,
        one: Option<i64>, refs: Option<Vec<i64>>) -> Response {
        self.service("extra", json!({"query":{"ids":ids,"csv":csv,"repeated":repeated,
            "numbers":numbers,"integers":integers,"limit":limit,"code":code,"one":one,"refs":refs}}))
    }
}

#[tokio::test]
async fn axum_uses_first_header_at_its_hook() {
    for (key, status) in [("ok", 204), ("deny", 401)] {
        let app = App::default();
        let req = Request::builder().uri("/secure/1").header("X-Key", key)
            .header("X-Ten", "2").header("X-Ten", "3").body(Body::empty()).unwrap();
        let res = routes::router(app.clone()).oneshot(req).await.unwrap();
        assert_eq!(res.status(), status);
        let trace = app.0.lock().unwrap();
        if status == 204 {
            assert_eq!(trace.calls, ["first", "second", "getSecure"]);
            assert_eq!(trace.overlays["second"]["header"]["X-Ten"], 2);
        } else {
            assert_eq!(trace.calls, ["first"]);
        }
    }
}

#[tokio::test]
async fn scalar_query_preserves_empty_and_rejects_duplicates() {
    let app = App::default();
    let router = routes::router(app.clone());
    for (url, status) in [("/q?s=", 204), ("/q?s=a&s=b", 400), ("/q?lim=1&lim=2", 400)] {
        let req = Request::get(url).body(Body::empty()).unwrap();
        let res = router.clone().oneshot(req).await.unwrap();
        assert_eq!(res.status(), status);
        let trace = std::mem::take(&mut *app.0.lock().unwrap());
        if status == 204 { assert_eq!(trace.service.unwrap()["query"]["s"], ""); }
        else { assert!(trace.calls.is_empty()); }
    }
}
