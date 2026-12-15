'use strict'
const fs=require('node:fs'),path=require('node:path')
const {app,dialog,powerMonitor,session}=require('electron')
const {validate,release}=require('./policy')
function atomic(file,text){
 fs.writeFileSync(file+'.tmp',text,{flush:true,encoding:'utf8'})
 fs.renameSync(file+'.tmp',file)
}
function setup({handle,window,prefs,saveState,contacts,log}){
 const dir=app.getPath('userData'),snapshot=path.join(dir,'backup.json')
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
 const pack=storage=>JSON.stringify(validate({schema:1,storage,prefs,contacts:contacts.read()}),null,2)
 const filters=[{name:'Radio Mistik Sound',extensions:['json']}]
 handle('backup',async(_,mode,storage)=>{
   const current=pack(storage)
   if(mode==='snapshot'){
     if(fs.existsSync(snapshot)){
       const prior=fs.readFileSync(snapshot,'utf8')
       if(prior===current)return true
       try{validate(JSON.parse(prior));atomic(path.join(dir,'backup-anterior.json'),prior)}catch{log('Copie precedentă invalidă')}
     }
     atomic(snapshot,current);return true
   }
   if(mode==='export'){
     const r=await dialog.showSaveDialog(window(),{defaultPath:'Radio-Mistik-backup.json',filters})
     if(r.canceled)return false
     if(!r.filePath.endsWith('.json'))throw Error('Extensie invalidă')
     fs.writeFileSync(r.filePath,current,{flush:true});return true
   }
   if(mode!=='restore')throw Error('Comandă invalidă')
   const r=await dialog.showOpenDialog(window(),{defaultPath:dir,filters,properties:['openFile']})
   if(r.canceled)return null
   const file=r.filePaths[0]
   if(!file.endsWith('.json')||fs.statSync(file).size>5000000)throw Error('Fișier invalid')
   const data=validate(JSON.parse(fs.readFileSync(file,'utf8')))
   const answer=await dialog.showMessageBox(window(),{type:'question',buttons:['Anulează','Restaurează'],defaultId:0,cancelId:0,message:'Înlocuiești preferințele, contactele și playlistul cu datele din această copie? Folosește doar copii proprii de încredere.'})
   if(answer.response!==1)return null
   atomic(path.join(dir,'inainte-de-restaurare.json'),current)
   contacts.save(data.contacts);Object.assign(prefs,data.prefs);saveState()
   return data.storage
 })
}
module.exports={setup,atomic}