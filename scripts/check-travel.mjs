// Standalone, fake account only. Build in memory and under output/ without touching the live site.
import {build} from 'vite'
import vue from '@vitejs/plugin-vue'
import http from 'node:http'
import assert from 'node:assert/strict'
import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {existsSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {buildTravel} from './build-travel.mjs'
import {createStaticServer} from './serve-dist.mjs'

const root=resolve(import.meta.dirname,'..'),dir=resolve(root,'output/p44-travel')
await buildTravel(dir)
const {output}=await build({
  root,configFile:false,publicDir:false,plugins:[vue(),{
    name:'travel-demo',resolveId(id){if(id==='travel-demo')return '\0'+id},
    load(id){if(id==='\0travel-demo')return [
      "import {createApp,h} from 'vue'",
      "import Travel from '/web/.vitepress/theme/travel/Travel.vue'",
      "import {traces} from '/web/.vitepress/theme/fieldbook/hub.ts'",
      "import '/web/.vitepress/theme/fieldbook/desk.css'",
      "window.saved=traces;createApp({render(){return h(Travel)}}).mount('#demo')"
    ].join('\n')}
  }],logLevel:'error',build:{write:false,target:'es2022',rollupOptions:{input:'travel-demo'}}
})
const script=output.find(a=>a.type==='chunk'&&a.isEntry).fileName
const css=output.filter(f=>f.fileName.endsWith('.css')).map(f=>'<link rel="stylesheet" href="/'+f.fileName+'">').join('')
const launch=async server=>{
  await new Promise(done=>server.listen(0,'127.0.0.1',done))
  return 'http://127.0.0.1:'+server.address().port
}
const user={id:99142,role:'student',username:'mockTravelOnly'}
let authorized=true
const auth=http.createServer((req,res)=>{
  const login=req.url==='/api/v1/auth/login'
  const ok=authorized&&(login||req.headers.authorization==='Bearer fixture-secret')
  res.writeHead(ok?200:401,{'Content-Type':'application/json'})
  res.end(JSON.stringify({code:ok?0:401,data:{...user,access_token:'fixture-secret',refresh_token:'fixture-refresh'}}))
})
const api=await launch(auth)
const gate=createStaticServer(resolve(root,'web/public'),api)
const portable=createStaticServer(dir,api)
const fixture=http.createServer((req,res)=>{
  const file=output.find(f=>'/'+f.fileName===req.url)
  if(req.url==='/'){
    res.writeHead(200,{'content-type':'text/html;charset=utf-8'})
    res.end('<!doctype html><html lang="zh-CN"><meta name="viewport" content="width=device-width,initial-scale=1">'+css+
      '<title>PLEX</title><body style="background:#0e2340"><dialog open class="fd"><div class="fd-page"><main id="demo"></main></div></dialog>'+
      '<script>sessionStorage.setItem("plex-account",JSON.stringify('+JSON.stringify(user)+'))</script><script type="module" src="/'+script+'"></script>')
  }else if(file){
    res.writeHead(200,{'content-type':file.fileName.endsWith('.css')?'text/css':file.type==='chunk'?'text/javascript':'image/webp'})
    res.end(file.type==='chunk'?file.code:file.source)
  }else if(req.url==='/favicon.ico')res.writeHead(204).end()
  else (req.url.startsWith('/travel/')?portable:gate).emit('request',req,res)
})
const site=await launch(fixture)
const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe'
let browser,app,reader
const fail=[]
try{
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(existsSync(chrome)?chrome:undefined)})
  const context=await browser.newContext({viewport:{width:1300,height:830},acceptDownloads:true})
  const request=context.request
  for(const url of ['/__plex/travel','/book/manifest.json','/travel/runtime.json']){
    assert.equal((await request.get(site+url)).status(),401,url)
  }
  assert.equal((await request.post(site+'/__plex/login',{data:{username:user.username,password:'mock'}})).status(),200)
  assert.equal((await request.get(site+'/__plex/travel',{headers:{'X-Plex-Account':'1'}})).status(),409)
  const ticket=await request.get(site+'/__plex/travel',{headers:{'X-Plex-Account':String(user.id)}})
  assert.equal(ticket.status(),200)
  assert.match(ticket.headers()['cache-control'],/no-store/)
  app=await context.newPage()
  app.on('pageerror',e=>fail.push(e.message))
  app.on('response',r=>{if(r.status()>=400)console.log('response',r.status(),r.url())})
  await app.goto(site)
  await app.locator('.travel').waitFor()
  await app.screenshot({path:dir+'/selection.jpg'})
  const obtain=async name=>{
    const response=app.waitForEvent('download',{timeout:70000})
    await app.locator('.make').click()
    const d=await response
    const path=dir+'/'+name+'.html'
    await d.saveAs(path)
    const content=readFileSync(path,'utf8')
    assert.ok(!content.includes('fixture-secret')&&!content.includes('fixture-refresh')&&!content.includes('mockTravelOnly'))
    assert.ok(content.includes("connect-src 'none'"))
    console.log(name,content.length)
    return path
  }
  const first=await obtain('one')
  assert.ok(!readFileSync(first,'utf8').includes('"id":"chapter_sorting/bubble_sort"'))
  await app.getByText('全选',{exact:true}).click()
  const file=await obtain('whole')
  const noNet=await browser.newContext({viewport:{width:1380,height:930},offline:true,acceptDownloads:true})
  reader=await noNet.newPage()
  reader.on('request',req=>{if(/^https?:/.test(req.url()))fail.push(req.url())})
  reader.on('pageerror',e=>fail.push(e.message))
  reader.on('console',m=>{if(m.type()==='error')fail.push(m.text().slice(0,140))})
  await reader.goto(pathToFileURL(file).href)
  const chapter=reader.getByLabel('章节',{exact:true})
  const section=reader.getByLabel('小节',{exact:true})
  const lab=reader.getByRole('button',{name:'实验',exact:true})
  await chapter.waitFor()
  assert.equal(await chapter.locator('option').count(),17)
  for(let i=0;i<=16;i++){
    await chapter.selectOption(String(i))
    await lab.click()
    await reader.locator('.voyage-stage button:enabled').first().waitFor({timeout:4500})
    if(i===0){
      await reader.locator('.fr-doors button').first().click()
      await reader.getByText('记录这步',{exact:true}).click()
      await reader.locator('.travel-check button').nth(2).click()
    }
    if([0,4,11,13].includes(i)){
      await reader.waitForTimeout(750)
      await reader.screenshot({path:dir+'/chapter-'+i+'.jpg'})
    }
    assert.ok(await reader.locator('.voyage-stage').evaluate(el=>el.children.length>0))
    assert.equal(await reader.evaluate(()=>document.body.scrollWidth>innerWidth),false)
  }
  await chapter.selectOption('11')
  const bubble=await section.locator('option').filter({hasText:'冒泡排序'}).first().getAttribute('value')
  await section.selectOption(bubble)
  await reader.locator('figure[data-film] button').first().waitFor()
  const image=reader.locator('figure[data-film] img').first()
  await image.evaluate(img=>img.decode())
  const before=await image.evaluate(el=>el.src.length)
  await reader.getByRole('button',{name:'下一帧'}).first().click()
  await image.evaluate(img=>img.decode())
  assert.notEqual(await image.evaluate(el=>el.src.length),before)
  assert.ok(await reader.locator('math').count()>0)
  assert.ok(await reader.locator('pre').count()>0)
  await reader.screenshot({path:dir+'/article.jpg'})
  await reader.setViewportSize({width:390,height:844})
  await lab.click()
  await reader.waitForTimeout(750)
  await reader.screenshot({path:dir+'/phone.jpg'})
  await reader.locator('.travel-head button').nth(2).click()
  await reader.getByLabel('手记',{exact:true}).fill('离线观察 A')
  await reader.getByText('保存手记',{exact:true}).click()
  await reader.reload()
  await reader.locator('.travel-head button').nth(2).click()
  await reader.getByText('离线观察 A',{exact:true}).waitFor()
  const d=reader.waitForEvent('download')
  await reader.getByText('导出作答',{exact:true}).first().click()
  const notes=dir+'/answers.json'
  await (await d).saveAs(notes)
  const data=JSON.parse(readFileSync(notes,'utf8'))
  assert.equal(data.records.length,3)
  const picker=app.locator('input[type=file]')
  await picker.setInputFiles(notes)
  await app.getByText(/已新增 3 条/).waitFor()
  const saved=await app.evaluate(()=>window.saved.value)
  assert.equal(saved.length,3)
  assert.equal(saved.find(row=>row.kind==='离线自测').correct,true)
  await picker.setInputFiles(notes)
  await app.getByText(/重复 3 条/).waitFor()
  data.owner='0'.repeat(64)
  await picker.setInputFiles({name:'other.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})
  await app.getByText(/属于其他账号/).waitFor()
  assert.equal(await app.evaluate(()=>window.saved.value.length),3)
  authorized=false
  assert.equal((await request.get(site+'/__plex/travel',{headers:{'X-Plex-Account':String(user.id)}})).status(),401)
  assert.deepEqual(fail,[])
  console.log('Offline browser verified: 17 labs, HTML, MathML, animated frames, save/reopen/import and account denial.')
}catch(e){
  console.error('Errors',fail.slice(0,10),await app?.locator('.travel [role=status]').textContent({timeout:600}).catch(()=>''),await reader?.locator('body').innerText({timeout:600}).then(v=>v.slice(0,450)).catch(()=>''))
  throw e
}finally{
  await browser?.close()
  auth.close();fixture.close()
}
