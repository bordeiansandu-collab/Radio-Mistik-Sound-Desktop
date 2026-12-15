const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm')
const {validate,release,local}=require('./policy')
const data={schema:1,storage:{theme:'dark',volume:'70',personalPlaylist:JSON.stringify([{name:'Muzică',url:'file:///C:/Test/a%20b.mp3',favorite:false},{url:'https://example.org/live',name:'Radio',favorite:true}])},prefs:{closeToTray:true,startHidden:false,minTray:true},contacts:require('./links').defaults}
const unpack=d=>({...d,storage:{...d.storage,personalPlaylist:JSON.parse(d.storage.personalPlaylist)}})
assert.deepEqual(unpack(validate(data)),unpack(data))
for(const v of ['file://remote/a.mp3','file:///C:/test.exe','javascript:alert(1)','http://a:b@example.org']){
 assert.throws(()=>validate({...data,storage:{personalPlaylist:JSON.stringify([{name:'Test',url:v}])}}))
}
assert.throws(()=>validate({...data,schema:2}))
assert.throws(()=>validate({...data,storage:{...data.storage,volume:'200'}}))
for(const [v,expected] of [['1.1.1',false],['1.1.2',false],['1.1.10',true]]){
 assert.equal(release({tag_name:'v'+v,assets:[{name:'Radio.Mistik.Sound.Setup.'+v+'.exe'}]},'1.1.2').newer,expected)
}
assert.equal(release({tag_name:'v1.1.3',assets:[{name:'other.exe'}]},'1.1.2').missing,true)
assert.throws(()=>release({tag_name:'v1.1.3-rc'},'1.1.2'))
let timer,resume,watchdog,clock=1,starts=0,wanted=true
const window=new EventTarget(),media=new EventTarget(),navigator={onLine:true}
window.radio={onResume:cb=>resume=cb}
vm.runInNewContext(fs.readFileSync('recovery.js','utf8'),{window,navigator,Date:{now:()=>clock},setInterval:fn=>watchdog=fn,clearTimeout:()=>timer=null,setTimeout:(fn,delay)=>timer={fn,delay}})
const state=window.recovery(media,()=>wanted,()=>{starts++;state.begin()},()=>{})
state.begin()
for(const v of [2,5,10,20,30,30]){state.fail();state.fail();assert.equal(timer.delay,v*1000);timer.fn()}
navigator.onLine=false;window.dispatchEvent(new Event('offline'));state.fail();assert.equal(timer,null)
navigator.onLine=true;window.dispatchEvent(new Event('online'));assert.equal(starts,7)
resume();assert.equal(starts,8);clock+=21000;watchdog();assert.equal(timer.delay,2000)
wanted=false;state.reset();resume();assert.equal(starts,8);assert.equal(timer,null)
let count=0
const src=fs.readFileSync('app.js','utf8')
const ctx={audio:{readyState:4},document:{body:{classList:{contains:()=>true}}},window:{radio:{notify:async()=>count++}},localStorage:{trackNotifications:'true'},renderHistory(){},station:{value:'sound'},wanted:false}
vm.runInNewContext("let lastTrack='',lastNotice='',noticeAt=0;"+src.slice(src.indexOf('let histories'),src.indexOf('function renderHistory')),ctx)
for(const title of ['A','B'])ctx.record({title})
assert.equal(count,0);ctx.wanted=true
for(const title of ['B','C','C'])ctx.record({title})
assert.equal(count,1)
ctx.audio.paused=true;ctx.record({title:'D'});assert.equal(count,1)
console.log('OK backup, invalid data, local paths, releases, delays, offline/online, resume, watchdog, stop, notifications')