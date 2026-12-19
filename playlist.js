(()=>{
let items=[],index=-1,shuffle=false,repeat=false;const el=id=>document.getElementById(id);const msg=t=>el('plStatus').textContent=t;
function remember(){
 const pos=flat().indexOf(activeSource.item)
 if(!activeSource.live&&remember.last) {
   const last=flat().indexOf(remember.last)
   if(last>=0)localStorage.lastRadio=String(last);else delete localStorage.lastRadio
   return
 }
 remember.last=activeSource.item
 if(pos>=0&&activeSource.live)localStorage.lastRadio=String(pos)
 else if(activeSource.live)delete localStorage.lastRadio
}
let tabs, selected, locked=false, queueFavorites=false
const initial=()=>[{name:'Radio',rows:[]},{name:'Playlist 1',rows:[]}]
const flat=()=>tabs.flatMap(t=>t.rows)
const owner=x=>tabs.find(t=>t.rows.includes(x))
const key=x=>isRadio(x)?x.url:decodeURIComponent(x.url).toLowerCase()
const isRadio=x=>/^https?:/i.test(x.url)
let favoritesOnly=false
const visible=x=>!favoritesOnly||x.favorite
function restore(){
 tabs=initial()
 try{
  const raw=localStorage.personalPlaylist??'[]',rows=JSON.parse(raw)
  if(!Array.isArray(rows))throw Error()
  for(const x of rows){
   const u=new URL(x.url)
   if(!isRadio(x)&&(!/\.(mp3|wav|flac|m4a|aac|ogg|opus|oga|webm|wma|aiff|mp4)$/i.test(u.pathname)||u.host||u.hash||u.search))throw Error()
   if(typeof x.name!=='string'||typeof x.url!=='string'||u.username||u.password||!(/^(https?:\/\/|file:\/\/\/[a-z]:\/)/i.test(x.url)))throw Error()
   key(x)
  }
  if(localStorage.listLayout!=null){
   const {groups,active}=JSON.parse(localStorage.listLayout)
   let offset=0
   tabs=groups.map(([name,n])=>{
    if(typeof name!=='string'||!name.trim()||!Number.isSafeInteger(n)||n<0)throw Error()
    return {name,rows:rows.slice(offset,offset+=n)}
   })
   if(offset!==rows.length||tabs.length<2||tabs[0].name!=='Radio'||!tabs[0].rows.every(isRadio)||!tabs[active])throw Error()
   selected=tabs[active]
  }else{
   if(rows.length&&!localStorage.original130)localStorage.original130=raw
   for(const x of rows)tabs[isRadio(x)?0:1].rows.push(x)
  }
  remember.last=rows[Number(localStorage.lastRadio)]
 }catch{
  locked=true;tabs=initial();selected=null
  window.profileInvalid=true
 }
 selected??=tabs[0];items=selected.rows
}
function persist(){
 if(locked)return false
 const before=localStorage.personalPlaylist??null,layoutBefore=localStorage.listLayout
 try{
  const all=flat()
  const saved=JSON.stringify(all.map(({name,url,logo,recent,favorite})=>({name,url,logo,recent,favorite:!!favorite})))
  const layout=JSON.stringify({active:tabs.indexOf(selected),groups:tabs.map(t=>[t.name,t.rows.length])})
  if(all.length>10000||new Blob([JSON.stringify([saved,layout,localStorage.primaryStations||''])]).size>3980000)throw Error()
  localStorage.personalPlaylist=saved
  localStorage.listLayout=layout
  remember()
  window.dispatchEvent?.(new Event('playlist-saved'))
  return true
 }catch{
  if(before!==null)localStorage.personalPlaylist=before
  else localStorage.removeItem('personalPlaylist')
  if(layoutBefore!=null)localStorage.listLayout=layoutBefore;else localStorage.removeItem('listLayout')
  msg('Salvarea a eșuat. Exportă o copie.');return false
 }
}
function selectTab(t){
 selected=t;items=t.rows;index=items.indexOf(activeSource.item);filter(false);persist()
}
function drawTabs(){
 const strip=el('strip')
 strip.replaceChildren(...tabs.map(t=>{
  const b=document.createElement('button')
  b.textContent=t.name;b.title=t.name+' · Click dreapta pentru opțiuni'
  b.setAttribute('aria-pressed',String(t===selected))
  b.onclick=()=>selectTab(t)
  b.oncontextmenu=e=>{
   e.preventDefault()
   const box=el('tabMenu')
   el('tabName').textContent=t.name
   el('renameTab').disabled=t===tabs[0]
   el('deleteTab').disabled=t===tabs[0]||tabs.length<=2
   el('renameTab').onclick=async()=>{box.close();const n=await choose('Redenumește playlistul',[],t.name,t);if(n){t.name=n;render();persist()}}
   el('deleteTab').onclick=()=>{box.close();clearTab(t,true)}
   el('emptyTab').onclick=()=>{box.close();clearTab(t)}
   el('saveTab').onclick=()=>{box.close();saveTab(t)}
   box.showModal()
  }
  return b
 }))
 strip.querySelector?.('[aria-pressed=true]')?.scrollIntoView?.({block:'nearest',inline:'nearest'})
 markTab()
}
function markTab(){
 const playing=isPlaying()?owner(activeSource.item):null
 Array.from(el('strip').children).forEach((b,i)=>b.classList.toggle('audible',tabs[i]===playing))
}
function clearTab(t,remove=false){
 if(remove&&(t===tabs[0]||tabs.length<3))return
 if(!confirm((remove?'Ștergi lista ':'Golești lista ')+t.name+'? Fișierele originale se păstrează.'))return
 if(t.rows.includes(activeSource.item))halt()
 t.rows.length=0
 if(remove)tabs.splice(tabs.indexOf(t),1)
 selectTab(t===selected&&remove?tabs[1]:selected)
}
function suggest(){
 let n=1
 while(tabs.some(t=>t.name.toLowerCase()==='playlist '+n))n++
 return 'Playlist '+n
}
function choose(title,options=[],seed=suggest(),rename=null){
 const box=el('chooseTab'),input=el('listName'),dest=el('dest')
 el('chooseTitle').textContent=title
 dest.hidden=!options.length
 dest.replaceChildren(...options.map((t,i)=>new Option(t.name,String(i))),new Option('Creează playlist nou','new'))
 dest.selectedIndex=Math.max(0,options.indexOf(selected))
 input.maxLength=rename&&!rename.rows?4096:100;input.value=seed.slice(0,input.maxLength)
 dest.onchange=()=>{input.hidden=dest.value!=='new';input.required=!input.hidden;input.setCustomValidity('')}
 dest.onchange();input.oninput=()=>input.setCustomValidity('')
 return new Promise(resolve=>{
  // A queued close from the destination dialog can arrive after reopening for local files.
  box.onclose=()=>{if(!box.open)resolve(null)}
  el('chooseForm').onsubmit=e=>{
   e.preventDefault()
   let t=options[dest.value]
   if(!t){
    const name=input.value.trim()
    if(!name||(!rename||rename.rows!==undefined)&&tabs.some(x=>x!==rename&&x.name.toLowerCase()===name.toLowerCase())){
     input.setCustomValidity('Alege un nume unic.');input.reportValidity();return
    }
    if(rename)t=name
    else{t={name,rows:[]};tabs.push(t)}
   }
   box.onclose=null;box.close();resolve(t)
  }
  box.showModal();if(!input.hidden)input.select()
 })
}
el('cancelChoice').onclick=()=>el('chooseTab').close()
el('plus').onclick=async()=>{const t=await choose('Creează playlist nou');if(t)selectTab(t)}
el('strip').onwheel=e=>{if(e.deltaY){e.preventDefault();el('strip').scrollLeft+=e.deltaY}}
async function append(entries,options,name){
 if(!entries.length)return msg('Nu există surse compatibile.')
 const tabCount=tabs.length
 const t=await choose('Adaugă în lista de redare',options,name)
 if(!t)return
 const locals=t===tabs[0]?entries.filter(x=>!isRadio(x)):[]
 let music
 if(locals.length)music=await choose(locals.length+' fișiere locale nu pot intra în Radio. Alege lista pentru ele.',tabs.slice(1))
 const lengths=tabs.map(t=>t.rows.length),seen=new Map()
 let duplicates=0,count=0
 for(const x of entries){
  const to=t===tabs[0]&&!isRadio(x)?music:t
  if(!to)continue
  if(!seen.has(to))seen.set(to,new Set(to.rows.map(key)))
  const keys=seen.get(to)
  if(keys.has(key(x))){duplicates++;continue}
  keys.add(key(x));to.rows.push(x);count++
 }
 if(!persist()){
  tabs.forEach((t,i)=>t.rows.length=lengths[i]);tabs.length=tabCount;render();return msg('Importul nu a putut fi salvat.')
 }
 selectTab(music&&locals.length===entries.length?music:t)
 msg(count+' surse adăugate. Duplicate omise: '+duplicates)
}
restore()

function count(){msg(locked?'Date deteriorate. Originalul este păstrat. Restaurează o copie din Setări.':'')}

let marked
function markPlaying(){
 markTab();const row=activeSource.item&&visible(activeSource.item)?(favoritesOnly?items.filter(visible):items).indexOf(activeSource.item):-1
 const button=row<0?null:el('personalList').children[row]?.children[0]
 const next=isPlaying()?button:null
 if(next===marked)return
 marked?.classList.toggle('nowPlaying',false)
 next?.classList.toggle('nowPlaying',true)
 marked=next
}
function render(){drawTabs();index=items.indexOf(activeSource.item);if(el("manager")?.open)manage();count();el('personalList').replaceChildren(...items.map((x,i)=>{const li=document.createElement('li'),b=document.createElement('button'),d=document.createElement('button');b.textContent=x.name;b.classList.toggle('nowPlaying',x===activeSource.item&&isPlaying());if(x===activeSource.item)marked=b;b.classList.toggle('online',isRadio(x));b.classList.toggle('starred',!!x.favorite);b.onclick=()=>play(i);b.classList.toggle('selected',i===index);d.textContent='×';d.setAttribute('aria-label','Elimină '+x.name);d.onclick=()=>{if(i===index){halt();index=-1}else if(i<index)index--;if(x.url.startsWith('blob:'))URL.revokeObjectURL(x.url);items.splice(i,1);render();persist()};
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
 el('star').hidden=false
 el('star').textContent=x.favorite?'Elimină din favorite':'Adaugă la favorite'
 el('star').onclick=()=>{x.favorite=!x.favorite;box.close();render();persist()}
 el('editItem').onclick=async()=>{
  box.close()
  if(isRadio(x))return editor(i)
  const name=await choose('Editează titlul',[],x.name,{})
  if(name){x.name=name;if(activeSource.item===x){activeSource.name=name;details(track)}render();persist()}
 }
 el('playItem').onclick=()=>{box.close();play(i)}
 el('showSource').onclick=()=>{
  box.close()
  const src=isRadio(x)?x.url:decodeURIComponent(new URL(x.url).pathname.slice(1)).replaceAll('/','\\')
  el('fullSource').value=src
  el('copySource').textContent='Copiază sursa'
  el('copySource').onclick=async()=>{
   try{await navigator.clipboard.writeText(src);el('copySource').textContent='Copiat'}
   catch{el('fullSource').select();document.execCommand('copy')}
  }
  el('sourceBox').showModal()
 }
 for(const id of ['moveItem','copyItem'])el(id).onclick=async()=>{
  box.close()
  const previousCount=tabs.length
  const t=await choose(el(id).textContent,tabs.filter(t=>t!==selected&&(isRadio(x)||t!==tabs[0])))
  if(!t)return
  if(t.rows.some(y=>key(y)===key(x)))return msg('Sursa există deja în lista aleasă.')
  const move=id==='moveItem'
  t.rows.push(move?x:{...x,loading:false})
  if(move)items.splice(i,1)
  if(!persist()){t.rows.pop();tabs.length=previousCount;if(move)items.splice(i,0,x);return}
  render()
 }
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
function filter(f){favoritesOnly=f;el('all').setAttribute('aria-pressed',String(!f));el('all').classList.toggle('selected',!f);el('favorites').classList.toggle('selected',f);render()}

function halt(){
 if(activeSource.item){stop();activeSource=builtIn(station.value);syncUI();details()}
}
function play(i,rows=items,fav=favoritesOnly){
 queueFavorites=fav
 const item=rows[i]
 if(!item)return
 index=i;render()
 const key=Object.keys(stations).find(k=>stations[k][0]===item.url)
 if(key){station.value=key;localStorage.station=key;renderHistory()}
 const result=selectSource({...item,item,live:isRadio(item),station:key,custom:stations[key]?.custom,config:stations[key]?.config})
 render();if(isRadio(item)){item.recent=Date.now();persist()}else remember()
 return result
}
function queue(){
 const rows=owner(activeSource.item)?.rows||items
 return queueFavorites?rows.filter(x=>x.favorite):rows
}
function next(dir=1){
 const rows=queue(),n=rows.length
 if(!n)return
 const i=rows.indexOf(activeSource.item)
 play(shuffle&&!activeSource.live?Math.floor(Math.random()*n):i<0?(dir===1?0:n-1):(i+dir+n)%n,rows,queueFavorites)
}
let pending=[]
function add(url,name,local=false){try{const u=new URL(url);if(u.username||u.password||!(local?['file:','blob:']:['http:','https:']).includes(u.protocol))return;if((name||u.href).length<=4096)pending.push({url:u.href,name:name||u.href})}catch{}}

el('importList').onclick=async()=>{
 try{
  const file=await window.radio.openList()
  if(file)await el('listFiles').onchange({target:{files:[{name:file.name,base:file.base,text:async()=>file.text}]}})
 }catch{msg('Playlistul nu a putut fi deschis.')}
};el('importAudio').onclick=()=>el('audioFiles').click();el('audioFiles').onchange=async e=>{
 const files=Array.from(e.target.files).map(f=>({name:f.name,url:window.radio.localURL(f)})).filter(x=>x.url)
 e.target.value=''
 await append(files,tabs.slice(1))};

el('listFiles').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 
 const base=file.base||window.radio?.localURL(file)
 function entry(raw,label){
  const value=raw.trim().replace(/^"(.*)"$/,'$1')
  if(/^https?:\/\//i.test(value)){add(value,label);return}
  if(!value||/^[\\/]{2}/.test(value))return
  try{
   const path=/^file:/i.test(value)?value:value.replaceAll('%','%25').replaceAll('#','%23')
   const url=new URL(/^[a-z]:[\\/]/i.test(path)?'file:///'+path:path,base||undefined)
   if(url.protocol!=='file:'||url.host||url.search||url.hash||!/^\/[a-z]:\//i.test(url.pathname))return
   if(!/\.(mp3|wav|flac|m4a|aac|ogg|opus|oga|webm|wma|aiff|mp4)$/i.test(url.pathname))return
   add(url.href,label||decodeURIComponent(url.pathname.split('/').pop()),true)
  }catch{}
 }
 try{
  const lines=(await file.text()).split(/\r?\n/).map(x=>x.trim())
  pending=[];if(/\.pls$/i.test(file.name)){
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
  await append(pending,tabs,file.name.replace(/\.[^.]+$/,''))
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
 const i=editing,items=i<0?tabs[0].rows:selected.rows,prior=items[i]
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
   if(!prior)selectTab(tabs[0]);else filter(favoritesOnly);el('radioDialog').close()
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
el('stations').onclick=()=>{selectTab(tabs[0]);manage();el('manager').showModal()}
el('searchStation').oninput=el('stationFilter').onchange=manage
el('newStation').onclick=()=>editor(-1)
el('sortStation').onclick=()=>{
 const current=items[index],radios=items.filter(isRadio).sort((a,b)=>a.name.localeCompare(b.name,'ro'))
 let i=0
 selected.rows=items=items.map(x=>isRadio(x)?radios[i++]:x)
 el('stationFilter').selectedIndex=0;index=items.indexOf(current);render();persist()
}
el('importStation').onclick=async()=>{await el('importList').onclick();el('managerStatus').textContent=el('plStatus').textContent}
el('exportStation').onclick=async()=>{
 try{if(await window.radio.saveList(JSON.stringify(items.filter(isRadio))))el('managerStatus').textContent='Posturi exportate.'}
 catch{el('managerStatus').textContent='Nu am putut salva lista.'}
}

el('plPrev').onclick=()=>next(-1);el('plNext').onclick=()=>next();el('plShuffle').onclick=()=>{shuffle=!shuffle;el('plShuffle').classList.toggle('selected',shuffle)};el('plRepeat').onclick=()=>{repeat=!repeat;el('plRepeat').classList.toggle('selected',repeat)};
queueControls={
 count:()=>queue().length,
 clear(){index=-1;render()},
 ended(){repeat?play(0,[activeSource.item],queueFavorites):next()},
 paint(){
  markPlaying()
  el('plRepeat').classList.toggle('selected',repeat&&!activeSource.live)
  el('plShuffle').classList.toggle('selected',shuffle&&!activeSource.live)
 }
}
el('plSave').onclick=()=>saveTab(selected)
async function saveTab(t){
 if(!persist())return
 try{
   if(await window.radio.saveList(JSON.stringify(t.rows)))msg('Playlist exportat. Fișierele temporare sunt excluse.')
 }catch{msg('Export nereușit. Alege M3U, M3U8 sau PLS.')}
}
if(remember.last&&isRadio(remember.last)){
 const item=remember.last
 const stationKey=Object.keys(stations).find(k=>stations[k][0]===item.url)
 activeSource={...item,item,live:true,station:stationKey,custom:stations[stationKey]?.custom,config:stations[stationKey]?.config}
 ++epoch;syncUI();details()
}
el('plClear').onclick=()=>clearTab(selected);render();if(!locked&&!localStorage.listLayout)persist()
})();

