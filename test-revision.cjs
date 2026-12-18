const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const http=require('node:http')
const dir=fs.mkdtempSync('../unit-rev-')
const prefs={closeToTray:true,minTray:false,startHidden:false}
const contacts=require('./links').defaults
const primary={sound:{name:'A',url:'https://example.org/a',backup:'https://example.org/b',meta:'https://example.org/now'},popular:{name:'B',url:'https://example.org/c'}}
const storage={theme:'light',volume:'37',primaryStations:JSON.stringify(primary),personalPlaylist:'[]',sensitivity:'125',mediaKeys:'true'}
const data={prefs,contacts,storage,schema:1}
const {validate}=require('./policy')
assert.deepEqual(validate(data).storage,storage)
assert.throws(()=>validate({...data,storage:{...storage,primaryStations:storage.primaryStations.replace('https://example.org/b','file:///c:/bad')}}))
const store=require('./contact-store')(dir,()=>{})
fs.writeFileSync(dir+'/contact-links.json','{wrong')
fs.writeFileSync(dir+'/backup.json','{bad')
fs.writeFileSync(dir+'/backup-anterior.json',JSON.stringify(data))
assert.deepEqual(store.read(),contacts)
const localStorage={getItem(k){return this[k]??null},setItem(k,v){this[k]=v},removeItem(k){delete this[k]},personalPlaylist:'{',primaryStations:'bad',volume:'233'}
vm.runInNewContext(fs.readFileSync('app.js','utf8').split('let artworkGeneration')[0],{window:{radio:{bootstrap:()=>storage}},localStorage})
assert.equal(localStorage.volume,'37')
assert.deepEqual(JSON.parse(localStorage.primaryStations),primary)
assert.equal(localStorage.personalPlaylist,'[]')
console.log('OK corrupt contacts, backup fallback, renderer recovery, secondary service validation')
let handler
require('./services')((key,fn)=>handler=fn)
const server=http.createServer((req,res)=>{
 if(req.url==='/bad')return res.writeHead(503).end()
 if(req.url==='/cover')return res.writeHead(200,{'Content-Type':'image/png'}).end(fs.readFileSync('logo.png'))
 res.end(JSON.stringify({listeners:{current:0},now_playing:{song:{artist:'Ana',title:'Țară',art:'/cover'}},song_history:[{song:{title:'Prima'}}]}))
})
server.listen(0,'127.0.0.1',async()=>{
 const base='http://127.0.0.1:'+server.address().port
 try{
  const service=(mode,url=base)=>handler(null,mode,url)
  await assert.rejects(service('probe',base+'/bad'))
  await assert.rejects(service('meta','javascript:test()'))
  assert.equal(await service('listeners'),0)
  const t=await service('meta')
  assert.equal(t.title,'Țară')
  assert.ok(t.art.startsWith('data:image/png;base64,'))
  assert.equal((await service('history'))[0].title,'Prima')
  assert.equal(await service('probe'),true)
  console.log('OK loopback HTTP 503, protocol checks, audience 0, metadata, cover and history')
 }finally{server.close()}
})

const desktop={bounds:{x:50,y:60,width:1024,height:740},maximized:false,folder:'C:\\Test'}
assert.deepEqual(validate({...data,desktop}).desktop,desktop)
assert.throws(()=>validate({...data,desktop:{...desktop,folder:'https://example.org/'}}))
console.log('OK native settings and invalid folder')
