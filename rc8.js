(()=>{
const el=id=>document.getElementById(id)
for(const slider of [el('volume'),el('plVolume')]){
 const paint=()=>slider.style.setProperty('--level',slider.value+'%')
 slider.addEventListener('input',paint);paint()
}
el('closeTop').onclick=()=>el('prefs').close()
const show=()=>{el('details').showModal();el('details').scrollTop=0}
for(const id of ['stations','info','footer'])el(id).onclick=show
el('about').onclick=()=>el('aboutBox').showModal()
if(!window.radio)el('localContact').hidden=true
el('switchTheme').onclick=()=>el(document.body.classList.contains('light')?'theme':'light').click()
el('home').onclick=()=>{el('viewport').scrollTo(0,0);el('all').click()}
})()
