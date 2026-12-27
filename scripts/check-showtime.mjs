import {createServer} from 'vite'
import {once} from 'node:events'
import {createStaticServer} from './serve-dist.mjs'
import vue from '@vitejs/plugin-vue'
import {chromium} from '@playwright/test'
import {existsSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'

const built=process.argv.includes('--dist')
const dir=built?'output/showtime-dist':'output/showtime'
mkdirSync(dir,{recursive:true})
const server=built?createStaticServer(process.env.PLEX_DIST||'web/.vitepress/dist','off',{gated:false}):await createServer({
  configFile:false,appType:'custom',optimizeDeps:{exclude:['vitepress'],include:['codemirror','@codemirror/state','@codemirror/view','@codemirror/lang-python','@codemirror/language','@lezer/highlight','vue','lucide-vue-next','three','three/examples/jsm/loaders/GLTFLoader.js']},publicDir:'web/public',cacheDir:dir+'/vite',
  server:{hmr:false,watch:null,host:'127.0.0.1',port:5296},
  plugins:[vue(),{
    name:'tour-test',enforce:'pre',
    resolveId(id){if(id==='/tour-test.js')return id;if(id==='vitepress')return '/router-test.js'},
    load(id){
     if(id==='/router-test.js')return `
      export const useRoute=()=>({path:'/'})
      export const useRouter=()=>({go:async path=>window.routed=path})
     `
     if(id==='/tour-test.js')return `
      import {createApp,h,ref} from 'vue'
      import Pilot from '/web/.vitepress/theme/PilotConsole.vue'
      import Desk from '/web/.vitepress/theme/fieldbook/FieldDesk.vue'
      import Room from '/web/.vitepress/theme/classroom/StudentRoom.vue'
      createApp({setup(){
        const room=ref(false)
        return ()=>[h(Pilot,{present:async id=>window.routed=id,onRoom:v=>room.value=v}),h(Desk,{path:'/'}),h(Room,{open:room.value,onClose:()=>room.value=false})]
      }}).mount('#app')
     `},
    configureServer(server){
      server.middlewares.use((req,res,next)=>{
        if(req.url==='/favicon.ico'){res.writeHead(204);res.end();return}
        if(req.url!=='/'){next();return}
        res.setHeader('Content-Type','text/html;charset=utf-8')
        res.end('<!doctype html><meta name="viewport" content="width=device-width"><div id="app"></div><script type="module" src="/tour-test.js"></script>')
      })
    }
  }]
})
let browser
try{
 if(built){server.listen(0,'127.0.0.1');await once(server,'listening')}else await server.listen()
 const base=built?'http://127.0.0.1:'+server.address().port:server.resolvedUrls.local[0]
 const local='C:/Program Files/Google/Chrome/Application/chrome.exe'
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(existsSync(local)?local:undefined),headless:true})
 const page=await browser.newPage({viewport:{width:1366,height:768}})
 page.setDefaultTimeout(21000)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.error(m.text().slice(0,160))})
 page.on('response',r=>{if(r.status()>=400&&!r.url().includes('/api/'))errors.push(r.status()+' '+r.url())})

 if(built){
   await page.goto(base)
   await page.waitForSelector('.galaxy-library')
   assert.equal(await page.locator('.pilot-tab').count(),0)
 }
 await page.addInitScript(()=>window.__PLEX_BOOK_SESSION__=true)
 await page.addInitScript(()=>sessionStorage.setItem('plex-account', JSON.stringify({id:211111111,username:'GeniusPilot',role:'student'})))
 // The isolated browser has no real account or API. Only the local Vite fixture can reply.
 await page.route('**/__plex/demo-records',r=>r.fulfill({status:200,json:{format:'plex-learning',version:3,book:'plex-interactive-book',exportedAt:new Date().toISOString(),records:[]}}))
 await page.route('**/api/**',r=>r.fulfill({status:503,body:'offline'}))
 const click=async s=>page.locator(s).click({timeout:18000})
 const next=()=>click('.sp-controls [aria-label="下一站"]')
 const wait=s=>page.waitForSelector(s,{timeout:20000})
 const shot=async name=>{await page.waitForTimeout(200);await page.screenshot({path:dir+'/'+name+'.jpg',quality:91})}
 try{
  await page.goto(base)
  await click('.pilot-tab')
  await click('.sp-switch')
  assert.equal(await page.locator('[data-tour-stop]').count(),8)
  await shot('console')
  if(!process.argv.includes('--quick')){
  await click('[data-tour-check]')
  await page.waitForFunction(()=>document.querySelector('.sp-status')&&!document.querySelector('.sp-status').innerText.includes('检查中'),null,{timeout:57000})
  const status=await page.locator('.sp-status').innerText()
  console.log(status)
  for(const title of ['演示资源','图形','语音','小 E 模型','Python','手势模型']){
   assert.ok(status.includes(title+'\n就绪')||status.includes(title+'就绪'),title+'未就绪')
  }
  assert.match(status,/小 E 答疑\s*未连接/)
  }
  await click('[data-tour-start]')
  await wait('.sp-space')
  if(process.argv.includes('--quick'))await page.keyboard.press('Space')
  else {await page.waitForTimeout(4900);await shot('intro')}
  await wait('.sp-controls')
  await page.getByRole('button',{name:'原版封面'}).click()
  if(built)await wait('.cover-book')
  else await page.waitForFunction(()=>window.routed==='/read/cover')
  await next()
  if(built){await wait('.paper-live .ring-paper');assert.equal(await page.locator('.sp-controls').evaluate(n=>!n.closest('.paper-spread:not(:modal)')),true)
    await shot('ring')
  }
  else await page.waitForFunction(()=>window.routed===4)
  await next()
  await wait('.station')
  await shot('station')
  await next()
  if(built){await wait('.paper-live .dc-berth');await shot('hash')}
  else await page.waitForFunction(()=>window.routed===6)
  await page.getByRole('button',{name:'请教小 E'}).click()
  await wait('dialog[open].fd')
  await next()
  await wait('.plex-studio[open]')
  await shot('python')
  await next()
  await wait('[data-select]')
  await shot('rescue')
  await next()
  await wait('.course-screen')
  await shot('class')
  await next()
  await wait('.ow-node')
  await page.getByRole('button',{name:'研究档案',exact:true}).click()
  await wait('dialog[open].fd')
  await click('.sp-controls [aria-label="播放片尾"]')
  await wait('.farewell')
  await page.keyboard.press('Space')
  await wait('.pilot-tab')
  assert.equal(await page.locator('.sp-controls,.plex-showtime').count(),0)
  await click('.pilot-tab')
  await click('[data-tour-stop="2"]')
  await wait('.station')
  await page.keyboard.press('Alt+Shift+8')
  await wait('.ow-node')
  await click('.sp-controls [aria-label="退出演示"]')
  await wait('.pilot-tab')
  await page.emulateMedia({reducedMotion:'reduce'})
  await click('.pilot-tab')
  await page.getByRole('button',{name:'全屏演示',exact:true}).click()
  await wait('.sp-controls')
  assert.equal(await page.locator('.sp-space').count(),0)
  if(await page.evaluate(()=>document.fullscreenEnabled)){
    await page.waitForFunction(()=>document.fullscreenElement===document.documentElement)
  }
  await page.keyboard.press('Alt+Shift+f')
  await wait('.pilot-tab')
  await page.waitForFunction(()=>!document.fullscreenElement)
  await page.route('**/__plex/demo-records',r=>r.fulfill({status:403,json:{}}))
  await click('.pilot-tab')
  await click('[data-tour-stop="0"]')
  await page.waitForSelector('.pilot-tab',{state:'detached'})
  assert.deepEqual(errors.filter(v=>!v.includes('__plex/demo-records')),[])
  console.log('Tour UI passed')
 }catch(err){await shot('failed');console.error((await page.locator('body').innerText()).slice(0,600));throw err}
}finally{await browser?.close();await server.close()}
