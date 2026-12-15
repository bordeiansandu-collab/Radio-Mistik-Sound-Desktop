if(!localStorage.getItem('radioSchema')){
 const previous=window.radio.bootstrap()
 if(previous)for(const [k,v] of Object.entries(previous))if(localStorage.getItem(k)===null)localStorage.setItem(k,v)
 localStorage.setItem('radioSchema','1')
}
let artworkGeneration=0; const artworkChecks=new Map();
const $=id=>document.getElementById(id);const stations={sound:['https://radio-s.go.ro/listen/mistik_sound_radio/radio.mp3','mistik_sound_radio'],popular:['https://radio-s.go.ro:2443/listen/mistik_sound_party/radio.mp3','mistik_sound_party']};const audio=new Audio();audio.crossOrigin="anonymous";meter.watch(audio);let starting=0;let wanted=false,epoch=0,busy=false;const station=$('station');station.value=Object.hasOwn(stations,localStorage.station)?localStorage.station:'sound';$('volume').value=localStorage.volume??75;audio.muted=localStorage.muted==='true';audio.volume=Number($('volume').value)/100;document.body.classList.toggle('light',localStorage.theme==='light');playback.watch('radio',audio,()=>station.value==='popular'?'Radio Mistik Popular':'Radio Mistik Sound',()=>wanted)
function status(t){if(t!=='● LIVE')lastTrack='';if(t!=='● LIVE')playback.state('radio',t==='Oprit'?'Redare oprită':t);$('status').textContent=t;$('play').classList.toggle('is-playing',wanted);$('play').setAttribute('aria-label',wanted?'Pauză':'Redare');document.body.classList.toggle('live',t==='● LIVE')}
let lastTrack='',lastNotice='',noticeAt=0
const retryRadio=recovery(audio,()=>wanted,start,status)
async function start(){
 window.stopPersonal?.()
 wanted=true
 const ticket=++starting
 if(!retryRadio.begin()){audio.pause();audio.removeAttribute('src');audio.load();return}
 status('Conectare…')
 try{
   meter.prepare(audio)
   const url=await window.radio.stream(station.value)
   if(!wanted||ticket!==starting)return
   audio.src=url
   await audio.play()
 }catch{if(wanted&&ticket===starting)retryRadio.fail()}
}
function stop(){
 starting++;wanted=false;lastTrack='';retryRadio.reset()
 audio.pause();audio.removeAttribute('src');audio.load();status('Oprit')
}
audio.addEventListener('playing',()=>{if(wanted)status('● LIVE')})
for(const event of ['error','ended'])audio.addEventListener(event,retryRadio.fail)
$('play').onclick=()=>wanted?stop():start();$('stop').onclick=stop;$('volume').oninput=()=>{audio.volume=Number($('volume').value)/100;localStorage.volume=$('volume').value;syncVolume()};$('mute').onclick=()=>{audio.muted=!audio.muted;localStorage.muted=String(audio.muted);syncVolume()};station.onchange=()=>{localStorage.station=station.value;epoch++;retryRadio.reset();lastTrack=''; artworkGeneration++;setListeners(null);setTrackText('title','Se încarcă…');setTrackText('artist','');$('dj').textContent='';$('art').src='warm-art.png';if(wanted)start();update()};async function update(){if(busy)return;busy=true;const e=epoch,session=starting;try{const t=await window.radio.track(stations[station.value][1]);if(e!==epoch)return;setListeners(t.listeners);setTrackText('title',t.artist||t.title||'Nicio piesă disponibilă');setTrackText('artist',t.artist?t.title:'');$('dj').textContent=t.dj==='Auto DJ'?'Auto DJ Mistik':t.dj;showArtwork(t.live?[t.avatar,t.art]:[t.art],e);record(t,session===starting)}catch{if(e===epoch){artworkGeneration++;setListeners(null);setTrackText('title',(station.value==='popular'?'Radio Mistik Popular':'Radio Mistik Sound')+' – Live');setTrackText('artist','Muzică pentru toate gusturile');$('dj').textContent='';$('art').src='warm-art.png'}}finally{busy=false;if(e!==epoch)update()}}$('schedule').onclick=()=>{$('program').hidden=!$('program').hidden};update();setInterval(()=>{if(navigator.onLine&&(wanted||!document.hidden))update()},8000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()});
let histories={sound:[],popular:[]};try{const h=JSON.parse(localStorage.radioHistory||'{}');for(const k of Object.keys(histories))if(Array.isArray(h[k]))histories[k]=h[k].slice(0,50)}catch{};function record(t,currentSession=true){if(!t.title)return;const key=station.value+'|'+t.artist+'|'+t.title;const historyItems=histories[station.value];
const active=currentSession&&wanted&&!audio.paused&&!audio.ended&&!audio.error&&audio.readyState>=3&&document.body.classList.contains('live')
if(active){
 if(lastTrack&&lastTrack!==key&&(lastNotice!==key||Date.now()-noticeAt>60000)&&localStorage.trackNotifications==='true'&&(localStorage.trayOnly!=='true'||document.hidden)){
   lastNotice=key;noticeAt=Date.now()
   window.radio.notify([t.artist,t.title].filter(Boolean).join(' – ')).catch(()=>{})
 }
 lastTrack=key
}
if(historyItems[0]?.key===key)return;
historyItems.unshift({key,label:[t.artist,t.title].filter(Boolean).join(' – '),art:t.art,time:new Date().toLocaleTimeString('ro-RO',{hour:'2-digit',minute:'2-digit'})});historyItems.splice(50);for(const item of historyItems.slice(4))delete item.art;try{localStorage.radioHistory=JSON.stringify(Object.fromEntries(Object.entries(histories).map(([k,v])=>[k,v.map(({art,...x})=>x)])))}catch{};renderHistory()}function renderHistory(){const historyItems=histories[station.value];$('history').replaceChildren(...historyItems.map(x=>{const li=document.createElement('li');const img=document.createElement("img");img.draggable=false;img.src="logo.png";usableArtwork(x.art).then(ok=>{if(ok)img.src=x.art});const label=document.createElement("span");label.textContent=x.label;const time=document.createElement("time");time.textContent=x.time;li.append(img,label,time);return li}))}for(const id of ['sound','popular'])$(id).onclick=()=>{station.value=id;station.onchange()};
function syncUI(){$('stationHeading').textContent=station.value==='popular'?'Radio Mistik Popular':'Radio Mistik Sound';for(const [id,key] of [['pickSound','sound'],['pickPopular','popular'],['sound','sound'],['popular','popular']])$(id).classList.toggle('active',station.value===key);$('volpct').textContent=$('volume').value+'%'}
for(const [id,key] of [['pickSound','sound'],['pickPopular','popular']])$(id).onclick=()=>{station.value=key;station.onchange()};station.addEventListener('change',syncUI);const oldChange=station.onchange;station.onchange=()=>{oldChange();syncUI();renderHistory()};$('volume').addEventListener('input',syncUI);$('histnav').onclick=()=>{$('history').scrollIntoView({behavior:'smooth',block:'center'})};$('light').onclick=()=>{document.body.classList.add('light');localStorage.theme='light'};$('theme').onclick=()=>{document.body.classList.remove('light');localStorage.theme='dark'};document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>$(b.dataset.go).click());syncUI();

$('settings').onclick=()=>$('prefs').showModal();$('prefClose').onclick=()=>$('prefs').close();$('prefLight').onclick=()=>$('light').click();$('prefDark').onclick=()=>$('theme').click();$('home').classList.add('active');

const scalePref=$('uiScale');const allowedScales=['auto','75','90','100','110','125','150'];let savedScale=localStorage.getItem('uiScale');scalePref.value=allowedScales.includes(savedScale)?savedScale:'auto';
function fitDashboard(){const d=$('dashboard');const scale=scalePref.value==='auto'?1:Number(scalePref.value)/100;d.style.zoom=Math.max(0.47,scale*Math.min(innerWidth/1670,(innerHeight-35)/941));$('scaleInfo').textContent=Math.round(scale*100)+'%';}scalePref.addEventListener('change',()=>{localStorage.setItem('uiScale',scalePref.value);fitDashboard()});window.addEventListener('resize',fitDashboard);new ResizeObserver(fitDashboard).observe($('viewport'));fitDashboard();new MutationObserver(()=>{$('connection').textContent=document.body.classList.contains('live')?'● Conectat':'● '+$('status').textContent}).observe($('status'),{childList:true});

function syncVolume(){const b=$('mute'),v=audio.muted?0:audio.volume;const off=v===0;const waves=off?'<path d="m16 9 6 6m0-6-6 6"/>':(v>0?'<path d="M15 9a4 4 0 0 1 0 6"/>':'')+(v>.33?'<path d="M18 6a8 8 0 0 1 0 12"/>':'')+(v>.66?'<path d="M21 3a12 12 0 0 1 0 18"/>':'');b.innerHTML='<svg viewBox="0 0 26 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z"/>'+waves+'</svg>';b.setAttribute('aria-label',audio.muted?'Reactivează sunetul':'Dezactivează sunetul');b.setAttribute('aria-pressed',String(audio.muted));b.title=b.getAttribute('aria-label')}syncVolume();$('art').addEventListener('error',()=>{if(!$('art').src.endsWith('/warm-art.png'))$('art').src='warm-art.png'});

// Validate decoded artwork before replacing the visible cover.

function usableArtwork(src){
  if(!src)return Promise.resolve(false);
  if(artworkChecks.has(src))return artworkChecks.get(src);
  const result=new Promise(resolve=>{const img=new Image();img.onerror=()=>resolve(false);img.onload=()=>{try{const c=document.createElement('canvas');c.width=c.height=32;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,32,32);const pixels=ctx.getImageData(0,0,32,32).data;let visible=0;for(let i=0;i<pixels.length;i+=4){if(pixels[i+3]>16&&Math.max(pixels[i],pixels[i+1],pixels[i+2])>12)visible++;}resolve(visible>=4);}catch{resolve(false);}};img.src=src;});
  artworkChecks.set(src,result);if(artworkChecks.size>8)artworkChecks.delete(artworkChecks.keys().next().value);return result;
}
async function showArtwork(candidates,e){const generation=++artworkGeneration;let chosen='warm-art.png';for(const src of candidates){if(await usableArtwork(src)){chosen=src;break;}}if(e===epoch&&generation===artworkGeneration&&$('art').getAttribute('src')!==chosen)$('art').src=chosen;}

function setTrackText(id,value){const el=$(id), text=String(value??'');if(el.dataset.trackText===text)return;el.dataset.trackText=text;el.title=text;const span=document.createElement('span');span.className='track-scroll-text';span.textContent=text;el.replaceChildren(span);measureTrack(el);}
function measureTrack(el){const span=el.firstElementChild;if(!span)return;const distance=Math.max(0,span.scrollWidth-el.clientWidth);const key=String(distance);if(span.dataset.distance===key)return;span.dataset.distance=key;span.style.setProperty('--track-start',`${el.clientWidth}px`);span.style.setProperty('--track-distance',`-${span.scrollWidth}px`);span.style.setProperty('--track-duration',`${Math.max(4,(span.scrollWidth+el.clientWidth)/35)}s`);span.classList.toggle('track-moving',distance>1);}
const trackObserver=new ResizeObserver(()=>['title','artist'].forEach(id=>measureTrack($(id))));['title','artist'].forEach(id=>trackObserver.observe($(id)));

// Apply saved theme at startup and keep native caption controls synchronized.
{ const syncCaption=()=>window.radio?.captionTheme?.(document.body.classList.contains("light")?"light":"dark")?.catch(console.warn); new MutationObserver(syncCaption).observe(document.body,{attributes:true,attributeFilter:["class"]}); syncCaption(); }

renderHistory();
window.addEventListener('error',e=>window.radio?.reportError(e.message).catch(()=>{}));
window.addEventListener('unhandledrejection',()=>window.radio?.reportError('Promisiune respinsă în interfață').catch(()=>{}));
window.radio?.onTray(key=>{if(['play','sound','popular','mute'].includes(key))$(key).click()});
for(const [id,key] of [['autoPlay','autoPlay'],['trackNotifications','trackNotifications'],['autoUpdate','autoUpdate']]){const el=$(id);el.checked=key==='autoUpdate'?localStorage[key]!=='false':localStorage[key]==='true';el.onchange=()=>localStorage[key]=String(el.checked)}
$('clearHistory').onclick=()=>{if(confirm('Ștergi istoricul ambelor posturi?')){histories={sound:[],popular:[]};localStorage.removeItem('radioHistory');renderHistory()}};
$('saveDiagnostic').onclick=()=>window.radio.diagnostic().catch(()=>alert('Jurnalul nu a putut fi salvat.'));
let checking=false
async function checkUpdate(manual){
 if(checking)return
 checking=true
 $('downloadUpdate').hidden=true
 $('updateStatus').textContent='Se verifică…'
 try{
   const r=await window.radio.checkUpdate()
   $('updateStatus').textContent='GitHub · '+r.version+' — '+(r.missing?'Installerul oficial nu este disponibil.':r.newer?'Actualizare disponibilă.':'Nu există o versiune stabilă mai nouă.')
   $('downloadUpdate').hidden=!r.newer
   if(r.newer&&!manual&&confirm('Este disponibilă versiunea '+r.version+'. Deschizi pagina oficială?'))window.radio.openUpdate()
 }catch(e){$('updateStatus').textContent=e.message.includes('Etichetă')?'Versiune GitHub nerecunoscută.':'Verificare indisponibilă. '+(e.message.match(/GitHub [0-9]+/)?.[0]||'Verifică internetul.')}
 finally{checking=false}
}
$('checkUpdate').onclick=()=>checkUpdate(true)
$('downloadUpdate').onclick=()=>window.radio.openUpdate()
const autoCheck=()=>{if($('autoUpdate').checked)checkUpdate(false)}
autoCheck();setInterval(autoCheck,86400000)
window.addEventListener('DOMContentLoaded',()=>{if($('autoPlay').checked)start()})
$('localContact').onclick=()=>$('contactDialog').showModal();$('contactClose').onclick=()=>$('contactDialog').close();$('contactForm').addEventListener('submit',async e=>{e.preventDefault();const button=$('contactSend');if(button.disabled)return;button.disabled=true;$('contactStatus').textContent='Se trimite mesajul…';try{const result=await window.radio.contact(Object.fromEntries(new FormData(e.target)));$('contactStatus').textContent=result.message;if(result.ok)e.target.reset()}catch{$('contactStatus').textContent='Trimiterea nu a putut fi confirmată. Verifică internetul înainte de a reîncerca.'}finally{button.disabled=false}});

function setListeners(count){const valid=Number.isSafeInteger(count)&&count>=0;const el=$('listeners'),box=$('audience');const text=valid?new Intl.NumberFormat('ro-RO').format(count):'—';box.classList.toggle('has-count',valid);$('audienceState').textContent=valid?'LIVE':'—';if(el.textContent!==text){el.textContent=text;if(valid&&!matchMedia('(prefers-reduced-motion: reduce)').matches)el.animate([{opacity:.55,transform:'scale(.94)'},{opacity:1,transform:'scale(1)'}],{duration:280});}}
