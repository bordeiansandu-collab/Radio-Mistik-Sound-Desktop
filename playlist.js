(()=>{
let items=[],index=-1,shuffle=false,repeat=false;const el=id=>document.getElementById(id);const msg=t=>el('plStatus').textContent=t;
function remember(){
 const pos=items.filter(x=>!x.url.startsWith('blob:')).indexOf(activeSource.item)
 if(!activeSource.live&&remember.last) {
   const last=items.filter(x=>!x.url.startsWith('blob:')).indexOf(remember.last)
   if(last>=0)localStorage.lastRadio=String(last);else delete localStorage.lastRadio
   return
 }
 remember.last=activeSource.item
 if(pos>=0&&activeSource.live)localStorage.lastRadio=String(pos)
 else if(activeSource.live)delete localStorage.lastRadio
}
function persist(){
 try{
   const saved=JSON.stringify(items.filter(x=>!x.url.startsWith('blob:')).map(({name,url,logo,recent,favorite})=>({name,url,logo,recent,favorite:!!favorite})))
   if(items.length>10000||new Blob([JSON.stringify([saved,localStorage.primaryStations||""])]).size>3980000)throw Error('Listă prea mare')
   localStorage.personalPlaylist=saved
   remember()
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
function count(){msg('')}
let marked
function markPlaying(){
 const row=activeSource.item?items.indexOf(activeSource.item):-1
 const button=row<0?null:el('personalList').children[row]?.children[0]
 const next=isPlaying()?button:null
 if(next===marked)return
 marked?.classList.toggle('nowPlaying',false)
 next?.classList.toggle('nowPlaying',true)
 marked=next
}
function render(){if(el("manager")?.open)manage();count();el('personalList').replaceChildren(...items.map((x,i)=>{const li=document.createElement('li'),b=document.createElement('button'),d=document.createElement('button');b.textContent=x.name;b.classList.toggle('nowPlaying',x===activeSource.item&&isPlaying());if(x===activeSource.item)marked=b;b.classList.toggle('online',isRadio(x));b.classList.toggle('starred',!!x.favorite);b.onclick=()=>play(i);b.classList.toggle('selected',i===index);d.textContent='×';d.setAttribute('aria-label','Elimină '+x.name);d.onclick=()=>{if(i===index){halt();index=-1}else if(i<index)index--;if(x.url.startsWith('blob:'))URL.revokeObjectURL(x.url);items.splice(i,1);render();persist()};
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
 el('editItem').hidden=!isRadio(x)
 el('editItem').onclick=()=>{box.close();editor(i)}
 for(const [id,delta] of [['upItem',-1],['downItem',1]]){
   let j=i+delta
   while(items[j]&&!visible(items[j]))j+=delta
   el(id).disabled=!items[j]
   el(id).onclick=()=>{
     const current=items[index]
     ;[items[i],items[j]]=[items[j],items[i]]
     index=items.indexOf(current);box.close();render();persist()
   }
 }
 el('removeItem').onclick=()=>{if(confirm('Elimini '+x.name+' din playlist?')){box.close();remove()}}
 box.showModal()
}
li.oncontextmenu=e=>{e.preventDefault();d.click()};li.append(b,duration,d);return li}).filter((_,i)=>visible(items[i])));controls()}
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
 const result=selectSource({...item,item,live:isRadio(item),station:key,custom:stations[key]?.custom,config:stations[key]?.config})
 if(isRadio(item)){item.recent=Date.now();persist()}else remember()
 return result
}
function next(dir=1){
 const indices=items.map((_,i)=>i).filter(i=>visible(items[i]))
 if(!indices.length)return
 const i=indices.indexOf(index)
 play(indices[shuffle&&!activeSource.live?Math.floor(Math.random()*indices.length):i<0?(dir===1?0:indices.length-1):(i+dir+indices.length)%indices.length])
}
function add(url,name,local=false){try{const u=new URL(url);if(u.username||u.password||!(local?['file:','blob:']:['http:','https:']).includes(u.protocol))return;if((name||u.href).length<=4096)items.push({url:u.href,name:name||u.href})}catch{}}

el('importList').onclick=async()=>{
 try{
  const file=await window.radio.openList()
  if(file)await el('listFiles').onchange({target:{files:[{name:file.name,base:file.base,text:async()=>file.text}]}})
 }catch{msg('Playlistul nu a putut fi deschis.')}
};el('importAudio').onclick=()=>el('audioFiles').click();el('audioFiles').onchange=e=>{
 const initialCount=items.length
 let temporary=false
 for(const f of e.target.files){
   const url=window.radio?.localURL(f)
   if(!url)temporary=true
   add(url||URL.createObjectURL(f),f.name,true)
 }
 filter(false)
 if(!persist()){items.splice(initialCount);render();msg('Lista depășește limita de salvare.')}else if(temporary)msg('Unele fișiere au doar acces temporar.')
 e.target.value=''};

el('listFiles').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 const before=items.length
 let duplicates=0
 const base=file.base||window.radio?.localURL(file)
 function entry(raw,label){
  const value=raw.trim()
  if(/^https?:\/\//i.test(value)){try{const key=new URL(value).href;if(items.some(x=>x.url===key)){duplicates++;return}}catch{}add(value,label);return}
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
  if(persist())msg((items.length-before)+' surse importate. Duplicate omise: '+duplicates);else{items.splice(before);render();msg('Lista depășește limita de salvare.')}
 }catch{msg('Fișierul nu a putut fi citit.')}
 e.target.value=''
}
﻿let editing=-1
function editor(i){
 editing=i
 const item=items[i]
 el('radioForm').reset()
 el('radioResult').textContent=''
 el('radioForm').querySelector('h2').textContent=item?'Editează postul':'Adaugă post radio'
 el('radioName').value=item?.name||''
 el('radioUrl').value=item?.url||''
 el('radioDialog').showModal()
}
el('addRadio').onclick=()=>editor(-1)
el('radioCancel').onclick=()=>el('radioDialog').close()
el('radioForm').onsubmit=async e=>{
 e.preventDefault()
 const i=editing,prior=items[i]
 try{
   const url=streamURL(el('radioUrl').value),name=el('radioName').value.trim()
   if(!name||name.length>4096)throw Error()
   if((!prior||prior.url!==url)&&items.some(x=>x!==prior&&x.url===url)){el('radioResult').textContent='Acest flux există deja.';return}
   let logo=el('noLogo').checked?undefined:prior?.logo
   const file=el('logoFile').files[0]
   if(file){
     if(file.size>10000000||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error()
     const bitmap=await createImageBitmap(file)
     const canvas=document.createElement('canvas')
     const scale=Math.min(1,192/Math.max(bitmap.width,bitmap.height))
     canvas.width=Math.max(1,bitmap.width*scale);canvas.height=Math.max(1,bitmap.height*scale)
     canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close()
     logo=canvas.toDataURL('image/jpeg',.84)
   }
   if(!logo&&!el('noLogo').checked&&el('autoIcon').checked){try{logo=await radioIcon(url)}catch{}}
   if(!el('radioDialog').open||editing!==i||items[i]!==prior)return
   const item={url,name,logo,recent:prior?.recent,favorite:!!prior?.favorite}
   if(prior&&remember.last===prior)remember.last=item
   if(prior)items[i]=item
   else items.push(item)
   if(!persist()){
     if(prior)items[i]=prior
     else items.pop()
     el('radioResult').textContent='Spațiu insuficient pentru playlist.'
     return
   }
   if(prior&&activeSource.item===prior){
     const playing=wanted
     stop();activeSource={...item,item,live:true};syncUI();details();persist()
     if(playing)start()
   }
   filter(prior?favoritesOnly:false);el('radioDialog').close()
 }catch{el('radioResult').textContent='Verifică numele, fluxul și imaginea (PNG, JPEG sau WebP, max. 10 MB).'}
}

﻿let dragged
function manage(){
 const query=el('searchStation').value.trim().toLowerCase(),mode=el('stationFilter').selectedIndex
 const list=items.filter(x=>isRadio(x)&&(x.name+' '+x.url).toLowerCase().includes(query)&&(!mode||(mode===1?x.favorite:x.recent)))
 if(mode===2)list.sort((a,b)=>b.recent-a.recent)
 el('managed').replaceChildren(...list.map(x=>{
  const row=document.createElement('div')
  row.draggable=mode!==2
  row.ondragstart=e=>{dragged=x;e.dataTransfer.setData('text/plain',String(items.indexOf(x)))}
  row.ondragend=()=>dragged=null
  row.ondragover=e=>e.preventDefault()
  row.ondrop=e=>{
   e.preventDefault()
   if(!dragged||dragged===x||!items.includes(dragged))return
   const now=items[index],target=items.indexOf(x)
   items.splice(items.indexOf(dragged),1);items.splice(target,0,dragged)
   dragged=null;index=items.indexOf(now);render();persist()
  }
  function button(label,fn){
   const b=document.createElement('button');b.textContent=label;b.onclick=fn;row.append(b);return b
  }
  if(x.logo){const img=document.createElement('img');img.src=x.logo;row.append(img)}
  button(x.name,()=>{el('manager').close();play(items.indexOf(x))}).title=x.url
  button(x.favorite?'★':'☆',()=>{x.favorite=!x.favorite;render();persist()}).title='Favorite'
  const check=button('Verifică',async()=>{
   check.disabled=true
   try{check.textContent=await window.radio.service('probe',x.url)?'Accesibil':'Indisponibil'}catch{check.textContent='Indisponibil'}
   check.disabled=false
  })
  button('Editează',()=>editor(items.indexOf(x)))
  function menu(){
   filter(false)
   el('personalList').children[items.indexOf(x)].lastChild.click()
  }
  row.oncontextmenu=e=>{e.preventDefault();menu()}
  button('⋯',menu)
  return row
 }))
}
el('stations').onclick=()=>{manage();el('manager').showModal()}
el('searchStation').oninput=el('stationFilter').onchange=manage
el('newStation').onclick=()=>editor(-1)
el('sortStation').onclick=()=>{
 const current=items[index],radios=items.filter(isRadio).sort((a,b)=>a.name.localeCompare(b.name,'ro'))
 let i=0
 items=items.map(x=>isRadio(x)?radios[i++]:x)
 el('stationFilter').selectedIndex=0;index=items.indexOf(current);render();persist()
}
el('importStation').onclick=async()=>{await el('importList').onclick();el('managerStatus').textContent=el('plStatus').textContent}
el('exportStation').onclick=async()=>{
 try{if(await window.radio.saveList(JSON.stringify(items.filter(isRadio))))el('managerStatus').textContent='Posturi exportate.'}
 catch{el('managerStatus').textContent='Nu am putut salva lista.'}
}

el('plPrev').onclick=()=>next(-1);el('plNext').onclick=()=>next();el('plShuffle').onclick=()=>{shuffle=!shuffle;el('plShuffle').classList.toggle('selected',shuffle)};el('plRepeat').onclick=()=>{repeat=!repeat;el('plRepeat').classList.toggle('selected',repeat)};
queueControls={
 count:()=>items.filter(visible).length,
 clear(){index=-1;render()},
 ended(){repeat?play(index):next()},
 paint(){
  markPlaying()
  el('plRepeat').classList.toggle('selected',repeat&&!activeSource.live)
  el('plShuffle').classList.toggle('selected',shuffle&&!activeSource.live)
 }
}
el('plSave').onclick=async()=>{
 if(!persist())return
 try{
   if(await window.radio.saveList(localStorage.personalPlaylist))msg('Playlist exportat. Fișierele temporare sunt excluse.')
 }catch{msg('Export nereușit. Alege M3U, M3U8 sau PLS.')}
}
const last=Number(localStorage.lastRadio)
if(items[last]&&isRadio(items[last])){
 index=last;remember.last=items[last]
 const item=items[last]
 const stationKey=Object.keys(stations).find(k=>stations[k][0]===item.url)
 activeSource={...item,item,live:true,station:stationKey,custom:stations[stationKey]?.custom,config:stations[stationKey]?.config}
 ++epoch;syncUI();details()
}
el('plClear').onclick=()=>{if(confirm('Ștergi playlistul personal?')){halt();for(const x of items)if(x.url.startsWith('blob:'))URL.revokeObjectURL(x.url);items=[];index=-1;persist();render()}};render();
})();

