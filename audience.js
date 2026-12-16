'use strict'
const count=n=>Number.isSafeInteger(n)&&n>=0?n:
 typeof n==='string'&&/^\d+$/.test(n)&&Number.isSafeInteger(+n)?+n:null

function candidates(u){
 const list=[]
 const add=(path,parse,base=u.origin)=>list.push({url:base+path,parse})
 const path=u.pathname
 const slug=path.match(/^\/(?:listen|radio)\/([\w-]+)\//)?.[1]
 const match=url=>{try{const v=new URL(url,u.origin);return v.origin===u.origin&&v.pathname===path}catch{return false}}
 const azura=data=>{
  const rows=(Array.isArray(data)?data:[data]).filter(({station:s})=>s&&
   (slug?s.shortcode===slug||String(s.id)===slug:match(s.listen_url)||s.mounts?.some(m=>match(m.url))))
  return rows.length===1?count(rows[0].listeners?.current):null
 }
 const api='/api/nowplaying'+(slug?'/'+slug:'')
 if(slug){
  if(u.hostname==='radio-s.go.ro'&&u.port==='2443')add(api,azura,'https://radio-s.go.ro')
  add(api,azura)
 }
 const sid=u.searchParams.get('sid')||path.match(/^\/stream\/(\d+)\/?$/)?.[1]
 const shout=body=>{
  const id=body.streamid??body.sid
  if(sid&&id!=null&&String(id)!==sid)return null
  if(!sid&&!/^\/(?:;.*|stream\/?)?$/.test(path)&&body.streampath!==path)return null
  if(!sid&&body.streampath&&body.streampath!==path&&path!=='/'&&!path.startsWith('/;'))return null
  return count(body.currentlisteners)
 }
 if(sid&&/^\d+$/.test(sid))add('/stats?sid='+sid+'&json=1',shout)
 add('/status-json.xsl',data=>{
  const sources=[data.icestats?.source].flat().filter(Boolean)
  const rows=sources.filter(s=>{
   try{return (s.mount||new URL(s.listenurl,u.origin).pathname)===path&&!!(s.mount||s.listenurl)}catch{return false}
  })
  return rows.length===1?count(rows[0].listeners):null
 })
 if(!sid){
  add('/stats?json=1',shout)
  add('/statistics?json=1',data=>{
   const streams=data.streams?.filter(s=>s.streampath===path)
   return streams?.length===1?count(streams[0].currentlisteners):null
  })
 }
 if(!slug)add(api,azura)
 return list
}
let previous,controller
async function audience(url,request=fetch){
 controller?.abort()
 const job=controller=new AbortController()
 const timer=setTimeout(()=>job.abort(),11000)
 try{
  const u=new URL(url)
  if(!['http:','https:'].includes(u.protocol)||u.username||u.password)return null
  const list=candidates(u)
  if(previous?.source===url)list.sort((a,b)=>Number(b.url===previous.endpoint)-Number(a.url===previous.endpoint))
  for(const entry of list){
   if(job.signal.aborted)break
   try{
    const signal=AbortSignal.any([job.signal,AbortSignal.timeout(3000)])
    const r=await request(entry.url,{signal,redirect:'error',headers:{Accept:'application/json'}})
    if(!r.ok||/^(audio|video)\//i.test(r.headers.get('content-type')||'')){await r.body?.cancel();continue}
    const chunks=[]
    let size=0
    for await(const part of r.body){
     if((size+=part.length)>1048576)throw Error('Răspuns prea mare')
     chunks.push(part)
    }
    const value=entry.parse(JSON.parse(Buffer.concat(chunks).toString()))
    if(value!==null&&!job.signal.aborted){
     previous={source:url,endpoint:entry.url}
     return value
    }
   }catch{}
  }
 }catch{}finally{clearTimeout(timer)}
 return null
}
module.exports={audience,candidates}