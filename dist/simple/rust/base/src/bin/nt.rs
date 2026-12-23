use ntex::{http::{HttpService,Request,Response},SharedCfg};
#[ntex::main]
async fn main()->std::io::Result<()> {
 let n=std::env::args().nth(1).unwrap().parse().unwrap();
 ntex::server::build().workers(n)
 .bind("s1","127.0.0.1:19088",SharedCfg::new("s1"),async |_| {
 HttpService::new(async |_:Request| Ok::<_,std::io::Error>(Response::Ok().body("ok")))
 })?.run().await
}
