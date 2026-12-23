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
        if case["status"] == 400 {
            assert!(trace.service.is_none(), "{case}");
        }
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

use overlay::*;

impl overlay::Handlers for App {
    async fn before_first_0_0(&self, p: Hook0_0) -> Result<std::result::Result<(), Response>> {
        self.record("first", &json!({"header":{"X-Key":p.header_x_key}}));
        Ok(if p.header_x_key == "deny" { Err(http::response(StatusCode::UNAUTHORIZED, None)) } else { Ok(()) })
    }

    async fn before_second_0_1(&self, p: Hook0_1) -> Result<std::result::Result<(), Response>> {
        self.record("second", &json!({"header":{"X-Ten":p.header_x_ten}}));
        Ok(if p.header_x_ten == 9 { Err(http::response(StatusCode::FORBIDDEN, None)) } else { Ok(()) })
    }

    async fn before_first_1_0(&self, p: Hook1_0) -> Result<std::result::Result<(), Response>> {
        self.record("first", &json!({"header":{"X-Key":p.header_x_key}}));
        Ok(if p.header_x_key == "deny" { Err(http::response(StatusCode::UNAUTHORIZED, None)) } else { Ok(()) })
    }

    async fn before_second_1_1(&self, p: Hook1_1) -> Result<std::result::Result<(), Response>> {
        self.record("second", &json!({"header":{"X-Ten":p.header_x_ten}}));
        Ok(if p.header_x_ten == 9 { Err(http::response(StatusCode::FORBIDDEN, None)) } else { Ok(()) })
    }

    async fn before_injected_3_0(&self, p: Hook3_0) -> Result<std::result::Result<(), Response>> {
        self.record("injected", &json!({"header":{"X-Ten":p.header_x_ten},"query":{"injected":p.query_injected,
            "values":p.query_values,"forwarded":p.query_forwarded},"cookie":{"sid":p.cookie_sid}}));
        Ok(Ok(()))
    }

    async fn before_injected_6_0(&self, p: Hook6_0) -> Result<std::result::Result<(), Response>> {
        self.record("injected", &json!({"header":{"X-Ten":p.header_x_ten},"query":{"injected":p.query_injected,
            "values":p.query_values,"forwarded":p.query_forwarded},"cookie":{"sid":p.cookie_sid}}));
        Ok(Ok(()))
    }
}

impl ServiceA0 for App {
    async fn get_secure_0(&self, p: Input0) -> Result<Response> {
        Ok(self.service("getSecure", json!({"path":{"id":p.path_id}})))
    }

    async fn post_secure_1(&self, p: Input1) -> Result<Response> {
        Ok(self.service("postSecure", json!({"path":{"id":p.path_id}})))
    }

    async fn open_op_2(&self, p: Input2) -> Result<Response> {
        Ok(self.service("openOp", json!({"path":{"id":p.path_id},"header":{"X-Limit":p.header_x_limit}})))
    }

    async fn get_extra_3(&self, p: Input3) -> Result<Response> {
        Ok(self.service("getExtra", json!({"path":{"id":p.path_id},"query":{"injected":p.query_injected,
            "values":p.query_values,"forwarded":p.query_forwarded},"cookie":{"sid":p.cookie_sid}})))
    }

    async fn shared_values_6(&self, p: Input6) -> Result<Response> {
        Ok(self.service("sharedValues", json!({"query":{"injected":p.query_injected,
            "values":p.query_values,"forwarded":p.query_forwarded},"cookie":{"sid":p.cookie_sid}})))
    }

    async fn q_4(&self, p: Input4) -> Result<Response> {
        let modes = p.query_modes.map(|items| items.into_iter().map(|x| x.string_or_none()).collect::<Vec<_>>());
        Ok(self.service("q", json!({"query":{"ids":p.query_ids,"lim":p.query_lim,"opt":p.query_opt,
            "composed":p.query_composed,"maybe":p.query_maybe,"choice":p.query_choice,"single":p.query_single,
            "mixed":p.query_mixed,"mode":p.query_mode,"serial":p.query_serial,"modes":modes,"choices":p.query_choices,
            "flag":p.query_flag,"user.name":p.query_user_name,"s":p.query_s,"ratio":p.query_ratio},"header":{"X-Num":p.header_x_num}})))
    }

    async fn extra_5(&self, p: Input5) -> Result<Response> {
        Ok(self.service("extra", json!({"query":{"ids":p.query_ids,"csv":p.query_csv,"repeated":p.query_repeated,
            "numbers":p.query_numbers,"integers":p.query_integers,"limit":p.query_limit,"code":p.query_code,
            "one":p.query_one,"refs":p.query_refs}})))
    }
}

#[tokio::test]
async fn body_media_variants() {
    for (media, status) in [("application/json", 204), ("application/json; charset=utf-8", 204),
        ("Application/JSON", 204), ("", 400), ("text/plain", 400)] {
        let app = App::default();
        let req = Request::post("/secure/1").header("X-Key", "ok").header("X-Ten", "2")
            .header("Content-Type", media).body(Body::from(r#"{"title":"a"}"#)).unwrap();
        let res = routes::router(app.clone()).oneshot(req).await.unwrap();
        assert_eq!(res.status(), status, "{media}");
        assert_eq!(app.0.lock().unwrap().service.is_some(), status == 204);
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
