(()=>{
const player=new Audio();window.meter?.watch(player);let requestId=0;let items=[],index=-1,shuffle=false,repeat=false;const el=id=>document.getElementById(id);const msg=t=>el('plStatus').textContent=t;
function persist(){
 try{
   localStorage.personalPlaylist=JSON.stringify(items.filter(x=>!x.url.startsWith('blob:')).map(({name,url,favorite})=>({name,url,favorite:!!favorite})))
   window.dispatchEvent?.(new Event('playlist-saved'))
   return true
 }catch{msg('Salvarea a eșuat. Exportă o copie.');return false}
}
try{
 items=JSON.parse(localStorage.personalPlaylist||'[]').filter(x=>typeof x?.name==='string'&&typeof x.url==='string'&&/^(https?:\/\/|file:\/\/\/[a-z]:\/)/i.test(x.url))
}catch{msg('Playlist deteriorat. Verifică ultima copie.')}
let requested=false
const retryList=window.recovery?.(player,()=>requested&&isRadio(items[index]||{}),()=>play(index,true),msg)
let favoritesOnly=false
const isRadio=x=>/^https?:/i.test(x.url)
const visible=x=>!favoritesOnly||(isRadio(x)&&x.favorite)
function count(){
 const n=items.filter(visible).length
 const label=favoritesOnly?(n===1?'post favorit':'posturi favorite'):(n===1?'element în playlist':'elemente în playlist')
 msg(n+(n%100>=20||n>0&&n%100===0?' de ':' ')+label)
}
function render(){count();el('personalList').replaceChildren(...items.map((x,i)=>{const li=document.createElement('li'),b=document.createElement('button'),d=document.createElement('button');b.textContent=x.name;b.classList.toggle('online',isRadio(x));b.classList.toggle('starred',!!x.favorite);b.onclick=()=>play(i);b.classList.toggle('selected',i===index);d.textContent='×';d.setAttribute('aria-label','Elimină '+x.name);d.onclick=()=>{if(i===index){halt();index=-1}else if(i<index)index--;if(x.url.startsWith('blob:'))URL.revokeObjectURL(x.url);items.splice(i,1);render();persist()};
const duration=document.createElement('span')
duration.textContent=isRadio(x)?'(live)':x.duration||'—'
if(!isRadio(x)&&!x.duration&&!x.loading&&i<200){
 x.loading=true
 const probe=new Audio()
 probe.preload='metadata'
 probe.onloadedmetadata=()=>{if(Number.isFinite(probe.duration)){
 const sec=Math.round(probe.duration)
 x.duration=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')
 duration.textContent=x.duration}}
 probe.onerror=()=>{x.duration='Lipsește';duration.textContent=x.duration};probe.src=x.url
}
d.textContent='⋯'
d.title='Opțiuni'
d.setAttribute('aria-label','Opțiuni '+x.name)
const remove=d.onclick
d.onclick=()=>{
 const box=el('itemMenu')
 el('itemName').textContent=x.name
 el('star').hidden=!isRadio(x)
 el('star').textContent=x.favorite?'Elimină din favorite':'Adaugă la favorite'
 el('star').onclick=()=>{x.favorite=!x.favorite;box.close();render();persist()}
 el('removeItem').onclick=()=>{box.close();remove()}
 box.showModal()
}
li.append(b,duration,d);return li}).filter((_,i)=>visible(items[i])))}
el('all').onclick=()=>filter(false)
el('favorites').onclick=()=>filter(true)
function filter(f){favoritesOnly=f;el('all').classList.toggle('selected',!f);el('favorites').classList.toggle('selected',f);render()}
playback.watch('playlist',player,()=>items[index]?.name||'Playlist personal')
player.onplaying=()=>{if(!player.paused&&items[index])msg('Acum asculți: '+items[index].name)}
player.onwaiting=()=>{if(!player.paused)msg('Se încarcă…')}
player.onplay=()=>{if(player.paused)return;el('plPlay').classList.toggle('is-playing',true);el('plPlay').setAttribute('aria-label','Pauză playlist')}
function showStopped(){el('plPlay').classList.toggle('is-playing',false);el('plPlay').setAttribute('aria-label','Redare playlist')}
function setMuted(value){player.muted=value;el('plMute').classList.toggle('muted',player.muted);el('plMute').setAttribute('aria-pressed',String(player.muted))}

setMuted(localStorage.playlistMuted==='true')
el('plMute').onclick=()=>{setMuted(!player.muted);localStorage.playlistMuted=String(player.muted)}
player.onpause=()=>{if(player.paused)showStopped()};
function halt(){requested=false;retryList?.reset();requestId++;player.pause();player.removeAttribute('src');player.load();showStopped();playback.state('playlist','Redare oprită');msg('Oprit');}window.stopPersonal=halt;
async function play(i,retrying=false){const item=items[i];if(!item)return;const ticket=++requestId;stop();playback.state('playlist','Se încarcă…');index=i;render();requested=true;if(!retrying)retryList?.reset();if(player.src&&player.src!==item.url){player.pause();player.removeAttribute('src');player.load()}if(isRadio(item)&&retryList&&!retryList.begin()){player.pause();player.removeAttribute('src');player.load();return}try{if(window.meter)await window.meter.play(player,item.url,()=>ticket===requestId);else{player.src=item.url;await player.play()}}catch{if(ticket===requestId&&items[index]===item&&player.src){playback.state('playlist','Redare indisponibilă');msg('Redare indisponibilă: verifică formatul sau adresa fluxului.');if(isRadio(item))retryList?.fail()}}}
function next(dir=1){
 const indices=items.map((_,i)=>i).filter(i=>visible(items[i]))
 if(!indices.length)return
 const i=indices.indexOf(index)
 play(indices[shuffle?Math.floor(Math.random()*indices.length):i<0?(dir===1?0:indices.length-1):(i+dir+indices.length)%indices.length])
}
player.onended=()=>{if(requested&&retryList&&isRadio(items[index]||{})){retryList.fail();return}showStopped();msg('Oprit');repeat?play(index):next()};player.onerror=()=>{if(player.tryCors)return;showStopped();playback.state('playlist','Redare indisponibilă');msg('Flux sau fișier incompatibil.');retryList?.fail()};const savedVolume=Number(localStorage.playlistVolume)
el('plVolume').value=Number.isFinite(savedVolume)&&savedVolume>=0&&savedVolume<=100?savedVolume:75
player.volume=el('plVolume').value/100;
function add(url,name,local=false){try{const u=new URL(url);if(u.username||u.password||!(local?['file:','blob:']:['http:','https:']).includes(u.protocol))return;items.push({url:u.href,name:name||u.href})}catch{}}
el('playlistNav').onclick=()=>{filter(false);el('playlistPanel').scrollIntoView({behavior:'smooth',block:'nearest'});el('importList').focus({preventScroll:true})};
el('importList').onclick=()=>el('listFiles').click();el('importAudio').onclick=()=>el('audioFiles').click();el('audioFiles').onchange=e=>{
 let temporary=false
 for(const f of e.target.files){
   const url=window.radio?.localURL(f)
   if(!url)temporary=true
   add(url||URL.createObjectURL(f),f.name,true)
 }
 filter(false)
 if(persist()&&temporary)msg('Unele fișiere au doar acces temporar.')
 e.target.value=''};
el('listFiles').onchange=async e=>{const f=e.target.files[0];if(!f)return;const before=items.length;try{const lines=(await f.text()).split(/\r?\n/).map(x=>x.trim());if(/\.pls$/i.test(f.name)){const titles={};for(const l of lines){const m=l.match(/^Title(\d+)=(.*)$/i);if(m)titles[m[1]]=m[2]}for(const l of lines){const m=l.match(/^File(\d+)=(.*)$/i);if(m)add(m[2].trim(),titles[m[1]])}}else{let title='';for(const l of lines){if(l.startsWith('#EXTINF:'))title=l.split(',').slice(1).join(',');else if(l.trim()&&!l.startsWith('#')){add(l.trim(),title);title=''}}}filter(false);persist();msg(`${items.length-before} adrese importate. Pentru căi locale, adaugă direct fișierele audio.`)}catch{msg('Fișierul nu a putut fi citit.')}e.target.value=''};
el('addRadio').onclick=()=>el('radioDialog').showModal();el('radioCancel').onclick=()=>el('radioDialog').close();el('radioForm').onsubmit=e=>{e.preventDefault();const u=el('radioUrl').value;if(/^https?:\/\//i.test(u)){add(u,el('radioName').value);filter(false);persist();el('radioDialog').close();e.target.reset()}else msg('Adresă invalidă.')};
el('plPlay').onclick=()=>{if(!visible(items[index]||{})&&favoritesOnly){next();return}if(!player.paused||(requested&&retryList&&isRadio(items[index]||{}))){requested=false;retryList?.reset();requestId++;player.pause();playback.state('playlist','Pauză');msg('Pauză')}else if(items[index]&&isRadio(items[index]))play(index);else if(player.src){requested=true;const ticket=++requestId;stop();window.meter?.resume();player.play().catch(()=>{if(ticket!==requestId)return;playback.state('playlist','Redare indisponibilă');msg('Redare indisponibilă')})}else if(items[index]&&visible(items[index]))play(index);else next()};el('plStop').onclick=halt;el('plPrev').onclick=()=>next(-1);el('plNext').onclick=()=>next();el('plShuffle').onclick=()=>{shuffle=!shuffle;el('plShuffle').classList.toggle('selected',shuffle)};el('plRepeat').onclick=()=>{repeat=!repeat;el('plRepeat').classList.toggle('selected',repeat)};el('plVolume').oninput=e=>{player.volume=e.target.value/100;localStorage.playlistVolume=String(e.target.value)};
el('plSave').onclick=()=>{if(persist())msg(items.some(x=>x.url.startsWith('blob:'))?'Fișierele fără cale locală rămân temporare.':'Playlist salvat automat.')}
el('plClear').onclick=()=>{if(confirm('Ștergi playlistul personal?')){halt();for(const x of items)if(x.url.startsWith('blob:'))URL.revokeObjectURL(x.url);items=[];index=-1;localStorage.removeItem('personalPlaylist');render()}};render();
})();

