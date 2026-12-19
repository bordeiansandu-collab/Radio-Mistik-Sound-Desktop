'use strict'
// A delayed event from the previous source must never overwrite the new player.
function playbackDisplay(document){
 const label=document.getElementById('playbackLabel')
 const current=document.getElementById('current')
 let owner=null
 function state(source,message,name=''){
  if(owner && owner!==source && !name)return
  owner=name?source:null
  label.textContent=name?'Acum asculți la':message
  if(current.textContent!==name)current.textContent=name
 }
 function watch(source,media,getName,enabled=()=>true){
  media.addEventListener('playing',()=>{
   if(enabled()&&!media.paused&&!media.ended&&!media.error)state(source,'',getName())
  })
  for(const [event,message] of Object.entries({pause:'Pauză',waiting:'Se încarcă…',ended:'Redare oprită',emptied:'Redare oprită',error:'Redare indisponibilă'})){
   media.addEventListener(event,()=>{
    if(owner!==source)return
    if(event==='pause'&&!media.paused)return
    if(event==='emptied'&&media.readyState>0)return
    state(source,event==='pause'&&(media.ended||!media.src)?'Redare oprită':message)
   })
  }
 }
 state(null,'Redare oprită')
 return {watch,state}
}
const playback=playbackDisplay(document)
