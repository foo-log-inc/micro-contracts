// tests/fixtures/context/preset の api.yaml と ov.yaml から生成したモジュールを使う。
mod routes { include!(concat!(env!("RUST_PRESET_DIR"), "/routes.rs")); }
pub mod overlay { include!(concat!(env!("RUST_PRESET_DIR"), "/overlay.rs")); }
pub mod http { include!(concat!(env!("RUST_PRESET_DIR"), "/http.rs")); }
mod input { include!(concat!(env!("RUST_PRESET_DIR"), "/input/mod.rs")); }
mod validators { include!(concat!(env!("RUST_PRESET_DIR"), "/validators.rs")); }

use axum::{body::Body, extract::Request, http::{HeaderValue, StatusCode}, response::Response};
use serde_json::{json, Value};
use std::sync::{Arc, Mutex};
use tower::ServiceExt;

#[derive(Default)]
struct Trace {
    calls: Vec<String>,
    overlays: Value,
    service: Option<Value>,
    body: Value,
    fail: String,
}

#[derive(Clone, Default)]
struct App(Arc<Mutex<Trace>>);

impl App {
    fn record(&self, name: &str, params: &Value) {
        let mut trace = self.0.lock().unwrap();
        trace.calls.push(name.into());
        trace.overlays[name] = params.clone();
        let fail = trace.fail == name;
        drop(trace);
        assert!(!fail, "{name}");
    }
}

fn wire_json(v: input::ssotcheck::WireValue) -> Value {
    use input::ssotcheck::WireValue as W;
    match v {
        W::Str(x) => json!(x),
        W::Bool(x) => json!(x),
        W::Int(x) => json!(x),
        W::Float(x) => json!(x),
        W::Null => Value::Null,
        W::List(x) => Value::Array(x.items.into_iter().map(wire_json).collect()),
        W::Row(x) => Value::Object(x.entries.into_iter().map(|(k, v)| (k.into_owned(), wire_json(v))).collect()),
    }
}

fn received_body(body: overlay::Post) -> Value {
    let mut value = json!({"title":body.title});
    for (k, v) in [("n",body.n), ("narrow",body.narrow), ("nested",body.nested), ("open",body.open), ("plain",body.plain),
        ("wholeEnum",body.wholeEnum), ("wholeConst",body.wholeConst), ("wholeStep",body.wholeStep),
        ("wholeNot",body.wholeNot), ("wholeAny",body.wholeAny)] {
        if let Some(n) = v { value[k] = json!(n); }
    }
    for (k, v) in [("realEnum",body.realEnum), ("realConst",body.realConst), ("realStep",body.realStep),
        ("realNot",body.realNot), ("realAny",body.realAny)] {
        if let Some(n) = v { value[k] = json!(n); }
    }
    for (k, v) in [("wordEnum",body.wordEnum), ("wordConst",body.wordConst)] {
        if let Some(s) = v { value[k] = json!(s); }
    }
    for (k, v) in [("alternative",body.alternative), ("choices",body.choices), ("conditional",body.conditional),
        ("either",body.either), ("exact",body.exact), ("excluded",body.excluded), ("negated",body.negated),
        ("nullable",body.nullable), ("owner",body.owner), ("parent",body.parent), ("pet",body.pet)] {
        if let Some(x) = v { value[k] = wire_json(x); }
    }
    for (k, v) in [("withNull",body.withNull), ("withoutNull",body.withoutNull)] {
        match v {
            input::json::Nullable::Missing => {}
            input::json::Nullable::Null => value[k] = Value::Null,
            input::json::Nullable::Value(n) => value[k] = json!(n),
        }
    }
    if let Some(items) = body.unique { value["unique"] = Value::Array(items.into_iter().map(wire_json).collect()); }
    if let Some(closed) = body.closed {
        value["closed"] = json!({});
        if let Some(n) = closed.inner { value["closed"]["inner"] = json!(n); }
    }
    for (k, v) in body.rest { value[k] = v.map(wire_json).unwrap_or(Value::Null); }
    value
}

fn check_fields(actual: &Value, expected: &Value) {
    if let Some(fields) = expected.as_object() {
        for (key, value) in fields {
            check_fields(actual.get(key).unwrap_or_else(|| panic!("{key} がない: {actual}")), value);
        }
    } else if expected.is_f64() {
        // arbitrary_precision が保持した小数の字面を引数の f64 表現に合わせる。
        assert_eq!(actual, &json!(expected.as_f64().unwrap()));
    } else {
        assert_eq!(actual, expected);
    }
}

#[tokio::test]
async fn preset_http() {
    let app = App::default();
    let router = routes::router(app.clone());
    let cases: Vec<Value> = serde_json::from_str(include_str!("../fixtures/context/preset/http.json")).unwrap();
    for mut case in cases {
        if let Some(own) = case["overrides"]["rust"].as_object().cloned() {
            case.as_object_mut().unwrap().extend(own);
        }
        let mut req = Request::builder().method(case["method"].as_str().unwrap()).uri(case["url"].as_str().unwrap());
        if let Some(headers) = case["headers"].as_object() {
            for (key, value) in headers {
                for value in value.as_array().map_or_else(|| vec![value], |values| values.iter().collect()) {
                    req = req.header(key, HeaderValue::from_bytes(value.as_str().unwrap().as_bytes()).unwrap());
                }
            }
        }
        let body: Vec<u8> = match case["bodyHex"].as_str() {
            Some(hex) => (0..hex.len()).step_by(2).map(|i| u8::from_str_radix(&hex[i..i + 2], 16).unwrap()).collect(),
            None => case["body"].as_str().unwrap_or_default().as_bytes().to_vec(),
        };
        let res = router.clone().oneshot(req.body(Body::from(body.clone())).unwrap()).await.unwrap();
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
        if case["operationId"] == "postSecure" && res.status() == StatusCode::NO_CONTENT {
            if let Some(expected) = case.get("expectedBody") {
                assert_eq!(&trace.body, expected, "{case}");
            } else {
                let mut expected: Value = if body.is_empty() { Value::Null } else { serde_json::from_slice(&body).unwrap() };
                // 型付き整数の -0 は i64 の 0 になる。
                if expected.get("n").and_then(Value::as_f64) == Some(0.0) { expected["n"] = json!(0); }
                // arbitrary_precision では Value が -0 の字面を保つ。WireValue の整数は 0。
                if expected.pointer("/exact/b").is_some_and(|b| b.to_string() == "-0") {
                    expected["exact"]["b"] = json!(0);
                }
                assert_eq!(trace.body, expected, "{case}");
            }
        }
        if let Some(expected) = case.get("params").filter(|expected| !expected.is_null()) {
            let params = trace.service.unwrap();
            check_fields(&params, expected);
            for absent in case["absent"].as_array().into_iter().flatten() {
                assert!(params.pointer(absent.as_str().unwrap()).is_none_or(Value::is_null), "{case}");
            }
            assert!(params["header"].get("X-Key").is_none() && params["header"].get("X-Ten").is_none(), "{case}");
        }
    }
}

impl App {
    fn service(&self, op: &str, params: Value) -> Result<()> {
        let mut trace = self.0.lock().unwrap();
        trace.calls.push(op.into());
        trace.service = Some(params);
        Ok(())
    }

    fn stop(deny: bool, status: StatusCode) -> Result<std::result::Result<(), Response>> {
        Ok(if deny { Err(http::response(status, None)) } else { Ok(()) })
    }
}

use overlay::*;

// responses.json の kind ごとの戻り値。契約に無い status は Respond で返す。
fn kind_value(kind: &str) -> Value {
    match kind {
        "object" => json!({"a":1}),
        "string" => json!("x"),
        _ => Value::Null,
    }
}

fn respond(status: u16, body: &'static str) -> Result<Error> {
    let response = Response::builder().status(status).header("content-type", "application/json").body(Body::from(body))?;
    Ok(Respond::new(response).into())
}

impl overlay::Handlers for App {
    async fn before_get_secure_first(&self, p: GetSecureFirstHook) -> Result<std::result::Result<(), Response>> {
        self.record("first", &json!({"header":{"X-Key":p.header_x_key}}));
        Self::stop(p.header_x_key == "deny", StatusCode::UNAUTHORIZED)
    }

    async fn before_get_secure_second(&self, p: GetSecureSecondHook) -> Result<std::result::Result<(), Response>> {
        self.record("second", &json!({"header":{"X-Ten":p.header_x_ten}}));
        Self::stop(p.header_x_ten == 9, StatusCode::FORBIDDEN)
    }

    async fn before_post_secure_first(&self, p: PostSecureFirstHook) -> Result<std::result::Result<(), Response>> {
        self.record("first", &json!({"header":{"X-Key":p.header_x_key}}));
        Self::stop(p.header_x_key == "deny", StatusCode::UNAUTHORIZED)
    }

    async fn before_post_secure_second(&self, p: PostSecureSecondHook) -> Result<std::result::Result<(), Response>> {
        self.record("second", &json!({"header":{"X-Ten":p.header_x_ten}}));
        Self::stop(p.header_x_ten == 9, StatusCode::FORBIDDEN)
    }

    async fn before_get_extra_injected(&self, p: GetExtraInjectedHook) -> Result<std::result::Result<(), Response>> {
        self.record("injected", &json!({"header":{"X-Ten":p.header_x_ten},"query":{"injected":p.query_injected,
            "values":p.query_values,"forwarded":p.query_forwarded},"cookie":{"sid":p.cookie_sid}}));
        Ok(Ok(()))
    }

    async fn before_shared_values_injected(&self, p: SharedValuesInjectedHook) -> Result<std::result::Result<(), Response>> {
        self.record("injected", &json!({"header":{"X-Ten":p.header_x_ten},"query":{"injected":p.query_injected,
            "values":p.query_values,"forwarded":p.query_forwarded},"cookie":{"sid":p.cookie_sid}}));
        Ok(Ok(()))
    }
}

impl A for App {
    async fn get_secure(&self, p: GetSecureInput) -> Result<()> {
        self.service("getSecure", json!({"path":{"id":p.path_id}}))
    }

    async fn post_secure(&self, p: PostSecureInput) -> Result<()> {
        self.0.lock().unwrap().body = p.body.map(received_body).unwrap_or(Value::Null);
        self.service("postSecure", json!({"path":{"id":p.path_id}}))?;
        assert!(self.0.lock().unwrap().fail != "postSecure", "postSecure");
        Ok(())
    }

    async fn created(&self, p: CreatedInput) -> Result<CreatedResult> {
        match p.path_kind.as_str() {
            "202" => Ok(CreatedResult::S202(Value::Null)),
            "299" => Err(respond(299, "null")?),
            kind => Ok(CreatedResult::S201(kind_value(kind))),
        }
    }

    async fn found(&self, p: FoundInput) -> Result<Value> {
        if p.path_kind == "response" {
            return Err(respond(202, "direct")?);
        }
        match p.path_kind.parse() {
            Ok(status) => Err(respond(status, "null")?),
            Err(_) => Ok(kind_value(&p.path_kind)),
        }
    }

    async fn null_defaults(&self, p: NullDefaultsInput) -> Result<()> {
        self.service("nullDefaults", json!({"query":{"int":p.query_int,"num":p.query_num,"flag":p.query_flag,
            "text":p.query_text,"ints":p.query_ints,"texts":p.query_texts},"header":{"X-Count":p.header_x_count},
            "cookie":{"session":p.cookie_session}}))
    }

    async fn open_op(&self, p: OpenOpInput) -> Result<()> {
        self.service("openOp", json!({"path":{"id":p.path_id},"header":{"X-Limit":p.header_x_limit}}))
    }

    async fn get_extra(&self, p: GetExtraInput) -> Result<()> {
        self.service("getExtra", json!({"path":{"id":p.path_id},"query":{"injected":p.query_injected,
            "values":p.query_values,"forwarded":p.query_forwarded},"cookie":{"sid":p.cookie_sid}}))
    }

    async fn shared_values(&self, p: SharedValuesInput) -> Result<()> {
        self.service("sharedValues", json!({"query":{"injected":p.query_injected,
            "values":p.query_values,"forwarded":p.query_forwarded},"cookie":{"sid":p.cookie_sid}}))
    }

    async fn q(&self, p: QInput) -> Result<()> {
        let modes = p.query_modes.map(|items| items.into_iter().map(|x| x.string_or_none()).collect::<Vec<_>>());
        self.service("q", json!({"query":{"ids":p.query_ids,"lim":p.query_lim,"opt":p.query_opt,
            "composed":p.query_composed,"maybe":p.query_maybe,"choice":p.query_choice,"single":p.query_single,
            "mixed":p.query_mixed,"mode":p.query_mode,"serial":p.query_serial,"modes":modes,"choices":p.query_choices,
            "flag":p.query_flag,"user.name":p.query_user_name,"s":p.query_s,"ratio":p.query_ratio},"header":{"X-Num":p.header_x_num}}))
    }

    async fn extra(&self, p: ExtraInput) -> Result<()> {
        self.service("extra", json!({"query":{"ids":p.query_ids,"csv":p.query_csv,"repeated":p.query_repeated,
            "numbers":p.query_numbers,"integers":p.query_integers,"limit":p.query_limit,"code":p.query_code,
            "one":p.query_one,"refs":p.query_refs}}))
    }
}

// @verifies FR-112
#[tokio::test]
async fn body_media_variants() {
    for (media, status) in [("application/json", 204), ("application/json; charset=utf-8", 204),
        ("Application/JSON", 204), ("", 415), ("text/plain", 415)] {
        let app = App::default();
        let req = Request::post("/secure/1").header("X-Key", "ok").header("X-Ten", "2")
            .header("Content-Type", media).body(Body::from(r#"{"title":"a"}"#)).unwrap();
        let res = routes::router(app.clone()).oneshot(req).await.unwrap();
        assert_eq!(res.status(), status, "{media}");
        assert_eq!(app.0.lock().unwrap().service.is_some(), status == 204);
    }
}

// 契約にない code を含め、service が返した status を変えない。
#[tokio::test]
async fn service_status_is_unchanged() {
    let rows: Vec<Value> = serde_json::from_str(include_str!("../fixtures/context/preset/responses.json")).unwrap();
    for row in &rows {
        let mut req = Request::get(row["url"].as_str().unwrap());
        for (key, value) in row["headers"].as_object().into_iter().flatten() {
            req = req.header(key, value.as_str().unwrap());
        }
        let req = req.body(Body::empty()).unwrap();
        let res = routes::router(App::default()).oneshot(req).await.unwrap();
        assert_eq!(json!(res.status().as_u16()), row["status"], "{row}");
        let body = axum::body::to_bytes(res.into_body(), 16).await.unwrap();
        assert_eq!(body, row["responseBody"].as_str().unwrap(), "{row}");
    }
}

// service と overlay の panic は、入力の誤りの応答に変換せず呼出元へ伝える。
#[tokio::test]
async fn panics_are_not_converted() {
    for (target, calls) in [("postSecure", vec!["first", "second", "postSecure"]), ("second", vec!["first", "second"])] {
        let app = App::default();
        app.0.lock().unwrap().fail = target.into();
        let req = Request::post("/secure/1").header("X-Key", "ok").header("X-Ten", "2")
            .header("Content-Type", "application/json").body(Body::from(r#"{"title":"a"}"#)).unwrap();
        let joined = tokio::spawn(routes::router(app.clone()).oneshot(req)).await;
        assert!(joined.is_err_and(|error| error.is_panic()), "{target}");
        let trace = app.0.lock().unwrap_or_else(|poisoned| poisoned.into_inner());
        assert_eq!(trace.calls, calls, "{target}");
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
