import {renderPreset} from '../src/generator/preset.ts'
import fs from 'node:fs'
import path from 'node:path'
const n=+process.argv[2]
const overlays=['a','b','c'].map(name=>({name,key:name,parameters:[]}))
function p(name,loc,schema,def=null){return {name,in:loc,schema,kind:schema.type,itemKind:'',required:loc==='path',hasDefault:def!==null,defaultValue:def,effectiveExplode:loc==='query',nullable:false}}
let names=['ping','json','users','query','body','hooks']
const routes=Array.from({length:n},(_,i)=>{
let k=names[i]??'z'+i
return {operationId:k,path:'/'+k+(i===2?'/{id}':''),method:i===4?'post':'get',service:'A',serviceMethod:k,parameters:i===2?[p('id','path',{type:'integer',minimum:1})]:i===3?[p('n','query',{type:'integer',minimum:1,maximum:100},5),p('sort','query',{type:'string',enum:['asc','desc']},'asc')]:[],overlays:i===5?['a','b','c']:[],responses:[{status:'200'}],body:i===4?{required:true,content:[{mediaType:'application/json',schema:{type:'object',required:['name','age'],properties:{name:{type:'string',minLength:1,maxLength:50},age:{type:'integer',minimum:0,maximum:150}}}}]}:undefined}
})
for(const lang of process.argv[3].split(','))for(const part of ['routes','overlay','validators']){
const ext={ts:'ts',rust:'rs',go:'go'}[lang]
const dir='dist/simple/'+lang+'/p'+n
const output=dir+'/'+part+'.'+ext
await renderPreset({preset:lang,part,output,id:part,config:{modulePath:'simple/p'+n}},{routes,overlays,schemas:{},moduleName:'simple'},'.',(f,c)=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,c)})
}


