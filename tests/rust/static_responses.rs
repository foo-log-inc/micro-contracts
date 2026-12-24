// tests/fixtures/responses/api.yaml を Rust の静的サーバー（module user、overlay の ov.yaml）で生成し、RUST_STATIC_RESPONSES_DIR に指定する。
// 要求と期待は cases.json で、他の言語の試験と同じ物を使う。要求は TCP で HTTP/1.1 の字として送る。
pub mod http { include!(concat!(env!("RUST_STATIC_RESPONSES_DIR"), "/http.rs")); }
mod input { include!(concat!(env!("RUST_STATIC_RESPONSES_DIR"), "/input/mod.rs")); }
mod validators { include!(concat!(env!("RUST_STATIC_RESPONSES_DIR"), "/validators.rs")); }
mod overlay { include!(concat!(env!("RUST_STATIC_RESPONSES_DIR"), "/overlay.rs")); }
mod routes { include!(concat!(env!("RUST_STATIC_RESPONSES_DIR"), "/routes.rs")); }

use overlay::*;
use serde_json::Value;
use std::io::{Read, Write};
use std::net::{SocketAddr, TcpStream};

#[derive(Clone)]
struct App;

fn user() -> User {
    User { id: 1, name: "a".into(), createdAt: "2026-01-01T00:00:00Z".into(), ..Default::default() }
}

fn not_found(code: &str) -> NotFound {
    NotFound { code: code.into(), ..Default::default() }
}

impl A for App {
    async fn get_user(&self, input: GetUserInput) -> Result<GetUserResult> {
        Ok(if input.path_id == 1 { GetUserResult::S200(user()) } else { GetUserResult::S404(not_found("not_found")) })
    }
    async fn user(&self, input: UserInput) -> Result<User> {
        Ok(input.body)
    }
    async fn users(&self, input: UsersInput) -> Result<UsersResponse> {
        Ok(input.body.into_iter().map(|v| UsersResponseItem {
            id: v.id, name: v.name, nickname: v.nickname, email: v.email, createdAt: v.createdAt, score: v.score,
            ..Default::default()
        }).collect())
    }
    async fn empty(&self, _: EmptyInput) -> Result<()> {
        Ok(())
    }
    async fn none(&self, _: NoneInput) -> Result<()> {
        Ok(())
    }
    async fn nullable(&self, _: NullableInput) -> Result<Option<NullableResponse>> {
        Ok(None)
    }
    async fn text(&self, _: TextInput) -> Result<String> {
        Ok("s".into())
    }
    async fn nan(&self, _: NanInput) -> Result<NanResponse> {
        Ok(NanResponse { x: f64::NAN, ..Default::default() })
    }
    async fn raw(&self, _: RawInput) -> Result<RawResult> {
        Ok(RawResult::S406(Response::new("<p>x</p>".into())))
    }
    async fn respond(&self, _: RespondInput) -> Result<NotFound> {
        let mut response = http::status(hyper::StatusCode::CREATED);
        response.headers_mut().insert("location", "/x".parse()?);
        Err(Respond::new(response).into())
    }
    async fn error(&self, _: ErrorInput) -> Result<NotFound> {
        Err("secret".into())
    }
    async fn range(&self, input: RangeInput) -> Result<RangeResult> {
        Ok(match input.query_s {
            200 => RangeResult::S200,
            250 => RangeResult::S2XX { status: 250, body: not_found("r") },
            status => RangeResult::Default { status: status.try_into()?, body: not_found("d") },
        })
    }
    async fn shapes(&self, input: ShapesInput) -> Result<Shapes> {
        Ok(input.body)
    }
    async fn nulls(&self, input: NullsInput) -> Result<Nulls> {
        Ok(input.body)
    }
    async fn input(&self, _: InputInput) -> Result<()> {
        Ok(())
    }
    async fn hooked(&self, _: HookedInput) -> Result<NotFound> {
        Ok(not_found("h"))
    }
    async fn names(&self, input: NamesInput) -> Result<Names> {
        Ok(input.body)
    }
    async fn extras(&self, input: ExtrasInput) -> Result<Extras> {
        Ok(input.body)
    }
    async fn internal_names(&self, input: InternalNamesInput) -> Result<InternalNames> {
        Ok(input.body)
    }
    async fn arrays(&self, input: ArraysInput) -> Result<Arrays> {
        Ok(input.body)
    }
}

impl Handlers for App {
    async fn before_hooked_fail(&self, _: HookedFailHook) -> Result<std::result::Result<(), Response>> {
        Err("hook".into())
    }
}

/// 要求を 1 つ送り、status・見出し・本文を受ける。
fn exchange(addr: SocketAddr, case: &Value) -> (u16, Vec<(String, String)>, String) {
    let body = case["body"].as_str().unwrap_or_default();
    let wire = format!(
        "{} {} HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\nContent-Type: application/json\r\nContent-Length: {}\r\n\r\n{body}",
        case["method"].as_str().unwrap(),
        case["url"].as_str().unwrap(),
        body.len()
    );
    let mut socket = TcpStream::connect(addr).unwrap();
    socket.write_all(wire.as_bytes()).unwrap();
    let mut response = Vec::new();
    socket.read_to_end(&mut response).unwrap();
    let response = String::from_utf8(response).unwrap();
    let (head, body) = response.split_once("\r\n\r\n").unwrap();
    let mut lines = head.lines();
    let status = lines.next().unwrap().split_whitespace().nth(1).unwrap().parse().unwrap();
    let headers = lines
        .map(|line| {
            let (name, value) = line.split_once(':').unwrap();
            (name.to_ascii_lowercase(), value.trim().to_owned())
        })
        .collect();
    (status, headers, body.to_owned())
}

// @verifies FR-104, FR-106, FR-107, FR-124
#[tokio::test]
async fn responses_static_server() {
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let server = tokio::spawn(routes::listen(listener, |req| async move { routes::serve(&App, req).await }));
    let cases: Vec<Value> = serde_json::from_str(include_str!("../fixtures/responses/cases.json")).unwrap();
    let failures = tokio::task::spawn_blocking(move || {
        let mut failures = Vec::new();
        for case in cases {
            if case["except"].as_array().is_some_and(|l| l.iter().any(|v| v == "rust")) {
                continue;
            }
            let id = case["id"].as_str().unwrap();
            let (status, headers, body) = exchange(addr, &case);
            let header = |name: &str| headers.iter().find(|(k, _)| k == name).map(|(_, v)| v.clone());
            if case["status"] != status {
                failures.push(format!("{id}: status {status} {body}"));
                continue;
            }
            if let Some(expected) = case.get("type") {
                if expected.as_str() != header("content-type").as_deref() {
                    failures.push(format!("{id}: type {:?}", header("content-type")));
                }
            }
            if case.get("location").is_some() && case["location"].as_str() != header("location").as_deref() {
                failures.push(format!("{id}: location {:?}", header("location")));
            }
            if let Some(expected) = case["response"].as_str() {
                let same = if case["decimal"] == true {
                    serde_json::from_str::<Value>(&body).ok() == serde_json::from_str::<Value>(expected).ok()
                } else {
                    body == expected
                };
                if !same {
                    failures.push(format!("{id}: body {body}"));
                }
            }
        }
        failures
    })
    .await
    .unwrap();
    server.abort();
    assert!(failures.is_empty(), "{}", failures.join("\n"));
}
