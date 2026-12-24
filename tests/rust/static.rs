// 共通 fixture の URL を正規化せず HTTP/1.1 の要求行に載せる。
pub mod http {
    include!(concat!(env!("RUST_STATIC_DIR"), "/http.rs"));
}
mod input {
    include!(concat!(env!("RUST_STATIC_DIR"), "/input/mod.rs"));
}
mod validators {
    include!(concat!(env!("RUST_STATIC_DIR"), "/validators.rs"));
}
mod overlay {
    include!(concat!(env!("RUST_STATIC_DIR"), "/overlay.rs"));
}
// 同一契約で接続設定と本文上限を変える。検査、型、入力変換、HTTP 処理は共有する。
macro_rules! server {
    ($module:ident, $dir:literal) => {
        mod $module {
            include!(concat!(env!($dir), "/routes.rs"));
            pub fn selected(req: &Request) -> Option<usize> {
                let method = if req.method() == "HEAD" {
                    "GET"
                } else {
                    req.method().as_str()
                };
                select(method, req.uri().path()).ok().map(|hit| hit.id)
            }
        }
    };
}
server!(routes, "RUST_STATIC_DIR"); // bodyLimit = 16
server!(integer_routes, "RUST_STATIC_INTEGER_DIR"); // bodyLimit = 32, headerTimeoutSeconds = 1, headerLimit = 8192

use http::{Error, Response};
use hyper::{HeaderMap, StatusCode};
use overlay::*;
use serde_json::{json, Value};
use std::{
    io::{Read, Write},
    net::{SocketAddr, TcpStream},
    sync::{Arc, Mutex},
    time::Duration,
};

#[derive(Clone)]
struct App(Arc<Mutex<Value>>);

impl App {
    fn record(&self, name: &str) {
        self.0.lock().unwrap()["calls"]
            .as_array_mut()
            .unwrap()
            .push(json!(name));
    }

    fn success(&self, name: &str, params: Value) -> http::Result<Response> {
        self.record(name);
        self.0.lock().unwrap()["params"] = params;
        Ok(hyper::Response::builder()
            .status(200)
            .header("content-type", "application/json")
            .body(http_body_util::Full::new(hyper::body::Bytes::from_static(
                b"{}",
            )))?)
    }

    fn after(&self, name: &str, status: StatusCode, error: Option<&Error>) {
        self.record(&format!("{name}:after"));
        self.0.lock().unwrap()["after"]
            .as_array_mut()
            .unwrap()
            .push(json!({"name":name, "status":status.as_u16(), "error":error.is_some()}));
    }
}

impl ServiceExample0 for App {
    async fn me_0(&self, _: Call<'_>, _: Input0) -> http::Result<Response> {
        self.success("me", json!({}))
    }
    async fn activate_1(&self, _: Call<'_>, input: Input1) -> http::Result<Response> {
        self.success("activate", json!({"path":{"id":input.path_id}}))
    }
    async fn user_2(&self, _: Call<'_>, input: Input2) -> http::Result<Response> {
        self.success("user", json!({"path":{"id":input.path_id}}))
    }
    async fn item_3(&self, _: Call<'_>, input: Input3) -> http::Result<Response> {
        self.success("item", json!({"path":{"id":input.path_id}}))
    }
    async fn output_value_4(&self, _: Call<'_>, input: Input4) -> http::Result<Response> {
        let mut res = self.success("outputValue", json!({"path":{"id":input.path_id}}))?;
        match input.path_id.as_str() {
            "forbidden" => {
                res.headers_mut().insert("content-length", "99".parse()?);
                res.headers_mut()
                    .insert("transfer-encoding", "bad".parse()?);
                res.headers_mut().insert("connection", "bad".parse()?);
            }
            "newline" => {
                res.headers_mut().insert("x-test", "bad\nvalue".parse()?);
            }
            _ => {}
        }
        Ok(res)
    }
    async fn abc_5(&self, _: Call<'_>, _: Input5) -> http::Result<Response> {
        self.success("abc", json!({}))
    }
    async fn input_values_6(&self, _: Call<'_>, input: Input6) -> http::Result<Response> {
        let mut p = json!({"query":{"limit":input.query_limit}});
        if let Some(tag) = input.query_tag {
            p["query"]["tag"] = json!(tag);
        }
        if let Some(tag) = input.cookie_label {
            p["cookie"]["label"] = json!(tag);
        }
        if let Some(v) = input.query_proto {
            p["query"]["__proto__"] = json!(v);
        }
        self.success("inputValues", p)
    }
    async fn submit_7(&self, _: Call<'_>, input: Input7) -> http::Result<Response> {
        assert_eq!(input.cookie_sid, input.provided.session);
        let r = self.success("submit", json!({}))?;
        self.0.lock().unwrap()["receivedN"] = json!(input.body.n);
        self.0.lock().unwrap()["provided"] =
            json!({"session":input.provided.session,"tenant":input.provided.tenant});
        if input.provided.tenant == "handler" {
            return Err("handler".into());
        }
        Ok(r)
    }
}

impl Handlers for App {
    async fn before_session_7_0(&self, call: Call<'_>, p: Hook7_0) -> http::Result<std::result::Result<String, Response>> {
        assert_eq!(call.request.uri().path(), "/submit");
        self.record("session");
        Ok(Ok(p.cookie_sid))
    }
    async fn before_tenant_7_1(
        &self,
        _: Call<'_>,
        _: Hook7_1,
        sid: &str,
    ) -> http::Result<std::result::Result<String, Response>> {
        self.record("tenant");
        self.0.lock().unwrap()["sid"] = json!(sid);
        match sid {
            "stop" => Ok(Err(http::status(StatusCode::FORBIDDEN))),
            "before" => Err("before".into()),
            _ => Ok(Ok(sid.to_owned())),
        }
    }
    async fn after_tenant_7_1(
        &self,
        _: Call<'_>,
        status: &mut StatusCode,
        headers: &mut HeaderMap,
        error: Option<&Error>,
    ) -> http::Result<()> {
        self.after("tenant", *status, error);
        match self.0.lock().unwrap()["sid"].as_str() {
            Some("after") => return Err("after".into()),
            Some("change") => {
                *status = StatusCode::CREATED;
                headers.insert("x-after", "yes".parse()?);
            }
            _ => {}
        }
        Ok(())
    }
    async fn after_session_7_0(
        &self,
        _: Call<'_>,
        status: &mut StatusCode,
        _: &mut HeaderMap,
        error: Option<&Error>,
    ) -> http::Result<()> {
        self.after("session", *status, error);
        Ok(())
    }
}

fn exchange(addr: SocketAddr, case: &Value) {
    let mut socket = TcpStream::connect(addr).unwrap();
    socket
        .set_read_timeout(Some(Duration::from_secs(5)))
        .unwrap();
    let mut wire = format!(
        "{} {} HTTP/1.1\r\nHost: localhost\r\n",
        case["method"].as_str().unwrap(),
        case["url"].as_str().unwrap()
    );
    if let Some(headers) = case["headers"].as_object() {
        for (k, v) in headers {
            wire.push_str(&format!("{k}: {}\r\n", v.as_str().unwrap()));
        }
    }
    if let Some(chunks) = case["chunks"].as_array() {
        wire.push_str("Transfer-Encoding: chunked\r\n\r\n");
        for chunk in chunks {
            let text = chunk.as_str().unwrap();
            wire.push_str(&format!("{:x}\r\n{text}\r\n", text.len()));
        }
        wire.push_str("0\r\n\r\n");
    } else {
        let body = case["body"].as_str().unwrap_or("");
        if !wire.to_ascii_lowercase().contains("\r\ncontent-length:") {
            wire.push_str(&format!("Content-Length: {}\r\n", body.len()));
        }
        wire.push_str("\r\n");
        wire.push_str(body);
    }
    socket.write_all(wire.as_bytes()).unwrap();
    let expect = &case["expect"];
    let mut response = Vec::new();
    let mut buffer = [0; 4096];
    loop {
        let n = socket.read(&mut buffer).unwrap();
        if n == 0 {
            break;
        }
        response.extend_from_slice(&buffer[..n]);
        if let Some(i) = response.windows(4).position(|w| w == b"\r\n\r\n") {
            if !expect["close"].as_bool().unwrap_or(false) {
                let header = String::from_utf8_lossy(&response[..i]).to_ascii_lowercase();
                let size = header
                    .lines()
                    .find_map(|l| l.strip_prefix("content-length: "))
                    .and_then(|s| s.parse::<usize>().ok())
                    .unwrap_or(0);
                if case["method"] == "HEAD" || response.len() >= i + 4 + size {
                    break;
                }
            }
        }
    }
    let response = String::from_utf8(response).unwrap();
    let (head, body) = response.split_once("\r\n\r\n").unwrap();
    let id = &case["id"];
    assert_eq!(
        head.split_whitespace().nth(1).unwrap(),
        expect["status"].to_string(),
        "{id}"
    );
    assert_eq!(!body.is_empty(), expect["hasBody"], "{id}");
    let headers: HeaderMap = head
        .lines()
        .skip(1)
        .map(|line| {
            let (name, value) = line.split_once(':').unwrap();
            (
                name.parse::<hyper::header::HeaderName>().unwrap(),
                value.trim().parse::<hyper::header::HeaderValue>().unwrap(),
            )
        })
        .collect();
    for (k, v) in expect["headers"].as_object().unwrap() {
        assert_eq!(headers[k.as_str()], v.as_str().unwrap(), "{id}");
    }
    if let Some(allow) = expect["allow"].as_array() {
        let mut actual: Vec<_> = headers["allow"]
            .to_str()
            .unwrap()
            .split(',')
            .map(str::trim)
            .collect();
        actual.sort();
        let mut wanted: Vec<_> = allow.iter().map(|m| m.as_str().unwrap()).collect();
        wanted.sort();
        assert_eq!(actual, wanted, "{id}");
    }
    if let Some(close) = expect["close"].as_bool() {
        assert_eq!(
            headers.get("connection").is_some_and(|v| v == "close"),
            close,
            "{id}"
        );
    }
    if case["url"] == "/output/forbidden" {
        assert_eq!(body, "{}");
        assert!(!headers.contains_key("transfer-encoding"));
        assert!(!headers.contains_key("connection"));
    }
}

async fn run(case: Value) {
    run_with_limit::<16>(case).await;
}

// @verifies FR-707
#[tokio::test]
async fn listen_continues_after_connection_errors() {
    use std::io::{BufRead, BufReader};
    use std::time::Instant;

    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let app = App(Arc::new(Mutex::new(
        json!({"params":{}, "calls":[], "after":[], "provided":{}}),
    )));
    let server = tokio::spawn(integer_routes::listen(listener, move |req| {
        let app = app.clone();
        async move { integer_routes::serve(&app, req).await }
    }));
    tokio::task::spawn_blocking(move || {
        let start = Instant::now();
        let deadline = start + Duration::from_secs(3);
        let connect = || {
            let socket = TcpStream::connect_timeout(&addr, deadline.duration_since(Instant::now())).unwrap();
            socket.set_read_timeout(Some(deadline.duration_since(Instant::now()))).unwrap();
            socket
        };
        let mut idle = connect();
        idle.write_all(b"GET /users/me HTTP/1.1\r\nHost: ").unwrap();
        assert_eq!(idle.read(&mut [0]).unwrap(), 0);
        assert!(start.elapsed() >= Duration::from_secs(1));

        let status = |request: &str, short: bool, expected: u16| {
            let mut socket = connect();
            socket.write_all(request.as_bytes()).unwrap();
            if short {
                socket.shutdown(std::net::Shutdown::Write).unwrap();
            }
            let mut line = String::new();
            BufReader::new(socket).read_line(&mut line).unwrap();
            assert!(line.starts_with(&format!("HTTP/1.1 {expected} ")), "{line:?}");
        };
        let get = "GET /users/me HTTP/1.1\r\nHost: localhost\r\n";
        status(&format!("{get}X-Label: {}\r\n\r\n", "x".repeat(16384)), false, 431);
        let post = "POST /submit HTTP/1.1\r\nHost: localhost\r\nCookie: sid=one\r\nContent-Type: application/json\r\n";
        status(&format!("{post}Content-Length: 8\r\n\r\n{{\"n\":1}}"), true, 400);
        status(&format!("{post}Transfer-Encoding: chunked\r\n\r\nZ\r\n"), false, 400);
        status(&format!("{get}\r\n"), false, 200);

        // @verifies FR-707
        // 同じ接続で二つの本文を読み切り、次の本文の途中終了で接続を閉じる。
        let mut client = BufReader::new(connect());
        let header = format!("{post}Transfer-Encoding: chunked\r\n\r\n");
        for n in [1, 2] {
            write!(client.get_mut(), "{header}7\r\n{{\"n\":{n}}}\r\n0\r\n\r\n").unwrap();
            let mut line = String::new();
            client.read_line(&mut line).unwrap();
            assert!(line.starts_with("HTTP/1.1 200 "), "{line:?}");
            loop {
                line.clear();
                assert_ne!(client.read_line(&mut line).unwrap(), 0);
                if line == "\r\n" {
                    break;
                }
                assert!(!line.to_ascii_lowercase().starts_with("connection: close"));
            }
            let mut body = [0; 2];
            client.read_exact(&mut body).unwrap();
            assert_eq!(&body, b"{}");
        }
        write!(client.get_mut(), "{header}7\r\n{{").unwrap();
        client.get_mut().shutdown(std::net::Shutdown::Write).unwrap();
        let mut response = String::new();
        client.read_to_string(&mut response).unwrap();
        assert!(response.starts_with("HTTP/1.1 400 "), "{response:?}");
        assert!(response.to_ascii_lowercase().contains("\r\nconnection: close\r\n"));
    }).await.unwrap();
    server.abort();
}

async fn run_with_limit<const LIMIT: usize>(case: Value) {
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let client = tokio::task::spawn_blocking(move || {
        exchange(addr, &case);
        case
    });
    let app = App(Arc::new(Mutex::new(
        json!({"params":{}, "calls":[], "after":[], "provided":{}}),
    )));
    let trace = app.0.clone();
    let handler = move |req| {
        let app = app.clone();
        async move {
            let names = [
                "me",
                "activate",
                "user",
                "item",
                "outputValue",
                "abc",
                "inputValues",
                "submit",
            ];
            let selected = if LIMIT == 32 { integer_routes::selected } else { routes::selected };
            app.0.lock().unwrap()["operationId"] = json!(selected(&req).map(|i| names[i]));
            if LIMIT == 32 {
                integer_routes::serve(&app, req).await
            } else {
                routes::serve(&app, req).await
            }
        }
    };
    let server = if LIMIT == 32 {
        tokio::spawn(integer_routes::listen(listener, handler))
    } else {
        tokio::spawn(routes::listen(listener, handler))
    };
    let case = client.await.unwrap();
    server.abort();
    let actual = trace.lock().unwrap();
    for field in ["operationId", "params", "calls", "provided", "after", "receivedN"] {
        if let Some(expected) = case["expect"].get(field) {
            assert_eq!(&actual[field], expected, "{} {field}", case["id"]);
        }
    }
}

#[tokio::test]
// @verifies FR-101, FR-103, FR-104
// @verifies FR-702, FR-703
async fn static_server() {
    let cases: Vec<Value> =
        serde_json::from_str(include_str!("../fixtures/static-server/http.json")).unwrap();
    let mut parallel = Vec::new();
    for case in cases {
        if case["parallel"] == true {
            parallel.push(tokio::spawn(run(case)));
        } else {
            run(case).await;
        }
    }
    for task in parallel {
        task.await.unwrap();
    }
}

// 型付きメソッドには検査を通った引数だけを渡す。
#[tokio::test]
// @verifies FR-102
async fn invalid_integer_does_not_call_handler() {
    run(json!({
        "id": "invalid-integer",
        "method": "GET",
        "url": "/input?limit=invalid",
        "expect": {
            "operationId": "inputValues", "params": {}, "calls": [],
            "status": 400, "headers": {}, "hasBody": false
        }
    }))
    .await;
}

// 期待値は JSON 数値を経由させず、符号付き十進文字列から直接読む。
#[tokio::test]
// @verifies FR-105
async fn typed_integer_boundaries() {
    let cases: Vec<Value> =
        serde_json::from_str(include_str!("../fixtures/context/coercion.json")).unwrap();
    let mut checked = 0;
    for case in cases {
        let Some(expected) = case.get("typedInt64") else { continue };
        let raw = case["in"].as_str().unwrap();
        let query = form_urlencoded::Serializer::new(String::new())
            .append_pair("limit", raw)
            .finish();
        let expect = if expected.is_null() {
            json!({"operationId":"inputValues", "params":{}, "calls":[],
                   "status":400, "headers":{}, "hasBody":false})
        } else {
            let limit = expected.as_str().unwrap().parse::<i64>().unwrap();
            json!({"operationId":"inputValues", "params":{"query":{"limit":limit}},
                   "calls":["inputValues"], "status":200, "headers":{}, "hasBody":true})
        };
        run_with_limit::<32>(json!({
            "id":raw, "method":"GET", "url":format!("/input?{query}"), "expect":expect
        })).await;
        checked += 1;
    }
    assert!(checked >= 12, "整数境界の共通 fixture が不足しています");
}

#[tokio::test]
// @verifies FR-105
async fn typed_body_integer_boundaries() {
    let cases: Vec<Value> =
        serde_json::from_str(include_str!("../fixtures/context/coercion.json")).unwrap();
    let mut checked = 0;
    for case in cases {
        let Some(expected) = case.get("typedSafeInteger") else { continue };
        let raw = case["in"].as_str().unwrap();
        let body = format!("{{\"n\":{raw}}}");
        // 整数表記は i64 の範囲ならそのまま。浮動小数点表記だけ共通の期待値を使う。
        let received = if raw.contains(['.', 'e', 'E']) {
            expected.as_str().map(|s| s.parse::<i64>().unwrap())
        } else {
            raw.parse::<i64>().ok()
        };
        let expect = if received.is_none() {
            json!({"operationId":"submit", "status":400, "headers":{}, "hasBody":false,
                   "calls":["session","tenant","tenant:after","session:after"]})
        } else {
            let n = received.unwrap();
            json!({"operationId":"submit", "status":200, "headers":{}, "hasBody":true,
                   "receivedN":n, "calls":["session","tenant","submit","tenant:after","session:after"]})
        };
        run_with_limit::<32>(json!({
            "id":raw, "method":"POST", "url":"/submit", "body":body,
            "headers":{"Cookie":"sid=one","Content-Type":"application/json"}, "expect":expect
        })).await;
        checked += 1;
    }
    assert!(checked >= 12, "本文の整数境界の共通 fixture が不足しています");
}

#[tokio::test]
async fn signed_integer_with_padding() {
    for (text, value) in [
        ("\u{feff} -9223372036854775808.00\u{3000}", Some(i64::MIN)),
        (" +9223372036854775807 ", Some(i64::MAX)),
        ("-9223372036854775809", None),
        ("\u{85}-9223372036854775808", None),
        ("1.0", Some(1)),
        ("4.2e1", Some(42)),
    ] {
        let query = form_urlencoded::Serializer::new(String::new())
            .append_pair("limit", text)
            .finish();
        let expect = match value {
            Some(n) => json!({"status":200, "headers":{}, "hasBody":true,
                "params":{"query":{"limit":n}}, "calls":["inputValues"]}),
            None => json!({"status":400, "headers":{}, "hasBody":false, "calls":[]}),
        };
        run(json!({"id":text, "method":"GET", "url":format!("/input?{query}"), "expect":expect})).await;
    }
}

// @verifies FR-112
#[tokio::test]
async fn body_media_before_json() {
    for (media, body, status) in [
        (None, "{", 415),
        (Some(""), "{", 415),
        (Some("text/plain"), "", 400),
        (Some("text/plain"), "{", 415),
        (Some("application/example+json"), "{}", 415),
        (Some("invalid"), "{}", 415),
        (Some(";"), "{}", 415),
        (Some("application/json"), "{", 400),
        (Some("text/plain"), "01234567890123456", 413),
    ] {
        let mut headers = json!({"Cookie":"sid=one"});
        if let Some(value) = media { headers["Content-Type"] = json!(value); }
        run(json!({"id":"本文の種類", "method":"POST", "url":"/submit", "body":body,
            "headers":headers, "expect":{"status":status, "headers":{}, "hasBody":false,
            "calls":["session","tenant","tenant:after","session:after"]}})).await;
    }
}

#[tokio::test]
async fn typed_body_uses_last_member() {
    // arbitrary_precision では範囲外の数も解析でき、同名の後続欄で上書きできる。
    let arbitrary_precision = serde_json::from_str::<serde_json::Number>("1e999").is_ok();
    for (body, valid) in [
        (r#"{"n":false,"n":1.0,"x":true}"#, true),
        (r#"{"n":[{"a":1}],"n":1}"#, true),
        (r#"{"n":{"a":[1]},"n":1}"#, true),
        (r#"{"n":"x","n":1}"#, true),
        (r#"{"n":1,"n":false}"#, false),
        (r#"{"n":1,"n":[]}"#, false),
        (r#"{"n":1e999,"n":1}"#, arbitrary_precision),
        (r#"{"n":[1e999],"n":1}"#, arbitrary_precision),
        (r#"{"n":{"x":1e999},"n":1}"#, arbitrary_precision),
        (r#"{"n":[1,],"n":1}"#, false),
        (r#"{"n":1e999}"#, false),
        (r#"{"n":1,"x":1e999}"#, false),
        (r#"{"n":null}"#, false),
        (r#"{"n":1}{}"#, false),
    ] {
        let expect = if valid {
            json!({"status":200, "headers":{}, "hasBody":true, "receivedN":1,
                   "calls":["session","tenant","submit","tenant:after","session:after"]})
        } else {
            json!({"status":400, "headers":{}, "hasBody":false,
                   "calls":["session","tenant","tenant:after","session:after"]})
        };
        run_with_limit::<32>(json!({"id":body, "method":"POST", "url":"/submit", "body":body,
            "headers":{"Cookie":"sid=one","Content-Type":"application/json"}, "expect":expect})).await;
    }
}
