'use strict'
window.equalizer=(()=>{
 const el=id=>document.getElementById(id)
 const hz=[31,62,125,250,500,1000,2000,4000,8000,16000]
 const flat='Neutru (Flat)',custom='Personalizat'
 const presets=new Map(Object.entries({
  [flat]:Array(11).fill(0),
  Pop:[-4,-1,1,3,4,2,0,-1,1,3,3],
  Rock:[-5,5,4,2,0,-2,-1,2,4,4,3],
  Jazz:[-4,3,2,1,2,-1,-1,1,2,3,4],
  Clasic:[-3,2,1,0,0,-1,0,1,2,3,2],
  Dance:[-6,5,6,4,1,-1,0,2,3,4,3],
  'Bass Boost':[-7,7,6,4,2,0,0,0,0,0,0],
  Vocal:[-4,-4,-3,-1,1,2,4,4,2,0,-1],
  Relaxare:[-3,2,3,2,1,0,-1,-2,-2,-1,-2],
  'Muzică populară':[-4,1,2,2,0,1,3,4,2,2,1]
 }))
 let saved={}
 try{saved=JSON.parse(localStorage.eqV1)||{}}catch{}
 const valid=v=>Array.isArray(v)&&v.length===11&&v.every(x=>Number.isInteger(x)&&Math.abs(x)<=12)
 const own=new Map(Object.entries(saved.own||{}).filter(([k,v])=>valid(v)&&!presets.has(k)&&k!==custom))
 const select=el('eqPreset'),on=el('eqOn'),message=el('eqMessage')
 for(const name of [...presets.keys(),custom,...own.keys()])select.add(new Option(name,name))
 select.value=presets.has(saved.name)||own.has(saved.name)||saved.name===custom?saved.name:flat
 on.checked=saved.enabled===true
 let values=valid(saved.values)?saved.values:presets.get(flat).slice(),apply=()=>{}
 const sliders=['Preamp',...hz].map((f,i)=>{
  const label=document.createElement('label'),input=document.createElement('input'),out=document.createElement('output')
  const name=i?f>=1000?f/1000+' kHz':f+' Hz':f
  input.type='range';input.min=-12;input.max=12;input.setAttribute('aria-label',name)
  label.append(out,input,name);el('eqBands').append(label)
  input.oninput=()=>{values[i]=+input.value;select.value=custom;sync()}
  return {input,out}
 })
 function sync(save=true){
  sliders.forEach(({input,out},i)=>{
   input.value=values[i]
   out.value=(values[i]>0?'+':'')+values[i]+' dB'
   input.setAttribute('aria-valuetext',out.value)
  })
  apply()
  message.textContent=''
  if(save)try{localStorage.eqV1=JSON.stringify({enabled:on.checked,name:select.value,values,own:Object.fromEntries(own)})}
  catch{message.textContent='Reglajele nu au putut fi salvate.'}
 }
 on.onchange=()=>sync()
 select.onchange=()=>{values=(presets.get(select.value)||own.get(select.value)||values).slice();sync()}
 el('eqReset').onclick=()=>{select.value=flat;select.onchange()}
 el('eqSave').onclick=()=>{
  const name=el('eqName').value.trim()
  if(!name||presets.has(name)||name===custom||own.has(name)){message.textContent='Alege un nume nou pentru presetare.';return}
  own.set(name,values.slice());select.add(new Option(name,name));select.value=name;sync()
  el('eqName').value=''
  if(!message.textContent)message.textContent='Presetare salvată.'
 }
 sync(false)
 el('liveAudience').append(el('importAudio').querySelector('svg').cloneNode(true))
 const current=el('current'),echo=el('echo'),ticker=el('ticker')
 function layout(){
  const moving=current.offsetWidth>ticker.clientWidth&&ticker.clientWidth>0
  echo.textContent=moving?current.textContent:''
  ticker.style.setProperty('--period',(current.offsetWidth+72)/45+'s')
  ticker.classList.toggle('moving',moving)
 }
 new ResizeObserver(layout).observe(ticker)
 new MutationObserver(()=>{ticker.classList.remove('moving');layout()}).observe(current,{childList:true})
 function attach(ctx,input){
  const dry=ctx.createGain(),pre=ctx.createGain(),wet=ctx.createGain(),sum=ctx.createGain()
  const filters=hz.map(f=>{
   const node=ctx.createBiquadFilter()
   node.type='peaking';node.frequency.value=Math.min(f,ctx.sampleRate*.49);node.Q.value=1.41
   return node
  })
  // Keep the response linear up to 80% of full scale, then round peaks.
  const limit=ctx.createWaveShaper()
  limit.curve=Float32Array.from({length:131073},(_,i)=>{
   const x=(i/65536-1)*32,a=Math.abs(x)
   return a<=.8?x:Math.sign(x)*(.8+.19*Math.tanh((a-.8)/.19))
  })
  input.connect(dry).connect(sum)
  const trim=ctx.createGain()
  trim.gain.value=1/32
  filters.reduce((node,next)=>node.connect(next),input.connect(pre)).connect(trim).connect(limit).connect(wet).connect(sum)
  let initial=true
  apply=()=>{
   const set=(p,x)=>initial?p.value=x:p.setTargetAtTime(x,ctx.currentTime,.015)
   set(dry.gain,on.checked?0:1);set(wet.gain,on.checked?1:0)
   set(pre.gain,10**((values[0]-Math.max(0,...values.slice(1))*.35)/20))
   filters.forEach((node,i)=>set(node.gain,values[i+1]))
   initial=false
  }
  apply()
  return sum
 }
 return {attach,route(ok){el('eqRoute').textContent=ok?'':'Redare directă. Egalizatorul și VU-metrul nu au acces la această sursă.'}}
})()

