const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const read=f=>fs.readFileSync(f,'utf8')
const initial=read('test-playlist.cjs').split('\nboot()')[0].replace('vm.runInNewContext','globalThis.testContext=ctx;vm.runInNewContext')
const env={require,clearTimeout,setTimeout,globalThis:{},URL,Blob,File}
vm.runInNewContext(initial+`
Object.assign(globalThis,{nodes,boot,localStorage})
`,env)
const {boot,nodes:n,localStorage:s}=env.globalThis
s.personalPlaylist=JSON.stringify([{name:'Vechi',url:'https://example.org/a',favorite:true}])
boot()
const ctx=env.globalThis.testContext
ctx.streamURL=url=>new URL(url).href
for(const x of Object.values(n)) Object.assign(x,{close(){},showModal(){this.open=true},reset(){},querySelector(){return {}},files:[]})
for(const id of ['radioDialog','radioForm','logoFile','itemMenu','radioName','radioUrl','radioResult','noLogo'])n[id]??={close(){},showModal(){this.open=true},reset(){},querySelector(){return {}},files:[]}
const menu=i=>n.personalList.children[i].children[2].onclick()
async function submit(name){
 n.radioName.value=name;n.radioUrl.value='https://example.org/b'
 await n.radioForm.onsubmit({preventDefault(){}})
}
;(async()=>{
 n.addRadio.onclick();await submit('Nou')
 menu(1);n.star.onclick();menu(1);n.upItem.onclick()
 menu(0);n.editItem.onclick();await submit('Țară')
 await n.personalList.children[0].children[0].onclick()
 assert.equal(s.lastRadio,'0')
 menu(0);n.downItem.onclick()
 assert.equal(s.lastRadio,'1')
 boot()
 assert.equal(vm.runInNewContext('activeSource.name',env.globalThis.testContext),'Țară')
 const list=JSON.parse(s.personalPlaylist)
 assert.ok(list.every(x=>x.favorite))
 for(const ext of ['m3u','m3u8','pls']){
 const text=require('./formats')(list,ext)
 assert.ok(text.includes('Țară')&&text.indexOf('Vechi')<text.indexOf('Țară'))
 assert.ok(text.startsWith(ext==='pls'?'[playlist]':'#EXTM3U'))
 }
 const p={sound:{name:'A',url:'https://example.org/a'},popular:{name:'B',url:'https://example.org/b'}}
 list[0].logo='data:image/jpeg;base64,YQ=='
 const data={schema:1,storage:{primaryStations:JSON.stringify(p),personalPlaylist:JSON.stringify(list),lastRadio:'1',theme:'light',volume:'33'},prefs:{closeToTray:true,minTray:false,startHidden:false},contacts:require('./links').defaults}
 const {validate}=require('./policy')
 assert.deepEqual(JSON.parse(validate(data).storage.personalPlaylist),list)
 p.sound.url='file:///C:/test.mp3';data.storage.primaryStations=JSON.stringify(p)
 assert.throws(()=>validate(data))
 console.log('OK migration, add, edit, favorites, order, restart, formats, logo JSON, main URL policy')
})()

const elements={}
function $(k){return elements[k]??={textContent:k,style:{},lastChild:{},dataset:{},addEventListener(){},querySelector(){return {}}}}
const stations={sound:['https://example.org/a'],popular:['https://example.org/b']}
let labels
const context={Blob,extendStation(){},showExtras(){},stationExtras:()=>({}),$,stations,station:$('station'),localStorage:{},URL,window:{radio:{labels:(...v)=>labels=v},dispatchEvent(){}},Event,activeSource:{},confirm:()=>true}
vm.runInNewContext(read('personal.js'),context)
$('soundName').value='Radio nou';$('soundUrl').value='https://example.org/c';$('saveMain').onclick()
assert.equal($('pickSound').lastChild.textContent,'Radio nou')
assert.equal(labels[0],'Radio nou')
assert.equal(stations.sound.custom,true)
$('popularUrl').value='file:///bad';$('saveMain').onclick()
assert.equal(stations.popular[0],'https://example.org/b')
$('resetMain').onclick();assert.equal(stations.sound[0],'https://example.org/a')
assert.equal(stations.sound.custom,false)
console.log('OK primary station labels, validation and reset')
