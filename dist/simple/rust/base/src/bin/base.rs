use tokio::{net::TcpListener,io::{AsyncReadExt,AsyncWriteExt}};
use hyper::{Request,Response,body::{Incoming,Bytes},server::conn::http1,service::service_fn};
use hyper_util::rt::TokioIo;
use http_body_util::Full;
use socket2::{Socket,Domain,Type};
use std::convert::Infallible;
fn main(){
 let mode=std::env::args().nth(1).unwrap();
 let n:usize=std::env::args().nth(2).unwrap().parse().unwrap();
 std::thread::scope(|s|{for _ in 0..n{
 s.spawn(||tokio::runtime::Builder::new_current_thread().enable_all().build().unwrap().block_on(run(&mode)));
 }});
}
async fn run(mode:&str){
 let sock=Socket::new(Domain::IPV4,Type::STREAM,None).unwrap();
 sock.set_reuse_address(true).unwrap();
 sock.set_reuse_port(true).unwrap();
 sock.set_nonblocking(true).unwrap();
 sock.bind(&"127.0.0.1:19088".parse::<std::net::SocketAddr>().unwrap().into()).unwrap();
 sock.listen(1024).unwrap();
 let l=TcpListener::from_std(sock.into()).unwrap();
 loop{
 let(mut c,_)=l.accept().await.unwrap();
 c.set_nodelay(true).unwrap();
 let tcp=mode=="tcp";let tuned=mode=="tuned";
 tokio::spawn(async move{
 if tcp{
 let mut b=[0;4096];
 while let Ok(1..)=c.read(&mut b).await{
 if c.write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\nok").await.is_err(){break}
 }
 }else if tuned{
 let _=http1::Builder::new().writev(false).serve_connection(TokioIo::new(c),
 service_fn(|_:Request<Incoming>| std::future::ready(Ok::<_,Infallible>(Response::new(Full::new(Bytes::from_static(b"ok"))))))).await;
 }else{
 let _=http1::Builder::new().serve_connection(TokioIo::new(c),service_fn(|r:Request<Incoming>| async move{
 let _req=r.map(axum_core::body::Body::new);
 Ok::<_,Infallible>(Response::new(axum_core::body::Body::from("ok")))
 })).await;
 }
 });
 }
}
