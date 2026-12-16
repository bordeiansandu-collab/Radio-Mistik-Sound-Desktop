'use strict'
function builtIn(key){
 return {station:key,live:true,name:key==='popular'?'Radio Mistik Popular':'Radio Mistik Sound',url:stations[key][0]}
}
let activeSource=builtIn(station.value),phase='Oprit',track={},queueControls
const retry=recovery(audio,()=>wanted&&activeSource.live,()=>start(true),state)
function controls(){
 const playing=wanted
 $('plPlay').classList.toggle('is-playing',playing)
 $('plPlay').setAttribute('aria-label',playing?'Pauză':'Redare')
 $('plPlay').title=playing?'Pauză':'Redare'
 const navigate=!!activeSource.item&&queueControls?.count()>1
 for(const id of ['plNext','plPrev'])$(id).disabled=!navigate
 $('plRepeat').disabled=activeSource.live
 $('plShuffle').disabled=!navigate||activeSource.live
 queueControls?.paint()
}
function state(text){
 phase=text
 document.body.classList.toggle('live',text==='● LIVE')
 $('status').textContent=text
 const playing=text==='● LIVE'||text==='În redare'
 const name=[track.artist,track.title].filter(Boolean).join(' – ')||track.stationName||$('title').textContent||activeSource.name
 playback.state('universal',text==='Oprit'?'Redare oprită':text,playing?name:'')
 $('current').title=playing?name:''
 controls()
}
function details(data={}){
 const previous=track
 track=data
 const src=activeSource
 const name=data.stationName||src.name
 $('sourceKind').textContent=src.station?'Radio':src.live?'Online':'Local'
 $('sourceLabel').textContent=src.live?name:'PC · '+src.name
 $('sourceLabel').title=$('sourceLabel').textContent
 $('footerKind').textContent=src.live?'Radio online':'Fișier local'
 setTrackText('title',data.title||(src.live?name:src.name.replace(/\.[^.]+$/,'')))
 setTrackText('artist',data.artist||'')
 if(!data.art||previous.title!==data.title||previous.artist!==data.artist||previous.art!==data.art){
   ++artworkGeneration
   $('art').src=defaultLogo()
   if(data.art)showArtwork([data.art],epoch)
 }
 state(phase)
}
let checkingEpoch=-1
async function metadata(){
 const source=activeSource,id=epoch
 if(checkingEpoch===id)return
 checkingEpoch=id
 try{
  if(source.station){
   const t=await window.radio.track(stations[source.station][1])
   if(id!==epoch)return

   $('dj').textContent=t.dj==='Auto DJ'?'Auto DJ Mistik':t.dj
   details({...t,art:t.art||t.avatar})
   record(t)
  }else if(!source.live){
   const result=await window.radio.tags(source.url)
   if(id===epoch)details(result)
  }
 }catch{if(id===epoch){details();$('dj').textContent=''}}
 finally{if(checkingEpoch===id)checkingEpoch=-1}
}
let audienceTimer
function watchAudience(source,id){
 if(!source.live)return
 async function refresh(){
  const n=await window.radio.audience(source.url).catch(()=>null)
  if(id===epoch&&wanted&&activeSource===source)setListeners(n)
 }
 refresh()
 audienceTimer=setInterval(refresh,15000)
}
function release(){
 clearInterval(audienceTimer)
 ++epoch; ++starting; ++artworkGeneration
 wanted=false;lastTrack=''
 audio.pause()
 audio.removeAttribute('src')
 audio.load()
 audio.tryCors=false
}
function stop(){
 retry.reset();release();state('Oprit');details()
 setListeners(null);$('dj').textContent=''
}
function selectStation(key){
 queueControls?.clear()
 selectSource(builtIn(key))
}
function selectSource(source){
 activeSource=source
 syncUI()
 return start()
}
async function start(reconnecting=false){
 if(!reconnecting)retry.reset()
 release()
 const id=epoch,source=activeSource
 wanted=true
 setListeners(null);$('dj').textContent=''
 state('Conectare…');details()
 if(source.live&&!retry.begin())return
 watchAudience(source,id)
 metadata()
 try{
  meter.resume()
  let url=source.url
  if(source.live&&!source.station&&window.radio.online){
   try{url=await window.radio.online(url,id)}catch{}
   if(id!==epoch)return
  }
  try{await meter.play(audio,url,()=>id===epoch)}
  catch(e){
   if(id!==epoch||url===source.url||source.station||!source.live)throw e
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
window.radio.onSong((id,t)=>{if(id===epoch&&wanted&&!activeSource.station&&activeSource.live)details(t)})
audio.onplaying=()=>{if(wanted&&!audio.paused&&!audio.error)state(activeSource.live?'● LIVE':'În redare')}
audio.onwaiting=()=>{if(wanted&&!audio.paused)state('Se încarcă…')}
audio.onerror=()=>{if(audio.error&&!audio.tryCors)failure()}
audio.onended=()=>{
 if(!wanted||!audio.ended)return
 if(activeSource.live)failure()
 else queueControls.ended()
}
$('plPlay').onclick=()=>{
 if(wanted){
  retry.reset()
  if(activeSource.live){release();details();setListeners(null);$('dj').textContent=''}
  else{wanted=false;audio.pause()}
  state('Pauză')
 }else if(!activeSource.live&&phase==='Pauză'&&audio.src){
  wanted=true;meter.resume();controls()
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
