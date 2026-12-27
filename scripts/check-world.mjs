import {createServer} from 'vite'
import vue from '@vitejs/plugin-vue'
import {chromium} from '@playwright/test'
import {existsSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'

const dir='output/world'
mkdirSync(dir,{recursive:true})
const server=await createServer({
  configFile:false,appType:'custom',publicDir:'web/public',cacheDir:dir+'/vite',
  server:{host:'127.0.0.1',port:5287},
  plugins:[vue(),{
    name:'world-test',
    resolveId(id){if(id==='/world-test.js')return id},
    load(id){if(id==='/world-test.js')return `
      import {ref,createApp,h} from 'vue'
      import World from '/web/.vitepress/theme/world/OrbitWorld.vue'
      import {trackOrbit} from '/web/.vitepress/theme/world/progress'
      import {putLearning,getLearning} from '/web/.vitepress/theme/learning-store'
      window.save=putLearning
      window.read=getLearning
      createApp({setup(){
        trackOrbit()
        const show=ref(true)
        return ()=>show.value?h(World,{onClose:()=>show.value=false,onJump:i=>window.jumped=i}):null
      }}).mount('#app')
    `},
    configureServer(server){
      server.middlewares.use((req,res,next)=>{
        if(req.url==='/favicon.ico'){res.writeHead(204);res.end();return}
        if(req.url!=='/'){next();return}
        res.setHeader('Content-Type','text/html;charset=utf-8')
        res.end('<!doctype html><meta name="viewport" content="width=device-width"><div id="app"></div><script type="module" src="/world-test.js"></script>')
      })
    }
  }]
})
let browser
try{
 await server.listen()
 const local='C:/Program Files/Google/Chrome/Application/chrome.exe'
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(existsSync(local)?local:undefined),headless:true})
 const page=await browser.newPage({viewport:{width:1366,height:768}})
 page.setDefaultTimeout(12000)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
 page.on('response',r=>{if(r.status()>=400&&!r.url().includes('/api/'))errors.push(r.status()+' '+r.url())})
 const click=s=>page.locator('['+s+']').click()
 const choose=(name,i)=>click('data-'+name+'="'+i+'"')
 const picture=async name=>{
    await page.waitForTimeout(220)
    console.log(name,await page.locator('dialog').evaluate(d=>[d.clientWidth,d.scrollWidth,d.clientHeight,d.scrollHeight]))
    await page.screenshot({path:dir+'/'+name+'.jpg',quality:91})
 }
 await page.goto(server.resolvedUrls.local[0])
 await page.waitForSelector('dialog[open] .ow-node')
 assert.equal(await page.locator('.ow-node').count(),17)
 assert.equal(await page.locator('.ow-node.active').count(),0)
 await picture('new')
 await page.evaluate(async()=>{
   await window.save('voyage-results',[1,2,3,5,6,7,8,10,11,13,14,15].map(chapter=>({chapter,done:true})))
   window.dispatchEvent(new CustomEvent('plex-coach-step',{detail:{kind:'doors',action:'observe',text:'得到山羊'}}))
 })
 await page.waitForFunction(()=>document.querySelectorAll('.ow-node.active').length===13)
 await choose('ow-port',14)
 await picture('map')
 await click('data-world-rescue')
 await page.waitForSelector('[data-select="2"]')
 await picture('orders')
 await choose('slot',1)
 await choose('slot',2)
 await page.reload()
 await click('data-world-rescue')
 await click('data-ow-shortest')
 await choose('load',1)
 await picture('cargo')
 await click('data-ow-send')
 await choose('select',3)
 await choose('slot',1)
 await picture('storm')
 await choose('slot',2)
 await choose('slot',3)
 await choose('planet',4)
 await choose('planet',3)
 await choose('load',2)
 await choose('load',3)
 await click('data-ow-send')
 await choose('select',1)
 await choose('slot',1)
 await click('data-ow-shortest')
 await choose('load',0)
 await choose('load',0)
 await click('data-ow-send')
 await page.waitForSelector('.rc-summary')
 assert.match(await page.locator('.rc-summary').innerText(),/22 \/ 22/)
 assert.equal(await page.locator('.rc-summary tbody tr').count(),4)
 await picture('summary')
 await page.locator('.rc-input textarea').fill('按时限优先，留出中继线路。')
 await page.locator('.rc-input button').click()
 await page.waitForFunction(async()=> (await window.read('world:reports',[]))[0]?.notes.startsWith('按时限'))
 await page.reload()
 await page.waitForFunction(()=>document.querySelectorAll('.ow-node.active').length===14)
 await page.setViewportSize({width:390,height:844})
 await picture('phone-map')
 await click('data-world-rescue')
 await page.waitForSelector('.rc-summary')
 await picture('phone-results')
 await click('data-ow-undo')
 await page.waitForSelector('[data-ow-send]')
 await picture('phone-replay')
 // The two executed flights should remain unchanged when the student
 // ends early, reviews the recommendation and returns to the next flight.
 await page.locator('.rc-foot button').filter({hasText:'结算'}).click()
 await page.locator('.rc-confirm .ow-go').click()
 await page.waitForSelector('[data-ow-retry]')
 assert.match(await page.locator('[data-ow-turning]').innerText(),/提前收队.*少救 8 人/)
 await click('data-ow-retry')
 await page.waitForSelector('[data-ow-shortest]')
 assert.match(await page.locator('.rc-gauges').innerText(),/14\s*\/\s*22/)
 await page.waitForFunction(async()=> (await window.read('world:reports',[])).length===2)
 await click('data-ow-history')
 assert.match(await page.locator('.rc-summary').innerText(),/按时限/)
 await page.locator('.ow-brand').click()
 await choose('ow-port',11)
 await click('data-world-jump')
 assert.equal(await page.evaluate(()=>window.jumped),11)
 assert.deepEqual(errors,[])
 console.log('World UI passed')
}finally{await browser?.close();await server.close()}
