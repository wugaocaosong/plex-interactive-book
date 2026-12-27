import {chromium} from '@playwright/test'
import {createStaticServer} from '../scripts/serve-dist.mjs'
import fs from 'node:fs'

import assert from 'node:assert/strict'
import {routes, classics} from '../web/.vitepress/theme/voyage/routes.ts'
const dst='output/p54/lab'
fs.mkdirSync(dst,{recursive:true})
const installed='C:/Program Files/Google/Chrome/Application/chrome.exe'
const b=await chromium.launch({executablePath:process.env.CHROME_PATH || (fs.existsSync(installed)?installed:undefined)})
const serv=createStaticServer('web/.vitepress/dist','off',{gated:false})
await new Promise(r=>serv.listen(0,'127.0.0.1',r))
const base='http://127.0.0.1:'+serv.address().port

const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
p.setDefaultTimeout(8000)
const log=[],errors=[],entries=[],bottles=[],mobile=[]
p.on('pageerror',e=>{console.log('ERR',String(e).slice(0,200));errors.push(String(e))})
p.on('console',e=>{if(e.type()==='error'&&!e.text().includes('Failed to load resource'))console.log(e.text().slice(0,150))})
const l=s=>p.locator(s).first()
const btn=(name)=>p.getByRole('button',{name,exact:true}).first()
const click=async(...keys)=>{for(const k of keys)await l('[data-voyage-act="'+k+'"]').click()}
const shot=async k=>{await p.waitForTimeout(200);await p.screenshot({path:dst+'/'+k+'.jpg',quality:90})}
// Entry assertions are independent of missionKind, so a mismatched classic route fails here.
const originals = {
  0: ['doors', '.doors-scene', '三门问题'],
  4: ['ring', '.ring-paper', '约瑟夫环'],
  9: ['dispatch', '.dispatch-paper', '星际配送'],
  12: ['merge', '.merge-paper', '星舰分治']
}
assert.deepEqual(classics, Object.keys(originals).map(Number))
assert.equal(routes.length,17)
const kind=id=>originals[id]?.[0] || 'voyage-'+id
const url=id=>base+'/read/'+routes[id][0]+'#paper-'+kind(id)+'@0'
const live='.paper-ready:not(.paper-moving):visible > .paper-live:not([inert])'
const tool=name=>l(live+' .paper-'+name)
const key=l(live+' .workbench-key')
const menu=async()=>{
  await key.waitFor()
  if(await key.getAttribute('aria-expanded')!=='true')await key.click()
  await l(live+' .workbench-drop').waitFor()
}
const closeMenu=async()=>{await p.keyboard.press('Escape');await l(live+' .workbench-drop').waitFor({state:'hidden'})}
const useTool=async name=>{await menu();await tool(name).click()}
const fixRails=async()=>{
  const toggle=l('.toolbar-toggle')
  if(await toggle.getAttribute('aria-pressed')!=='true')await toggle.click()
}
const step=id=>l(live+' > .voyage [data-voyage-chapter="'+id+'"] > *').waitFor({timeout:15000})
async function verifyPage(id) {
  await p.waitForURL(url(id),{timeout:15000,waitUntil:'domcontentloaded'})
  const page=l('.paper-'+kind(id)+live)
  await page.waitFor({timeout:15000})
  await menu()
  if(originals[id]){
    await page.locator(':scope > '+originals[id][1]).waitFor()
    assert.equal(await page.locator(':scope > .voyage').count(),0)
    assert.equal(await tool('advanced').getAttribute('aria-pressed'),'false')
  }else{
    await step(id)
    assert.equal(await tool('advanced').count(),0)
  }
  await closeMenu()
  assert.equal(p.url(),url(id))
}
async function get(id,advanced=true){
  await useTool('map-open')
  await l('.vx-map:visible [data-jump="'+id+'"]').click()
  await verifyPage(id)
  if(advanced && originals[id]){
    await useTool('advanced')
    await step(id)
    await menu()
    assert.equal(await tool('advanced').getAttribute('aria-pressed'),'true')
    await closeMenu()
    assert.equal(p.url(),url(id))
  }
}
async function capture(id,entry) {
  await p.mouse.move(1,1)
  await p.evaluate(()=>document.fonts.ready.then(()=>true))
  await p.waitForTimeout(350)
  const filename='ch-'+id+'.png'
  await p.screenshot({path:dst+'/'+filename})
  entries.push({id,entry,filename,location:p.url().slice(base.length)})
  console.log('OPEN',id,entry,p.url().slice(base.length))
}
async function openBottles(){
  await p.locator('.reader-rail-right button').filter({hasText:'实验舱'}).click()
  await l('.ar-bottle').waitFor()
  assert.equal(await p.locator('.ar-bottle').count(),4)
}
async function read(id){
  await tool('read').click()
  await p.waitForURL(u=>u.href!==url(id),{waitUntil:'domcontentloaded'})
  await l('.paper-'+kind(id)+live).waitFor({state:'hidden'})
}
async function checkBottles(){
  for(const [index,id] of classics.entries()){
    await openBottles()
    if(index===0)await shot('bottles')
    const button=p.locator('.ar-bottle').nth(index)
    const title=originals[id][2]
    assert.equal(await button.getAttribute('aria-label'),'立体实验 · '+title)
    await button.click()
    await verifyPage(id)
    await capture(id,'bottle')
    const fromBottle=p.url()
    await read(id)
    await l('.vx-open').click()
    await verifyPage(id)
    assert.equal(p.url(),fromBottle)
    bottles.push({id,title,path:p.url().slice(base.length),sameAsReader:true})
    console.log('BOTTLE',id,title,'= reader')
  }
}
const actions=[
 async()=>{await click('door-0','door-swap');await btn('换门').click();await click('door-batch')},
 ['land-safe','land-guard','land-check'],['scan-marks','scan-run'],['tele-text','tele-signed','byte-3','tele-send'],
 async()=>{await l('.fr-seat[aria-label="4 号"]').click();await click('ring-run')},
 ['in','in','tail','tail','in','tail'],['clear','next','next','mark','next','next','next'],['left','search'],
 ['keep','keep','drop2','skip','keep','drop1','skip','keep','drop1','skip'],['route-5','route-6','route-8','bridge-0','bridge-5'],
 ['auto','auto','auto','check'],['pick2','finish','score'],
 async()=>{for(let i=0;i<7;i++)await click('split');for(let i=0;i<7;i++){await l('.fr-console .fr-row:last-child button').click();await click('merge')}},
 ['queen-0','queen-6','undo','undo','queen-1','queen-7','queen-8','queen-14'],['load-1','load-2'],['load-0','load-1'],
 async()=>{await p.getByLabel('解码温度').press('ArrowLeft');await p.getByLabel('解码温度').press('ArrowLeft');const check='rescue-check';await click(check)

 const vals=await p.locator('.signals button').evaluateAll(a=>a.map(x=>Number(x.dataset.voyageAct.slice(7))).sort((a,b)=>b-a).slice(0,3).map(x=>'signal-'+x))
 await click(...vals,check,...vals,check,'star-1','star-4',check,'supply-1','supply-2',check,'supply-0','supply-1',check,'star-2','star-3','star-4',check,...[0,1,1,0,1,0].map(k=>'dock-'+k))}
]
try{
 await p.goto(base+'/read/'+routes[6][0],{waitUntil:'domcontentloaded'})
 await l('.vx-open').waitFor({timeout:18000});await p.waitForTimeout(700);await shot('reader')
 await fixRails()
 await checkBottles()
 await openBottles()
 await btn('全部实验').click();await shot('catalog')
 await l('.lab-canopy button[aria-label^="第6章"]').click();await shot('brief')
 await l('[data-voyage="6"]').click();await verifyPage(6)
 await capture(6,'catalog')
 for(const id of routes.keys()){
   if(id===6 || originals[id])continue
   await get(id,false)
   await capture(id,'map')
 }
 assert.equal(new Set(entries.map(x=>x.id)).size,17)
 for(const i of [6,13,14,15,5,7,8,10,11,0,1,2,3,4,9,12,16]){
  try{
   await get(i)
   const fn=actions[i]
   await p.waitForTimeout(110)
   const dims=await l('.voyage-stage').evaluate(x=>[x.clientWidth,x.scrollWidth,x.clientHeight,x.scrollHeight])
   if([6,7,9,11,12,13,16].includes(i))await shot('open'+i)
   if(typeof fn==='function')await fn()
   else await click(...fn)
   if(i===0){
    await menu();await btn('入门练习').click()
    await l('.road button:last-of-type').click()
    await btn('前进 2 格').click();await btn('前进 2 格').click()
    await btn('撤回一步').click();await btn('改为 1 格').click();await btn('前进 1 格').click()
    await btn('保存现场').click();await btn('恢复记录').click()
    await p.getByText(/已从记录返回/).first().waitFor()
    await shot('start');await btn('关闭侧栏').click()
   }
   if(i===1){
    await btn('代码追踪').click();await btn('用 Python 复验').click()
    await p.locator('.vx-python [aria-live]').filter({hasText:'2 → 0'}).waitFor({timeout:35000})
    assert.match(await l('.vx-python [aria-live]').innerText(),/8 → 5[\s\S]*5 → 2[\s\S]*2 → 0/)
    await shot('python');await btn('关闭侧栏').click()
   }
   await shot('complete-'+i)
   const line=await l('.vx-result').innerText()
   const done=await p.locator('.vx-result.success').count()>0
   console.log('CH',i,done,dims.join('/'),line.slice(0,86))
   if([6,13].includes(i)){await menu();await btn('全息模拟').click();await p.waitForTimeout(900);await shot('3d'+i);await btn('关闭侧栏').click()}
   log.push({i,done,line,dims})
  }catch(e){console.log('FAIL',i,String(e).slice(0,180));await shot('fail'+i);log.push({i,done:false,error:e.message})}
 }
 await get(6)
 await btn('回退一步').click();await btn('前进一步').click();await btn('代码追踪').click()
 await shot('code');await btn('关闭侧栏').click()
 await btn('小 E 伴学').click();await l('.vx-panel > button').click();await shot('coach');await btn('关闭侧栏').click()
 await useTool('report');await p.getByPlaceholder('写下想保留的发现').fill('标记保留探测链');await btn('保存现场与批注').click()
 await btn('关闭侧栏').click();await l('.vx-foot button[aria-label="随手黑板"]').click();await p.waitForTimeout(700);await shot('board');await btn('关闭侧栏').click()
 await p.reload({waitUntil:'domcontentloaded'});await verifyPage(6)
 await step(6);await shot('restore');await l('.vx-result.success').waitFor()
 await read(6)
 for(const name of ['我的书签','我的笔记']){
  await p.locator('.reader-rail-left button').filter({hasText:name}).click()
  await l('.vx-shelf summary').click()
  assert.match(await l('.vx-shelf').innerText(),/标记保留探测链/)
  await shot(name==='我的笔记'?'notes':'marks')
  if(name==='我的书签')await l('.dialog-header .dialog-close').click()
  else await l('.vx-shelf article button').click()
 }
 await step(6);await l('.vx-result.success').waitFor()
 await useTool('review');await btn('切换至上一轮').click()
 await btn('关闭侧栏').click()
 await btn('回退一步').click()
 await click('mark')
 await useTool('review')
 assert.equal(await p.locator('.vx-record').count(),8)
 await l('.vx-record:nth-last-child(2) button').click()
 await btn('关闭侧栏').click();await l('.vx-result.success').waitFor()
 await menu();await btn('挑战').click();await menu()
 await p.locator('.vx-modes [aria-pressed=true]').filter({hasText:'挑战'}).waitFor()
 await l('.vx-line [data-new]').click()
 await menu()
 await l('.vx-modes [aria-pressed=true]').filter({hasText:'挑战'}).waitFor()
 await closeMenu()
 // Resize repaginates asynchronously and replaces the active PaperStage.
 await p.setViewportSize({width:390,height:844})
 await p.waitForFunction(()=>document.querySelector('.paper-spread')?.clientWidth <= 390)
 await p.waitForTimeout(600)
 await verifyPage(6)
 await get(13)
 for(const i of routes.keys()){
  await get(i)
  await p.waitForTimeout(80)
  const dims=await l('.voyage-stage').evaluate(x=>[x.clientWidth,x.scrollWidth,x.clientHeight,x.scrollHeight,x.closest('.voyage').scrollWidth])
  mobile.push({i,dims})
  if(dims[1]>dims[0]+2||dims[4]>390)errors.push('OVERFLOW '+i+' '+dims.join('/'))
  await shot('phone'+i)
 }
 assert.equal(log.filter(x=>x.done).length,17)
 assert.deepEqual(errors,[])
 console.log('DONE',log.filter(x=>x.done).length,errors)
} catch(e){process.exitCode=1;errors.push(e.message);console.log('FAILED-ROOT',String(e).slice(0,360));await shot('root')}
finally{
 fs.writeFileSync(dst+'/report.json',JSON.stringify({entries,bottles,log,mobile,errors},null,2))
 await b.close();serv.closeAllConnections();serv.close()
}
