import Fastify from 'fastify'
import {EventEmitter} from 'node:events'
import {Readable} from 'node:stream'
import fs from 'node:fs'
import {Session} from 'node:inspector/promises'
const paths=['/ping','/json','/users/42','/query?n=10&sort=desc','/body','/hooks','/users/abc','/ping','/users/42']
const data=Buffer.from(JSON.stringify({name:'bench',age:42,note:'a'.repeat(64)}))
const plain='text/plain; charset=utf-8',json='application/json; charset=utf-8'
let halt=false
function hook(){return !halt}
async function create(n,j){
const app=Fastify()
app.setErrorHandler((e,r,s)=>s.code(e.statusCode??500).send(''))
if(j===4){
 const {param0,param1,param2,bodyMedia}=await import('./p'+n+'/input.js')
 const {validators}=await import('./p'+n+'/checks/index.js')
 const {invalidInput}=await import('./p'+n+'/http.ts')
 const check=(id,value)=>{if(validators[id](value).length) invalidInput()}
 function empty(req){if(req.body!==undefined) invalidInput()}
 const A={ping:()=>'ok',json:()=>({ok:true}),users:()=>'ok',query:()=>'ok',body:()=>'ok',hooks:()=>'ok'}
 app.get('/ping',async(req,reply)=>{empty(req);return reply.code(200).send(await A.ping({},req.body,req))})
 app.get('/json',async(req,reply)=>{empty(req);return reply.code(200).send(await A.json({},req.body,req))})
 app.get('/users/:id',async(req,reply)=>{
   const params={path:{id:param0(req.params.id)}}
   check('check1@1.0.0',params)
   empty(req)
   return reply.code(200).send(await A.users(params,req.body,req))
 })
 app.get('/query',async(req,reply)=>{
   const {n,sort}=req.query
   const params={query:{n:param1(n),sort:param2(sort)}}
   check('check2@1.0.0',params)
   empty(req)
   return reply.code(200).send(await A.query(params,req.body,req))
 })
 app.post('/body',async(req,reply)=>{
   if(bodyMedia(req.body!==undefined,req.headers['content-type']).media!=='application/json') invalidInput()
   check('check3@1.0.0',req.body)
   return reply.code(200).send(await A.body({},req.body,req))
 })
 const hooks={a:hook,b:hook,c:hook}
 app.get('/hooks',{async onRequest(req,reply){
   await hooks.a(req,reply,{}); if(reply.sent)return reply
   await hooks.b(req,reply,{}); if(reply.sent)return reply
   await hooks.c(req,reply,{}); if(reply.sent)return reply
 }},async(req,reply)=>{empty(req);return reply.code(200).send(await A.hooks({},req.body,req))})
 for(let i=6;i<n;i++)app.get('/z'+i,async(req,reply)=>{empty(req);return reply.code(200).send(await A.ping({},req.body,req))})
}else{
let {registerRoutes}=await import('./p'+n+'/routes.ts')
const A=Object.fromEntries(['ping','users','hooks','body','query',...Array.from({length:n-6},(_,i)=>'z'+(i+6))].map(k=>[k,()=>'ok']));A.json=()=>({ok:true})
registerRoutes(app,{A},{a:hook,b:hook,c:hook})}
if(process.argv[2]==="http")return app
await app.ready();return app.server.listeners('request')[0].bind(app.server)}
const headers={host:'localhost'}
class Sink extends EventEmitter{
statusCode=200;headersSent=false;writableEnded=false;done=null;socket={};values={}
getHeader(k){return this.values[k]}setHeader(k,v){this.values[k]=v;return this}removeHeader(k){delete this.values[k]}getHeaders(){return this.values}hasHeader(k){return k in this.values}
writeHead(c){this.statusCode=c;this.headersSent=true;return this}write(){return true}
end(x){this.writableEnded=true;this.emit('finish');this.done(this.statusCode)}
}
function request(i){const post=i===4,r=post?Readable.from([data]):new EventEmitter()
return Object.assign(r,{url:paths[i],method:post?'POST':'GET',headers:post?{...headers,'content-type':'application/json','content-length':String(data.length)}:headers,rawHeaders:post?['Host','localhost','Content-Type',json,'Content-Length',String(data.length)]:['Host','localhost'],socket:{remoteAddress:'127.0.0.1'},httpVersion:'1.1',httpVersionMajor:1,complete:true})}
if(process.argv[2]==="http"){
 const app=await create(Number(process.env.ROUTE_COUNT ?? 10),process.argv[3]==="H"?4:2)
 await app.listen({host:"127.0.0.1",port:19088})
 console.log("ready")
 if(process.argv[4]==="check"){
  try {for(const i of [0,2,3,4,5,6]){
   const res=await fetch("http://127.0.0.1:19088"+paths[i],i===4?{method:"POST",body:data,headers:{"content-type":"application/json"}}:{})
   const result=await res.text();console.log(process.argv[3],i+1,res.status,result)
   if(i===6?res.status!==400:res.status!==200||result!=="ok")throw Error(paths[i])
  }}finally{await app.close()}
 }
}else{
const arg=process.argv[2],quick=arg==='quick'
for(const n of (process.argv[3]?[+process.argv[3]]:[10,1000])){
let apps=[];for(const j of [2,4])apps[j]=await create(n,j)
for(let rep=0;rep<(quick?1:5);rep++)for(let i of n===10?[0,1,2,3,4,5,6]:[7,8])for(let z=0;z<2;z++){
let j=2+2*((z+i+rep)%2)
let r=request(i),s=new Sink(),fn=apps[j]
function run(){s.statusCode=200;s.headersSent=s.writableEnded=false;s.removeAllListeners();s.values={};let req=i===4?request(i):r
return new Promise((resolve,reject)=>{s.done=resolve;fn(req,s)})}
let status=await run();if(status!==(i===6&&j!==3?400:200))throw Error([i,j,status].join())
if(quick){console.log('ok',i,j);continue}
if(arg==='alloc'){
 const session=new Session();session.connect()
 const sample=async base=>{
  for(let k=0;k<64;k++)if(base)r=request(i);else await run()
  await session.post('HeapProfiler.startSampling',{samplingInterval:1,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true})
  for(let k=0;k<64;k++)if(base)r=request(i);else await run()
  const {profile}=await session.post('HeapProfiler.stopSampling')
  return [profile.samples.reduce((s,x)=>s+x.size,0)/64,profile.samples.length/64]
 }
 const b=i===4?await sample(true):[0,0],a=await sample(false)
 session.disconnect();console.log('A',i+1,j,rep,a[0]-b[0],a[1]-b[1],...b);continue
}
async function measure(ms,base=false){let c=0,t=performance.now(),d=0
do{for(let k=0;k<64;k++){if(base){r=request(i)}else await run()}c+=64;d=performance.now()-t;if((c&2047)===0)await new Promise(setImmediate)}while(d<ms)
return [d*1e6/c,c]}
let base=i===4?(await measure(100,true))[0]:0
let warm=await measure(250),warm2=await measure(250);let gap=Math.abs(warm[0]-warm2[0]);let longer=gap>Math.min(warm[0],warm2[0])*0.05;if(longer)await measure(1500)
let x=await measure(500),y=await measure(500);let first=[(x[0]*x[1]+y[0]*y[1])/(x[1]+y[1])]
fs.writeSync(1,['F',i+1,j,rep,first[0]-base,base,x[0],y[0],Number(longer)].join(' ')+'\n')
}}

}
