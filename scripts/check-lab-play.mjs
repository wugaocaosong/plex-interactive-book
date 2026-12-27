import { chromium } from '@playwright/test'
import { createStaticServer } from './serve-dist.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { routes } from '../web/.vitepress/theme/voyage/routes.ts'
import { ringAt, restoreRing, ringRules } from '../web/.vitepress/theme/paper/ring-state.ts'
import { insert, removeNode, layout, liftStart, liftMove } from '../web/.vitepress/theme/voyage/workshop.ts'

assert.deepEqual(restoreRing({step:4,pick:6}),{step:4,pick:6})
assert.deepEqual(ringRules({seats:[3,3,3],every:-1}),ringRules(null))
for(let n=3;n<=9;n++)for(let k=2;k<=9;k++){
  const seats=Array.from({length:n},(_,i)=>n-i)
  const queue=seats.slice(),gone=[]
  for(let i=0;i<k*(n-1);i++){
    const state=ringAt(i,seats,k)
    assert.equal(state.next,queue[0])
    assert.equal(state.target,queue[(k-1-i%k)%queue.length])
    const first=queue.shift()
    if((i+1)%k===0)gone.push(first)
    else queue.push(first)
  }
  const done=ringAt(k*(n-1),seats,k)
  assert.deepEqual(done.gone,gone)
  assert.equal(done.next,queue[0])
}
const root=[40,20,60,50,55,80].reduce(insert,undefined)
assert.deepEqual(layout(removeNode(root,40)).nodes.map(n=>n.v),[20,50,55,60,80])
const turn=liftMove(liftStart(0),'promote:10:20',0)
assert.equal(turn.state.root.key,20)
console.log('PASS 56 sets of ring parameters, legacy checkpoint, rotation and deletion')
const dest='output/p54/lab'
fs.mkdirSync(dest,{recursive:true})
const installed='C:/Program Files/Google/Chrome/Application/chrome.exe'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || (fs.existsSync(installed)?installed:undefined)})
const server=createStaticServer('web/.vitepress/dist','off',{gated:false})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
const base='http://127.0.0.1:'+server.address().port
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(6500)
const lab=s=>page.locator('.paper-ready:not(.paper-moving):visible > .paper-live:not([inert]) '+s).first()
const act=n=>'[data-voyage-act="'+n+'"]'
const click=sel=>lab(sel).click()
const openBuild=async()=>{
  if(await lab('.guide-close').isVisible())await click('.guide-close')
  await click('.w-tab')
}
const shot=name=>page.screenshot({path:dest+'/drag-'+name+'.jpg',quality:90})
async function drag(src,dst,hover){
  const a=await lab(src).boundingBox(),b=await lab(dst).boundingBox()
  assert.ok(a&&b,src+' → '+dst)
  await page.mouse.move(a.x+a.width/2,a.y+a.height/2)
  await page.mouse.down()
  try{
    await page.mouse.move(b.x+b.width/2+(src===dst?24:0),b.y+b.height/2,{steps:10})
    await lab(src===dst?'.portal.pulling':'.voyage-receiving').waitFor({timeout:2500})
    if(hover)await shot(hover)
  }finally{await page.mouse.up()}
  await page.waitForTimeout(230)
}
try{
 for(const id of [4,7,14,15,5,8,10,13,6,0]){
  try{
    const slug=id===0?'doors':id===4?'ring':'voyage-'+id
    await page.goto(base+'/read/'+routes[id][0]+'#paper-'+slug+'@0',{waitUntil:'domcontentloaded'})
    await lab('[data-workbench]').waitFor({timeout:15000})
    if(id===4){
      await lab('[aria-label="人数"]').selectOption('9')
      await lab('[aria-label="报数步长"]').selectOption('5')
      await drag('[data-astronaut="1"]','[data-astronaut="3"]')
      assert.match(await lab('.ring-rules').innerText(),/从 3 号/)
      await shot('ring')
      for(let i=0;i<5;i++)await click('[data-ring="next"]')
      await lab('.ring-paper[data-step="5"]').waitFor()
      assert.equal(await lab('[data-astronaut="5"]').count(),0)
      await page.reload({waitUntil:'domcontentloaded'})
      await lab('.ring-paper[data-step="5"]').waitFor()
      await click('.workbench-key');await click('.clock-open')
      assert.match(await lab('.ring-copy p').innerText(),/每数到 5/)
    }else if(id===7){
      await drag(act('node20'),act('node10'))
      assert.match(await lab('.w-record').innerText(),/3 层 → 2 层/)
      await openBuild();await click(act('insert'))
      await shot('new-node')
      await lab(act('node25')).waitFor()
      await openBuild();await click(act('remove'))
      await lab(act('node25')).waitFor({state:'hidden'})
      await openBuild();await click(act('manual'))
      await drag(act('add20'),'.w-tree')
      await lab(act('node20')).waitFor()
    }else if(id===14||id===15){
      await drag(act('load-0'),'.cq-gauge','preview-'+id)
      await lab(act('load-0')+'[aria-pressed=true]').waitFor()
      await drag('[data-unload="0"]',act('load-0'))
      await lab(act('load-0')+'[aria-pressed=false]').waitFor()
    }else if(id===5){
      await drag('.w-crate','.w-dock:nth-of-type(2)')
      assert.equal(await lab('.w-dock:nth-of-type(2) .w-crate').innerText(),'A')
    }else if(id===8){
      await drag('.w-spectrum .now',act('drop0'))
      await lab('.w-spectrum .done').waitFor()
    }else if(id===10){
      await drag(act('frame0'),act('frame1'))
      assert.match(await lab(act('frame0')).getAttribute('aria-label'),/值 5/)
    }else if(id===13){
      await drag('.cq-pickup',act('queen-1'))
      await lab('.cq-placed use').waitFor()
    }else if(id===6){
      await click('.dc-label button')
      await click(act('dock'))
      await drag('.dc-incoming',act('slot-1'))
      await lab(act('slot-1')+' img').waitFor()
    }else{
      await drag('[data-door="1"]','[data-door="1"]')
      await lab('[data-doors=host]').waitFor()
      await click('[data-doors=host]')
      await click('[data-doors=switch]')
      await lab('.doors-scene[data-step="3"]').waitFor()
    }
    console.log('PASS',id)
  }catch(e){errors.push(id+' '+e.message.slice(0,820));console.log('ERROR',errors.at(-1));await shot('fail-'+id)}
 }
 assert.deepEqual(errors,[])
}finally{
 await browser.close()
 server.closeAllConnections()
 server.close()
}
