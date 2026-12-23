import Fastify from 'fastify'
let halt=false
function hook(){return !halt}
async function create(n,j){
const app=Fastify({keepAliveTimeout:5000})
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
return app}
const server=await create(Number(process.env.ROUTE_COUNT??10),process.argv[2]==='H'?4:2)
await server.listen({host:'127.0.0.1',port:Number(process.env.PORT??19088)})
console.log('ready')
