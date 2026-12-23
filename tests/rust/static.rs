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
mod routes {
    include!(concat!(env!("RUST_STATIC_DIR"), "/routes.rs"));
    pub fn selected(req: &Request) -> Option<usize> {
        let method = if req.method() == "HEAD" {
            "GET"
        } else {
            req.method().as_str()
        };
        select(method, req.uri().path()).ok().map(|hit| hit.id)
    }
}

use http::{Error, Response};
use hyper::{server::conn::http1, service::service_fn, HeaderMap, StatusCode};
use hyper_util::rt::TokioIo;
use overlay::*;
use serde_json::{json, Value};
use std::{
    convert::Infallible,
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
    async fn me_0(&self, _: Input0) -> http::Result<Response> {
        self.success("me", json!({}))
    }
    async fn activate_1(&self, input: Input1) -> http::Result<Response> {
        self.success("activate", json!({"path":{"id":input.path_id}}))
    }
    async fn user_2(&self, input: Input2) -> http::Result<Response> {
        self.success("user", json!({"path":{"id":input.path_id}}))
    }
    async fn item_3(&self, input: Input3) -> http::Result<Response> {
        self.success("item", json!({"path":{"id":input.path_id}}))
    }
    async fn output_value_4(&self, input: Input4) -> http::Result<Response> {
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
    async fn abc_5(&self, _: Input5) -> http::Result<Response> {
        self.success("abc", json!({}))
    }
    async fn input_values_6(&self, input: Input6) -> http::Result<Response> {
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
    async fn submit_7(&self, input: Input7) -> http::Result<Response> {
        let r = self.success("submit", json!({}))?;
        self.0.lock().unwrap()["provided"] =
            json!({"session":input.provided.session,"tenant":input.provided.tenant});
        if input.provided.tenant == "handler" {
            return Err("handler".into());
        }
        Ok(r)
    }
}

impl Handlers for App {
    async fn before_session_7_0(&self, p: Hook7_0) -> http::Result<Result<String, Response>> {
        self.record("session");
        Ok(Ok(p.cookie_sid))
    }
    async fn before_tenant_7_1(
        &self,
        _: Hook7_1,
        sid: &String,
    ) -> http::Result<Result<String, Response>> {
        self.record("tenant");
        self.0.lock().unwrap()["sid"] = json!(sid);
        match sid.as_str() {
            "stop" => Ok(Err(http::status(StatusCode::FORBIDDEN))),
            "before" => Err("before".into()),
            _ => Ok(Ok(sid.clone())),
        }
    }
    async fn after_tenant_7_1(
        &self,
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
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let client = tokio::task::spawn_blocking(move || {
        exchange(addr, &case);
        case
    });
    let (socket, _) = listener.accept().await.unwrap();
    let app = App(Arc::new(Mutex::new(
        json!({"params":{}, "calls":[], "after":[], "provided":{}}),
    )));
    let trace = app.0.clone();
    let serve = service_fn(move |req| {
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
            app.0.lock().unwrap()["operationId"] = json!(routes::selected(&req).map(|i| names[i]));
            Ok::<_, Infallible>(routes::serve(&app, req).await)
        }
    });
    http1::Builder::new()
        .serve_connection(TokioIo::new(socket), serve)
        .await
        .unwrap();
    let case = client.await.unwrap();
    let actual = trace.lock().unwrap();
    for field in ["operationId", "params", "calls", "provided", "after"] {
        if let Some(expected) = case["expect"].get(field) {
            assert_eq!(&actual[field], expected, "{} {field}", case["id"]);
        }
    }
}

#[tokio::test]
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
