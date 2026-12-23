// 検査を通る本文は、必ず宣言した型へ移せる。共通の cases.json の各値を送り、成功を確認する。
pub mod http {
    include!(concat!(env!("RUST_BODY_SHAPES_DIR"), "/http.rs"));
}
mod input {
    include!(concat!(env!("RUST_BODY_SHAPES_DIR"), "/input/mod.rs"));
}
mod validators {
    include!(concat!(env!("RUST_BODY_SHAPES_DIR"), "/validators.rs"));
}
mod overlay {
    include!(concat!(env!("RUST_BODY_SHAPES_DIR"), "/overlay.rs"));
}
mod routes {
    include!(concat!(env!("RUST_BODY_SHAPES_DIR"), "/routes.rs"));
}

use http::Response;
use hyper::{server::conn::http1, service::service_fn, StatusCode};
use hyper_util::rt::TokioIo;
use overlay::*;
use serde_json::Value;
use std::{
    convert::Infallible,
    io::{Read, Write},
    net::{SocketAddr, TcpStream},
    sync::{Arc, Mutex},
};

#[derive(Clone)]
struct App(Arc<Mutex<Vec<&'static str>>>, Value);

impl App {
    fn done(&self, name: &'static str) -> http::Result<Response> {
        self.0.lock().unwrap().push(name);
        Ok(http::status(StatusCode::OK))
    }
}

impl ServiceShapes0 for App {
    async fn scalars_0(&self, _: Call<'_>, _: Input0) -> http::Result<Response> { self.done("scalars") }
    async fn nullable_1(&self, _: Call<'_>, input: Input1) -> http::Result<Response> {
        use input::ssotcheck::WireValue;
        assert_eq!(input.body.a.as_deref(), self.1["a"].as_str());
        match (self.1.get("b"), input.body.b) {
            (None, None) | (Some(Value::Null), Some(WireValue::Null)) => {}
            (Some(v), Some(WireValue::Int(n))) => assert_eq!(v.as_i64(), Some(n)),
            (Some(v), Some(WireValue::Float(n))) => assert_eq!(v.as_f64(), Some(n)),
            _ => panic!("任意欄の受信値が一致しません"),
        }
        self.done("nullable")
    }
    async fn nested_2(&self, _: Call<'_>, _: Input2) -> http::Result<Response> { self.done("nested") }
    async fn reference_3(&self, _: Call<'_>, _: Input3) -> http::Result<Response> { self.done("reference") }
    async fn lists_4(&self, _: Call<'_>, _: Input4) -> http::Result<Response> { self.done("lists") }
    async fn extras_5(&self, _: Call<'_>, _: Input5) -> http::Result<Response> { self.done("extras") }
    async fn whole_list_6(&self, _: Call<'_>, _: Input6) -> http::Result<Response> { self.done("whole_list") }
    async fn whole_nullable_7(&self, _: Call<'_>, _: Input7) -> http::Result<Response> { self.done("whole_nullable") }
}

impl Handlers for App {}

fn status(addr: SocketAddr, op: &str, body: &str) -> String {
    let mut socket = TcpStream::connect(addr).unwrap();
    let wire = format!(
        "POST /{op} HTTP/1.1\r\nHost: localhost\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
        body.len()
    );
    socket.write_all(wire.as_bytes()).unwrap();
    let mut response = Vec::new();
    socket.read_to_end(&mut response).unwrap();
    String::from_utf8_lossy(&response).split_whitespace().nth(1).unwrap_or("").to_owned()
}

#[tokio::test]
async fn valid_bodies_reach_the_handler() {
    let mut cases: Vec<Value> = serde_json::from_str(include_str!("../fixtures/body-shapes/cases.json")).unwrap();
    // 追加の行を持つ場合だけ、同じ形の JSON ファイルを BODY_SHAPES_EXTRA で渡す。
    if let Ok(path) = std::env::var("BODY_SHAPES_EXTRA") {
        cases.extend(serde_json::from_str::<Vec<Value>>(&std::fs::read_to_string(path).unwrap()).unwrap());
    }
    assert!(cases.len() >= 8);
    cases.push(serde_json::json!({"op":"nullable","body":{"a":null}}));
    cases.push(serde_json::json!({"op":"nullable","body":{"a":"s","b":null}}));
    for case in cases {
        let op = case["op"].as_str().unwrap().to_owned();
        let body = case["body"].to_string();
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        let (o, b) = (op.clone(), body.clone());
        let client = tokio::task::spawn_blocking(move || status(addr, &o, &b));
        let (socket, _) = listener.accept().await.unwrap();
        let app = App(Arc::default(), case["body"].clone());
        let calls = app.0.clone();
        let service = service_fn(move |req| {
            let app = app.clone();
            async move { Ok::<_, Infallible>(routes::serve(&app, req).await) }
        });
        http1::Builder::new().serve_connection(TokioIo::new(socket), service).await.unwrap();
        assert_eq!(client.await.unwrap(), "200", "{op} {body}");
        assert_eq!(calls.lock().unwrap().as_slice(), [op.as_str()], "{op} {body}");
    }
}
