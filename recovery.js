'use strict'
function recovery(media,desired,restart,display,alternate,getMedia=()=>media){
 let exhausted=false,timer,attempt=0,last=0,progress=0,stable=0
 const cancel=()=>{clearTimeout(timer);timer=null}
 function reset(){cancel();exhausted=false;attempt=last=stable=0}
 function begin(){
   cancel();stable=0;last=Date.now();progress=getMedia().currentTime
   if(!navigator.onLine){display('Fără conexiune');return false}
   return true
 }
 function fail(){
   if(!desired()||timer||exhausted)return
   stable=0
   if(!navigator.onLine){display('Fără conexiune');return}
   if(attempt>=8){exhausted=true;display('Flux indisponibil · reîncearcă');return}
   const delay=[2,5,10,20,30][Math.min(4,attempt++)]
   display('Reconectare în '+delay+' s…')
   timer=setTimeout(()=>{timer=null;if(desired())restart()},delay*1000)
 }
 function wake(){if(desired()){reset();restart()}}
 window.addEventListener('offline',()=>{cancel();if(desired())display('Fără conexiune')})
 window.addEventListener('online',wake)
 window.radio.onResume(wake)
 for(const target of [media,alternate].filter(Boolean)){
 target.addEventListener('playing',()=>{if(desired()){cancel();last=stable=Date.now();progress=getMedia().currentTime}})
 for(const event of ['waiting','stalled'])target.addEventListener(event,()=>{if(desired()&&!timer)display('Se încarcă…')})
 }
 setInterval(()=>{
   if(!desired()||timer||!navigator.onLine)return
   const now=Date.now()
   if(getMedia().currentTime!==progress&&!getMedia().paused){
     progress=getMedia().currentTime;last=now
     if(stable&&now-stable>15000)attempt=0
   }else if(last&&now-last>=20000)fail()
 },2000)
 return {reset,begin,fail}
}
window.recovery=recovery