if(!localStorage.getItem('radioSchema')){
 const previous=window.radio.bootstrap()
 if(previous)for(const [k,v] of Object.entries(previous))if(localStorage.getItem(k)===null)localStorage.setItem(k,v)
 localStorage.setItem('radioSchema','1')
}
let artworkGeneration=0; const artworkChecks=new Map();
const $=id=>document.getElementById(id);const stations={sound:['https://radio-s.go.ro/listen/mistik_sound_radio/radio.mp3','mistik_sound_radio'],popular:['https://radio-s.go.ro:2443/listen/mistik_sound_party/radio.mp3','mistik_sound_party']};const audio=new Audio();
meter.watch(audio)
let epoch=0,wanted=false,starting=0,lastTrack='',lastNotice='',noticeAt=0
const station=$('station')
station.value=Object.hasOwn(stations,localStorage.station)?localStorage.station:'sound'
document.body.classList.toggle('light',localStorage.theme==='light')
$('schedule').onclick=()=>{$('program').hidden=!$('program').hidden}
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

function syncUI(){
 for(const [id,key] of [['pickSound','sound'],['pickPopular','popular'],['sound','sound'],['popular','popular']])
 $(id).classList.toggle('active',activeSource.station===key)
}
station.onchange=()=>{
 localStorage.station=station.value
 renderHistory()
 selectStation(station.value)
}
for(const [id,key] of [['pickSound','sound'],['pickPopular','popular']])$(id).onclick=()=>{station.value=key;station.onchange()}
$('histnav').onclick=()=>{$('history').scrollIntoView({behavior:'smooth',block:'center'})};$('light').onclick=()=>{document.body.classList.add('light');localStorage.theme='light'};$('theme').onclick=()=>{document.body.classList.remove('light');localStorage.theme='dark'};document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>$(b.dataset.go).click());

$('settings').onclick=()=>$('prefs').showModal();$('prefClose').onclick=()=>$('prefs').close();$('prefLight').onclick=()=>$('light').click();$('prefDark').onclick=()=>$('theme').click();$('home').classList.add('active');

const scalePref=$('uiScale');const allowedScales=['auto','75','90','100','110','125','150'];let savedScale=localStorage.getItem('uiScale');scalePref.value=allowedScales.includes(savedScale)?savedScale:'auto';
function fitDashboard(){const d=$('dashboard');const scale=scalePref.value==='auto'?1:Number(scalePref.value)/100;d.style.zoom=Math.max(0.47,scale*Math.min(innerWidth/1670,(innerHeight-35)/941));$('scaleInfo').textContent=Math.round(scale*100)+'%';}scalePref.addEventListener('change',()=>{localStorage.setItem('uiScale',scalePref.value);fitDashboard()});window.addEventListener('resize',fitDashboard);new ResizeObserver(fitDashboard).observe($('viewport'));fitDashboard();new MutationObserver(()=>{$('connection').textContent=document.body.classList.contains('live')?'● Conectat':'● '+$('status').textContent}).observe($('status'),{childList:true});

$('art').addEventListener('error',()=>{if(!$('art').src.endsWith('/logo.png'))$('art').src='logo.png'});

function defaultLogo(){
 return document.body.classList.contains('light')?'mistik-light.svg':'mistik-dark.svg'
}
function refreshDefaultLogo(){
 const image=$('art')
 const current=image.getAttribute('src')
 if(['mistik-dark.svg','mistik-light.svg'].includes(current)&&current!==defaultLogo())image.src=defaultLogo()
}
new MutationObserver(refreshDefaultLogo).observe(document.body,{attributes:true,attributeFilter:['class']})
refreshDefaultLogo()
// Validate decoded artwork before replacing the visible cover.

function usableArtwork(src){
  if(!src)return Promise.resolve(false);
  if(artworkChecks.has(src))return artworkChecks.get(src);
  const result=new Promise(resolve=>{const img=new Image();img.onerror=()=>resolve(false);img.onload=()=>{try{const c=document.createElement('canvas');c.width=c.height=32;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,32,32);const pixels=ctx.getImageData(0,0,32,32).data;let visible=0;for(let i=0;i<pixels.length;i+=4){if(pixels[i+3]>16&&Math.max(pixels[i],pixels[i+1],pixels[i+2])>12)visible++;}resolve(visible>=4);}catch{resolve(false);}};img.src=src;});
  artworkChecks.set(src,result);if(artworkChecks.size>8)artworkChecks.delete(artworkChecks.keys().next().value);return result;
}
async function showArtwork(candidates,e){const generation=++artworkGeneration;let chosen=null;for(const src of candidates){if(await usableArtwork(src)){chosen=src;break;}}chosen??=defaultLogo();if(e===epoch&&generation===artworkGeneration&&$('art').getAttribute('src')!==chosen)$('art').src=chosen;}

function setTrackText(id,value){const el=$(id), text=String(value??'');if(el.dataset.trackText===text)return;el.dataset.trackText=text;el.title=text;const span=document.createElement('span');span.className='track-scroll-text';span.textContent=text;el.replaceChildren(span);measureTrack(el);}
function measureTrack(el){const span=el.firstElementChild;if(!span)return;const distance=Math.max(0,span.scrollWidth-el.clientWidth);const key=String(distance);if(span.dataset.distance===key)return;span.dataset.distance=key;span.style.setProperty('--track-start',`${el.clientWidth}px`);span.style.setProperty('--track-distance',`-${span.scrollWidth}px`);span.style.setProperty('--track-duration',`${Math.max(4,(span.scrollWidth+el.clientWidth)/35)}s`);span.classList.toggle('track-moving',distance>1);}
const trackObserver=new ResizeObserver(()=>['title','artist'].forEach(id=>measureTrack($(id))));['title','artist'].forEach(id=>trackObserver.observe($(id)));

// Apply saved theme at startup and keep native caption controls synchronized.
{ const syncCaption=()=>window.radio?.captionTheme?.(document.body.classList.contains("light")?"light":"dark")?.catch(console.warn); new MutationObserver(syncCaption).observe(document.body,{attributes:true,attributeFilter:["class"]}); syncCaption(); }

renderHistory();
window.addEventListener('error',e=>window.radio?.reportError(e.message).catch(()=>{}));
window.addEventListener('unhandledrejection',()=>window.radio?.reportError('Promisiune respinsă în interfață').catch(()=>{}));
window.radio?.onTray(key=>{if(['play','sound','popular','mute'].includes(key))$(({play:'plPlay',mute:'plMute'})[key]||key).click()});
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

{
 const image=document.getElementById('art')
 const fit=()=>{
   const style=getComputedStyle(image.parentElement)
   const maxWidth=parseFloat(style.getPropertyValue('--max-w'))
   const maxHeight=parseFloat(style.getPropertyValue('--max-h'))
   image.classList.toggle('wide-cover',image.naturalWidth*maxHeight>image.naturalHeight*maxWidth)
 }
 image.addEventListener('load',fit)

 if(image.complete)fit()
}
