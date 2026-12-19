'use strict'
function builtIn(key){
 return {station:key,logo:stations[key].config?.logo,config:stations[key].config,live:true,custom:stations[key].custom,name:stations[key].name||(key==='popular'?'Radio Mistik Popular':'Radio Mistik Sound'),url:stations[key][0]}
}
let activeSource=builtIn(station.value),phase='Oprit',track={},queueControls
const retry=recovery(audio,()=>wanted&&activeSource.live,()=>start(true),message=>{
 if(message.startsWith('Reconectare')&&activeSource.config?.backup)backupPlaying=true
 if(message.startsWith('Flux indisponibil'))release()
 state(message)
},directAudio,()=>audio)
function controls(){
 const playing=isPlaying()
 $('plPlay').classList.toggle('is-playing',playing)
 // Pause remains available to cancel a pending connection.
 $('plPlay').classList.toggle('is-pending',wanted&&!playing)
 $('plPlay').setAttribute('aria-label',wanted?'Pauză':'Redare')
 $('plPlay').title=wanted?'Pauză':'Redare'
 const navigate=!!activeSource.item&&queueControls?.count()>1
 for(const id of ['plNext','plPrev'])$(id).disabled=!navigate
 $('plRepeat').disabled=activeSource.live
 $('plShuffle').disabled=!navigate||activeSource.live
 queueControls?.paint()
}
function isPlaying(text=phase){
 return wanted&&(text==='● LIVE'||text==='În redare')&&!audio.paused&&!audio.ended&&!audio.error
}
function state(text){
 phase=text
 const playing=isPlaying(text)
 const mode=playing?'on':/indisponibil|Fără conexiune/i.test(text)?'error':text==='Pauză'?'pause':/Reconectare/.test(text)?'retry':/Conectare|încarcă/i.test(text)?'wait':'idle'
 document.body.setAttribute?.('data-state',mode)
 document.body.classList.toggle('live',playing&&activeSource.live)
 $('status').textContent=playing?(activeSource.live?'Online':'Local'):mode==='idle'?'Oprit':text
 $('status').title=playing&&backupPlaying?'Flux de rezervă':''
 const name=[track.artist,track.title||(!activeSource.live?activeSource.name.replace(/\.[^.]+$/,''):'')].filter(Boolean).join(' – ')||track.stationName||$('title').textContent||activeSource.name
 playback.state('universal',text==='Oprit'?'Redare oprită':text,playing?name:'')
 $('current').title=playing?name:''
 controls()
}
function details(data={}){
 const previous=track
 track=data
 if(data.title)record(data)
 const src=activeSource
 const name=src.station||src.item?src.name:data.stationName||src.name
 $('sourceLabel').textContent=src.live?(stations[src.station]?.name||name):data.title||src.name.replace(/\.[^.]+$/,'')
 $('sourceLabel').title=$('sourceLabel').textContent
 $('liveAudience').classList?.toggle('musicMode',!src.live||!(src.station||src.item||src.url))
 setTrackText('title',data.title||(src.live?name:src.name.replace(/\.[^.]+$/,'')))
 setTrackText('artist',data.artist||'')
 if(!data.art||previous.title!==data.title||previous.artist!==data.artist||previous.art!==data.art){
   ++artworkGeneration
   if(data.art)showArtwork([data.art,src.logo].filter(Boolean),epoch)
   else if($('art').getAttribute?.('src')!==(src.logo||defaultLogo()))$('art').src=src.logo||defaultLogo()
 }
 state(phase)
}
async function configuredDetails(source,t,id){
 const c=source.config||{}
 if(c.cover||c.avatar){
  const img=await window.radio.service('image',t.live&&c.avatar?c.avatar:c.cover||c.avatar).catch(()=>null)
  if(img)t.art=img
 }
 if(id!==epoch)return
 details(t)
 if(c.history&&wanted&&histories.length<5){
  const rows=await window.radio.service('history',c.history).catch(()=>[])
  if(id!==epoch||!wanted)return
  const seen=new Set(histories.map(x=>x.key))
  seen.add(trackKey([t.artist,t.title].filter(Boolean).join(' – ')))
  for(const row of rows){
   const label=[row.artist,row.title].filter(Boolean).join(' – '),key=trackKey(label)
   if(!row.title||seen.has(key)||histories.length>=5)continue
   histories.push({...row,key,label,time:'',source:source.name});seen.add(key)
  }
  renderHistory()
 }
}
let checkingEpoch=-1
async function metadata(){
 const source=activeSource,id=epoch
 if(checkingEpoch===id)return
 checkingEpoch=id
 try{
  if(source.station&&source.config?.meta){
   const t=await window.radio.service('meta',source.config.meta)
   if(id!==epoch)return
   $('dj').textContent=t.dj||''
   await configuredDetails(source,t,id)
  }else if(source.station&&!source.custom){
   const t=await window.radio.track(stations[source.station][1])
   if(id!==epoch)return

   $('dj').textContent=t.dj==='Auto DJ'?'Auto DJ Mistik':t.dj
   await configuredDetails(source,{...t,art:t.art||t.avatar},id)

  }else if(source.station&&source.custom&&source.config&&(source.config.cover||source.config.avatar||source.config.history)){
   await configuredDetails(source,{...track},id)
  }else if(!source.live){
   const result=await window.radio.tags(source.url)
   if(id===epoch)details({...result,title:result?.title||source.name.replace(/\.[^.]+$/,'')})
  }
 }catch{if(id===epoch){details(source.live?{}:{title:source.name});$('dj').textContent=''}}
 finally{if(checkingEpoch===id)checkingEpoch=-1}
}
let audienceTimer
function watchAudience(source,id){
 if(!source.live)return
 async function refresh(){
  const n=await (source.config?.audience?window.radio.service("listeners",source.config.audience):window.radio.audience(source.url)).catch(()=>null)
  if(id===epoch&&wanted&&activeSource===source)setListeners(n)
 }
 refresh()
 audienceTimer=setInterval(refresh,15000)
}
let backupPlaying=false,returnTimer,fadeTimer,returnAttempts=0
function release(){
 clearTimeout(returnTimer);clearInterval(fadeTimer)
 clearInterval(audienceTimer)
 ++epoch; ++starting; ++artworkGeneration
 wanted=false;lastTrack=''
 audio.pause()
 audio.removeAttribute('src')
 audio.load()
 audio.tryCors=false
}
function stop(){
 window.stopTest?.()
 if(typeof finishSong==="function")finishSong()
 retry.reset();release();state('Oprit');details()
 setListeners(null);$('dj').textContent=''
}
function selectStation(key){
 localStorage.station=key;delete localStorage.lastRadio;queueControls?.clear();window.dispatchEvent?.(new Event('playlist-saved'))
 selectSource(builtIn(key))
}
function selectSource(source){
 if(typeof finishSong==="function")finishSong()
 activeSource=source
 syncUI()
 return start()
}
async function start(reconnecting=false){
 window.stopTest?.()
 if(!reconnecting){retry.reset();backupPlaying=false;returnAttempts=0}
 release()
 const id=epoch,source=activeSource
 bindPlayback(id)
 wanted=true
 setListeners(null);$('dj').textContent=''
 state(reconnecting?'Reconectare…':'Conectare…');details()
 if(source.live&&!retry.begin())return
 watchAudience(source,id)
 metadata()
 try{
  processedAudio.muted=audio.muted
  audio=processedAudio
  meter.resume()
  let url=backupPlaying&&source.config?.backup||source.url
  audio.volume=localStorage.fadeAudio==="true"?0:Number(slider.value)/100
  if(!backupPlaying&&source.live&&(!source.station||source.custom)&&window.radio.online){
   try{url=await window.radio.online(url,id)}catch{}
   if(id!==epoch)return
  }
  try{await meter.play(audio,url,()=>id===epoch,!backupPlaying&&source.live&&url!==source.url)}
  catch(e){
   if(backupPlaying||id!==epoch||url===source.url||(source.station&&!source.custom)||!source.live)throw e
   retry.reset()
   if(!retry.begin())return
   await meter.play(audio,source.url,()=>id===epoch)
  }
 }catch{if(id===epoch&&wanted)failure()}
}
function failure(){
 if(!wanted)return
 if(activeSource.live){details();retry.fail()}
 else{wanted=false;state('Redare indisponibilă')}
}
window.radio.onSong((id,t)=>{if(id===epoch&&wanted&&(!activeSource.station||activeSource.custom)&&activeSource.live&&!activeSource.config?.meta){if(activeSource.config?.cover||activeSource.config?.avatar)configuredDetails(activeSource,t,id);else details(t)}})
function bindPlayback(generation){
 const since=globalThis.performance?.now()??0
 for(const media of [processedAudio,directAudio]){
 function current(event){
  return generation===epoch && media===audio && wanted &&
    (!event || event.timeStamp>=since) && !retry.pending?.()
 }
 function ready(){
  return !media.paused&&!media.error&&!media.ended&&!media.seeking&&media.readyState>=3
 }
 let waitingAt=null
 function playing(event){
  if(!current(event)||!ready()||isPlaying())return
  waitingAt=null
  if(activeSource.live)retry.playing()
  state(activeSource.live?'● LIVE':'În redare')
  if(track.title)record(track)
  afterPlaying()
 }
 media.onplaying=playing
 // A stalled download can still have seconds of playable audio buffered.
 // Only waiting signals a playback interruption. The watchdog handles a
 // transport which stops progressing without sending a waiting event.
 media.onwaiting=event=>{
  if(!current(event)||media.paused||media.error||media.ended||ready())return
  waitingAt=media.currentTime
  if(!phase.startsWith('Reconectare'))state('Se încarcă…')
 }
 media.ontimeupdate=event=>{
  if(waitingAt!==null&&media.currentTime>waitingAt)playing(event)
 }
function afterPlaying(){
 const id=epoch
 clearInterval(fadeTimer)
 if(localStorage.fadeAudio==='true'){
  let step=0
  fadeTimer=setInterval(()=>{if(++step>=10||epoch!==id)clearInterval(fadeTimer);if(id===epoch)audio.volume=Number(slider.value)/100*step/10},30)
 }
 if(!backupPlaying||returnAttempts>=3)return

 clearTimeout(returnTimer)
 let tries=0
 async function check(){
  if(!wanted||id!==epoch)return
  const ok=await window.radio.service('probe',activeSource.url).catch(()=>false)
  if(!wanted||id!==epoch)return
  if(ok&&returnAttempts<3){returnAttempts++;backupPlaying=false;start(true)}
  else if(++tries<5)returnTimer=setTimeout(check,60000)
 }
 returnTimer=setTimeout(check,60000)
}
media.onpause=event=>{
 if(current(event)&&media.src&&media.paused&&!media.ended&&!media.error&&(['● LIVE','În redare'].includes(phase)||waitingAt!==null)){
  wanted=false;state('Pauză')
 }
}
media.onerror=event=>{if(current(event)&&media.error&&!media.tryCors)failure()}
media.onended=event=>{if(!current(event))return
 if(!wanted||!audio.ended)return
 if(typeof finishSong==="function")finishSong()
 if(activeSource.live)failure()
 else queueControls.ended()
}
}
}
$('plPlay').onclick=()=>{
 if(wanted){
  retry.reset()
  if(activeSource.live){release();details();setListeners(null);$('dj').textContent=''}
  else{wanted=false;audio.pause()}
  state('Pauză')
 }else if(!activeSource.live&&phase==='Pauză'&&audio.src){
  wanted=true;bindPlayback(epoch);meter.resume();state('Se încarcă…')
  const id=epoch
  audio.play().catch(()=>{if(id===epoch)failure()})
 }else start()
}
$('plStop').onclick=stop
function mute(value){
 audio.muted=value
 $('plMute').classList.toggle('muted',value)
 $('plMute').setAttribute('aria-pressed',String(value))
 $('plMute').title=value?'Reactivează sunetul':'Dezactivează sunetul'
}
mute((localStorage.playlistMuted??localStorage.muted)==='true')
$('plMute').onclick=()=>{mute(!audio.muted);localStorage.playlistMuted=localStorage.muted=String(audio.muted)}
const slider=$('plVolume')
slider.value=localStorage.playlistVolume??localStorage.volume??75
audio.volume=Number(slider.value)/100
slider.oninput=()=>{audio.volume=slider.value/100;localStorage.volume=localStorage.playlistVolume=slider.value}
syncUI();details();metadata()
setInterval(()=>{if(activeSource.station&&wanted&&navigator.onLine)metadata()},8000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&activeSource.station&&wanted)metadata()})
