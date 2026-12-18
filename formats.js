module.exports=(entries,ext)=>{
 if(!['m3u','m3u8','pls'].includes(ext))throw Error('Format invalid')
 const pls=ext==='pls',lines=[pls?'[playlist]':'#EXTM3U']
 entries.forEach(({name,url},i)=>{
   const n=i+1,title=name.replace(/[\r\n\0]/g,' ')
   if(/[\r\n\0]/.test(url))throw Error('Adresă invalidă')
   if(pls)lines.push('File'+n+'='+url,'Title'+n+'='+title,'Length'+n+'=-1')
   else lines.push('#EXTINF:-1,'+title,url)
 })
 if(pls)lines.push('NumberOfEntries='+entries.length,'Version=2')
 return lines.join('\r\n')+'\r\n'
}
