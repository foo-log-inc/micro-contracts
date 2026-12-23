#![allow(unused,dead_code)]
mod profile;
mod hand;
mod http;mod overlay;
mod routes { include!("routes.rs"); include!("expose.rs"); }
mod many { include!("../p1000/routes.rs"); include!("expose.rs"); }
mod breakdown;
mod compare;
mod input;
#[cfg_attr(feature="large",path="../p1000/validators.rs")]
mod validators;
use std::{hint::black_box as bb,alloc::{GlobalAlloc,System,Layout},sync::atomic::{AtomicUsize,AtomicBool,Ordering::Relaxed},time::Instant};
use axum::{Router,extract::{Request,Path},body::{Body,Bytes,to_bytes},routing::{get,post},response::{Response,IntoResponse},http::{StatusCode,Uri}};
use serde_json::{Value,json};use tower::ServiceExt;
static BY:AtomicUsize=AtomicUsize::new(0);static AL:AtomicUsize=AtomicUsize::new(0);
struct Meter;
unsafe impl GlobalAlloc for Meter{unsafe fn alloc(&self,l:Layout)->*mut u8{BY.fetch_add(l.size(),Relaxed);AL.fetch_add(1,Relaxed);System.alloc(l)}
unsafe fn dealloc(&self,p:*mut u8,l:Layout){System.dealloc(p,l)}}
#[global_allocator] static M:Meter=Meter;
const N:usize=if cfg!(feature="large"){1000}else{10};
const PATHS:[&str;9]=["/ping","/json","/users/42","/query?n=10&sort=desc","/body","/hooks","/users/abc","/ping","/users/42"];
const DATA:&str=r#"{"name":"bench","age":42,"note":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"}"#;
fn reply(k:u8)->Response{match k{0=>StatusCode::BAD_REQUEST.into_response(),2=>([("content-type","application/json")],serde_json::to_vec(&json!({"ok":true})).unwrap()).into_response(),_=>"ok".into_response()}}
fn before()->bool{bb(true)}
fn hooks()->bool{before()&&before()&&before()}
struct App;
impl overlay::Handlers for App{
async fn overlay_a_0(&self,_:&str,_:&Value)->Result<(),Response>{before();Ok(())}
async fn overlay_b_1(&self,_:&str,_:&Value)->Result<(),Response>{before();Ok(())}
async fn overlay_c_2(&self,_:&str,_:&Value)->Result<(),Response>{before();Ok(())}
async fn service(&self,o:&str,_:&str,_:&str,p:Value,b:Option<Value>)->Response{bb((p,b));reply(if o=="json"{2}else{1})}}
fn valid_q(q:&str)->bool{let(mut n,mut sort)=(5,true);for (k,v) in form_urlencoded::parse(q.as_bytes()){match k.as_ref(){"n"=>n=v.parse().unwrap_or(0),"sort"=>sort=matches!(v.as_ref(),"asc"|"desc"),_=>()}}(1..=100).contains(&n)&&sort}
fn valid_b(b:&[u8])->bool{serde_json::from_slice::<Value>(b).is_ok_and(|v|v["name"].as_str().is_some_and(|s|(1..=50).contains(&s.chars().count()))&&v["age"].as_i64().is_some_and(|a|(0..=150).contains(&a)))}
async fn ping()->Response{reply(1)}async fn js()->Response{reply(2)}async fn user(id:&str)->Response{reply(valid_id(id) as u8)}
async fn query(q:&str)->Response{reply(valid_q(q) as u8)}
async fn body(r:Request)->Response{match to_bytes(r.into_body(),1048576).await{Ok(b)=>reply(valid_b(&b) as u8),Err(_)=>StatusCode::PAYLOAD_TOO_LARGE.into_response()}}
async fn hooked()->Response{reply(hooks() as u8)}
fn ax()->Router{ax_n(N)}
fn ax_n(n:usize)->Router{let mut a=Router::new().route("/ping",get(ping)).route("/json",get(js)).route("/users/{id}",get(|Path(id):Path<String>|async move{user(&id).await})).route("/query",get(|u:Uri|async move{query(u.query().unwrap_or("")).await})).route("/body",post(body)).route("/hooks",get(hooked));for i in 6..n{a=a.route(&format!("/z{i}"),get(ping))}a}
fn req(i:usize)->Request{let r=Request::builder().uri(PATHS[i]);if i==4{r.method("POST").header("content-type","application/json").body(Body::from(DATA)).unwrap()}else{r.body(Body::empty()).unwrap()}}
async fn timeit<F:std::future::Future<Output=u16>>(dur:u128,mut f:impl FnMut()->F)->[f64;3]{
let(t,b,l)=(Instant::now(),BY.load(Relaxed),AL.load(Relaxed));let mut n=0;
while t.elapsed().as_millis()<dur{for _ in 0..128{bb(f().await);}n+=128}
[t.elapsed().as_nanos() as f64/n as f64,(BY.load(Relaxed)-b)as f64/n as f64,(AL.load(Relaxed)-l)as f64/n as f64]}
#[tokio::main(flavor="current_thread")]
async fn main(){let args:Vec<_>=std::env::args().collect();let port=19088;
if args.get(1).map(String::as_str)==Some("breakdown"){breakdown::run().await;return}
if args.get(1).map(String::as_str)==Some("compare"){compare::run().await;return}
if args.get(1).map(String::as_str)==Some("profile"){profile::run().await;return}
let hand=hand::router();let axum=ax();let preset=routes::router(App);
if args.get(1).map(String::as_str)==Some("http"){return serve(match args[2].as_str(){"H"=>hand,"A"|"B"|"C"|"D"=>preset,_=>panic!("variant")},port).await;}
let quick=args.len()>2;
if quick {for s in ["42"," 42 ","+42","0X2a","0x10","1.0","1.","1.2","1e3",".5","0","-1","abc","","0x+1","NaN","1e-1","99999999999999999999","\u{feff}42","42\u{a0}","\u{3000}42","\u{85}42"] {let value=input::coerce("integer","",true,json!(s),false,Value::Null);assert_eq!(value,input::coerce_number(s),"BC {s}");let p=json!({"path":{"id":value},"query":{},"cookie":{},"header":{}});assert_eq!(valid_id(s),validators::validate_request("users",&p,None,None).is_ok(),"{s}");}}
for rep in 0..if quick{1}else{5}{for i in 0..7{for z in 0..3{let j=2+(z+rep+i)%3;
if args.get(1).map(String::as_str)==Some("focus") && (j==4 || (i!=0 && (N==1000 || i!=5))){continue}
let a=if j==4{&axum}else if j==3{&hand}else{&preset};
let run=||async{a.clone().oneshot(req(i)).await.unwrap().status().as_u16()};
let status=run().await;assert_eq!(status,if i==6{400}else{200},"i={i} j={j}");
if quick{println!("ok {i} {j}");continue}
let base=timeit(50,||async{bb(req(i));200}).await;
timeit(500,run).await;let t=timeit(1000,run).await;
println!("F {} {} {} {:.2} {:.1} {:.2} {:.2} {:.1} {:.2}",i+1,j,rep,t[0]-base[0],t[1]-base[1],t[2]-base[2],base[0],base[1],base[2]);}}}}

// S3 の型付き手本。製品には含めない。整数・16進・小数の受理と minimum=1。
fn valid_id(id: &str) -> bool { number(id).is_some_and(|n| integer(&n, f64::INFINITY)) }
fn integer(n: &Value, upper: f64) -> bool {
    n.as_f64().is_some_and(|x| x.fract() == 0. && x >= 1. && x <= upper)
}
fn number(id: &str) -> Option<Value> {
    let text = id.trim_matches(|c: char| (c.is_whitespace() && c != '\u{85}') || c == '\u{feff}');
    if let Some(hex) = text.strip_prefix("0x").or_else(|| text.strip_prefix("0X")) {
        if !hex.as_bytes().first()?.is_ascii_hexdigit() { return None; }
        return i64::from_str_radix(hex,16).ok().map(Value::from);
    }
    let whole = text.split_once('.').filter(|(_,f)| f.bytes().all(|b| b==b'0'))
        .map_or(text, |(w,_)| w);
    if let Ok(v) = whole.parse::<i64>() { return Some(v.into()); }
    if whole.len() != text.len() && !whole.trim_start_matches(['+', '-']).is_empty() { return None; }
    if !text.contains(['.', 'e', 'E']) { return None; }
    text.parse::<f64>().ok().filter(|x|x.is_finite()).map(Value::from)
}

async fn serve(app: Router, port: u16) {
    use std::io::Read;
    let listener = tokio::net::TcpListener::bind(("127.0.0.1",port)).await.unwrap();
    std::thread::spawn(|| {
        let mut input=std::io::stdin().lock();
        let mut byte=[0];
        while input.read_exact(&mut byte).is_ok() {
            println!("{} {}", BY.load(Relaxed), AL.load(Relaxed));
        }
    });
    println!("ready");
    loop {
        let (stream,_) = listener.accept().await.unwrap();
        stream.set_nodelay(true).unwrap();
        let service = app.clone();
        tokio::spawn(async move {
            let handle=hyper::service::service_fn(move |r:hyper::Request<hyper::body::Incoming>| {
                service.clone().oneshot(r.map(Body::new))
            });
            let _ = hyper::server::conn::http1::Builder::new()
                .serve_connection(hyper_util::rt::TokioIo::new(stream), handle).await;
        });
    }
}
