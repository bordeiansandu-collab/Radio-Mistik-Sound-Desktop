const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const bars=[],view={style:{},dataset:{},append:b=>bars.push(b)}
let frame,signal=255,output=0
class AudioContext{
 constructor(){this.sampleRate=48000;this.destination={}}
 createMediaElementSource(){return {connect:n=>{if(n===this.destination)output++},disconnect(){}}}
 createAnalyser(){return {frequencyBinCount:2048,getByteFrequencyData(a){a.fill(signal)}}}
}
const window={},document={addEventListener(){},getElementById:()=>view,createElement:()=>({style:{setProperty(k,v){this[k]=v}}})}
vm.runInNewContext(fs.readFileSync('meter.js','utf8'),{document,window,AudioContext,performance,stations:{},requestAnimationFrame:fn=>{frame=fn;return 1},cancelAnimationFrame:()=>frame=null})
const meter=window.meter,media=Object.assign(new EventTarget(),{volume:1})
meter.watch(media);meter.prepare(media);meter.prepare(media)
assert.equal(output,1)
assert.equal(bars.length,40)
const fire=name=>media.dispatchEvent(new Event(name))
fire('playing')
fire('waiting');assert.equal(view.dataset.state,'playing');assert.equal(typeof frame,'function')
fire('playing');assert.equal(output,1)
let now=performance.now()
const height=()=>Number(bars[0].style.transform.slice(7,-1))
frame(now);const peak=height();assert.ok(peak>.4);
signal=0;frame(now+36);assert.ok(height()<peak&&height()>.8*peak)
media.paused=true;fire('pause')
assert.equal(frame,null);assert.ok(bars.every(b=>b.style.transform==='scaleY(0)'))
media.paused=false;fire('playing');frame(now+32);assert.equal(height(),0)
meter.enable(false);assert.equal(frame,null);meter.enable(true)
let calls=0;const style=bars[0].style;Object.defineProperty(style,'transform',{set(){calls++}})
for(let i=0;i<120;i++)frame(now+100+i*1000/60)
assert.equal(calls,0);signal=180;for(let i=0;i<120;i++)frame(now+2100+i*1000/60);console.log('draws / 2s for signal, 0 for silence',calls);assert.ok(calls>=59&&calls<=62)
fire('emptied');assert.equal(frame,null)
let tries=0
const external={play:async()=>{if(++tries===1)throw Error('CORS')},removeAttribute(k){assert.equal(k,'crossorigin')}}
;(async()=>{
 let relayCalls=0
 const relay={play:async()=>{relayCalls++;throw Error('relay offline')}}
 await assert.rejects(meter.play(relay,'http://127.0.0.1/stream',()=>true,true),/relay offline/)
 assert.equal(relayCalls,1);assert.equal(relay.directOnly,false)
 await meter.play(external,'https://example.org/song',()=>true)
 assert.equal(tries,2);assert.equal(external.directOnly,true)
 console.log('OK: 40 bars, single output, silence, rise, decay, pause, stop, simulated CORS retry')
})()
