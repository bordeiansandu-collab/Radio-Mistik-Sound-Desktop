'use strict'
const fs=require('node:fs/promises')
const {fileURLToPath}=require('node:url')
const limit=12*1024*1024
function picture(b){
 if(!b||b.length>6*1024*1024)return ''
 const type=b[0]===255&&b[1]===216?'jpeg':b.readUInt32BE(0)===0x89504e47?'png':b.toString('ascii',8,12)==='WEBP'?'webp':b.toString('ascii',0,3)==='GIF'?'gif':''
 return type?'data:image/'+type+';base64,'+b.toString('base64'):''
}
function text(b,encoding=3){
 return new TextDecoder(['windows-1252','utf-16le','utf-16be','utf-8'][encoding===1&&b[0]===254?2:encoding]||'utf8').decode(b).replace(/\0.*$/s,'').trim().slice(0,512)
}
const sync=(b,p)=>b[p]*2097152+b[p+1]*16384+b[p+2]*128+b[p+3]
function id3(b,t){
 const v=b[3],end=Math.min(b.length,sync(b,6)+10)
 let p=10
 if(b[5]&64)p+=v===4?sync(b,p):4+b.readUInt32BE(p)
 while(p+6<=end){
  const key=b.toString('ascii',p,p+(v===2?3:4))
  const n=v===2?b.readUIntBE(p+3,3):v===4?sync(b,p+4):b.readUInt32BE(p+4)
  p+=v===2?6:10
  if(!n||p+n>end)break
  let d=b.subarray(p,p+n);p+=n
  if(b[5]&128)d=Buffer.from(d.toString('latin1').replace(/\xff\0/g,'\xff'),'latin1')
  if(['TIT2','TT2'].includes(key))t.title=text(d.subarray(1),d[0])
  if(['TPE1','TP1'].includes(key))t.artist=text(d.subarray(1),d[0])
  if(key==='APIC'||key==='PIC'){
   let i=key==='PIC'?4:d.indexOf(0,1)+1
   const front=d[i++]===3,step=d[0]===1||d[0]===2?2:1
   while(i<d.length&&(d[i]||step===2&&d[i+1]))i+=step
   if(!t.art||front)t.art=picture(d.subarray(i+step))
  }
 }
}
function flacArt(d){
 let i=8+d.readUInt32BE(4)
 i+=4+d.readUInt32BE(i)+16
 return picture(d.subarray(i+4,i+4+d.readUInt32BE(i)))
}
function comments(b,t){
 let i=4+b.readUInt32LE(0),n=b.readUInt32LE(i);i+=4
 for(let k=0;k<Math.min(n,4096)&&i+4<=b.length;k++){
  const len=b.readUInt32LE(i);i+=4
  const s=b.toString('utf8',i,i+len);i+=len
  const eq=s.indexOf('='),key=s.slice(0,eq).toLowerCase(),v=s.slice(eq+1)
  if(['title','artist'].includes(key))t[key]=v.slice(0,512)
  if(key==='metadata_block_picture')t.art=flacArt(Buffer.from(v,'base64'))
  if(key==='coverart')t.art=picture(Buffer.from(v,'base64'))
 }
}
function mp4(b,t,level=0){
 if(level>8)return
 for(let i=0;i+8<=b.length;){
  const n=b.readUInt32BE(i),key=b.toString('latin1',i+4,i+8)
  if(n<8||i+n>b.length)break
  const d=b.subarray(i+8,i+n);i+=n
  if(['moov','udta','meta','ilst'].includes(key))mp4(d.subarray(key==='meta'?4:0),t,level+1)
  if(key==='©nam')t.title=text(d.subarray(16))
  if(key==='©ART'||key==='aART'&&!t.artist)t.artist=text(d.subarray(16))
  if(key==='covr')t.art=picture(d.subarray(16))
 }
}
function parse(b){
 const t={}
 try{
 const sig=b.toString('ascii',0,4)
 if(sig.startsWith('ID3'))id3(b,t)
 else if(sig==='fLaC'){
  for(let i=4;i+4<=b.length;){
   const type=b[i],n=b.readUIntBE(i+1,3),d=b.subarray(i+4,i+4+n);i+=4+n
   if((type&127)===4)comments(d,t)
   if((type&127)===6)t.art=flacArt(d)
   if(type&128)break
  }
 }else if(sig==='OggS'){
  const chunks=[]
  for(let i=0;i+27<b.length&&b.toString('ascii',i,i+4)==='OggS';){
   const h=i+27+b[i+26],n=b.subarray(i+27,h).reduce((a,c)=>a+c,0)
   chunks.push(b.subarray(h,h+n));i=h+n
  }
  const d=Buffer.concat(chunks)
  for(const key of ['OpusTags','\x03vorbis']){let i=d.indexOf(key);if(i>=0)comments(d.subarray(i+key.length),t)}
 }else if(sig==='RIFF'){
  for(let i=12;i+8<=b.length;){
   const key=b.toString('ascii',i,i+4),n=b.readUInt32LE(i+4),d=b.subarray(i+8,i+8+n)
   i+=8+n+(n%2)
   if(key==='LIST'&&d.toString('ascii',0,4)==='INFO'){i-=n+(n%2)-4;continue}
   if(key==='INAM')t.title=text(d)
   if(key==='IART')t.artist=text(d)
   if(key.toLowerCase()==='id3 ')id3(d,t)
  }
 }else if(b.toString('ascii',4,8)==='ftyp'||b.toString('ascii',4,8)==='moov')mp4(b,t)
 }catch{}
 return t
}
async function tags(url){
 if(!/^file:\/\/\/[a-z]:\//i.test(url))return {}
 const path=fileURLToPath(url)
 if(!/\.(mp3|wav|flac|m4a|aac|ogg|opus|oga|webm|wma|aiff|mp4)$/i.test(path)||path.slice(2).includes(':'))return {}
 const f=await fs.open(path,'r')
 try{
  const {size}=await f.stat()
  const read=async(pos,len)=>{const b=Buffer.alloc(Math.min(limit,len));const r=await f.read(b,0,b.length,pos);return b.subarray(0,r.bytesRead)}
  const head=await read(0,Math.min(size,65536))
  let t=parse(head)
  if(size>head.length){
   const sig=head.toString('ascii',0,4)
   if(head.toString('ascii',4,8)==='ftyp'||sig==='RIFF'){
    const wav=sig==='RIFF'
    for(let i=wav?12:0,k=0;i+8<=size&&k++<256;){
     const h=await read(i,8),n=wav?h.readUInt32LE(4):h.readUInt32BE(0),key=h.toString('ascii',wav?0:4,wav?4:8)
     if(!wav&&n<8)break
     if(key==='moov')Object.assign(t,parse(await read(i,n)))
     if(wav&&['LIST','id3 ','ID3 '].includes(key))Object.assign(t,parse(Buffer.concat([head.subarray(0,12),await read(i,n+8)])))
     i+=wav?8+n+n%2:n
    }
   }else if(sig.startsWith('ID3')||['fLaC','OggS'].includes(sig))t=parse(await read(0,Math.min(size,sig.startsWith('ID3')?10+sync(head,6):limit)))
  }
  if(size>=128){
   const tail=await read(size-128,128)
   if(tail.toString('ascii',0,3)==='TAG'){t.title||=text(tail.subarray(3,33),0);t.artist||=text(tail.subarray(33,63),0)}
  }
  return t
 }finally{await f.close()}
}
module.exports={tags,parse,picture}
