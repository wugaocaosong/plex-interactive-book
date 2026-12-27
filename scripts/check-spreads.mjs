import {chromium} from '@playwright/test'
import {createStaticServer} from './serve-dist.mjs'
import {existsSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {once} from 'node:events'
import path from 'node:path'

const dist=process.env.PLEX_DIST||'web/.vitepress/dist'
const scope=process.env.PLEX_SPREAD_MATCH?new RegExp(process.env.PLEX_SPREAD_MATCH):null
const dir=process.env.PLEX_SPREAD_OUTPUT||(scope?'output/p54/spreads-filtered':'output/p54/spreads')
const viewport={width:1366,height:768},started=Date.now()
const server=createStaticServer(dist,'off',{gated:false})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port
mkdirSync(dir,{recursive:true})
const rows=[],chrome='C:/Program Files/Google/Chrome/Application/chrome.exe'
const initialHtml=readFileSync(path.join(dist,'index.html'),'utf8')
let browser,entries=[],pointer=0
function save(){
 const bad=rows.filter(r=>r.errors.length)
 const summary={
  expected:entries.length,examined:rows.length,rendered:rows.filter(r=>r.rendered).length,
  blank:rows.filter(r=>r.blank).map(r=>r.id),
  sparse:rows.filter(r=>r.sparse).map(r=>r.id),
  overflow:rows.filter(r=>r.overflow).map(r=>r.id),
  failed:bad.map(r=>r.id),seconds:Math.round((Date.now()-started)/1000)
 }
 writeFileSync(path.join(dir,'report.json'),JSON.stringify({mode:'flip',viewport,scope:scope?.source,summary,rows:[...rows].sort((a,b)=>a.index-b.index)},null,2))
 return summary
}
async function inspect(id){
 const host=document.querySelector('.reader:not(.is-cover) .book-holder:not(.loading) .book-host')
 if(!host)return {rendered:false,blank:true,issues:['没有翻页书本']}
 const seen=node=>{
   if(!node)return false
   const css=getComputedStyle(node),r=node.getBoundingClientRect()
   return css.visibility==='visible'&&css.opacity!=='0'&&r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.left<innerWidth&&r.right>0
 }
 const leaves=[...host.querySelectorAll('.book-leaf.stf__item.--simple')].filter(seen)
 const images=leaves.flatMap(el=>[...el.querySelectorAll('img')].filter(seen))
 // Includes lazy figures in view; do not report unrequested neighbouring pages.
 await Promise.race([Promise.allSettled(images.map(img=>img.decode())),new Promise(r=>setTimeout(r,3000))])
 const issues=images.filter(img=>!img.naturalWidth).map(img=>'插图未载入 '+img.getAttribute('src'))
 const box=host.getBoundingClientRect()
 if(box.left < -2||box.top < -2||box.right>innerWidth+2||box.bottom>innerHeight+2)issues.push('书本超出窗口')
 if(!leaves.some(el=>el.dataset.section===id))issues.push('首次展开没有请求章节')
 const panels=leaves.map(el=>{
   const node=el.querySelector('.leaf-content'),area=node.getBoundingClientRect()
   const text=node.innerText.trim().replace(/\s/g,'')
   // Count occupied vertical bands in the actual content box. A full-height
   // empty wrapper, running heading or decorative page footer cannot pass.
   const bands=new Set()
   const mark=r=>{
    if(r.width<2||r.height<2||r.left>=area.right||r.right<=area.left)return
    const from=Math.max(0,Math.floor((r.top-area.top)*100/area.height))
    const to=Math.min(100,Math.ceil((r.bottom-area.top)*100/area.height))
    for(let i=from;i<to;i++)bands.add(i)
   }
   const texts=document.createTreeWalker(node,NodeFilter.SHOW_TEXT)
   const range=document.createRange()
   while(texts.nextNode()){
     const t=texts.currentNode
     if(!t.textContent.trim()||!seen(t.parentElement))continue
     range.selectNodeContents(t)
     for(const r of range.getClientRects())mark(r)
   }
   const visual=[...node.querySelectorAll('img,svg,canvas,video,iframe,button,table,pre,.ink-leaf,.fold-print,figure')].filter(seen)
   for(const v of visual)mark(v.getBoundingClientRect())
   return {
    id:el.dataset.section,side:el.classList.contains('--left')?'left':'right',
    chars:text.length,lead:text.slice(0,34),visual:visual.length,
    ink:bands.size,dx:Math.max(0,node.scrollWidth-node.clientWidth),dy:Math.max(0,node.scrollHeight-node.clientHeight),
    fold:el.classList.contains('fold-leaf'),miniature:!!node.querySelector('[data-miniature]')
   }
 })
 const blank=!panels.length||panels.some(p=>!p.ink||(!p.chars&&!p.visual))
 const sparse=panels.some(p=>p.ink<20&&p.chars<60&&!p.fold)
   ||(panels.length===2&&panels.every(p=>p.ink<35&&!p.fold))
   ||(panels.length===1&&id!=='back-cover')
 const overflow=panels.some(p=>p.dx>3||p.dy>3)
 if(blank)issues.push('正文空白')
 if(overflow)issues.push('正文溢出')
 return {rendered:panels.some(p=>p.id===id&&p.ink>0),panels,blank,sparse,overflow,issues}
}
async function worker(){
 const context=await browser.newContext({viewport,reducedMotion:'reduce'})
 await context.addInitScript(()=>localStorage.setItem('plex:preferences',JSON.stringify({mode:'flip'})))
 const page=await context.newPage()
 let current
 const issue=(e)=>{if(current&&!current.errors.includes(e))current.errors.push(e)}
 page.on('pageerror',e=>issue('exception '+e.message))
 page.on('console',m=>{if(m.type()==='error')issue('console '+m.text().slice(0,200))})
 page.on('response',r=>{if(r.status()>=400)issue('http '+r.status()+' '+r.url().replace(base,''))})
 page.on('requestfailed',req=>{
   const cause=req.failure()?.errorText
   if(!['net::ERR_ABORTED','net::ERR_CACHE_MISS'].includes(cause))issue(cause+' '+req.url().replace(base,''))
 })
 while(pointer<entries.length){
   const index=pointer++,{id,route,kind}=entries[index]
   const row={id,route,index,kind,errors:[]}
   current=row
   try{
    const response=await page.goto(base+route,{waitUntil:'domcontentloaded',timeout:15000})
    row.status=response.status()
    await page.waitForSelector('.reader:not(.is-cover) .book-holder:not(.loading) .book-host .book-leaf.stf__item.--simple, .reader-error',{state:'visible',timeout:14000})
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))})
    const {issues,...result}=await page.evaluate(inspect,id)
    Object.assign(row,result)
    issues.forEach(issue)
    if(row.sparse&&kind==='chapter')issue('正文留白过大')
   }catch(e){issue(e.message.slice(0,240))}
   if(scope||row.errors.length||row.sparse){
    row.picture=id.replaceAll('/','_')+'.jpg'
    await page.screenshot({path:path.join(dir,row.picture),quality:87,timeout:6000}).catch(()=>{})
   }
   rows.push(row)
   current=undefined
   if(rows.length<=2||rows.length%12===0){
    const summary=save()
    console.log(rows.length+'/'+entries.length,id,summary.failed.length+' issues',summary.seconds+'s')
   }
 }
 await context.close()
}
try{
 entries=(await (await fetch(base+'/book/manifest.json')).json()).pages.filter(p=>p.id!=='cover'&&(!scope||scope.test(p.id)))
 if(!entries.length)throw Error('未匹配任何内页')
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||(existsSync(chrome)?chrome:undefined)})
 await Promise.all(Array.from({length:Math.min(5,Math.max(1,Number(process.env.PLEX_SPREAD_WORKERS)||2))},worker))
 if(readFileSync(path.join(dist,'index.html'),'utf8')!==initialHtml)throw Error('扫描期间编译版本发生变化，请重新执行。')
 const summary=save()
 console.log(summary)
 if(summary.failed.length||summary.rendered!==entries.length)process.exitCode=1
}finally{save();await browser?.close();server.close()}
