const {app,BrowserWindow,Tray,Menu,ipcMain,shell,screen,dialog,Notification}=require('electron');
const path=require('path');const fs=require('node:fs');
const statePath=()=>path.join(app.getPath('userData'),'window-state.json');
function readState(){try{return JSON.parse(fs.readFileSync(statePath(),'utf8'))}catch{return {}}}
let prefs={closeToTray:true};let savedBounds;function saveState(){try{fs.writeFileSync(statePath(),JSON.stringify({...prefs,bounds:savedBounds,maximized:win?.isMaximized()||false}))}catch(e){log(e.message)}}
function log(message){try{const f=path.join(app.getPath('userData'),'diagnostic.log');if(fs.existsSync(f)&&fs.statSync(f).size>500000)fs.writeFileSync(f,'');fs.appendFileSync(f,new Date().toISOString()+' '+String(message).slice(0,500)+'\n')}catch{}}

const http=require('node:http');const {randomBytes}=require('node:crypto');const {Readable}=require('node:stream');const {pipeline}=require('node:stream/promises');
const token=randomBytes(24).toString('hex');const streams={sound:'https://radio-s.go.ro/listen/mistik_sound_radio/radio.mp3',popular:'https://radio-s.go.ro:2443/listen/mistik_sound_party/radio.mp3'};
const server=http.createServer(async(req,res)=>{const key=Object.keys(streams).find(k=>req.url==='/'+token+'/'+k);if(req.method!=='GET'||!key){res.writeHead(404).end();return}const abort=new AbortController();res.on('close',()=>abort.abort());try{const upstream=await fetch(streams[key],{signal:abort.signal,redirect:'error'});if(!upstream.ok||!upstream.body)throw Error('Stream');res.writeHead(200,{'Content-Type':'audio/mpeg','Access-Control-Allow-Origin':'*','Cache-Control':'no-store'});await pipeline(Readable.fromWeb(upstream.body),res)}catch{if(!res.headersSent)res.writeHead(502);res.end()}});
const listening=new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',()=>resolve(server.address().port))});ipcMain.handle('stream',async(_,key)=>{if(!Object.hasOwn(streams,key))throw Error('Post invalid');return 'http://127.0.0.1:'+(await listening)+'/'+token+'/'+key});app.on('will-quit',()=>{server.closeAllConnections();server.close()}); let win,tray,quit=false;
if(!app.requestSingleInstanceLock()){app.quit()}else{app.on("second-instance",()=>{if(win){win.show();win.focus()}})}
app.whenReady().then(()=>{const saved=readState();prefs.closeToTray=saved.closeToTray!==false;const b=saved.bounds;const valid=b&&[b.x,b.y,b.width,b.height].every(Number.isFinite)&&b.width>=850&&b.height>=560&&screen.getAllDisplays().some(d=>b.x>=d.workArea.x&&b.y>=d.workArea.y&&b.x+100<d.workArea.x+d.workArea.width&&b.y+100<d.workArea.y+d.workArea.height);win=new BrowserWindow({width:1200,height:711,...(valid?b:{}),backgroundColor:'#090d20',titleBarStyle:'hidden',titleBarOverlay:{color:'#111529',symbolColor:'#ffffff',height:35},autoHideMenuBar:true,minWidth:850,minHeight:560,icon:path.join(__dirname,'icon.ico'),webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true}}); win.setMenu(null); savedBounds=win.getNormalBounds();if(saved.maximized)win.maximize();for(const ev of ['resize','move','maximize','unmaximize'])win.on(ev,()=>{savedBounds=win.getNormalBounds();saveState()});win.loadFile(path.join(__dirname,'index.html')).catch(e=>{log(e.message);dialog.showErrorBox('Radio Mistik Sound','Interfața nu a putut fi încărcată.')});win.webContents.on('render-process-gone',(_,details)=>{log('Renderer: '+details.reason);dialog.showErrorBox('Radio Mistik Sound','Interfața s-a oprit. Repornește aplicația.')}); win.webContents.setWindowOpenHandler(()=>({action:'deny'})); win.webContents.on('will-navigate',e=>e.preventDefault()); win.on('close',e=>{saveState();if(!quit&&prefs.closeToTray){e.preventDefault();win.hide()}else if(!quit){quit=true;app.quit()}}); tray=new Tray(path.join(__dirname,'icon.ico')); tray.setToolTip('Radio Mistik Sound'); tray.setContextMenu(Menu.buildFromTemplate([{label:'Deschide',click:()=>win.show()},... [['Redare / Oprire','play'],['Radio Mistik Sound','sound'],['Radio Mistik Popular','popular'],['Sunet pornit / oprit','mute']].map(([label,key])=>({label,click:()=>win.webContents.send('tray-action',key)})),{label:'Ieșire',click:()=>{quit=true;app.quit()}}])); tray.on('double-click',()=>win.show());});
app.on('before-quit',()=>quit=true);
const contacts=require('./contact-store.js')(app.getPath('userData'),url=>shell.openExternal(url))
for(const [channel,method] of [['contacts-read','read'],['contacts-save','save'],['external','open']]){
 ipcMain.handle(channel,(event,...args)=>{
  if(!trusted(event))throw Error('Fereastră invalidă')
  return contacts[method](...args)
 })
}
ipcMain.handle('track',async(_,id)=>{if(!['mistik_sound_radio','mistik_sound_party'].includes(id))throw Error('Post invalid');const base='http://radio-s.go.ro:2080';const r=await fetch(base+'/api/nowplaying/'+id,{signal:AbortSignal.timeout(8000),redirect:'error'});if(!r.ok)throw Error('API');const j=await r.json();const s=j.now_playing?.song||{};async function imageData(value){if(typeof value!=='string'||!value)return '';try{const u=new URL(value,base);if(u.hostname!=='radio-s.go.ro'||!['http:','https:'].includes(u.protocol)||u.username||u.password)return '';const a=await fetch(base+u.pathname+u.search,{signal:AbortSignal.timeout(5000),redirect:'error'});const t=a.headers.get('content-type')?.split(';')[0];if(!a.ok||!['image/png','image/jpeg','image/webp','image/gif'].includes(t))return '';const chunks=[];let size=0;for await(const chunk of a.body){size+=chunk.length;if(size>2097152)return '';chunks.push(Buffer.from(chunk))}return `data:${t};base64,${Buffer.concat(chunks).toString('base64')}`}catch{return ''}}const live=j.live?.is_live===true;const [art,avatar]=await Promise.all([imageData(s.art),live?imageData(j.live.art||j.live.avatar||j.live.streamer_art||j.live.streamer_avatar):Promise.resolve('')]);const count=j.listeners?.current;return {listeners:Number.isInteger(count)&&count>=0?count:null,title:s.title||s.text||'',artist:s.artist||'',art,avatar,live,dj:j.live?.is_live?j.live.streamer_name||'Live':'Auto DJ'};});

// Synchronize native Windows caption buttons with the renderer theme.
ipcMain.handle('caption-theme',(event,theme)=>{if(!win||event.sender!==win.webContents||!['light','dark'].includes(theme))return;const light=theme==='light';win.setTitleBarOverlay({color:light?'#f7f8fc':'#101523',symbolColor:light?'#29304b':'#ffffff',height:35});});

const trusted=e=>win&&e.sender===win.webContents;
ipcMain.handle('prefs-get',e=>trusted(e)?prefs:null);
ipcMain.handle('prefs-set',(e,v)=>{if(trusted(e)&&typeof v==='boolean'){prefs.closeToTray=v;saveState()}});
ipcMain.handle('diagnostic',async e=>{if(!trusted(e))return;const r=await dialog.showSaveDialog(win,{defaultPath:'Radio-Mistik-diagnostic.log'});if(!r.canceled){log('Export diagnostic '+app.getVersion());fs.copyFileSync(path.join(app.getPath('userData'),'diagnostic.log'),r.filePath)}});
ipcMain.handle('report-error',(e,v)=>{if(trusted(e))log(v)});
ipcMain.handle('notify-track',(e,v)=>{if(trusted(e)&&typeof v==='string'&&Notification.isSupported())new Notification({title:'Radio Mistik Sound',body:v.slice(0,200)}).show()});
ipcMain.handle('check-update',async e=>{if(!trusted(e))return;const r=await fetch('https://api.github.com/repos/bordeiansandu-collab/Radio-Mistik-Sound-Desktop/releases/latest',{signal:AbortSignal.timeout(10000),headers:{'User-Agent':'Radio-Mistik-Sound'}});if(!r.ok)throw Error('GitHub '+r.status);const j=await r.json();const parse=v=>String(v).match(/^v?(\d+)\.(\d+)\.(\d+)$/)?.slice(1).map(Number);const a=parse(j.tag_name),b=parse(app.getVersion().split('-')[0]);let newer=false;if(a&&b){for(let i=0;i<3;i++){if(a[i]!==b[i]){newer=a[i]>b[i];break}}}return {version:j.tag_name,newer:newer&&j.assets?.some(x=>x.name.endsWith('.exe'))}});
ipcMain.handle('open-update',e=>{if(trusted(e))return shell.openExternal('https://github.com/bordeiansandu-collab/Radio-Mistik-Sound-Desktop/releases/latest')});

let contactBusy=false;
ipcMain.handle('contact-submit',async(e,v)=>{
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
