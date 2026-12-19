'use strict'
;(()=>{
 const api=window.radio
 const keys=['eqV1','sensitivity','fadeAudio','launchWindows','mediaKeys','systemTheme','primaryStations','lastRadio','scope','trayOnly','muted','autoPlay','autoUpdate','playlistMuted','trackNotifications','theme','station','uiScale','volume','playlistVolume','personalPlaylist','listLayout','timerAction','minutes']
 const collect=()=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)??(k==='personalPlaylist'?'[]':null)]).filter(([,v])=>v!==null))
 const say=text=>$('dataStatus').textContent=text
 let restoring=false
 async function snapshot(){
   if(window.profileInvalid||restoring||!localStorage.migration121)return
   try{await api.backup('snapshot',collect())}catch{say('Copia automată nu a putut fi salvată.')}
 }
 for(const id of ['scope','trayOnly']){
   const box=$(id)
   box.checked=id==='scope'?localStorage.scope!=='false':localStorage.trayOnly==='true'
   box.onchange=()=>{localStorage[id]=String(box.checked);if(id==='scope')meter.enable(box.checked)}
 }
 meter.enable($('scope').checked)
 api.getPrefs().then(prefs=>{
   for(const id of ['closeToTray','minTray','startHidden']){
     $(id).checked=prefs[id]
     $(id).onchange=()=>api.setPrefs({[id]:$(id).checked}).catch(()=>say('Preferința nu a fost salvată.'))
   }
   if(!localStorage.migration121){
     api.migration(collect()).then(()=>{localStorage.migration121='1';snapshot()})
       .catch(()=>say('Copia inițială nu a putut fi creată. Datele existente au fost păstrate.'))
   }else snapshot()
 }).catch(()=>say('Preferințele nu pot fi citite.'))
 let pending
 function schedule(){clearTimeout(pending);pending=setTimeout(snapshot,180)}
 for(const event of ['change','click','input'])document.addEventListener(event,schedule)
 window.addEventListener('playlist-saved',snapshot)
 window.addEventListener('beforeunload',snapshot)
 setInterval(snapshot,300000)
 $('exportData').onclick=async()=>{
   try{if(await api.backup('export',collect()))say('Copia a fost exportată.')}
   catch{say('Exportul a eșuat. Verifică datele și destinația.')}
 }
 $('resetSettings').onclick=()=>restore('reset')
 $('restoreData').onclick=()=>restore('restore')
 async function restore(mode){
   const before=collect()
   restoring=true
   try{
     const restored=await api.backup(mode,before)
     if(!restored)return
     stop()
     try{
       for(const k of keys)localStorage.removeItem(k)
       for(const [k,v] of Object.entries(restored))localStorage.setItem(k,v)
     }catch(e){for(const k of keys)localStorage.removeItem(k);Object.assign(localStorage,before);throw e}
     await api.backup('snapshot',collect());await api.windows('launch',restored.launchWindows==='true');await api.refreshProfile()
   }catch{say('Restaurare eșuată. Verifică formatul copiei și spațiul disponibil.')}
   finally{restoring=false}
 }
 let deadline=0
 function tick(){
   const left=Math.max(0,Math.ceil((deadline-Date.now())/1000))
   $('timerState').textContent=left?'Timp rămas · '+Math.floor(left/60)+' min '+String(left%60).padStart(2,'0')+' s':'Temporizator oprit'
   $('timerCancel').disabled=!left
 }
 $('minutes').value=localStorage.minutes||30
 $('timerAction').value=localStorage.timerAction||'stop'
 $('timerGo').onclick=async()=>{
   const m=Number($('minutes').value)
   if(!Number.isInteger(m)||m<1||m>1440){$('minutes').focus();$('minutes').reportValidity();return}
   const action=$('timerAction').value
   deadline=await api.timer(m,action);localStorage.minutes=m;localStorage.timerAction=action;tick()
 }
 $('timerCancel').onclick=async()=>{deadline=await api.timer(0,'stop');tick()}
 api.onExpired(()=>{deadline=0;stop();tick()})
 api.deadline().then(t=>{deadline=t;tick()})
 setInterval(()=>{if(deadline&&$('prefs').open)tick()},1000)
 $('settings').addEventListener('click',tick)
 for(const d of document.querySelectorAll('#prefs details')){
   d.addEventListener('toggle',()=>{if(d.open)for(const other of document.querySelectorAll('#prefs details'))if(d!==other)other.open=false})
 }
 $('configureLink').addEventListener('click',()=>{$('linkForm').closest('details').open=true})
})()