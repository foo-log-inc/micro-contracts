// 計測専用。固定表の素の処理と、入力規則を共有した場合の差を測る。
// 前提は10経路の同一Request。service・4区分の組立は生成側だけに残す。
// 代表入力で受理結果を照合する。全入力の等価性は保証しない。
use super::*;

async fn corrected_body(r: Request) -> Response {
    let ct=r.headers().get("content-type").cloned();
    let b=match http::json_body(r).await {Ok(b)=>b,Err(e)=>return e.into_response()};
    let media=input::body_media(b.is_some(),ct.as_ref().and_then(|v|v.to_str().ok())).media;
    reply((media.as_deref()==Some("application/json") && b.is_some_and(|v|
        v["name"].as_str().is_some_and(|s|(1..=50).contains(&s.chars().count())) &&
        v["age"].as_f64().is_some_and(|a|a.fract()==0. && (0.0..=150.0).contains(&a)))) as u8)
}
async fn corrected_query(u: Uri)->Response {
    let (mut n,mut sort)=(http::QueryValues::default(),http::QueryValues::default());
    for (key,v) in form_urlencoded::parse(u.query().unwrap_or("").as_bytes()){
        match key.as_ref(){"n"=>n.push(v),"sort"=>sort.push(v),_=>()}
    }
    let ok=n.convert(input::param_1).is_some_and(|v|integer(&v,100.)) &&
        sort.convert(input::param_2).is_some_and(|v|matches!(v.as_str(),Some("asc"|"desc")));
    reply(ok as u8)
}
fn router(shared:bool)->Router {
    let mut a=Router::new().route("/ping",get(ping)).route("/json",get(js)).route("/hooks",get(hooked));
    a=if shared {
        a.route("/users/{id}",get(|Path(id):Path<String>|async move{reply(integer(&input::coerce_number(&id),f64::INFINITY) as u8)}))
        .route("/query",get(corrected_query)).route("/body",post(corrected_body))
    } else {
        a.route("/users/{id}",get(|Path(id):Path<String>|async move{reply(id.parse::<i64>().is_ok_and(|v|bb(v)>=1) as u8)}))
        .route("/query",get(|u:Uri|async move{query(u.query().unwrap_or("")).await})).route("/body",post(body))
    };
    for i in 6..10 {a=a.route(&format!("/z{i}"),get(ping));} a
}
pub async fn run(){
    let apps=[("bare",router(false)),("shared",router(true)),("generated",routes::router(App))];
    for (path,data,ct) in [("/users/0x2A","",""),("/users/abc","",""),("/query?n=1&n=2","",""),("/query","",""),("/body",r#"{"name":"a","age":1.0}"#,"application/json"),("/body",DATA,"text/plain")]{
        let mut status=Vec::new();
        for (_,a) in &apps {
            let r=Request::builder().uri(path);
            let r=if data.is_empty(){r.body(Body::empty())}else{r.method("POST").header("content-type",ct).body(Body::from(data))}.unwrap();
            status.push(a.clone().oneshot(r).await.unwrap().status().as_u16());
        }
        println!("check {path} {ct} {status:?}");
        assert_eq!(status[1],status[2]);
    }
    for rep in 0..10 {
        for i in 2..=4 {
            let base=timeit(50,||async{bb(req(i));200}).await;
            for k in 0..3 {
                let (label,a)=&apps[(rep+i+k)%3];
                let run=||async{a.clone().oneshot(req(i)).await.unwrap().status().as_u16()};
                assert_eq!(run().await,200);
                timeit(500,run).await;
                let t=timeit(1000,run).await;
                println!("P S{}_{label} {rep} {:.2} {:.1} {:.2}",i+1,t[0]-base[0],t[1]-base[1],t[2]-base[2]);
            }
        }
    }
}
