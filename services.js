'use strict'
function address(value){
 if(typeof value!=='string'||value.length>4096)throw Error('Adresă invalidă')
 const u=new URL(value)
 if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw Error('Protocol invalid')
 return u
}
async function request(url,mode){
 const u=address(url)
 if(mode==='icon')url=new URL('/favicon.ico',u.origin).href
 const r=await fetch(url,{signal:AbortSignal.timeout(7500),redirect:'error',headers:{}})
 if(!r.ok){await r.body?.cancel();throw Error('HTTP '+r.status)}
 const type=r.headers.get('content-type')?.split(';')[0]||''
 if(mode==='probe'){
  const reader=r.body.getReader()
  try{return !(await reader.read()).done&&!/text\/html/i.test(type)}finally{await reader.cancel()}
 }
 let length=0,chunks=[]
 for await(const part of r.body){
  if((length+=part.length)>2097152)throw Error('Răspuns prea mare')
  chunks.push(part)
 }
 const buf=Buffer.concat(chunks)
 if(['icon','image'].includes(mode)){
  if(!/^image\/(jpeg|gif|webp|png|x-icon|vnd.microsoft.icon)$/i.test(type))throw Error('Imagine invalidă')
  return 'data:'+type+';base64,'+buf.toString('base64')
 }
 const data=JSON.parse(buf.toString())
 if(mode==='listeners'){
  const n=data.listeners?.current??data.currentlisteners??data.listeners??data.count
  return /^\d+$/.test(String(n))&&Number.isSafeInteger(+n)?+n:null
 }
 const asSong=x=>{
  const s=x?.now_playing?.song||x?.song||x||{}
  return {live:x?.live?.is_live===true,title:String(s.title||s.text||'').slice(0,512),artist:String(s.artist||'').slice(0,512),dj:String(x?.live?.streamer_name||x?.dj||'').slice(0,100),art:s.art}
 }
 const load=async x=>{
  const row=asSong(x)
  if(row.art)try{
   const link=new URL(row.art,u)
   row.art=link.origin===u.origin?await request(link.href,'image'):''
  }catch{row.art=''}
  return row
 }
 if(mode==='history'){
  const list=data.song_history||data.history||data
  if(!Array.isArray(list))throw Error('Istoric invalid')
  return Promise.all(list.slice(0,6).map(load))
 }
 return load(data)
}
module.exports=handle=>handle('service',(_,mode,url)=>{
 if(!['probe','image','icon','listeners','history','meta'].includes(mode))throw Error('Serviciu invalid')
 return request(url,mode)
})
