const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const small=[],bars=[],view={dataset:{},append:b=>bars.push(b)}
let frame,signal=255,output=0
class AudioContext{
 constructor(){this.sampleRate=48000;this.destination={}}
 createMediaElementSource(){return {connect:n=>{if(n===this.destination)output++},disconnect(){}}}
 createAnalyser(){return {frequencyBinCount:2048,getByteFrequencyData(a){a.fill(signal)}}}
}
const window={},document={getElementById:()=>view,createElement:()=>({style:{setProperty(k,v){this[k]=v}}}),querySelector:()=>({append:b=>small.push(b)})}
vm.runInNewContext(fs.readFileSync('meter.js','utf8'),{document,window,AudioContext,performance,stations:{},requestAnimationFrame:fn=>{frame=fn;return 1},cancelAnimationFrame:()=>frame=null})
const meter=window.meter,media=Object.assign(new EventTarget(),{volume:1})
meter.watch(media);meter.prepare(media);meter.prepare(media)
assert.equal(output,1)
assert.equal(bars.length,40)
assert.equal(small.length,40)
function same(){for(let i=0;i<40;i++){assert.equal(small[i].style['--mix'],bars[i].style['--mix']);assert.equal(small[i].style.transform,bars[i].style.transform)}}
const fire=name=>media.dispatchEvent(new Event(name))
fire('playing')
let now=performance.now()
const height=()=>Number(bars[0].style.transform.slice(7,-1))
frame(now);const peak=height();assert.ok(peak>.4);same()
signal=0;frame(now+16);assert.ok(height()<peak&&height()>.85*peak)
media.paused=true;fire('pause')
same();assert.equal(frame,null);assert.ok(bars.every(b=>b.style.transform==='scaleY(0)'))
media.paused=false;fire('playing');frame(now+32);assert.equal(height(),0)
fire('emptied');assert.equal(frame,null)
let tries=0
const external={play:async()=>{if(++tries===1)throw Error('CORS')},removeAttribute(k){assert.equal(k,'crossorigin')}}
;(async()=>{
 await meter.play(external,'https://example.org/song',()=>true)
 assert.equal(tries,2);assert.equal(external.directOnly,true)
 console.log('OK: 2 x 40 synchronized bars, single output, silence, rise, decay, pause, stop, simulated CORS retry')
})()
