use axum::response::Response;
use serde_json::Value;
use std::future::Future;

pub trait Handlers: Send + Sync + 'static {
    fn overlay_a_0(&self, operation: &str, params: &Value)
        -> impl Future<Output = Result<(), Response>> + Send;
    fn overlay_b_1(&self, operation: &str, params: &Value)
        -> impl Future<Output = Result<(), Response>> + Send;
    fn overlay_c_2(&self, operation: &str, params: &Value)
        -> impl Future<Output = Result<(), Response>> + Send;

    fn service(&self, operation: &str, service: &str, method: &str,
        params: Value, body: Option<Value>) -> impl Future<Output = Response> + Send;
}

pub async fn apply_0(handlers: &impl Handlers, operation: &str, params: &Value)
    -> Result<(), Response>
{
    handlers.overlay_a_0(operation, params).await
}
pub async fn apply_1(handlers: &impl Handlers, operation: &str, params: &Value)
    -> Result<(), Response>
{
    handlers.overlay_b_1(operation, params).await
}
pub async fn apply_2(handlers: &impl Handlers, operation: &str, params: &Value)
    -> Result<(), Response>
{
    handlers.overlay_c_2(operation, params).await
}
