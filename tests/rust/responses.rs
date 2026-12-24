// tests/fixtures/responses/api.yaml を Rust の preset（module user）で生成し、RUST_PRESET_DIR に指定する。
// 要求と期待は cases.json で、他の言語の試験と同じ物を使う。
mod routes { include!(concat!(env!("RUST_PRESET_DIR"), "/routes.rs")); }
pub mod overlay { include!(concat!(env!("RUST_PRESET_DIR"), "/overlay.rs")); }
pub mod http { include!(concat!(env!("RUST_PRESET_DIR"), "/http.rs")); }
mod input { include!(concat!(env!("RUST_PRESET_DIR"), "/input/mod.rs")); }
mod validators { include!(concat!(env!("RUST_PRESET_DIR"), "/validators.rs")); }

use axum::{body::Body, extract::Request, http::StatusCode, response::Response};
use overlay::*;
use serde_json::Value;
use tower::ServiceExt;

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
        Ok(RawResult::S406(Response::new(Body::from("<p>x</p>"))))
    }
    async fn respond(&self, _: RespondInput) -> Result<NotFound> {
        let response = Response::builder().status(StatusCode::CREATED).header("location", "/x").body(Body::empty())?;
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

#[tokio::test]
async fn responses_http() {
    let router = routes::router(App);
    let cases: Vec<Value> = serde_json::from_str(include_str!("../fixtures/responses/cases.json")).unwrap();
    let mut failures = Vec::new();
    for case in cases {
        if case["except"].as_array().is_some_and(|l| l.iter().any(|v| v == "rust")) {
            continue;
        }
        let id = case["id"].as_str().unwrap();
        let request = Request::builder()
            .method(case["method"].as_str().unwrap())
            .uri(case["url"].as_str().unwrap())
            .header("content-type", "application/json")
            .body(Body::from(case["body"].as_str().unwrap_or_default().to_owned()))
            .unwrap();
        let response = router.clone().oneshot(request).await.unwrap();
        let status = response.status().as_u16();
        let header = |name: &str| response.headers().get(name).map(|v| v.to_str().unwrap().to_owned());
        let (kind, location) = (header("content-type"), header("location"));
        let bytes = axum::body::to_bytes(response.into_body(), usize::MAX).await.unwrap();
        let body = String::from_utf8(bytes.to_vec()).unwrap();
        if case["status"] != status {
            failures.push(format!("{id}: status {status} {body}"));
            continue;
        }
        if let Some(expected) = case.get("type") {
            if expected.as_str() != kind.as_deref() {
                failures.push(format!("{id}: type {kind:?}"));
            }
        }
        if case.get("location").is_some() && case["location"].as_str() != location.as_deref() {
            failures.push(format!("{id}: location {location:?}"));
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
    assert!(failures.is_empty(), "{}", failures.join("\n"));
}
