import {chromium} from '@playwright/test'
import {createStaticServer} from './serve-dist.mjs'
import {existsSync,mkdirSync,writeFileSync} from 'node:fs'
import {once} from 'node:events'

const started=Date.now()
const server=createStaticServer('web/.vitepress/dist','off',{gated:false})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port
const out='output/p54/check-leaves.json'
mkdirSync('output/p54',{recursive:true})
const rows=[],directory={errors:[]}
let browser,entries=[],pointer=0
function save(){
 const errors=rows.filter(r=>r.errors.length)
 const summary={expected:entries.length,examined:rows.length,rendered:rows.filter(r=>r.visible).length,
  missing:rows.filter(r=>!r.visible).map(r=>r.id),
  chapterEntries:rows.filter(r=>r.id.startsWith('chapter_')).length,plates:rows.filter(r=>r.ink).length,miniatures:rows.filter(r=>r.mini).length,
  legacy:rows.filter(r=>r.legacy).length,legacyOnly:rows.filter(r=>r.legacy&&!r.mini).length,
  noChapterMiniatures:rows.filter(r=>r.id.startsWith('chapter_')&&!r.mini).map(r=>r.id),
  consoleOrRequestErrors:errors.map(r=>r.id),seconds:Math.round((Date.now()-started)/1000)}
 writeFileSync(out,JSON.stringify({mode:'study',viewport:[1366,768],directory,summary,rows:rows.slice().sort((a,b)=>a.index-b.index)},null,2))
 return summary
}
async function worker(i){
 const context=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'})
 await context.addInitScript(()=>localStorage.setItem('plex:preferences',JSON.stringify({mode:'study'})))
 const p=await context.newPage()
 let current=directory
 p.on('pageerror',e=>current.errors.push('exception '+e.message))
 p.on('console',m=>{if(m.type()==='error')current.errors.push('console '+m.text())})
 p.on('response',r=>{if(r.status()>=400)current.errors.push('http '+r.status()+' '+r.url().replace(base,''))})
 if(!i){
   await p.goto(base+'/library/plex-programming/contents',{waitUntil:'domcontentloaded'})
   await p.waitForSelector('.solar-all-pages a',{state:'attached',timeout:16000})
   directory.chapters=await p.locator('.solar-chapter-list button').count()
   const links=await p.locator('.solar-all-pages a').evaluateAll(xs=>xs.map(a=>a.getAttribute('href')))
   directory.links=links.length
   directory.missing=entries.filter(e=>!links.includes(e.route)).map(e=>e.id)
 }
 while(pointer<entries.length){
   const index=pointer++,{route,id}=entries[index]
   const row={index,id,route,errors:[]}
   current=row
   try{
     const res=await p.goto(base+route,{waitUntil:'domcontentloaded',timeout:16000})
     row.status=res.status()
     const sel=id==='cover'?'.cover-scene':'.study-article[data-section="'+id+'"][data-decorated]'
     await p.waitForSelector(sel+', .reader-error',{state:'visible',timeout:10500})
     Object.assign(row,await p.evaluate(({sel,id})=>{
       const node=document.querySelector(sel)
       const body=id==='cover'?node:node?.querySelector(':scope > div:has(h1)')||node?.querySelector(':scope > div:not(.paper-stage)')
       const visible=n=>!!n&&n.getBoundingClientRect().width>0&&n.getBoundingClientRect().height>0&&getComputedStyle(n).visibility!=='hidden'
       const button=body?.querySelector('.ink-leaf [data-miniature]')
       const text=body?.innerText.trim()||''
       return {visible:visible(body)&&!!(text||body?.querySelector('img,svg,canvas')),chars:text.length,
         mode:document.querySelector('.reader')?.dataset.mode,
         legacy:visible(node?.querySelector('.concept-entry')),ink:visible(body?.querySelector('.ink-leaf')),mini:visible(button)&&button.dataset.miniature===id&&!!button.innerText.trim(),
         title:body?.querySelector('h1')?.textContent?.trim().slice(0,80)||'',error:document.querySelector('.reader-error')?.innerText}
     },{sel,id}))
   }catch(e){row.errors.push(String(e).slice(0,220))}
   rows.push(row)
   if(rows.length<=3||rows.length%10===0){console.log(rows.length,rows.at(-1).id,rows.at(-1).visible,Math.round((Date.now()-started)/1000));save()}
 }
 await context.close()
}
try{
 entries=(await (await fetch(base+'/book/manifest.json')).json()).pages
 const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe'
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||(existsSync(chrome)?chrome:undefined)})
 await Promise.all([worker(0),worker(1)])
 const result=save()
 console.log({directory,result})
 if(directory.links!==entries.length||directory.chapters!==17||result.rendered!==entries.length||directory.missing?.length||directory.errors.length||result.consoleOrRequestErrors.length||result.plates!==result.miniatures||result.miniatures!==result.chapterEntries)process.exitCode=1
}finally{save();await browser?.close();server.close()}
