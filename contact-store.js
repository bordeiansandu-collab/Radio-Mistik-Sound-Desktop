'use strict'
const fs=require('node:fs'),path=require('node:path')
const {defaults,clean,target}=require('./links.js')
module.exports=function contactStore(directory,launch){
 const file=path.join(directory,'contact-links.json')
 function read(){
  try{return clean({...defaults,...JSON.parse(fs.readFileSync(file,'utf8'))})}
  catch(e){if(e.code==='ENOENT')return {...defaults};throw e}
 }
 function save(input){
  const json=JSON.stringify(clean(input),null,2)
  fs.writeFileSync(file+'.tmp',json,{encoding:'utf8',flush:true})
  fs.renameSync(file+'.tmp',file)
 }
 async function open(key,test){
  if(typeof key!=='string')throw Error('Link invalid')
  const url=target(key,test===undefined?read():{[key]:test})
  if(!url)return false
  await launch(url)
  return true
 }
 return {read,save,open}
}
