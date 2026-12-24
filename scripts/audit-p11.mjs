import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import manifest from '../web/public/book/manifest.json' with {type:'json'}
const port=Number(process.env.PLEX_TEST_PORT||5190)
const dir='output/p11-'+(process.argv[2]||'baseline')
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE})
const results=[]
try{
for(const width of [1280,390]){
 const p=await browser.newPage({viewport:{width,height:width===390?844:720},reducedMotion:'reduce'})
 let errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 for(const [index,item] of manifest.pages.entries()){
  if(process.env.PLEX_ONLY && item.id!==process.env.PLEX_ONLY)continue
  errors=[]
  const row={width,index,id:item.id,group:item.group,title:item.title,errors}
  try{
   const response=await p.goto('http://127.0.0.1:'+port+item.route,{waitUntil:'domcontentloaded',timeout:18000})
   if(!response.ok())errors.push('HTTP '+response.status())
   await p.locator(item.kind==='cover'?'.cover-book':'.book-leaf[aria-hidden=false],.paper-spread').first().waitFor({timeout:8500})
   if(item.kind!=='cover')await p.locator('.book-host .leaf-content[data-section="'+item.id+'"]').first().waitFor({state:'attached',timeout:8000})
   await p.evaluate(()=>document.fonts.ready)
   await p.waitForTimeout(240)
   Object.assign(row,await p.evaluate(id=>{
    const pages=[...document.querySelectorAll('.book-host .leaf-content')].filter(el=>el.dataset.section===id)
    const overflow=[],broken=[],empty=[]
    pages.forEach((el,i)=>{
     if(!el.clientWidth)return
     const dx=el.scrollWidth-el.clientWidth,dy=el.scrollHeight-el.clientHeight
     if(dx>4||dy>4)overflow.push({i,dx,dy,block:el.querySelector('[data-block]')?.dataset.block})
     if(!el.textContent.trim()&&!el.querySelector('img,canvas,svg,video,iframe,button'))empty.push(i)
     for(const img of el.querySelectorAll('img[src]'))if(img.complete&&!img.naturalWidth)broken.push(img.getAttribute('src'))
    })
    return {leaves:pages.length,overflow,broken,empty,expanded:pages.reduce((n,e)=>n+e.querySelectorAll('.expanded-block').length,0),route:location.pathname}
   },item.id))
  }catch(e){errors.push(e.message.slice(0,180))}
  if(errors.length||row.overflow?.length||row.broken?.length||index%10===0)await p.screenshot({path:dir+'/'+width+'-'+index+'.jpg',quality:75,timeout:4000}).catch(()=>{})
  results.push(row)
  await writeFile(dir+'/report.json',JSON.stringify(results,null,2))
  console.log(width,index,item.id,row.leaves,row.overflow?.length,row.broken?.length,errors.length)
 }
 await p.close()
}
}finally{await browser.close()}
