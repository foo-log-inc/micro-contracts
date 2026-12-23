import Fastify from 'fastify'
import {Hono} from 'hono'
import {getRequestListener} from '@hono/node-server'
import http from 'node:http'
import {EventEmitter} from 'node:events'
import {Readable} from 'node:stream'
import fs from 'node:fs'
import {Session} from 'node:inspector/promises'
const paths=['/ping','/json','/users/42','/query?n=10&sort=desc','/body','/hooks','/users/abc','/ping','/users/42']
const data=Buffer.from(JSON.stringify({name:'bench',age:42,note:'a'.repeat(64)}))
const plain='text/plain; charset=utf-8',json='application/json; charset=utf-8'
let halt=false
function hook(){return !halt}
function hooks(){return hook()&&hook()&&hook()}
function id(s){return /^\d+$/.test(s)&&Number.isInteger(+s)&&+s>=1}
function query(q){const n=q.n??5,v=q.sort??'asc';return Number.isInteger(+n)&&n>=1&&n<=100&&(v==='asc'||v==='desc')}
function body(v){return typeof v?.name==='string'&&[...v.name].length>=1&&[...v.name].length<=50&&Number.isInteger(v.age)&&v.age>=0&&v.age<=150}
function answer(res,code){res.statusCode=code===0?400:200;res.setHeader('content-type',code===2?json:plain);res.end(code===2?JSON.stringify({ok:true}):code?'ok':'')}
function read(req,res){let total=0,s='';req.on('data',x=>{total+=x.length;if(total<=1048576)s+=x}).on('end',()=>{if(total>1048576){res.statusCode=413;res.end();return}try{answer(res,+body(JSON.parse(s)))}catch{answer(res,0)}})}
function nodeapp(b,n){
const fill=Function('p','switch(p){'+Array.from({length:n-6},(_,i)=>'case "/z'+(i+6)+'":').join('')+'return true;default:return false}')
return (r,s)=>{let p=r.url;let q=p.indexOf('?');if(q>=0)p=p.slice(0,q)
if(!b){if(r.method==='POST'&&p==='/body')return read(r,s);if(r.method==='GET'){if(p==='/ping')return answer(s,1);if(p==='/json')return answer(s,2);if(p.startsWith('/users/'))return answer(s,+id(p.slice(7)));if(p==='/query')return answer(s,+query(Object.fromEntries(new URLSearchParams(r.url.slice(q+1)))));if(p==='/hooks')return answer(s,+hooks());if(fill(p))return answer(s,1)}s.statusCode=404;return s.end()}
let value
if(p.includes('%')){let a;try{a=p.split('/').map(decodeURIComponent)}catch{return answer(s,0)}
if(a.length===3&&a[1]==='users'&&a[2]){p='/users';value=a[2]}else if(a.length===2&&!a[1].includes('/'))p='/'+a[1];else{s.statusCode=404;return s.end()}}
else if(p.startsWith('/users/')&&p.length>7&&p.indexOf('/',7)<0){value=p.slice(7);p='/users'}
const get=r.method==='GET'||r.method==='HEAD'
switch(p){case '/ping':if(get)return answer(s,1);break;case '/json':if(get)return answer(s,2);break;case '/hooks':if(get)return answer(s,+hooks());break;case '/body':if(r.method==='POST')return read(r,s);break;case '/users':if(!value){s.statusCode=404;return s.end()}if(get)return answer(s,+id(value));break;case '/query':if(get)return answer(s,+query(Object.fromEntries(new URLSearchParams(q<0?'':r.url.slice(q+1)))));break;default:if(!fill(p)){s.statusCode=404;return s.end()}if(get)return answer(s,1)}
s.statusCode=405;s.setHeader('allow',p==='/body'?'POST':'GET, HEAD');s.end()}}
async function create(n,j){
if(j<2)return nodeapp(j,n)
if(j===5){let a=new Hono()
a.get('/ping',c=>c.text('ok'));a.get('/json',c=>c.json({ok:true},200,{'content-type':json}));a.get('/users/:id',c=>id(c.req.param('id'))?c.text('ok'):c.text('',400))
a.get('/query',c=>query(c.req.query())?c.text('ok'):c.text('',400));a.post('/body',async c=>body(await c.req.json())?c.text('ok'):c.text('',400));a.get('/hooks',c=>hooks()?c.text('ok'):c.text('',400))
for(let i=6;i<n;i++)a.get('/z'+i,c=>c.text('ok'))
return getRequestListener(a.fetch)}
const app=Fastify()
app.setErrorHandler((e,r,s)=>s.code(e.statusCode??500).send(''))
if(j===4){
let ok=async()=>'ok'
app.get('/ping',ok);app.get('/json',async()=>({ok:true}))
app.get('/users/:id',{schema:{params:{type:'object',properties:{id:{type:'integer',minimum:1}},required:['id']}}},ok)
app.get('/query',{schema:{querystring:{type:'object',properties:{n:{type:'integer',minimum:1,maximum:100,default:5},sort:{type:'string',enum:['asc','desc'],default:'asc'}}}}},ok)
app.post('/body',{schema:{body:{type:'object',properties:{name:{type:'string',minLength:1,maxLength:50},age:{type:'integer',minimum:0,maximum:150}},required:['name','age']}}},ok)
app.get('/hooks',{onRequest:[async()=>{hook()},async()=>{hook()},async()=>{hook()}]},ok)
for(let i=6;i<n;i++)app.get('/z'+i,ok)
}else{
let {registerRoutes}=await import('./p'+n+'/routes.ts')
const A=Object.fromEntries(['ping','users','hooks','body','query',...Array.from({length:n-6},(_,i)=>'z'+(i+6))].map(k=>[k,()=>'ok']));A.json=()=>({ok:true})
registerRoutes(app,{A},{a:hook,b:hook,c:hook})}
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
const arg=process.argv[2],quick=arg==='quick'
if(arg==='server'){let j=+process.argv[3],fn=await create(process.env.LARGE==='1'?1000:10,j);(await import('./p'+(process.env.LARGE==='1'?1000:10)+'/validators.ts')).disable(j===3);http.createServer(fn).listen(19088,'127.0.0.1')}
else for(const n of [10,1000]){
let {disable}=await import('./p'+n+'/validators.ts')
let apps=[];for(let j=0;j<6;j++)apps.push(j===3?apps[2]:await create(n,j))
for(let rep=0;rep<(quick?1:5);rep++)for(let i of n===10?[0,1,2,3,4,5,6]:[7,8])for(let z=0;z<6;z++){
let j=(z+i+rep)%6;disable(j===3)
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
