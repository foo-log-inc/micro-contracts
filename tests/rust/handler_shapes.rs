mod routes { include!(concat!(env!("RUST_PRESET_DIR"), "/routes.rs")); }
pub mod overlay { include!(concat!(env!("RUST_PRESET_DIR"), "/overlay.rs")); }
pub mod http { include!(concat!(env!("RUST_PRESET_DIR"), "/http.rs")); }
mod input { include!(concat!(env!("RUST_PRESET_DIR"), "/input/mod.rs")); }
mod validators { include!(concat!(env!("RUST_PRESET_DIR"), "/validators.rs")); }

use axum::{body::Body, extract::Request, http::StatusCode, response::Response};
use input::ssotcheck::WireValue as Wire;
use overlay::*;
use serde_json::{json, Value};
use std::sync::{Arc, Mutex};
use tower::ServiceExt;

#[derive(Clone)]
struct App(Value, Arc<Mutex<Vec<&'static str>>>);

fn strings(items: &[Wire]) -> Value {
    Value::Array(items.iter().map(|v| match v {
        Wire::Str(s) => json!(s),
        _ => panic!("文字列以外の引数"),
    }).collect())
}

impl Handlers for App {
    async fn before_collect_0_0(&self, p: Hook0_0) -> overlay::Result<std::result::Result<(), Response>> {
        self.1.lock().unwrap().push("collect");
        assert_eq!(strings(&p.header_x_list), self.0["X-List"]);
        assert_eq!(strings(&p.query_tags), self.0["tags"]);
        assert_eq!(strings(&p.cookie_keys), self.0["keys"]);
        Ok(Ok(()))
    }
}

impl ServiceShapes0 for App {
    async fn entries_0(&self, p: Input0) -> overlay::Result<Response> {
        self.1.lock().unwrap().push("entries");
        assert_eq!(strings(&p.path_ids), self.0["ids"]);
        assert_eq!(strings(&p.query_tags), self.0["tags"]);
        assert_eq!(strings(&p.cookie_keys), self.0["keys"]);
        let rows = p.body.rows;
        assert!(matches!(rows[0][0].score, Some(Wire::Null)));
        assert!(matches!(rows[0][0].extra, Some(Wire::Row(_))));
        assert!(rows[0][1].label.is_none());
        assert!(rows[0][1].score.is_none());
        assert!(rows[1].is_empty());
        Ok(http::response(StatusCode::NO_CONTENT, None))
    }
}

#[tokio::test]
async fn handler_shapes() {
    let cases: Vec<Value> = serde_json::from_str(include_str!("../fixtures/handler-shapes/http.json")).unwrap();
    for case in cases {
        let app = App(case["params"].clone(), Arc::default());
        let mut req = Request::builder().method(case["method"].as_str().unwrap()).uri(case["url"].as_str().unwrap());
        for (k, v) in case["headers"].as_object().unwrap() {
            req = req.header(k, v.as_str().unwrap());
        }
        let request = req.body(Body::from(case["body"].to_string())).unwrap();
        let res = routes::router(app.clone()).oneshot(request).await.unwrap();
        assert_eq!(json!(res.status().as_u16()), case["status"]);
        assert_eq!(json!(*app.1.lock().unwrap()), case["calls"]);
    }
}
