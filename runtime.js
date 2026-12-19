'use strict'
const fs=require('node:fs'),path=require('node:path')
const {app,dialog,powerMonitor,session,screen}=require('electron')
const {validate,release}=require('./policy')
function atomic(file,text){
 const temp=file+'.'+require('node:crypto').randomUUID()+'.tmp'
 fs.writeFileSync(temp,text,{flag:'wx',flush:true,encoding:'utf8'})
 fs.renameSync(temp,file)
}
function setup({handle,window,prefs,saveState,contacts,log}){
 const dir=app.getPath('userData'),snapshot=path.join(dir,'backup.json')
 const locations=path.join(dir,'playlist-folder.json')
 function folder(){try{const p=JSON.parse(fs.readFileSync(locations,'utf8'));if(typeof p==='string'&&path.isAbsolute(p))return p}catch{}return app.getPath('music')}
 function remember(file){atomic(locations,JSON.stringify(path.dirname(file)))}
 handle('open-list',async()=>{
   const r=await dialog.showOpenDialog(window(),{defaultPath:folder(),properties:['openFile'],filters:[{name:'Playlist',extensions:['m3u','m3u8','pls']}]})
   if(r.canceled)return null
   const file=r.filePaths[0]
   if(!/\.(pls|m3u8?)$/i.test(file)||fs.statSync(file).size>4000000)throw Error('Playlist invalid')
   const buf=fs.readFileSync(file)
   let text=buf.toString('utf8')
   if(text.includes('\uFFFD')&&!/\.m3u8$/i.test(file))text=new TextDecoder('windows-1250').decode(buf)
   remember(file)
   return {name:path.basename(file),base:require('url').pathToFileURL(file).href,text}
 })
 let timer,deadline=0,action
 function send(key,value){const w=window();if(w&&!w.isDestroyed())w.webContents.send(key,value)}
 function expire(){
   clearTimeout(timer)
   if(!deadline)return false
   if(Date.now()<deadline){timer=setTimeout(expire,deadline-Date.now());return false}
   deadline=0;send('expired')
   if(action==='quit')app.quit()
   return true
 }
 app.whenReady().then(()=>{
   session.defaultSession.setPermissionRequestHandler((wc,p,cb)=>cb(false))
   session.defaultSession.setPermissionCheckHandler(()=>false)
   powerMonitor.on('resume',()=>{if(!expire())send('resume-radio')})
 })
 handle('timer',(_,m,a)=>{
   if(!Number.isInteger(m)||m<0||m>1440||!['stop','quit'].includes(a))throw Error('Durată invalidă')
   deadline=m?Date.now()+60000*m:0;action=a;expire();return deadline
 })
 handle('deadline',()=>deadline)
 handle('check-update',async()=>{
   const r=await fetch('https://api.github.com/repos/bordeiansandu-collab/Radio-Mistik-Sound-Desktop/releases/latest',{redirect:'error',signal:AbortSignal.timeout(10000),headers:{'User-Agent':'Radio-Mistik-Sound'}})
   if(!r.ok)throw Error('GitHub '+r.status)
   return release(await r.json(),app.getVersion())
 })
 function desktop(){
  const w=window(),location=folder()
  return {bounds:w.getNormalBounds(),maximized:w.isMaximized(),folder:/^[a-z]:[\\/]/i.test(location)?location:''}
 }
 function restoreDesktop(data){
  if(!data)return
  const w=window(),b=data.bounds,area=screen.getDisplayMatching(b).workArea
  const width=Math.min(area.width,Math.max(850,b.width)),height=Math.min(area.height,Math.max(560,b.height))
  if(w.isMaximized())w.unmaximize()
  w.setBounds({width,height,x:Math.max(area.x,Math.min(b.x,area.x+area.width-width)),y:Math.max(area.y,Math.min(b.y,area.y+area.height-height))})
  if(data.maximized)w.maximize()
  if(data.folder&&fs.existsSync(data.folder)&&fs.statSync(data.folder).isDirectory())atomic(locations,JSON.stringify(data.folder))
 }
 const pack=storage=>JSON.stringify(validate({schema:1,storage,prefs,contacts:contacts.read(),desktop:desktop()}),null,2)
 const filters=[{name:'Radio Mistik Sound',extensions:['json']}]
 handle('save-list',async(_,list)=>{
   const storage=JSON.parse(pack({personalPlaylist:list})).storage
   const entries=JSON.parse(storage.personalPlaylist)
   const filters=['m3u','m3u8','pls'].map(ext=>({name:ext.toUpperCase(),extensions:[ext]}))
   const r=await dialog.showSaveDialog(window(),{defaultPath:path.join(folder(),'Playlist Radio Mistik'),filters})
   if(r.canceled)return false
   const ext=path.extname(r.filePath).slice(1).toLowerCase()
   atomic(r.filePath,require('./formats')(entries,ext));remember(r.filePath)
   return true
 })
 handle('backup',async(_,mode,storage)=>{
   const current=pack(storage)
   if(mode==='snapshot'){
     if(fs.existsSync(snapshot)){
       const prior=fs.statSync(snapshot).size<=5000000?fs.readFileSync(snapshot,'utf8'):''
       if(prior===current)return true
       try{validate(JSON.parse(prior));atomic(path.join(dir,'backup-anterior.json'),prior)}catch{fs.copyFileSync(snapshot,snapshot+'.invalid-'+Date.now());log('Copie precedentă invalidă')}
     }
     atomic(snapshot,current);return true
   }
   if(mode==='export'){
     const r=await dialog.showSaveDialog(window(),{defaultPath:'Radio-Mistik-backup.json',filters})
     if(r.canceled)return false
     if(!/\.json$/i.test(r.filePath))throw Error('Extensie invalidă')
     atomic(r.filePath,current);return true
   }
   if(mode==='reset'){
     const choice=await dialog.showMessageBox(window(),{buttons:['Anulează','Restabilește'],cancelId:0,defaultId:0,message:'Revii la preferințele originale? Listele de redare se păstrează.'})
     if(choice.response!==1)return null
     atomic(path.join(dir,'inainte-reset-'+Date.now()+'.json'),current)
     contacts.save(require('./links').defaults)
     Object.assign(prefs,{closeToTray:true,minTray:false,startHidden:false});saveState()
     return {personalPlaylist:storage.personalPlaylist,...(storage.listLayout?{listLayout:storage.listLayout}:{})}
   }
   if(mode!=='restore')throw Error('Comandă invalidă')
   const r=await dialog.showOpenDialog(window(),{defaultPath:dir,filters,properties:['openFile']})
   if(r.canceled)return null
   const file=r.filePaths[0]
   if(!/\.json$/i.test(file)||fs.statSync(file).size>5000000)throw Error('Fișier invalid')
   const data=validate(JSON.parse(fs.readFileSync(file,'utf8')))
   const answer=await dialog.showMessageBox(window(),{type:'question',buttons:['Anulează','Restaurează'],defaultId:0,cancelId:0,message:'Înlocuiești preferințele, contactele și playlistul cu datele din această copie? Folosește doar copii proprii de încredere.'})
   if(answer.response!==1)return null
   atomic(path.join(dir,'inainte-de-restaurare-'+Date.now()+'.json'),current)
   try{
    contacts.save(data.contacts);Object.assign(prefs,data.prefs);restoreDesktop(data.desktop);saveState()
   }catch(error){
    const old=JSON.parse(current)
    contacts.save(old.contacts);Object.assign(prefs,old.prefs);restoreDesktop(old.desktop);saveState()
    throw error
   }
   return data.storage
 })
}
module.exports={setup,atomic}