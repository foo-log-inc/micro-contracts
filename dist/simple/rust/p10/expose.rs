// 生成された関数は同じモジュール内から参照。経路登録数と分岐数を独立に選ぶ。
pub fn measured(table: &[(&str,&str,usize)], direct: bool) -> Router {
    let app = Arc::new(super::App);
    if direct {
        http::router(table, move |_, path, req| {
            let app = app.clone();
            async move { operation_1(app.as_ref(), path, req).await.unwrap_or_else(|r|r) }
        })
    } else {
        http::router(table, move |id, path, req| {
            let app = app.clone();
            async move { dispatch(app.as_ref(), id, path, req).await.unwrap_or_else(|r|r) }
        })
    }
}
pub fn sizes(label:&str) {
    use std::mem::size_of_val;
    let app = super::App;
    let make = || Value::Object(Default::default());
    let op = operation_1(&app, make(), super::req(0));
    let d = dispatch(&app, super::bb(1), make(), super::req(0));
    println!("size {label} operation={} dispatch={}",size_of_val(&op),size_of_val(&d));
}
pub fn no_path(table:&[(&str,&str,usize)]) -> Router {
    let app = Arc::new(super::App);
    let mut router=Router::new();
    for &(verb,path,_) in table {
        let app=app.clone();
        router=router.route(path, axum::routing::on(http::method(verb),move |req: Request| {
            let app=app.clone();
            async move {
                operation_1(app.as_ref(),Value::Object(Default::default()),req).await.unwrap_or_else(|r|r)
            }
        }));
    }
    router
}
