'use strict'
const serviceFields={backup:'Flux de rezervă',meta:'Metadate JSON',audience:'Ascultători JSON',history:'Istoric JSON',cover:'Copertă · imagine',avatar:'Avatar DJ · imagine'}
async function scaledLogo(src){
 const image=new Image()
 image.src=src;await image.decode()
 const c=document.createElement('canvas'),scale=Math.min(1,192/Math.max(image.width,image.height))
 c.width=Math.max(1,image.width*scale);c.height=Math.max(1,image.height*scale)
 c.getContext('2d').drawImage(image,0,0,c.width,c.height)
 return c.toDataURL('image/jpeg',.84)
}
async function radioIcon(url){return scaledLogo(await window.radio.service('icon',url))}
function extendStation(k,original){
 const root=$(k+'Result'),panel=document.createElement('fieldset')
 const legend=document.createElement('legend')
 legend.textContent='Surse și logo · '+original.name;panel.append(legend)
 root.after(panel)
 const logo=document.createElement('input')
 logo.type='file';logo.accept='image/jpeg,image/webp,image/png';logo.id=k+'Logo'
 const status=document.createElement('p')
 const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b}
 panel.append(logo,button('Logo implicit',()=>{logo.value='';logo.dataset.src='';status.textContent='Logo implicit selectat.'}))
 logo.onchange=async()=>{
  const file=logo.files[0];if(!file)return
  const url=URL.createObjectURL(file)
  $('saveMain').disabled=true
  try{if(file.size>10000000)throw Error();logo.dataset.src=await scaledLogo(url);status.textContent='Logo pregătit.'}
  catch{status.textContent='Imagine invalidă.'}
  finally{URL.revokeObjectURL(url);$('saveMain').disabled=false}
 }
 $(k+'Url').closest('label').after(button('Flux implicit',()=>{$(k+'Url').value=original.url}))
 for(const [key,text] of Object.entries(serviceFields)){
  const label=document.createElement('label'),input=document.createElement('input')
  input.type='url';input.id=k+key;input.placeholder=key==='backup'||key==='history'?'Opțional':'Automat'
  label.append(text,input)
  panel.append(label,button('Implicit',()=>{input.value='';status.textContent='Salvează pentru a aplica.'}),button('Testează',async()=>{
   try{
    status.textContent='Verificare…'
    const mode={backup:'probe',audience:'listeners',cover:'image',avatar:'image'}[key]||key
    const result=await window.radio.service(mode,streamURL(input.value))
    status.textContent=result==null||result===false||mode==='meta'&&!result.title?'Date indisponibile':'Conexiune reușită'
   }catch{status.textContent='Verifică adresa și formatul sursei.'}
  }))
 }
 panel.append(status)
}
function stationExtras(k){
 const data={logo:$(k+'Logo').dataset.src||''}
 for(const f in serviceFields){
  const v=$(k+f).value.trim()
  if(v)data[f]=streamURL(v)
 }
 return data
}
function showExtras(k,data){
 $(k+'Logo').dataset.src=data.logo||'';$(k+'Logo').value=''
 for(const f in serviceFields)$(k+f).value=data[f]||''
 stations[k].config=data
}
$('goPrimary').onclick=()=>{$('primary').open=true;$('primary').scrollIntoView()}
$('createCopy').onclick=()=>$('exportData').click()
$('restoreCopy').onclick=()=>$('restoreData').click()
$('exitApp').onclick=()=>window.radio.windows('exit')
$('checkServices').onclick=async()=>{
 $('diagnosis').textContent='Se verifică…'
 const result=[]
 for(const key of ['sound','popular']){
  const s=stations[key]
  for(const [label,url] of [['principal',s[0]],['rezervă',s.config.backup]]){
   if(!url)continue
   let ok=false
   try{ok=await window.radio.service('probe',url)}catch{}
   result.push((key==='sound'?'1':'2')+' · '+label+' · '+(ok?'Accesibil':'Indisponibil'))
  }
 }
 $('diagnosis').textContent=result.join('\n')
 window.radio.reportError('Diagnostic '+result.join(' | '))
}
const osTheme=matchMedia('(prefers-color-scheme: light)')
function followTheme(){
 if($('systemTheme').checked)document.body.classList.toggle('light',osTheme.matches)
}
osTheme.addEventListener('change',followTheme)
function mediaControls(){
 if(!navigator.mediaSession)return
 const actions={play:'resume',pause:'pause',stop:'stop',nexttrack:'popular',previoustrack:'sound'}
 for(const [action,key] of Object.entries(actions))try{
  navigator.mediaSession.setActionHandler(action,$('mediaKeys').checked?()=>trayAction(key):null)
 }catch{}
}
for(const k of ['systemTheme','mediaKeys','launchWindows','fadeAudio']){
 const field=$(k)
 field.checked=localStorage[k]==='true'
 field.onchange=async()=>{
  if(k==='launchWindows'){
   try{field.checked=await window.radio.windows('launch',field.checked)}catch{field.checked=false}
  }
  localStorage[k]=String(field.checked)
  if(k==='systemTheme'){if(field.checked)followTheme();else document.body.classList.toggle('light',localStorage.theme==='light')}
  if(k==='mediaKeys')mediaControls()
 }
}
$('sensitivity').value=localStorage.sensitivity||100
$('sensitivity').oninput=()=>localStorage.sensitivity=$('sensitivity').value
followTheme();mediaControls()
function trayAction(key){
 if(key==='resume'&&!wanted||key==='pause'&&wanted)$('plPlay').click()
 if(key==='stop')$('plStop').click()
 if(key==='up'||key==='down'){
  slider.value=Math.min(100,Math.max(0,+slider.value+(key==='up'?5:-5)))
  slider.dispatchEvent(new Event('input',{bubbles:true}))
 }
 if(['play','sound','popular','mute'].includes(key))$(({play:'plPlay',mute:'plMute'})[key]||key).click()
}
