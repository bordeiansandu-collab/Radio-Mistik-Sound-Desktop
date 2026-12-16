const assert=require('node:assert/strict')
const {audience}=require('./audience')
async function test(){
 const check=async(path,data,expected)=>{
  const n=await audience('https://example.org'+path,async()=>Response.json(data))
  assert.equal(n,expected)
 }
 await check('/listen/foo/stream',{station:{shortcode:'foo'},listeners:{current:0}},0)
 await check('/listen/foo/stream',{station:{shortcode:'bar'},listeners:{current:8}},null)
 await check('/live',{icestats:{source:[{mount:'/other',listeners:99},{listenurl:'http://localhost/live',listeners:12}]}},12)
 await check('/live',{icestats:{source:{mount:'/other',listeners:1}}},null)
 await check('/stream/2/',{streamid:2,currentlisteners:'19'},19)
 await check('/stream/2/',{streamid:1,currentlisteners:23},null)
 await check('/x',{streams:[{streampath:'/x',currentlisteners:5}]},5)
 for(const x of [null,false,-1,1.3,'',{},'N/A'])await check('/stream',{currentlisteners:x},null)
 assert.equal(await audience('file:///C:/test.mp3'),null)
 console.log('Audience OK')
}
test()