use super::*;
use overlay::Handlers;
use std::sync::Arc;


pub async fn run() {
    routes::sizes("10");
    many::sizes("1000");
    for n in [1000,10] {
        let extra: Vec<_>=(6..n).map(|i|format!("/z{i}")).collect();
        let mut table=vec![("get","/users/{id}",0),("get","/ping",1),("get","/json",2),
            ("get","/query",3),("post","/body",4),("get","/hooks",5)];
        table.extend(extra.iter().enumerate().map(|(i,p)|("get",p.as_str(),i+6)));
        let apps=[
            ("original", if n==10 {routes::router(App)}else{many::router(App)}),
            ("match10",routes::measured(&table,false)),
            ("match1000",many::measured(&table,false)),
            ("direct",many::measured(&table,true)),
            ("no_path",many::no_path(&table)),
            ("hand",hand::router_n(n)),
            ("axum",ax_n(n)),
            ("ordered",ordered(n,false)),
            ("on",ordered(n,true)),
        ];
        let mut expected=None;
        for (label,a) in &apps {
            let res=a.clone().oneshot(req(0)).await.unwrap();
            let (parts,body)=res.into_parts();
            let bytes=to_bytes(body,1024).await.unwrap();
            assert_eq!(bytes.as_ref(),b"ok");
            let observed=(parts.status,parts.headers,bytes);
            if let Some(ref want)=expected{assert_eq!(want,&observed,"{label}");}
            else {println!("response {n} {:?}",observed); expected=Some(observed);}
        }
        let shared=hand::params();
        if n==10 {
            for rep in 0..10 {
                let base=timeit(50,||async{bb(req(5));200}).await;
                for k in 0..3 {
                    let (label,a)=&apps[[0,5,6][(rep+k)%3]];
                    let run=||async{a.clone().oneshot(req(5)).await.unwrap().status().as_u16()};
                    assert_eq!(run().await,200);
                    timeit(100,run).await;
                    let t=timeit(350,run).await;
                    println!("P hooks_{label} {rep} {:.2} {:.1} {:.2}",t[0]-base[0],t[1]-base[1],t[2]-base[2]);
                }
            }
        }
        for rep in 0..10 {
            let fresh=timeit(75,||async{bb(hand::params());200}).await;
            let cloned=timeit(75,||async{bb(bb(&shared).clone());200}).await;
            for (label,t) in [("fresh",fresh),("cloned",cloned)] {println!("P {n}_{label} {rep} {:.2} {:.1} {:.2}",t[0],t[1],t[2]);}
            let base=timeit(50,||async{bb(req(0));200}).await;
            for k in 0..apps.len(){
                let (label,a)=&apps[(rep+k)%apps.len()];
                let run=||async{a.clone().oneshot(req(0)).await.unwrap().status().as_u16()};
                assert_eq!(run().await,200);
                timeit(100,run).await;
                let t=timeit(350,run).await;
                println!("P {n}_{label} {rep} {:.2} {:.1} {:.2}",t[0]-base[0],t[1]-base[1],t[2]-base[2]);
            }
        }
    }
}

// /ping 以外は ax_n と同じ。生成順に揃え、次に /ping の登録関数だけを替える。
fn ordered(n:usize,use_on:bool)->Router {
    let route = if use_on {axum::routing::on(http::method("get"),ping)} else {get(ping)};
    let mut a=Router::new().route("/users/{id}",get(|Path(id):Path<String>|async move{user(&id).await}))
        .route("/ping",route).route("/json",get(js))
        .route("/query",get(|u:Uri|async move{query(u.query().unwrap_or("")).await}))
        .route("/body", post(body)).route("/hooks",get(hooked));
    for i in 6..n {a=a.route(&format!("/z{i}"),get(ping));}
    a
}
