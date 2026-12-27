import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
import {resolve,basename} from 'node:path'
import {mkdirSync} from 'node:fs'
mkdirSync('output/p54',{recursive:true})
const b=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE})
try{
const p=await b.newPage({reducedMotion:'reduce'})
await p.route('http://localhost/**',route=>route.fulfill({path:resolve(process.env.PLEX_GATE_DIST||'web/.vitepress/dist/gate',basename(route.request().url()))}))
for(const [width,height] of [[1280,720],[390,844],[360,640],[844,390]]){
await p.setViewportSize({width,height})
await p.goto('http://localhost/gate/index.html')
await p.waitForSelector('.entry')
await p.waitForTimeout(250)
assert.equal(await p.locator('figure img').evaluateAll(els=>els.filter(e=>e.naturalWidth>0).length),4)
assert(await p.locator('.gate-sr-only').evaluate(e=>e.clientWidth<=1&&e.clientHeight<=1))
assert.equal(await p.locator('.admin-entry').getAttribute('href'),'/manage')
for(const state of ['login','register']){
if(state==='register')await p.locator('.link').click()
const [dy,dx,bottom]=await p.evaluate(()=>[document.documentElement.scrollHeight-innerHeight,document.documentElement.scrollWidth-innerWidth,document.querySelector('.primary').getBoundingClientRect().bottom])
assert.deepEqual([dx,dy],[0,0]);assert.ok(bottom<=height)
if(width===1280){
 for(let i=0;i<4;i++){
  await p.locator('.showcase nav button').nth(i).click()
  await p.waitForFunction(n=>document.querySelectorAll('.showcase nav button')[n].getAttribute('aria-current')==='true',i)
 }
}
await p.screenshot({path:'output/p54/entry-'+width+'-'+state+'.jpg'})
}
}
}finally{await b.close()}
