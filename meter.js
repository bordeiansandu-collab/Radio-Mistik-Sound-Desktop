'use strict'
window.meter=(()=>{
 const view=document.getElementById('meter')
 const populate=container=>Array.from({length:40},(_,i)=>{
  const bar=document.createElement('i')
  bar.style.setProperty('--mix',Math.min(1,Math.max(0,(i-15)/9))*100+'%')
  container.append(bar)
  return bar
 })
 const bars=populate(view)
 let enabled=true,current,nextFrame=0
 function refresh(){
   if(active)reset(active.media)
   view.style.visibility=enabled?'visible':'hidden'
   if(current&&enabled&&!document.hidden)begin(current)
 }
 document.addEventListener('visibilitychange',refresh)
 const graphs=new WeakMap(), levels=new Float32Array(40)
 let ctx,active,frame,last
 function resume(){
  try{ctx??=new AudioContext();if(ctx.state==='suspended')ctx.resume().catch(()=>{})}catch{}
 }
 function prepare(media){
  resume()
  if(!ctx||graphs.has(media))return
  try{
   const input=ctx.createMediaElementSource(media)
   input.connect(ctx.destination)
   graphs.set(media,input)
  }catch{}
 }
 function reset(media){
  if(!active){view.dataset.state="idle";return}
  if(active.media!==media)return
  cancelAnimationFrame(frame)
  active.input.disconnect(active.analyser)
  active.stream?.getTracks().forEach(t=>t.stop())
  active=null
  levels.fill(0)
  for(const bar of bars)bar.style.transform='scaleY(0)'

  view.dataset.state='idle'
 }
 function draw(now){
  if(!active)return
  const {media,analyser,data}=active
  if(media.paused||media.ended||media.error)return reset(media)
  if(now+0.6<nextFrame){frame=requestAnimationFrame(draw);return}
  nextFrame+=1000/30
  if(nextFrame<now-16)nextFrame=now+1000/30
  const dt=Math.max(1,Math.min(80,now-last))
  last=now
  analyser.getByteFrequencyData(data)
  const attenuation=graphs.has(media)?Math.max(-32,20*Math.log10(Math.max(.001,media.volume))):0
  const floor=-91+attenuation
  if(analyser.minDecibels!==floor)analyser.minDecibels=floor
  if(analyser.maxDecibels!==-19+attenuation)analyser.maxDecibels=-19+attenuation
  const bin=ctx.sampleRate/analyser.fftSize
  for(let i=0;i<40;i++){
   const lo=Math.max(1,Math.floor(37*Math.pow(460,i/40)/bin))
   const hi=Math.min(data.length,Math.max(lo+1,Math.floor(37*Math.pow(460,(i+1)/40)/bin)))
   let sum=0
   for(let j=lo;j<hi;j++)sum+=data[j]**2
   const target=Math.min(1,Math.sqrt(sum/Math.max(1,hi-lo))/255*(.95+i*.012))
   levels[i]+=(target-levels[i])*(1-Math.exp(-dt/(target>levels[i]?24:260)))
   bars[i].style.transform='scaleY('+levels[i].toFixed(4)+')'
  }

  frame=requestAnimationFrame(draw)
 }
 function begin(media){
  if(media.paused||media.error||media.ended)return
  current=media
  if(!enabled||document.hidden)return
  nextFrame=performance.now()
  if(active)reset(active.media)
  if(!ctx||media.directOnly){view.dataset.state='unavailable';return}
  let stream
  try{
   let input=graphs.get(media)
   // Tap playlist audio without placing its normal output behind Web Audio.
   if(!input){
    stream=media.captureStream()
    input=ctx.createMediaStreamSource(stream)
   }
   const analyser=ctx.createAnalyser()
   analyser.fftSize=4096
   analyser.minDecibels=-85
   analyser.maxDecibels=-13
   analyser.smoothingTimeConstant=.24
   input.connect(analyser)
   active={media,input,stream,analyser,data:new Uint8Array(analyser.frequencyBinCount)}
   view.dataset.state='playing'
   last=performance.now()-16
   frame=requestAnimationFrame(draw)
  }catch{stream?.getTracks().forEach(t=>t.stop());view.dataset.state='unavailable'}
 }
 function watch(media){
  media.addEventListener('playing',()=>begin(media))
  for(const event of ['pause','waiting','ended','error','emptied','abort']){
   media.addEventListener(event,()=>{
    if(event==='pause'&&!media.paused)return
    if((event==='emptied'||event==='abort')&&media.readyState>0)return
    if(current===media)current=null
    reset(media)
   })
  }
 }
 async function play(media,url,current){
  resume()
  const key=Object.keys(stations).find(k=>stations[k][0]===url)
  if(key&&window.radio?.stream){
   try{url=await window.radio.stream(key)}catch{}
   if(!current())return
  }
  const remote=/^https?:/i.test(url)
  media.directOnly=false
  media.tryCors=remote
  media.crossOrigin='anonymous'
  media.src=url
  try{await media.play()}
  catch(e){
   if(!current()||e.name==='AbortError'||!remote)throw e
   // A foreign server may allow playback but deny access to its samples.
   media.tryCors=false
   media.directOnly=true
   media.removeAttribute('crossorigin')
   media.src=url
   await media.play()
  }finally{if(current())media.tryCors=false}
 }
 return {watch,prepare,play,resume,enable(value){enabled=value;refresh()}}
})()
