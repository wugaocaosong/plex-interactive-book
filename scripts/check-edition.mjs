import {chromium} from '@playwright/test'
import {existsSync,mkdirSync,writeFileSync} from 'node:fs'
import {once} from 'node:events'
import {createStaticServer} from './serve-dist.mjs'
import assert from 'node:assert/strict'
const root='output/p54/edition/'
mkdirSync(root,{recursive:true})
const server=createStaticServer('web/.vitepress/dist','off',{gated:false})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port
const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe'
const b=await chromium.launch({executablePath:existsSync(chrome)?chrome:undefined,args:['--enable-unsafe-swiftshader']})
const rows=[],errors=[]
const p=await b.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'})
p.setDefaultTimeout(12000)
p.on('pageerror',e=>errors.push(e.message))
const l=s=>p.locator(s).first()
const shot=async name=>{
 await p.waitForTimeout(340)
 const problems=await p.evaluate(()=>{
  const out=[],rects=[]
  const vw=innerWidth
  const list=document.querySelector('dialog.fd[open]')||document.querySelector('.pet-bubble')||document
  if(list.scrollWidth>vw+2)out.push('page overflow')
  for(const el of list.querySelectorAll('button,.edition-enter,.fd-exterior,.reader-rail,.reader-toolbar,.edition-cover,.panel-target,.ebook-home-links,.vx-result,.vx-foot')){
   const r=el.getBoundingClientRect()
   if(!r.width||!r.height||el.closest('[inert]')||!el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})||r.bottom<=0||r.top>=innerHeight)continue
   const caption=(el.getAttribute('aria-label')||el.innerText||el.className).slice(0,18)
   if(el.closest('.book-leaf[aria-hidden=true],.solar-all-pages,.library-index:not([open]) ul'))continue
   if(el.matches('.edition-enter,.fd-exterior,.edition-cover,.panel-target,.ebook-home-links,.vx-result,.vx-foot')){
    for(const [q,name] of rects)if(Math.min(q.right,r.right)-Math.max(q.left,r.left)>3&&Math.min(q.bottom,r.bottom)-Math.max(q.top,r.top)>3)out.push('overlap '+caption+' / '+name)
    rects.push([r,caption])
   }
   if(el.matches('.edition-enter,.fd-exterior,.edition-cover,.panel-target,.ebook-home-links,.vx-result,.vx-foot,.fd button,.paper-bar button')&&(r.left < -3 || r.right>vw+3))out.push('edge '+caption)
  }
  return out
 })
 const copy=await p.locator('body').innerText()
 if(/(未接入|网关超时|后端未|仅供演示|测试账号|调试模式|localhost:|\bundefined\b|P(?:3[5-9]|4[0-9]|5[0-4]) 阶段)/.test(copy))problems.push('internal copy')
 rows.push({name,problems})
 await p.screenshot({path:root+name+'.jpg',quality:85})
 if(problems.length)console.log(name,problems)
}
const to=async(route,selector)=>{await p.goto(base+route,{waitUntil:'domcontentloaded'});await l(selector).waitFor();await p.waitForTimeout(450)}
async function openDesk(){await l('.fd-key:visible,.fd-exterior:visible').click();await l('.fd-home').waitFor();assert.deepEqual((await p.locator('.fd-home nav strong').allTextContents()),['实验舱','代码室','星际探索','研究档案','我的课堂'])}
const back=()=>l('dialog.fd [aria-label="返回教材"]').click()
try{
 for(const [width,height] of [[1366,768],[390,844],[1280,720],[1440,900],[1920,1080],[2560,1440],[1180,820]]){
  const full=[1366,390].includes(width)
  await p.setViewportSize({width,height})
  await to('/','.edition-cover:enabled')
  await shot(width+'-library')
  await openDesk();await shot(width+'-desk');await back()
  if(width===1366){
    await l('.edition-option:has-text("系列书目")').click()
    assert.equal(await p.locator('.edition-index button:disabled').count(),6)
    await shot('series')
    await l('.edition-option:has-text("系列书目")').click()
    await openDesk()
    await l('.fd-home nav button:has-text("实验舱")').click()
    await l('.fd-home nav button:has-text("创作舱")').click()
    await l('dialog.creator[open]').waitFor();await shot('creator')
    await l('[aria-label="关闭创作舱"]').click()
  }
  if(full){
   await l('.edition-cover').click()
   await l('.enter-book').waitFor()
   await shot(width+'-cover')
   await l('.enter-book').click()
   await l('.solar-all-pages a').waitFor({state:'attached'})
   await shot(width+'-directory')
  }
  await to('/read/chapter_hashing/hash_collision#paper-voyage-6@0','.paper-ready:visible')
  await p.mouse.move(width/2,height/2)
  await p.waitForTimeout(250)
  await shot(width+'-lab')
  if(full){
    await l('.workbench-key:visible').click()
    await shot(width+'-tools')
    await l('.workbench-drop button:has-text("请小 E 演示")').click()
    await l('.tutor').waitFor();await shot(width+'-mentor');await back()
    await l('.toolbar-toggle').click()
    await shot(width+'-fixed')
    await l('.toolbar-toggle').click()
  }
  await to('/read/chapter_array_and_linkedlist/linked_list','.book-host:visible .book-leaf,.study-article:visible')
  await p.mouse.move(width/2,height/2)
  await shot(width+'-page')
  if(width===1366){
    const linked=l('.book-host .ink-leaf[data-chain]:visible')
    await linked.locator('[data-rewire=inserted]').click({timeout:3500})
    assert.equal(await linked.getAttribute('data-chain'),'inserted')
    await shot('chain')
    await linked.locator('[data-rewire=broken]').click()
    assert.equal(await linked.getAttribute('data-chain'),'broken')
    await linked.locator('[data-rewire=initial]').click()
  }
  if(full){
   await openDesk()
   await l('.fd-home nav button:has-text("实验舱")').click()
   await l('.fd-home nav button:has-text("页边实验")').click()
   await l('.station svg').waitFor()
   await shot(width+'-station')
   await back()
  }
  console.log(width,'ok')
 }
 assert.deepEqual(errors,[])
 assert.deepEqual(rows.filter(x=>x.problems.length),[])
}catch(e){await p.screenshot({path:root+'error.jpg'});console.log(p.url(),String(e).slice(0,650),errors.slice(0,5));process.exitCode=1}
finally{writeFileSync(root+'check.json',JSON.stringify({rows,errors},null,2));await b.close();server.close()}
