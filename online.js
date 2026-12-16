'use strict'
const {picture,parse}=require('./metadata')
const {pipeline}=require('node:stream/promises')
const crypto=require('node:crypto')
function fields(raw){
 const s=new TextDecoder().decode(raw)
 const line=s.includes('�')?new TextDecoder('windows-1252').decode(raw):s
 const value=k=>line.match(new RegExp(k+"=['\x22](.*?)['\x22];",'i'))?.[1]?.trim()||''
 const song=value('StreamTitle').slice(0,512)
 const [artist,...rest]=song.split(/\s+[-–]\s+/)
 return {artist:rest.length?artist:'',title:rest.length?rest.join(' – '):song,cover:value('StreamCover')||value('StreamArtwork')||(/\.(png|jpe?g|webp|gif)(\?|$)/i.test(value('StreamUrl'))?value('StreamUrl'):'')}
}
async function* strip(stream,interval,emit){
 let left=interval,block=null,offset=0
 for await(const part of stream){
  let i=0
  while(i<part.length){
   if(left){
    const n=Math.min(left,part.length-i)
    yield part.subarray(i,i+n);left-=n;i+=n
   }else if(!block){
    const n=part[i++]*16
    if(!n)left=interval
    else{block=Buffer.alloc(n);offset=0}
   }else{
    const n=Math.min(block.length-offset,part.length-i)
    block.set(part.subarray(i,i+n),offset);i+=n;offset+=n
    if(offset===block.length){emit(fields(block));block=null;left=interval}
   }
  }
 }
}
async function cover(value,base,signal){
 if(!value)return ''
 const u=new URL(value,base)
 if(u.origin!==new URL(base).origin||u.username||u.password)return ''
 const r=await fetch(u,{redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(4500)])})
 if(!r.ok||!/^image\//i.test(r.headers.get('content-type'))){await r.body?.cancel();return ''}
 const chunks=[];let size=0
 for await(const b of r.body){if((size+=b.length)>4194304)return '';chunks.push(b)}
 return picture(Buffer.concat(chunks))
}
module.exports=function register(handle,listening){
 let entry
 handle('online',async(e,value,id)=>{
  const u=new URL(value)
  if(!['http:','https:'].includes(u.protocol)||u.username||u.password||value.length>8192)throw Error('URL invalid')
  const path='/'+crypto.randomBytes(24).toString('hex')
  entry?.artwork?.abort()
  entry={path,url:u.href,id,sender:e.sender}
  return 'http://127.0.0.1:'+(await listening)+path
 })
 return async(req,res)=>{
  const current=entry
  if(!current||current.path!==req.url||req.method!=='GET')return res.writeHead(404).end()
  const abort=new AbortController(),signal=abort.signal
  res.on('close',()=>abort.abort())
  try{
   const r=await fetch(current.url,{headers:{'Icy-MetaData':'1'},signal})
   if(!r.ok||!r.body)throw Error('Flux indisponibil')
   const interval=Number(r.headers.get('icy-metaint'))
   const stationName=r.headers.get('icy-name')?.slice(0,200)||''
   let seq=0
   function publish(t){
    const ticket=++seq
    const send=data=>{if(entry===current&&!current.sender.isDestroyed()&&ticket===seq)current.sender.send('song',current.id,{stationName,...data})}
    send(t)
    current.artwork?.abort()
    if(t.cover){
     current.artwork=new AbortController()
     cover(t.cover,r.url,current.artwork.signal).then(art=>{if(art)send({...t,art})}).catch(()=>{})
    }
   }
   publish({})
   const type=r.headers.get('content-type')?.split(';')[0]
   res.writeHead(200,{'Content-Type':/^audio\//i.test(type)?type:'audio/mpeg','Access-Control-Allow-Origin':'*','Cache-Control':'no-store'})
   async function* audioData(){
    const stream=Number.isSafeInteger(interval)&&interval>0?strip(r.body,interval,publish):r.body
    let chunks=[],length=0,required=10
    for await(const b of stream){
     if(chunks){
      chunks.push(b);length+=b.length
      if(length>=required){
       const head=Buffer.concat(chunks)
       if(head.toString('ascii',0,3)!=='ID3')chunks=null
       else{
        required=head[6]*2097152+head[7]*16384+head[8]*128+head[9]+10
        if(required>6291456)chunks=null
        else if(length>=required){publish(parse(head));chunks=null}
       }
      }
     }
     yield b
    }
   }
   await pipeline(audioData(),res)
  }catch{if(!res.headersSent)res.writeHead(502);res.end()}finally{abort.abort()}
 }
}
module.exports.strip=strip
