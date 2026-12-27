// Launch a local, account-free production build of the P38 dialog. It uses the real offline WASM bundle.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import http from 'node:http'
import {chromium} from '@playwright/test'
import {build} from 'vite'
import vue from '@vitejs/plugin-vue'

const dir='output/p38'
fs.mkdirSync(dir,{recursive:true})
const file='/web/.vitepress/theme/studio/PythonStudio.vue'
const result=await build({
  configFile:false,publicDir:false,logLevel:'warn',
  plugins:[vue(),{
    name:'studio-fixture',resolveId(s){if(s==='studio-demo')return '\0'+s},
    load(s){if(s==='\0studio-demo')return `
      import {createApp,h} from 'vue'
      import Studio from '${file}'
      const chapter=Number(location.search.slice(1))
      const app=createApp({render(){return h(Studio,{chapter,onRecord(e){window.lastResearch=e},onClose(){app.unmount()}})}})
      app.mount('#studio')
    `}
  }],
  build:{write:false,rollupOptions:{input:'studio-demo'},target:'es2022'}
})
const assets=result.output
const script=assets.find(a=>a.type==='chunk'&&a.isEntry).fileName
const css=assets.filter(f=>f.fileName.endsWith('.css')).map(f=>'<link rel="stylesheet" href="/'+f.fileName+'">').join('')
const mime={js:'text/javascript',mjs:'text/javascript',json:'application/json',css:'text/css',webp:'image/webp',wasm:'application/wasm',zip:'application/zip'}
const site=http.createServer((req,res)=>{
 const path=req.url.split('?')[0]
 if(path==='/favicon.ico'){res.writeHead(204);res.end();return}
 if(path==='/'){
  res.writeHead(200,{'content-type':'text/html;charset=utf-8'})
  res.end('<!DOCTYPE html><html lang="zh"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PLEX</title><style>body{background:#091a2d}</style>'+css+'<div id="studio"></div><script type="module" src="/'+script+'"></script></html>')
  return
 }
 const resource=assets.find(a=>'/'+a.fileName===path)
 const py=/^\/vendor\/pyodide\/[A-Za-z0-9_.-]+$/.test(path)
 if(!resource&&!(py&&fs.existsSync('web/public'+path))){res.writeHead(404);res.end();return}
 res.writeHead(200,{'content-type':mime[path.split('.').at(-1)]||'application/octet-stream','cache-control':'public, max-age=300'})
 if(resource)res.end(resource.code??resource.source)
 else fs.createReadStream('web/public'+path).pipe(res)
})
await new Promise(resolve=>site.listen(0,'127.0.0.1',resolve))
let browser,p
const base='http://127.0.0.1:'+site.address().port
const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe'
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(fs.existsSync(chrome)?chrome:undefined)})
 p=await browser.newPage({viewport:{width:1366,height:768}})
 p.setDefaultTimeout(11000)
 const errors=[],network=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(!r.url().startsWith(base+'/')&&!r.url().startsWith('data:'))network.push(r.url().split('/')[0])})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,160))})
 const q=css=>p.locator(css).first()
 const click=async css=>q(css).click()
 const btn=text=>p.getByRole('button',{name:text,exact:true})
 const shot=async name=>{await p.waitForTimeout(120);await p.screenshot({path:dir+'/'+name+'.jpg',quality:93})}
 const ready=()=>q('.st-codehead .st-run').filter({hasText:'运行'}).waitFor({timeout:42000})
 async function run(){
   await click('.st-codehead .st-run')
   await ready()
   if(!await btn('跳到结尾').isEnabled())throw Error(await q('footer p').innerText())
   await btn('跳到结尾').click()
   assert.equal(await q('.st-console').evaluate(node=>node.classList.contains('fault')),false)
   return await q('.st-console span').innerText()
 }
 async function open(id){
   await p.goto(base+'/?'+id)
   await q('.studio-editor .cm-content').waitFor()
   await p.evaluate(()=>document.fonts.ready.then(()=>true))
 }
 async function setSource(code){
   await q('.studio-editor .cm-content').click()
   await p.keyboard.press('Control+a')
   await p.keyboard.insertText(code)
 }
 await open(11);await shot('sorting')
 await click('[data-tap="0"]');await click('[data-tap="1"]')
 const text=await q('.cm-content').innerText()
 assert.ok(text.includes('arr[0], arr[1] = arr[1], arr[0]'),text)
 await p.locator('.cm-lineNumbers .cm-gutterElement').filter({hasText:/^2$/}).first().click()
 await click('.st-codehead .st-run');await ready()
 await q('footer p').filter({hasText:'断点暂停'}).waitFor()
 assert.match(await q('[data-visual]').innerText(),/4\s+9/)
 await shot('breakpoint')
 await btn('上一步').click();assert.match(await q('[data-visual]').innerText(),/9\s+4/)
 await btn('单步').click();assert.match(await q('[data-visual]').innerText(),/4\s+9/)
 await p.locator('select[aria-label=播放速度]').selectOption({label:'2×'})
 await btn('播放').click();await btn('暂停').click()
 await btn('跳到结尾').click()
 assert.equal(await q('.st-console span').innerText(),'[2, 4, 6, 7, 9]')
 await shot('sorted')
 await setSource(text.replace(' > ',' < '))
 assert.equal(await run(),'[9, 7, 6, 4, 2]')
 assert.match(await q('[data-visual]').innerText(),/9\s+7\s+6\s+4\s+2/)
 await btn('保存到研究档案').click()
 assert.equal(await p.evaluate(()=>window.lastResearch.output),'[9, 7, 6, 4, 2]')
 await setSource('import js');await click('.st-codehead .st-run');await ready();await q('.st-console.fault').waitFor()
 await btn('关闭算法研究室').click()
 await q('dialog').waitFor({state:'detached'})
 console.log('PASS sorting swap, break, rewind, step, pause, hand edit, save, import rejection')
 for(const [id,answer] of [[4,'[3, 6, 2, 7, 5, 1] [4]'],[7,'[10, 20, 30]'],[10,'1'],[13,'True [1, 3, 0, 2]']]){
   await open(id)
   assert.equal(await run(),answer)
   await shot('stage-'+id)
   await btn('回到起点').click()
   if(id===4){await click('[data-tap="2"]');assert.match(await run(),/\[5\]$/)}
   if(id===7){await btn('后序').click();assert.equal(await run(),'[30, 20, 10]')}
   if(id===10){await btn('首个 >').click();assert.equal(await run(),'4')}
   if(id===13){await click('[data-tap="0"]');assert.equal(await run(),'False [0]')}
   console.log('PASS '+id+' input→Python→scene')
 }
 await p.setViewportSize({width:390,height:844})
 await open(11)
 await shot('phone')
 assert.ok(await p.evaluate(()=>[...document.querySelectorAll('dialog,.st-book,footer')].every(x=>x.scrollWidth<=x.clientWidth+2)))
 assert.equal(await run(),'[2, 4, 6, 7, 9]')
 await shot('phone-done')
 assert.deepEqual(errors,[])
 assert.deepEqual(network,[])
 console.log('PASS phone, no external requests, no exceptions')
}catch(e){
 if(p){await p.screenshot({path:dir+'/failure.jpg'});console.log(await p.locator('footer p').allTextContents())}
 throw e
}finally{
 await browser?.close();site.closeAllConnections();site.close()
}
