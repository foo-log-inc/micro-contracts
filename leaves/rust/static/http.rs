// hyper が解析した要求と、生成した操作の境界。
use http_body_util::{BodyExt, Full};
use hyper::{
    body::{Body, Bytes, Incoming},
    header, StatusCode,
};
use serde_json::Value;
use std::{
    borrow::Cow,
    future::{poll_fn, Future},
    panic::{catch_unwind, AssertUnwindSafe},
    task::Poll,
};

pub type Request = hyper::Request<Incoming>;
pub type Response = hyper::Response<Full<Bytes>>;
pub type Error = Box<dyn std::error::Error + Send + Sync>;
pub type Result<T> = std::result::Result<T, Error>;

pub fn status(code: StatusCode) -> Response {
    let mut response = Response::new(Full::default());
    *response.status_mut() = code;
    response
}

// ハンドラとフックの失敗は後段にだけ渡す。panic=unwind の場合も同じ順序で終了する。
pub async fn invoke<T>(call: impl Future<Output = Result<T>>) -> Result<T> {
    let mut call = std::pin::pin!(call);
    poll_fn(|cx| {
        catch_unwind(AssertUnwindSafe(|| call.as_mut().poll(cx))).unwrap_or_else(|payload| {
            let message = payload
                .downcast_ref::<String>()
                .map(String::as_str)
                .or_else(|| payload.downcast_ref::<&str>().copied())
                .unwrap_or("panic");
            Poll::Ready(Err(message.to_owned().into()))
        })
    })
    .await
}

pub struct Outcome {
    pub response: Response,
    pub error: Option<Error>,
}

impl Outcome {
    pub fn new(result: Result<Response>) -> Self {
        match result {
            Ok(response) => Self {
                response,
                error: None,
            },
            Err(error) => Self {
                response: status(StatusCode::INTERNAL_SERVER_ERROR),
                error: Some(error),
            },
        }
    }

    pub fn finish(mut self, head: bool, close: bool) -> Response {
        let headers = self.response.headers_mut();
        headers.remove(header::CONTENT_LENGTH);
        headers.remove(header::TRANSFER_ENCODING);
        headers.remove(header::CONNECTION);
        if close {
            headers.insert(
                header::CONNECTION,
                header::HeaderValue::from_static("close"),
            );
        }
        if head {
            *self.response.body_mut() = Full::default();
        }
        self.response
    }
}

pub struct Segment<'a> {
    pub raw: &'a str,
    pub decoded: Cow<'a, str>,
}

impl<'a> Segment<'a> {
    // 固定部は生の区間で照合する。%3A はリテラルの : に一致しない。
    pub fn capture(&self, prefix: &str, suffix: &str) -> Option<&str> {
        let raw = self.raw.strip_prefix(prefix)?.strip_suffix(suffix)?;
        if raw.is_empty() {
            return None;
        }
        self.decoded
            .get(prefix.len()..self.decoded.len().checked_sub(suffix.len())?)
    }
}

fn decode(raw: &str) -> Option<Cow<'_, str>> {
    let Some(start) = raw.find('%') else {
        return Some(Cow::Borrowed(raw));
    };
    let mut bytes = Vec::with_capacity(raw.len());
    bytes.extend_from_slice(&raw.as_bytes()[..start]);
    let mut rest = raw.bytes().skip(start);
    while let Some(b) = rest.next() {
        bytes.push(if b == b'%' {
            let hi = char::from(rest.next()?).to_digit(16)?;
            let lo = char::from(rest.next()?).to_digit(16)?;
            (hi * 16 + lo) as u8
        } else {
            b
        });
    }
    String::from_utf8(bytes).ok().map(Cow::Owned)
}

pub fn segments(path: &str) -> Option<Vec<Segment<'_>>> {
    path.strip_prefix('/')?
        .split('/')
        .map(|raw| {
            Some(Segment {
                raw,
                decoded: decode(raw)?,
            })
        })
        .collect()
}

pub fn header(req: &Request, name: &str) -> Option<Value> {
    Some(Value::String(
        String::from_utf8_lossy(req.headers().get(name)?.as_bytes()).into_owned(),
    ))
}

pub fn cookie(req: &Request, name: &str) -> Option<Value> {
    req.headers()
        .get_all(header::COOKIE)
        .iter()
        .filter_map(|v| v.to_str().ok())
        .flat_map(|v| v.split(';'))
        .filter_map(|p| p.trim().split_once('='))
        .find(|(k, _)| *k == name)
        .map(|(_, v)| Value::String(v.into()))
}

pub fn query(req: &Request, name: &str) -> Option<Value> {
    let mut values = form_urlencoded::parse(req.uri().query()?.as_bytes())
        .filter(|(k, _)| k == name)
        .map(|(_, v)| Value::String(v.into_owned()));
    let first = values.next()?;
    Some(match values.next() {
        None => first,
        Some(second) => Value::Array([first, second].into_iter().chain(values).collect()),
    })
}

pub fn split_query_array(value: Value) -> Value {
    match value {
        Value::String(s) => Value::Array(s.split(',').map(Value::from).collect()),
        other => other,
    }
}

pub fn unread(req: &Request) -> bool {
    !req.body().is_end_stream()
}

pub async fn body(
    req: &mut Request,
    limit: usize,
) -> std::result::Result<Option<Value>, StatusCode> {
    if req.body().size_hint().lower() > limit as u64 {
        return Err(StatusCode::PAYLOAD_TOO_LARGE);
    }
    let mut bytes = Vec::new();
    while let Some(frame) = req.body_mut().frame().await {
        if let Ok(chunk) = frame.map_err(|_| StatusCode::BAD_REQUEST)?.into_data() {
            if chunk.len() > limit - bytes.len() {
                return Err(StatusCode::PAYLOAD_TOO_LARGE);
            }
            bytes.extend_from_slice(&chunk);
        }
    }
    if bytes.is_empty() {
        return Ok(None);
    }
    serde_json::from_slice(&bytes)
        .map(Some)
        .map_err(|_| StatusCode::BAD_REQUEST)
}

// 引数のないフックには、ほかのフックの値を含まない読み取り専用の値を渡す。
pub fn empty_params() -> &'static Value {
    static EMPTY: std::sync::LazyLock<Value> = std::sync::LazyLock::new(
        || serde_json::json!({"path": {}, "query": {}, "header": {}, "cookie": {}}),
    );
    &EMPTY
}
