const fs=require('fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const nodes={},element=()=>({setCustomValidity(){},select(){},classList:{toggle(name,value){this[name]=value}},setAttribute(k,v){this[k]=v},append(...a){this.children=a},replaceChildren(...a){this.children=a}})
const localStorage={},document={getElementById:id=>nodes[id]??=element(),createElement:element}
let audio
class Audio{constructor(){audio??=this} async play(){this.paused=false}pause(){this.paused=true}removeAttribute(){this.src=''}load(){}}
function boot(){
 nodes.chooseTab=document.getElementById('chooseTab')
 nodes.chooseTab.showModal=()=>{nodes.dest.value=String(nodes.dest.children.length-2);nodes.chooseForm.onsubmit({preventDefault(){}})}
 nodes.chooseTab.close=()=>{}
 const ctx={Option:class{},audio:new Audio(),playback:{state(){}},window:{radio:{audience:async()=>null,localURL(f){return f.name==='local.mp3'?'file:///C:/test/song.mp3':''},onSong(){},track:async()=>({}),tags:async()=>({})}},document:{...document,body:element(),addEventListener(){}},Audio,clearTimeout,setTimeout,localStorage,Blob,URL,station:{value:'sound'},stations:{sound:['test']},epoch:0,starting:0,wanted:false,artworkGeneration:0,lastTrack:'',defaultLogo:()=>"mistik-dark.svg",syncUI(){},setListeners(){},setTrackText(){},record(){},clearInterval(){},setInterval(){},recovery:()=>({reset(){},begin:()=>true,playing(){}}),$:document.getElementById,meter:{resume(){},play(a,url){a.src=url;return a.play()}}}
 ctx.processedAudio=ctx.audio;ctx.directAudio=new Audio();
 vm.runInNewContext(fs.readFileSync('player.js','utf8')+';\n'+fs.readFileSync('playlist.js','utf8'),ctx)
}
boot()
;(async()=>{
for(const [name,data] of [['a.pls','[playlist]\r\nFile1=https://example.org/a\r\nTitle1=Radio A'],['b.m3u','#EXTM3U\n#EXTINF:-1,Radio B\nhttps://example.org/b'],['c.m3u8','#EXTM3U\n#EXTINF:-1,Țară\nhttps://example.org/c']]){
await nodes.listFiles.onchange({target:{files:[new File([data],name)]}})
}
await nodes.audioFiles.onchange({target:{files:[new File(['test'],'local.mp3')]}})
assert.deepEqual(nodes.personalList.children.map(x=>x.children[0].textContent),['Radio A','Radio B','Țară','local.mp3'])
await nodes.personalList.children[3].children[0].onclick()
assert.match(audio.src,/^file:/)
function indicators(status,expected){
 const arrows=nodes.personalList.children.flatMap((li,i)=>li.children[0].classList.nowPlaying?[i]:[])
 assert.deepEqual([...arrows],expected)
 assert.equal(nodes.status.textContent,status)
 assert.equal(nodes.plPlay.classList['is-playing'],expected.length===1)
}
Object.assign(audio,{readyState:4,currentTime:1})
audio.onplaying()
indicators('Local',[3])
const previous=audio.onplaying,lateWait=audio.onwaiting
await nodes.personalList.children[0].children[0].onclick()
previous()
indicators('Conectare…',[])
audio.onplaying()
indicators('Online',[0])
audio.onwaiting()
indicators('Online',[0])
audio.readyState=2
lateWait()
indicators('Online',[0])
audio.onwaiting()
indicators('Se încarcă…',[])
audio.readyState=4
audio.currentTime+=1
audio.ontimeupdate()
indicators('Online',[0])
nodes.plPlay.onclick()
audio.onplaying()
indicators('Pauză',[])
await nodes.personalList.children[3].children[0].onclick()
audio.onplaying()
indicators('Local',[3])
console.log('OK delayed callbacks, buffered audio, underflow, recovery, pause, active row')
nodes.plSave.onclick()
assert.equal(JSON.parse(localStorage.personalPlaylist).length,4)
assert.equal(nodes.plPlay['aria-label'],'Pauz\u0103');nodes.plStop.onclick();assert.equal(nodes.plPlay['aria-label'],'Redare')
assert.equal(audio.src,'')
nodes.favorites.onclick()
assert.equal(nodes.personalList.children.length,0)
nodes.all.onclick()
assert.equal(nodes.personalList.children.length,4)
nodes.plVolume.value='34';nodes.plVolume.oninput({target:{value:'34'}})
nodes.plMute.onclick()
assert.equal(audio.volume,.34)
assert.equal(localStorage.playlistMuted,'true')
assert.equal(localStorage.playlistVolume,'34')
nodes.plNext.onclick();assert.equal(audio.src,'https://example.org/a')
nodes.plPrev.onclick();assert.match(audio.src,/^file:/)
audio.ended=true;nodes.plRepeat.onclick()
audio.onended();assert.match(audio.src,/^file:/)
nodes.plRepeat.onclick();audio.onended();assert.equal(audio.src,'https://example.org/a')
nodes.plShuffle.onclick();nodes.plNext.onclick()
assert.ok(audio.src.startsWith('file:')||JSON.parse(localStorage.personalPlaylist).some(x=>x.url===audio.src))
nodes.plShuffle.onclick()

audio=null
boot()
assert.equal(nodes.personalList.children.length,4)
assert.equal(nodes.plStatus.textContent,'')
assert.equal(audio.volume,.34)
assert.equal(audio.muted,true)
let reject
audio.play=()=>{audio.paused=false;return new Promise((_,r)=>reject=r)}
const pending=nodes.personalList.children[0].children[0].onclick()
nodes.plPlay.onclick();reject(Error('interrupted'));await pending
assert.equal(nodes.status.textContent,'Pauză')
await ctxTest()
async function ctxTest(){
 const f=new File(['#EXTM3U\nfile:///C:/Test/local.mp3\nfile:///C:/Test/test.exe'],'local.m3u8')
 await nodes.listFiles.onchange({target:{files:[f]}})
 assert.equal(nodes.personalList.children.length,5)
 assert.equal(nodes.personalList.children[4].children[0].textContent,'local.mp3')
}
console.log('OK PLS M3U M3U8 local selection save stop')
})()

