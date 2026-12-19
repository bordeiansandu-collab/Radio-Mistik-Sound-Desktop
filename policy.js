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
const flags=['systemTheme','mediaKeys','launchWindows','fadeAudio','muted','autoPlay','autoUpdate','playlistMuted','trackNotifications','trayOnly','scope']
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
      k==='sensitivity'&&/^\d+$/.test(v)&&+v>=25&&+v<=200||k==='lastRadio'&&/^\d{1,5}$/.test(v)||
      k==='theme'&&['dark','light'].includes(v)||
      k==='station'&&['popular','sound'].includes(v)||
      k==='uiScale'&&['auto','75','90','100','110','125','150'].includes(v)||
      ['volume','playlistVolume','minutes'].includes(k)&&/^\d{1,4}$/.test(v)&&+v<=(k==='minutes'?1440:100)||
      k==='timerAction'&&['quit','stop'].includes(v))storage[k]=v

   else if(k==='eqV1'){
     const p=JSON.parse(v)
     const valid=a=>Array.isArray(a)&&a.length===11&&a.every(x=>Number.isInteger(x)&&Math.abs(x)<=12)
     if(typeof p?.enabled!=='boolean'||typeof p.name!=='string'||p.name.length>40||!valid(p.values)||
       !p.own||typeof p.own!=='object'||Array.isArray(p.own)||!Object.entries(p.own).every(([name,a])=>name.length<=40&&valid(a)))throw Error('Egalizator invalid')
     storage[k]=JSON.stringify({name:p.name,values:p.values,enabled:p.enabled,own:p.own})
   }
   else if(k==='primaryStations'){
     const p=JSON.parse(v),result={}
     for(const key of ['sound','popular']){
       const {name,url}=p[key]
       if(typeof name!=='string'||!name.trim()||name.length>64||typeof url!=='string'||!/^https?:\/\//i.test(url)||!validURL(url))throw Error('Post invalid')
       const entry=result[key]={name:name.trim(),url}
       for(const field of ['backup','meta','history','cover','avatar','audience']){
         const value=p[key][field]
         if(!value)continue
         if(typeof value!=='string'||value.length>2048||!/^https?:\/\//i.test(value)||!validURL(value))throw Error('Serviciu invalid')
         entry[field]=value
       }
       if(p[key].logo){
         if(typeof p[key].logo!=='string'||p[key].logo.length>100000||!/^data:image\/jpeg;base64,[a-z0-9+/]+=*$/i.test(p[key].logo))throw Error('Logo invalid')
         entry.logo=p[key].logo
       }
     }
     storage[k]=JSON.stringify(result)
   }
   else if(k==='listLayout'){
     const {groups,active}=JSON.parse(v),rows=JSON.parse(data.storage.personalPlaylist)
     if(!Array.isArray(groups)||groups.length<2||!Number.isInteger(active)||!groups[active]||groups[0][0]!=='Radio'||
        groups.some(([name,n])=>typeof name!=='string'||!name.trim()||name.length>100||!Number.isSafeInteger(n)||n<0)||
        groups.reduce((s,g)=>s+g[1],0)!==rows.length||rows.slice(0,groups[0][1]).some(x=>local(x.url)))throw Error('Liste invalide')
     storage[k]=JSON.stringify({groups,active})
   }
   else if(k==='personalPlaylist'){
     const list=JSON.parse(v)
     if(!Array.isArray(list)||list.length>10000)throw Error('Listă invalidă')
     storage[k]=JSON.stringify(list.map(({url,name,favorite,logo,recent})=>{
       if(typeof url!=='string'||!validURL(url)||typeof name!=='string'||name.length>4096)throw Error('Element invalid')
       if(logo!==undefined&&(typeof logo!=='string'||logo.length>100000||!/^data:image\/jpeg;base64,[a-z0-9+/]+=*$/i.test(logo)))throw Error('Logo invalid')
       return {url,name,...(Number.isSafeInteger(recent)?{recent}:{}),...(logo?{logo}:{}),favorite:favorite===true}
     }))
   }else throw Error('Preferință invalidă')
 }
 if(!storage.personalPlaylist||Buffer.byteLength(JSON.stringify(storage))>4000000)throw Error('Date incomplete sau prea mari')
 const result={schema:1,storage,prefs,contacts:clean(data.contacts)}
 if(data.desktop!==undefined){
   const {bounds,maximized,folder}=data.desktop
   const values=['x','y','width','height']
   if(!bounds||!values.every(k=>Number.isSafeInteger(bounds[k])&&Math.abs(bounds[k])<=100000)||bounds.width<1||bounds.height<1||typeof maximized!=='boolean')throw Error('Dimensiuni invalide')
   if(typeof folder!=='string'||folder.length>32767||folder&&!/^[a-z]:[\\/][^<>:"|?*\x00-\x1f]*$/i.test(folder))throw Error('Director invalid')
   result.desktop={bounds:Object.fromEntries(values.map(k=>[k,bounds[k]])),maximized,folder}
 }
 return result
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