'use strict'
const fs=require('node:fs'),path=require('node:path')
const {defaults,clean,target}=require('./links.js')
module.exports=function contactStore(directory,launch,legacy=[]){
 const file=path.join(directory,'contact-links.json')
 function parse(f){
  try{
   if(fs.statSync(f).size>5000000)return null
   const obj=JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''))
   return obj?.contacts||obj
  }catch{return null}
 }
 function read(){
  const raw=parse(file)
  const result={...defaults}
  const missing=new Set(Object.keys(defaults))
  function merge(obj){
   if(!obj||typeof obj!=='object')return
   for(const k of missing){
    if(typeof obj[k]!=='string'||!obj[k].trim()&&!(k==='email'&&obj.version===2))continue
    try{result[k]=clean({...defaults,[k]:obj[k]})[k];missing.delete(k)}catch{}
   }
  }
  merge(raw)
  if(missing.size){
   for(const dir of [directory,...legacy]){
    if(dir!==directory)merge(parse(path.join(dir,'contact-links.json')))
    for(const name of ['backup.json','backup-anterior.json']){
     if(!missing.size)break
     merge(parse(path.join(dir,name)))
    }
   }
  }
  return result
 }
 function save(input){
  const json=JSON.stringify({...clean(input),version:2},null,2)
  const temp=file+'.'+require('crypto').randomUUID()+'.tmp'
  fs.writeFileSync(temp,json,{flag:'wx',encoding:'utf8',flush:true})
  fs.renameSync(temp,file)
 }
 function migrate(){
  const raw=parse(file)
  if(raw?.version===2)return
  const values=read()
  if(fs.existsSync(file))fs.copyFileSync(file,file+'.pre-services-'+Date.now())
  save(values)
 }
 async function open(key,test){
  if(typeof key!=='string')throw Error('Link invalid')
  const url=target(key,test===undefined?read():{[key]:test})
  if(!url)return false
  await launch(url)
  return true
 }
 return {read,save,open,migrate}
}
