'use strict';
(()=>{
 const defaults={facebook:'',whatsapp:'',email:'',site:'https://radio-mistik-sound.ro/'}
 const fixed={chat:'https://moderator-radio.chatango.com/',group:'https://radio-mistik-sound.ro/whatsapp/',form:'https://radio-mistik-sound.ro/scrie-ne/'}
 function normalize(key,value){
  if(!Object.hasOwn(defaults,key)||typeof value!=='string'||value.length>2048)throw Error('Valoare invalidă.')
  const s=value.trim()
  if(!s)return ''
  if(key==='whatsapp'){
   const n=s.replace(/[ ().-]/g,'').replace(/^(?:\+|00)/,'')
   if(!/^[1-9]\d{6,14}$/.test(n))throw Error('Introdu numărul cu prefix internațional, de exemplu +40 7xx xxx xxx.')
   return '+'+n
  }
  if(key==='email'){
   if(s.length>254||!/^[a-z0-9_+.-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(s)||s.includes('..')||/^\.|\.@|[@.]-|-(\.|$)/.test(s))throw Error('Verifică adresa de e-mail.')
   return s
  }
  let u
  try{u=new URL(s)}catch{}
  if(!u||!/^https?:\/\//i.test(s)||u.username||u.password||/[\s\\]/.test(s))throw Error('Introdu o adresă completă, cu https:// sau http://.')
  if(key==='facebook'&&(!/(^|\.)facebook\.com$|^(www\.)?fb\.(me|com)$/i.test(u.hostname)||u.pathname==='/'))throw Error('Introdu linkul paginii Facebook, inclusiv numele sau identificatorul paginii.')
  return u.href
 }
 function clean(input){return Object.fromEntries(Object.keys(defaults).map(k=>[k,normalize(k,input[k])]))}
 function target(key,values){
  if(Object.hasOwn(fixed,key))return fixed[key]
  const v=normalize(key,values[key])
  if(!v)return ''
  return key==='whatsapp'?'https://wa.me/'+v.slice(1):key==='email'?'mailto:'+v:v
 }
 if(typeof module!=='undefined'){module.exports={defaults,clean,target};return}
 const el=id=>document.getElementById(id),keys=Object.keys(defaults),field=k=>el('link-'+k)
 const status=el('linkStatus'),picker=el('linkChoice'),box=el('prefs'),storage='mistik.contacts.v1'
 const read=()=>clean(JSON.parse(localStorage.getItem(storage)||'null')??defaults)
 const draft=()=>Object.fromEntries(keys.map(k=>[k,field(k).value]))
 const names={facebook:'Adresa Facebook',whatsapp:'Numărul WhatsApp',email:'Adresa de e-mail',site:'Adresa site-ului'}
 let saved=null
 function fill(data){for(const k of keys)field(k).value=data[k]}
 function report(message,error=false){status.textContent=message;status.classList.toggle('error',error)}
 async function load(){
  el('saveLinks').disabled=true
  try{saved=window.radio?await window.radio.getLinks():read();fill(saved);report('')}
  catch{report('Datele de contact nu au putut fi citite.',true);return}
  el('saveLinks').disabled=false
 }
 el('settings').addEventListener('click',()=>{box.scrollTop=0;load()})
 for(const k of keys){
  field(k).onfocus=()=>picker.value=k
  field(k).oninput=()=>{picker.value=k;report('')}
 }
 el('cancelLinks').onclick=()=>{if(saved)fill(saved);report('');box.close()}
 el('linkForm').onsubmit=async e=>{
  e.preventDefault()
  const data=draft()
  for(const k of keys)try{data[k]=normalize(k,data[k])}catch(err){field(k).focus();report(err.message,true);return}
  try{
   if(window.radio)await window.radio.saveLinks(data)
   else localStorage.setItem(storage,JSON.stringify(data))
   saved=data;fill(data);report('Datele de contact au fost salvate.')
  }catch{report('Salvarea a eșuat. Modificările nu au fost aplicate.',true)}
 }
 function notice(message,key){
  el('linkMessage').textContent=message
  el('configureLink').hidden=!Object.hasOwn(defaults,key)
  el('configureLink').onclick=()=>{el('linkNotice').close();el('settings').click();field(key).focus()}
  el('linkNotice').showModal()
 }
 async function open(key,test=false){
  const missing=(names[key]||'Link')+' — completează acest câmp în Setări → Linkuri și date de contact.'
  try{
   const values=test?draft():null
   if(test){
    try{if(!target(key,values)){report(missing,true);return}}catch(err){report(err.message,true);return}
    report('')
   }
   if(window.radio){
    if(!await window.radio.external(key,values?.[key]))return notice(missing,key)
   }else{
    const url=target(key,values||read())
    if(!url)return notice(missing,key)
    window.open(url,'_blank','noopener,noreferrer')
   }
  }catch{
   const message='Nu am putut deschide linkul. Verifică adresa și aplicația implicită.'
   if(test)report(message,true);else notice(message,key)
  }
 }
 el('testLink').onclick=()=>open(picker.value,true)
 for(const [id,key] of Object.entries({facebook:'facebook',contact:'email',whatsapp:'whatsapp',siteLogo:'site',siteButton:'site',chat:'chat',groupButton:'group',formButton:'form'})){
  el(id).onclick=()=>open(key)
 }
})()
