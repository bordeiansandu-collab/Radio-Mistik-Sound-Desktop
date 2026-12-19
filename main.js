const {app,BrowserWindow,Tray,Menu,ipcMain,shell,screen,dialog,Notification}=require('electron');
const path=require('path');const fs=require('node:fs');
const {pathToFileURL}=require('node:url')
const {setup,atomic}=require('./runtime')
require('./services')(handle)
const profile=app.getPath('userData')
app.setAppUserModelId('ro.mistik.radio.desktop')
const trusted=e=>win&&!win.isDestroyed()&&e.sender===win.webContents&&e.senderFrame===win.webContents.mainFrame&&e.senderFrame.url===pathToFileURL(path.join(__dirname,'index.html')).href
function handle(channel,callback){
 ipcMain.handle(channel,(e,...args)=>{
   if(!trusted(e))throw Error('Fereastră invalidă')
   return callback(e,...args)
 })
}
handle('audience',(_,url)=>require('./audience').audience(url))
ipcMain.on('bootstrap',e=>{
 let data=null
 if(trusted(e)){
   for(const name of ['backup.json','backup-anterior.json']){
     try{
       const file=path.join(profile,name)
       if(fs.statSync(file).size>5000000)continue
       data=require('./policy').validate(JSON.parse(fs.readFileSync(file,'utf8'))).storage
       break
     }catch{}
   }
 }
 e.returnValue=data
})
const statePath=()=>path.join(app.getPath('userData'),'window-state.json');
function readState(){
 for(const f of [statePath(),statePath()+'.bak'])try{const s=JSON.parse(fs.readFileSync(f,'utf8'));if(s&&typeof s==='object')return s}catch{}
 for(const name of ['backup.json','backup-anterior.json'])try{
  const data=require('./policy').validate(JSON.parse(fs.readFileSync(path.join(profile,name),'utf8')))
  return {...data.prefs,...data.desktop}
 }catch{}
 return {}
}
let prefs={closeToTray:true,minTray:false,startHidden:false};let savedBounds;function saveState(){try{try{const prior=fs.readFileSync(statePath(),"utf8");JSON.parse(prior);atomic(statePath()+".bak",prior)}catch{}atomic(statePath(),JSON.stringify({...prefs,bounds:savedBounds,maximized:win?.isMaximized()||false}))}catch(e){log(e.message)}}
function log(message){try{const f=path.join(app.getPath('userData'),'diagnostic.log');if(fs.existsSync(f)&&fs.statSync(f).size>500000)fs.writeFileSync(f,'');fs.appendFileSync(f,new Date().toISOString()+' '+String(message).replace(/(?:https?:\/\/|file:|[a-z]:[\\/])\S+/gi,'[adresă]').replace(/\S+@\S+/g,'[email]').slice(0,300)+'\n')}catch{}}

const http=require('node:http');const {randomBytes}=require('node:crypto');const {Readable}=require('node:stream');const {pipeline}=require('node:stream/promises');
const token=randomBytes(24).toString('hex');const streams={sound:'https://radio-s.go.ro/listen/mistik_sound_radio/radio.mp3',popular:'https://radio-s.go.ro:2443/listen/mistik_sound_party/radio.mp3'};
const server=http.createServer(async(req,res)=>{const key=Object.keys(streams).find(k=>req.url==='/'+token+'/'+k);if(!key)return online(req,res);if(req.method!=='GET'){res.writeHead(404).end();return}const abort=new AbortController();res.on('close',()=>abort.abort());try{const upstream=await fetch(streams[key],{signal:abort.signal,redirect:'error'});if(!upstream.ok||!upstream.body)throw Error('Stream');res.writeHead(200,{'Content-Type':'audio/mpeg','Access-Control-Allow-Origin':'*','Cache-Control':'no-store'});await pipeline(Readable.fromWeb(upstream.body),res)}catch{if(!res.headersSent)res.writeHead(502);res.end()}});
const listening=new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',()=>resolve(server.address().port))});const online=require('./online')(handle,listening);handle('tags',(_,url)=>require('./metadata').tags(url));handle('stream',async(_,key)=>{if(!Object.hasOwn(streams,key))throw Error('Post invalid');return 'http://127.0.0.1:'+(await listening)+'/'+token+'/'+key});app.on('will-quit',()=>{server.closeAllConnections();server.close()}); let win,tray,quit=false;
if(!app.requestSingleInstanceLock()){app.exit(0)}else{app.on("second-instance",()=>{if(win){if(win.isMinimized())win.restore();win.show();win.focus()}})}
app.whenReady().then(()=>{const saved=readState()||{};prefs.closeToTray=saved.closeToTray!==false
 ;for(const k of ['minTray','startHidden'])prefs[k]=saved[k]===true
 const area=screen.getPrimaryDisplay().workArea
 const b=saved.bounds;const valid=b&&[b.x,b.y,b.width,b.height].every(Number.isFinite)&&b.width>=850&&b.height>=560&&screen.getAllDisplays().some(d=>b.x>=d.workArea.x&&b.y>=d.workArea.y&&b.x+100<d.workArea.x+d.workArea.width&&b.y+100<d.workArea.y+d.workArea.height);const bounds=valid?b:{width:1200,height:711}
 const work=valid?screen.getDisplayMatching(b).workArea:area
 const width=Math.min(work.width,Math.max(500,bounds.width)),height=Math.min(work.height,Math.max(360,bounds.height))
 const position=valid?{x:Math.min(b.x,work.x+work.width-width),y:Math.min(b.y,work.y+work.height-height)}:{}
 win=new BrowserWindow({width,height,...position,show:!prefs.startHidden,backgroundColor:'#090d20',titleBarStyle:'hidden',titleBarOverlay:{color:'#111529',symbolColor:'#ffffff',height:35},autoHideMenuBar:true,minWidth:Math.min(850,work.width),minHeight:Math.min(560,work.height),icon:path.join(__dirname,'icon.ico'),webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true}}); win.setMenu(null);win.webContents.on('before-input-event',(event,key)=>{if(key.type==='keyDown'&&!key.isAutoRepeat&&key.key==='F11'){event.preventDefault();win.setFullScreen(!win.isFullScreen())}}); savedBounds=win.getNormalBounds();if(saved.maximized&&!prefs.startHidden)win.maximize()
 let saveTimer
 win.on('minimize',()=>{if(prefs.minTray)win.hide()})
 function showWindow(){if(win.isMinimized())win.restore();win.show();win.focus()}
 screen.on('display-metrics-changed',()=>{if(!win||win.isDestroyed()||win.isMaximized())return
 const b=win.getBounds(),w=screen.getDisplayMatching(b).workArea
 win.setMinimumSize(Math.min(w.width,850),Math.min(w.height,560))
 win.setBounds({width:Math.min(w.width,b.width),height:Math.min(w.height,b.height),x:Math.max(w.x,Math.min(b.x,w.x+w.width-b.width)),y:Math.max(w.y,Math.min(b.y,w.y+w.height-b.height))})})
 for(const ev of ['resize','move','maximize','unmaximize'])win.on(ev,()=>{savedBounds=win.getNormalBounds();clearTimeout(saveTimer);saveTimer=setTimeout(saveState,350)});win.loadFile(path.join(__dirname,'index.html')).catch(e=>{log(e.message);dialog.showErrorBox('Radio Mistik Sound','Interfața nu a putut fi încărcată.')});win.webContents.on('render-process-gone',(_,details)=>{log('Renderer: '+details.reason);dialog.showErrorBox('Radio Mistik Sound','Interfața s-a oprit. Repornește aplicația.')}); win.webContents.setWindowOpenHandler(()=>({action:'deny'})); win.webContents.on('will-navigate',e=>e.preventDefault()); win.on('close',e=>{saveState();if(!quit&&prefs.closeToTray){e.preventDefault();win.hide()}else if(!quit){quit=true;app.quit()}}); tray=new Tray(path.join(__dirname,'icon.ico')); tray.setToolTip('Radio Mistik Sound'); const updateMenu=(a,b)=>{tray.setContextMenu(Menu.buildFromTemplate([{label:'Deschide',click:showWindow},... [['Redare','resume'],['Pauză','pause'],['Stop','stop'],['Volum +','up'],['Volum −','down'],[a,'sound'],[b,'popular'],['Sunet pornit / oprit','mute']].map(([label,key])=>({label,click:()=>win.webContents.send('tray-action',key)})),{label:'Ieșire',click:()=>{quit=true;app.quit()}}]));};updateMenu('Radio Mistik Sound','Radio Mistik Popular');handle('labels',(_,a,b)=>{if([a,b].every(v=>typeof v==='string'&&v.length<=64))updateMenu(a,b)}); tray.on('double-click',showWindow);});
app.on('before-quit',()=>{quit=true;if(win&&!win.isDestroyed()){savedBounds=win.getNormalBounds();saveState()}});
handle('windows',(_,key,value)=>{
 if(key==='exit'){quit=true;app.quit();return}
 if(key==='launch'&&app.isPackaged&&typeof value==='boolean')app.setLoginItemSettings({openAtLogin:value})
 if(key==='launch')return app.isPackaged&&app.getLoginItemSettings().openAtLogin
})
const contacts=require('./contact-store.js')(app.getPath('userData'),url=>shell.openExternal(url),[path.join(app.getPath('appData'),'radio-mistik-sound')])
try{contacts.migrate()}catch{log('Migrarea contactelor a eșuat')}
for(const [channel,method] of [['contacts-read','read'],['contacts-save','save'],['external','open']]){
 handle(channel,(event,...args)=>{
  if(!trusted(event))throw Error('Fereastră invalidă')
  return contacts[method](...args)
 })
}
const covers=new Map()
async function boundedJSON(response){
 const chunks=[];let total=0
 for await(const part of response.body){if((total+=part.length)>1048576)throw Error('Răspuns prea mare');chunks.push(part)}
 return JSON.parse(Buffer.concat(chunks).toString())
}
handle('track',async(_,id)=>{if(!['mistik_sound_radio','mistik_sound_party'].includes(id))throw Error('Post invalid');const base='https://radio-s.go.ro';const r=await fetch(base+'/api/nowplaying/'+id,{signal:AbortSignal.timeout(8000),redirect:'error'});if(!r.ok)throw Error('API');const j=await boundedJSON(r)
 if(j.station?.shortcode!==id||!j.now_playing?.song)throw Error('Post neașteptat')
 const s=j.now_playing.song;async function imageData(value){if(typeof value!=='string'||!value)return '';try{const u=new URL(value,base);if(u.hostname!=='radio-s.go.ro'||!['http:','https:'].includes(u.protocol)||u.username||u.password)return '';if(!['','2443','2080'].includes(u.port)||!u.pathname.startsWith('/'))return ''
 const link=base+(u.port==='2443'?':2443':'')+u.pathname+u.search
 const found=covers.get(link)
 if(found&&found.until>Date.now())return found.data
 const a=await fetch(link,{signal:AbortSignal.timeout(5000),redirect:'error'});const t=a.headers.get('content-type')?.split(';')[0];if(!a.ok||!['image/png','image/jpeg','image/webp','image/gif'].includes(t))return '';const chunks=[];let size=0;for await(const chunk of a.body){size+=chunk.length;if(size>2097152)return '';chunks.push(Buffer.from(chunk))}const data='data:'+t+';base64,'+Buffer.concat(chunks).toString('base64')
 if(covers.size>=5)covers.delete(covers.keys().next().value)
 covers.set(link,{data,until:Date.now()+90000})
 return data}catch{return ''}}const live=j.live?.is_live===true;const [art,avatar]=await Promise.all([imageData(s.art),live?imageData(j.live.art||j.live.avatar||j.live.streamer_art||j.live.streamer_avatar):Promise.resolve('')]);const count=j.listeners?.current;return {listeners:Number.isInteger(count)&&count>=0?count:null,title:s.title||s.text||'',artist:s.artist||'',art,avatar,live,dj:j.live?.is_live?j.live.streamer_name||'Live':'Auto DJ'};});

// Synchronize native Windows caption buttons with the renderer theme.
handle('caption-theme',(event,theme)=>{if(!win||event.sender!==win.webContents||!['light','dark'].includes(theme))return;const light=theme==='light';win.setTitleBarOverlay({color:light?'#f7f8fc':'#101523',symbolColor:light?'#29304b':'#ffffff',height:35});});


handle('refresh-profile',()=>{setImmediate(()=>{if(win&&!win.isDestroyed())win.webContents.reload()})})
handle('prefs-get',e=>trusted(e)?prefs:null);
handle('prefs-set',(e,v)=>{if(v&&typeof v==='object'){for(const k of Object.keys(prefs))if(typeof v[k]==='boolean')prefs[k]=v[k];saveState()}});
handle('diagnostic',async e=>{if(!trusted(e))return;const r=await dialog.showSaveDialog(win,{defaultPath:'Radio-Mistik-diagnostic.log'});if(!r.canceled){log('Export diagnostic '+app.getVersion());const lines=fs.readFileSync(path.join(profile,'diagnostic.log'),'utf8').split(/\r?\n/).filter(x=>/^\S+ (Diagnostic [12] · |Eroare în interfață$|Export diagnostic \d+\.\d+\.\d+$|Renderer: [a-z-]+$)/.test(x));atomic(r.filePath,lines.join('\r\n'))}});
handle('report-error',(e,v)=>{
 if(!trusted(e))return
 const safe=typeof v==='string'&&/^Diagnostic [12] · (principal|rezervă) · (Accesibil|Indisponibil)( \| [12] · (principal|rezervă) · (Accesibil|Indisponibil))*$/.test(v)
 log(safe?v:'Eroare în interfață')
});
handle('notify-track',(e,v)=>{if(trusted(e)&&typeof v==='string'&&Notification.isSupported())new Notification({title:'Radio Mistik Sound',body:v.slice(0,200)}).show()});
setup({handle,window:()=>win,prefs,saveState,contacts,log})
handle('migration-backup',(_,storage)=>{
 const file=path.join(profile,'inainte-de-1.2.1.json')
 if(fs.existsSync(file))return true
 const backup=require('./policy').validate({schema:1,storage,prefs,contacts:contacts.read()})
 atomic(file,JSON.stringify(backup,null,2))
 return true
})
handle('open-update',e=>{if(trusted(e))return shell.openExternal('https://github.com/bordeiansandu-collab/Radio-Mistik-Sound-Desktop/releases/latest')});

let contactBusy=false;
handle('contact-submit',async(e,v)=>{
 if(!trusted(e)||contactBusy)return {ok:false,message:'Trimitere indisponibilă momentan.'};
 const limits={full_name:200,email:254,reason:100,subject:160,message:5000,data_confirmed:3};
 if(!v||Object.entries(limits).some(([k,n])=>typeof v[k]!=='string'||!v[k].trim()||v[k].length>n)||v.data_confirmed!=='yes')return {ok:false,message:'Verifică datele completate.'};
 contactBusy=true;
 try{
 const url='https://radio-mistik-sound.ro/scrie-ne/';
 const page=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(12000)});
 if(!page.ok)throw Error('Contact indisponibil');
 const html=await page.text();
 const input=html.match(/<input\b[^>]*\bname=["']radio_mistik_contact_nonce["'][^>]*>/i)?.[0];
 const nonce=input?.match(/\bvalue=["']([a-z0-9]+)["']/i)?.[1];
 if(!nonce)throw Error('Formular indisponibil');
 const body=new URLSearchParams({action:'radio_mistik_contact_submit',radio_mistik_contact_nonce:nonce,company_website:''});
 for(const k of Object.keys(limits))body.set(k,v[k]);
 const response=await fetch(url,{method:'POST',body,redirect:'error',signal:AbortSignal.timeout(20000),headers:{Accept:'application/json','X-Requested-With':'XMLHttpRequest'}});
 const data=await response.json();
 return {ok:response.ok&&data.success===true,message:response.ok&&data.success===true?'Mesajul a fost predat serverului de e-mail. Îți mulțumim!':String(data.data?.message||'Mesajul nu a putut fi trimis.').slice(0,400)};
 }catch{return {ok:false,message:'Trimiterea nu a putut fi confirmată. Verifică conexiunea sau folosește formularul de pe site.'}}finally{contactBusy=false}
});

