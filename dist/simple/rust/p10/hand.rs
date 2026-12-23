// 公開 Handlers と同じ入力形。経路ごとに必要な抽出だけを有効にする。
use super::{*, overlay::Handlers};

pub(super) fn params() -> Value {
    json!({"path": {}, "query": {}, "header": {}, "cookie": {}})
}

async fn ping() -> Response {
    App.service("ping", "A", "ping", params(), None).await
}

async fn users(Path(id): Path<String>) -> Response {
    let mut p = params();
    let Some(v) = number(&id).filter(|v| integer(v,f64::INFINITY)) else { return reply(0); };
    p["path"]["id"] = v;
    App.service("users", "A", "users", p, None).await
}

async fn body(req: Request) -> Response {
    let media = req.headers().get("content-type").and_then(|v| v.to_str().ok())
        .and_then(|v| v.split(';').next()).map(|v| v.trim().to_ascii_lowercase());
    let body = match http::json_body(req).await {
        Ok(value) => value,
        Err(status) => return status.into_response(),
    };
    let p = params();
    if media.as_deref()!=Some("application/json") || !body.as_ref().is_some_and(|v| v["name"].as_str().is_some_and(|s|(1..=50).contains(&s.chars().count())) && v["age"].as_f64().is_some_and(|a|a.fract()==0. && (0.0..=150.0).contains(&a))) { return reply(0); }
    App.service("body", "A", "body", p, body).await
}

async fn hooks() -> Response {
    let p = params();
    if let Err(r) = App.overlay_a_0("hooks", &p).await { return r; }
    if let Err(r) = App.overlay_b_1("hooks", &p).await { return r; }
    if let Err(r) = App.overlay_c_2("hooks", &p).await { return r; }
    App.service("hooks", "A", "hooks", p, None).await
}

async fn query(uri: Uri) -> Response {
    let mut n = None;
    let mut sort = None;
    for (key, value) in form_urlencoded::parse(uri.query().unwrap_or("").as_bytes()) {
        let slot = match key.as_ref() {
            "n" => &mut n, "sort" => &mut sort, _ => continue,
        };
        if slot.replace(Value::String(value.into_owned())).is_some() { return reply(0); }
    }
    let mut p = params();
    p["query"]["n"] = match n {Some(v) => match number(v.as_str().unwrap()) {Some(v)=>v,None=>return reply(0)},None=>json!(5)};
    p["query"]["sort"] = sort.unwrap_or_else(|| json!("asc"));
    if !integer(&p["query"]["n"],100.) || !matches!(p["query"]["sort"].as_str(),Some("asc"|"desc")) { return reply(0); }
    App.service("query", "A", "query", p, None).await
}

pub fn router() -> Router { router_n(N) }
pub fn router_n(n:usize) -> Router {
    let mut a = Router::new().route("/ping", get(ping))
        .route("/json", get(|| async { App.service("json","A","json",params(),None).await }))
        .route("/users/{id}", get(users)).route("/query", get(query))
        .route("/body", post(body)).route("/hooks", get(hooks));
    for i in 6..n { a = a.route(&format!("/z{i}"), get(ping)); }
    a
}
