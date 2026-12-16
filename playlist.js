(()=>{
let items=[],index=-1,shuffle=false,repeat=false;const el=id=>document.getElementById(id);const msg=t=>el('plStatus').textContent=t;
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
li.append(b,duration,d);return li}).filter((_,i)=>visible(items[i])));controls()}
el('all').onclick=()=>filter(false)
el('favorites').onclick=()=>filter(true)
function filter(f){favoritesOnly=f;el('all').classList.toggle('selected',!f);el('favorites').classList.toggle('selected',f);render()}

function halt(){
 if(activeSource.item){stop();activeSource=builtIn(station.value);syncUI();details()}
}
function play(i){
 const item=items[i]
 if(!item)return
 index=i;render()
 const key=Object.keys(stations).find(k=>stations[k][0]===item.url)
 if(key){station.value=key;localStorage.station=key;renderHistory()}
 return selectSource({...item,item,live:isRadio(item),station:key})
}
function next(dir=1){
 const indices=items.map((_,i)=>i).filter(i=>visible(items[i]))
 if(!indices.length)return
 const i=indices.indexOf(index)
 play(indices[shuffle&&!activeSource.live?Math.floor(Math.random()*indices.length):i<0?(dir===1?0:indices.length-1):(i+dir+indices.length)%indices.length])
}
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

el('listFiles').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 const before=items.length
 const base=window.radio?.localURL(file)
 function entry(raw,label){
  const value=raw.trim()
  if(/^https?:\/\//i.test(value)){add(value,label);return}
  if(!value||/^[\\/]{2}/.test(value))return
  try{
   const url=new URL(/^[a-z]:[\\/]/i.test(value)?'file:///'+value:value,base||undefined)
   if(url.protocol!=='file:'||url.host||url.search||url.hash||!/^\/[a-z]:\//i.test(url.pathname))return
   if(!/\.(mp3|wav|flac|m4a|aac|ogg|opus|oga|webm|wma|aiff|mp4)$/i.test(url.pathname))return
   add(url.href,label||decodeURIComponent(url.pathname.split('/').pop()),true)
  }catch{}
 }
 try{
  const lines=(await file.text()).split(/\r?\n/).map(x=>x.trim())
  if(/\.pls$/i.test(file.name)){
   const titles={}
   for(const l of lines){const m=l.match(/^Title(\d+)=(.*)$/i);if(m)titles[m[1]]=m[2].trim()}
   for(const l of lines){const m=l.match(/^File(\d+)=(.*)$/i);if(m)entry(m[2],titles[m[1]])}
  }else{
   let title=''
   for(const l of lines){
    if(/^#EXTINF:/i.test(l))title=l.split(',').slice(1).join(',').trim()
    else if(l&&!l.startsWith('#')){entry(l,title);title=''}
   }
  }
  filter(false)
  if(persist())msg((items.length-before)+' surse importate.')
 }catch{msg('Fișierul nu a putut fi citit.')}
 e.target.value=''
}
el('addRadio').onclick=()=>el('radioDialog').showModal();el('radioCancel').onclick=()=>el('radioDialog').close();el('radioForm').onsubmit=e=>{e.preventDefault();const u=el('radioUrl').value;if(/^https?:\/\//i.test(u)){add(u,el('radioName').value);filter(false);persist();el('radioDialog').close();e.target.reset()}else msg('Adresă invalidă.')};
el('plPrev').onclick=()=>next(-1);el('plNext').onclick=()=>next();el('plShuffle').onclick=()=>{shuffle=!shuffle;el('plShuffle').classList.toggle('selected',shuffle)};el('plRepeat').onclick=()=>{repeat=!repeat;el('plRepeat').classList.toggle('selected',repeat)};
queueControls={
 count:()=>items.filter(visible).length,
 clear(){index=-1;render()},
 ended(){repeat?play(index):next()},
 paint(){
  el('plRepeat').classList.toggle('selected',repeat&&!activeSource.live)
  el('plShuffle').classList.toggle('selected',shuffle&&!activeSource.live)
 }
}
el('plSave').onclick=()=>{if(persist())msg(items.some(x=>x.url.startsWith('blob:'))?'Fișierele fără cale locală rămân temporare.':'Playlist salvat automat.')}
el('plClear').onclick=()=>{if(confirm('Ștergi playlistul personal?')){halt();for(const x of items)if(x.url.startsWith('blob:'))URL.revokeObjectURL(x.url);items=[];index=-1;localStorage.removeItem('personalPlaylist');render()}};render();
})();

