'use strict'
const {clean}=require('./links')
const {fileURLToPath}=require('node:url')
function local(url){
 try{
   const u=new URL(url)
   if(u.protocol!=='file:'||u.host||u.search||u.hash)return false
   const file=fileURLToPath(u)
   return /^[a-z]:\\[^:]+[.](mp3|wav|flac|m4a|aac|ogg|opus|oga|webm|wma|aiff|mp4)$/i.test(file)
 }catch{return false}
}
function validURL(url){
 try{const u=new URL(url);return !u.username&&!u.password&&(['http:','https:'].includes(u.protocol)||local(url))}catch{return false}
}
const flags=['muted','autoPlay','autoUpdate','playlistMuted','trackNotifications','trayOnly','scope']
function validate(data){
 if(data?.schema!==1||!data.storage||!data.prefs||!data.contacts)throw Error('Format incompatibil')
 const storage={},prefs={}
 for(const key of ['closeToTray','minTray','startHidden']){
   if(typeof data.prefs[key]!=='boolean')throw Error('Preferințe invalide')
   prefs[key]=data.prefs[key]
 }
 for(const [k,v] of Object.entries(data.storage)){
   if(typeof v!=='string')throw Error('Date invalide')
   if(flags.includes(k)&&['true','false'].includes(v)||
      k==='theme'&&['dark','light'].includes(v)||
      k==='station'&&['popular','sound'].includes(v)||
      k==='uiScale'&&['auto','75','90','100','110','125','150'].includes(v)||
      ['volume','playlistVolume','minutes'].includes(k)&&/^\d{1,4}$/.test(v)&&+v<=(k==='minutes'?1440:100)||
      k==='timerAction'&&['quit','stop'].includes(v))storage[k]=v
   else if(k==='personalPlaylist'){
     const list=JSON.parse(v)
     if(!Array.isArray(list)||list.length>10000)throw Error('Listă invalidă')
     storage[k]=JSON.stringify(list.map(({url,name,favorite})=>{
       if(typeof url!=='string'||!validURL(url)||typeof name!=='string'||name.length>4096)throw Error('Element invalid')
       return {url,name,favorite:favorite===true}
     }))
   }else throw Error('Preferință invalidă')
 }
 if(!storage.personalPlaylist||Buffer.byteLength(JSON.stringify(storage))>4000000)throw Error('Date incomplete sau prea mari')
 return {schema:1,storage,prefs,contacts:clean(data.contacts)}
}
function release(j,version){
 const parse=v=>/^v?(\d+)\.(\d+)\.(\d+)$/.exec(v)?.slice(1).map(Number)
 const a=parse(j.tag_name),b=parse(version.split('-')[0])
 if(!a||!b||j.draft||j.prerelease)throw Error('Etichetă invalidă')
 const i=a.findIndex((v,i)=>v!==b[i])
 const newer=i<0?version.includes('-'):a[i]>b[i]
 const name='Radio.Mistik.Sound.Setup.'+a.join('.')+'.exe'
 const file=j.assets?.find(x=>x.name===name)
 return {version:j.tag_name,newer:newer&&!!file,missing:newer&&!file,digest:/^sha256:[a-f0-9]{64}$/i.test(file?.digest)?file.digest:''}
}
module.exports={validate,local,release}