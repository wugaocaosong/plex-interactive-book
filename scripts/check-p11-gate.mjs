import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
import {resolve,basename} from 'node:path'
import {mkdirSync} from 'node:fs'
const output=process.env.PLEX_GATE_SHOTS||'output/p54'
mkdirSync(output,{recursive:true})
const b=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE})
try{
const p=await b.newPage({reducedMotion:'reduce'})
await p.route('http://localhost/**',route=>route.fulfill({path:resolve(process.env.PLEX_GATE_DIST||'web/.vitepress/dist/gate',basename(route.request().url()))}))
for(const [width,height] of [[1280,720],[390,844],[360,640],[844,390],[1366,768],[320,568],[1920,1080]]){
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
assert.deepEqual([dx,dy],[0,0],width+'×'+height+' '+state);assert.ok(bottom<=height)
assert.equal(await p.locator('h2 .glyph').count(),4)
assert.deepEqual(await p.locator('.showcase img').evaluateAll(imgs=>imgs.map(i=>i.getAttribute('src'))),['poster','p11-stars','p11-archive','p11-mentor'].map(name=>'/gate/'+name+'.jpg'))
if(width===1280){
 await p.screenshot({path:output+'/first-'+state+'.jpg'})
 for(let i=0;i<4;i++){
  await p.locator('.showcase nav button').nth(i).click()
  await p.waitForFunction(n=>{
   const stage=document.querySelector('.showcase .stage').getBoundingClientRect()
   const figure=document.querySelectorAll('.showcase figure')[n].getBoundingClientRect()
   return document.querySelectorAll('.showcase nav button')[n].getAttribute('aria-current')==='true' && Math.abs(stage.x-figure.x)<2
  },i)
 }
}
await p.screenshot({path:output+'/entry-'+width+'-'+state+'.jpg'})
}
}
}finally{await b.close()}
