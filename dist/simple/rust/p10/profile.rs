// 関数部分を単独で動かす。差の総和は実際のリクエスト時間と一致しない。
use super::*;
fn sample<T>(name: &str, rep: usize, mut work: impl FnMut() -> T) {
    for _ in 0..500 { bb(work()); }
    let start = Instant::now();
    let bytes = BY.load(Relaxed);
    let allocs = AL.load(Relaxed);
    let mut n = 0;
    while start.elapsed().as_millis() < 120 {
        for _ in 0..256 { bb(work()); }
        n += 256;
    }
    let t = start.elapsed().as_nanos() as f64 / n as f64;
    let b = (BY.load(Relaxed)-bytes) as f64/n as f64;
    let a = (AL.load(Relaxed)-allocs) as f64/n as f64;
    println!("P {name} {rep} {t:.2} {b:.1} {a:.2}");
}
pub async fn run() {
    let empty = hand::params();
    let user = json!({"path":{"id":42}, "query":{}, "header":{}, "cookie":{}});
    let query = json!({"path":{}, "query":{"n":10,"sort":"desc"}, "header":{}, "cookie":{}});
    let body: Value = serde_json::from_str(DATA).unwrap();
    let paths = [
        Router::new().route("/query",get(||async{StatusCode::OK})),
        Router::new().route("/query",get(|Path(v):Path<serde_json::Map<String,Value>>|async move{bb(v);StatusCode::OK})),
        Router::new().route("/users/{id}",get(||async{StatusCode::OK})),
        Router::new().route("/users/{id}",get(|Path(v):Path<String>|async move{bb(v);StatusCode::OK})),
        Router::new().route("/users/{id}",get(|Path(v):Path<serde_json::Map<String,Value>>|async move{bb(v);StatusCode::OK})),
    ];
    for rep in 0..5 {
        sample("S3_BC",rep,||input::coerce_number(bb("42")));
        sample("S3_hand",rep,||number(bb("42")));
        sample("S3_validate",rep,||validators::validate_request("users",bb(&user),None,None).unwrap());
        sample("S4_BC",rep,||{
            (input::param_1(Some(&[bb("10")])),input::param_2(Some(&[bb("desc")])))
        });
        sample("S4_hand",rep,||(number(bb("10")),Value::from(bb("desc"))));
        sample("S4_validate",rep,||validators::validate_request("query",bb(&query),None,None).unwrap());
        sample("S5_validate",rep,||validators::validate_request("body",bb(&empty),Some(bb(&body)),Some("application/json")).unwrap());
        sample("S3_params",rep,||{
            let mut p=hand::params();p["path"]["id"]=bb(Value::from(42));p
        });
        sample("S4_params",rep,||{
            let mut p=hand::params();p["query"]["n"]=bb(Value::from(10));p["query"]["sort"]=bb(Value::from("desc"));p
        });
        for k in 0..paths.len() {
            let j=(rep+k)%paths.len();
            let a=&paths[j];
            let run=||async { a.clone().oneshot(req(if j<2 {3} else {2})).await.unwrap().status().as_u16() };
            assert_eq!(run().await,200);
            timeit(50,run).await;
            let t=timeit(150,run).await;
            let label=["S4_none","S4_map","S3_none","S3_string","S3_map"][j];
            println!("P {label} {rep} {:.2} {:.1} {:.2}",t[0],t[1],t[2]);
        }
    }
}
