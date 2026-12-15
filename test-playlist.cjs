const fs=require('fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const nodes={},element=()=>({classList:{toggle(){}},setAttribute(k,v){this[k]=v},append(...a){this.children=a},replaceChildren(...a){this.children=a}})
const localStorage={},document={getElementById:id=>nodes[id]??=element(),createElement:element}
let audio
class Audio{constructor(){audio??=this} async play(){this.paused=false}pause(){this.paused=true}removeAttribute(){this.src=''}load(){}}
vm.runInNewContext(fs.readFileSync('playlist.js','utf8'),{playback:{watch(){},state(){}},window:{},document,Audio,localStorage,URL,stop(){}})
;(async()=>{
for(const [name,data] of [['a.pls','[playlist]\r\nFile1=https://example.org/a\r\nTitle1=Radio A'],['b.m3u','#EXTM3U\n#EXTINF:-1,Radio B\nhttps://example.org/b'],['c.m3u8','#EXTM3U\n#EXTINF:-1,Țară\nhttps://example.org/c']]){
await nodes.listFiles.onchange({target:{files:[new File([data],name)]}})
}
nodes.audioFiles.onchange({target:{files:[new File(['test'],'local.mp3')]}})
assert.deepEqual(nodes.personalList.children.map(x=>x.children[0].textContent),['Radio A','Radio B','Țară','local.mp3'])
await nodes.personalList.children[3].children[0].onclick()
assert.match(audio.src,/^blob:/)
nodes.plSave.onclick()
assert.equal(JSON.parse(localStorage.personalPlaylist).length,3)
audio.onplay();assert.equal(nodes.plPlay['aria-label'],'Pauză playlist');nodes.plStop.onclick();assert.equal(nodes.plPlay['aria-label'],'Redare playlist')
assert.equal(audio.src,'')
nodes.favorites.onclick()
assert.equal(nodes.personalList.children.length,0)
nodes.all.onclick()
assert.equal(nodes.personalList.children.length,4)
nodes.plVolume.oninput({target:{value:'34'}})
nodes.plMute.onclick()
assert.equal(audio.volume,.34)
assert.equal(localStorage.playlistMuted,'true')
assert.equal(localStorage.playlistVolume,'34')
nodes.plNext.onclick();assert.equal(audio.src,'https://example.org/a')
nodes.plPrev.onclick();assert.match(audio.src,/^blob:/)
nodes.plRepeat.onclick()
audio.onended();assert.match(audio.src,/^blob:/)
nodes.plRepeat.onclick();audio.onended();assert.equal(audio.src,'https://example.org/a')
nodes.plShuffle.onclick();nodes.plNext.onclick()
assert.ok(audio.src.startsWith('blob:')||JSON.parse(localStorage.personalPlaylist).some(x=>x.url===audio.src))
nodes.plShuffle.onclick()

audio=null
vm.runInNewContext(fs.readFileSync('playlist.js','utf8'),{playback:{watch(){},state(){}},window:{},document,Audio,localStorage,URL,stop(){}})
assert.equal(nodes.personalList.children.length,3)
assert.equal(nodes.plStatus.textContent,'3 elemente în playlist')
assert.equal(audio.volume,.34)
assert.equal(audio.muted,true)
let reject
audio.play=()=>{audio.paused=false;return new Promise((_,r)=>reject=r)}
const pending=nodes.personalList.children[0].children[0].onclick()
nodes.plPlay.onclick();reject(Error('interrupted'));await pending
assert.equal(nodes.plStatus.textContent,'Pauză')
console.log('OK PLS M3U M3U8 local selection save stop')
})()
