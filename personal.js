'use strict'
function streamURL(value){
 const u=new URL(value.trim())
 if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw Error()
 return u.href
}
;(()=>{
 const keys=['sound','popular'],defaults={}
 let cancel=()=>{}
 for(const k of [...keys,'radio']){
   const button=$(k+'Test'),result=$(k+'Result')
   button.onclick=()=>{
     const same=button.dataset.active
     cancel()
     if(same)return
     let url
     try{url=streamURL($(k+'Url').value)}catch{result.textContent='Adresă invalidă';return}
     let resume=wanted
     if(resume)$('plPlay').click()
     const pausedEpoch=epoch
     const probe=new Audio()
     probe.volume=audio.muted?0:audio.volume
     let timeout=setTimeout(()=>finish('Flux indisponibil'),15000)
     let ended=false
     function finish(text=''){
       if(ended)return
       ended=true;if(resume&&!wanted&&epoch===pausedEpoch&&phase==='Pauză')queueMicrotask(()=>{if(!wanted&&epoch===pausedEpoch&&phase==='Pauză')$('plPlay').click()});clearTimeout(timeout);probe.pause();probe.removeAttribute('src');probe.load()
       result.textContent=text;button.textContent='Testează fluxul';delete button.dataset.active;cancel=()=>{}
     }
     cancel=()=>finish();window.stopTest=()=>{resume=false;cancel()}
     button.dataset.active='1';button.textContent='Oprește testul';result.textContent='Conectare…'
     probe.onplaying=()=>{clearTimeout(timeout);timeout=setTimeout(()=>finish('Test încheiat'),15000);result.textContent='Flux activ'}
     probe.onerror=()=>finish('Flux indisponibil')
     probe.onended=()=>finish('Test încheiat')
     probe.src=url;probe.play().catch(()=>finish('Redare imposibilă'))
   }
   $(k+'Url').oninput=()=>{cancel();result.textContent=''}
 }
 for(const id of ['prefs','radioDialog'])$(id).addEventListener('close',()=>cancel())
 $('primary').addEventListener('toggle',()=>{if(!$('primary').open)cancel()})
 for(const k of keys){defaults[k]={name:$(k).textContent,url:stations[k][0]};extendStation(k,defaults[k])}
 function apply(data){
   for(const k of keys){
     const {name,url}=data[k];streamURL(url);showExtras(k,data[k])
     stations[k].name=name;stations[k][0]=url;stations[k].custom=url!==defaults[k].url
     $(k+'Name').value=name;$(k+'Url').value=url
     $('about'+(k==='sound'?'Sound':'Popular')).textContent=name;$(k).textContent=name;station.querySelector('[value='+k+']').textContent=name
     const b=$(k==='sound'?'pickSound':'pickPopular')
     b.lastChild.textContent=name;b.title=name
     b.style.fontSize=''
     if(b.scrollWidth>b.clientWidth)b.style.fontSize=Math.max(11,Math.floor(parseFloat(getComputedStyle(b).fontSize)*b.clientWidth/b.scrollWidth))+'px'
     b.style.overflow='hidden';b.style.whiteSpace='nowrap'
   }
   window.radio.labels(data.sound.name,data.popular.name)
 }
 try{apply(JSON.parse(localStorage.primaryStations||'null')||defaults)}catch{apply(defaults)}
 function save(reset){
   cancel()
   try{
     const data={}
     for(const k of keys){
       const name=$(k+'Name').value.trim()
       if(!reset&&!name)throw Error()
       data[k]=reset?defaults[k]:{...stationExtras(k),name,url:streamURL($(k+'Url').value)}
     }
     for(const k of keys)if(data[k].url===data[k].backup||Object.values(data[k]).some(v=>typeof v==='string'&&v.startsWith('http')&&v.length>2048))throw Error()
     const encoded=JSON.stringify(data)
     if(new Blob([JSON.stringify([encoded,localStorage.personalPlaylist||'[]'])]).size>3980000)throw Error()
     localStorage.primaryStations=encoded
     apply(data)
     if(activeSource.station&&!activeSource.item){
       const playing=wanted
       stop();activeSource=builtIn(station.value);syncUI();details()
       if(playing)start()
     }
     window.dispatchEvent(new Event('playlist-saved'))
     $('mainResult').textContent=reset?'Configurație originală restaurată.':'Posturi salvate.'
   }catch{$('mainResult').textContent='Verifică denumirile și adresele HTTP sau HTTPS.'}
 }
 $('cancelMain').onclick=()=>{cancel();apply(JSON.parse(localStorage.primaryStations||'null')||defaults);$('mainResult').textContent='';$('primary').open=false}
 $('saveMain').onclick=()=>save(false)
 $('resetMain').onclick=()=>{if(confirm('Restabilești ambele posturi originale?'))save(true)}
})()
