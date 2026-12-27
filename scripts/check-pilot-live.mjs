// Isolated classroom fixture only. Never parse or print the demo backup.
import {chromium} from '@playwright/test'
import {readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const file='output/p54/pilot-local.json',student='output/p54/seats-local.json'
const exe='C:/Program Files/Google/Chrome/Application/chrome.exe'
const b=await chromium.launch({executablePath:existsSync(exe)?exe:undefined,args:['--enable-unsafe-swiftshader']})
const base='http://127.0.0.1:5200'
async function login(who){
 const p=await b.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'})
 p.setDefaultTimeout(16000)
 await p.goto(base+'/sign-in')
 await p.locator('input[autocomplete=username]').fill(who.username)
 await p.locator('input[type=password]').fill(who.password)
 await p.locator('form .primary').click()
 await p.waitForURL(u=>u.pathname==='/')
 await p.locator('.edition-cover:enabled').waitFor()
 return p
}
let p
try{
 const visitor=await login(JSON.parse(readFileSync(student,'utf8')).b)
 assert.equal(await visitor.locator('.pilot-tab').count(),0)
 assert.equal((await visitor.request.get(base+'/__plex/demo-records')).status(),404)
 await visitor.close()
 p=await login(JSON.parse(readFileSync(file,'utf8')))
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.locator('.pilot-tab').click()
 await p.locator('.sp-switch').click()
 assert.equal(await p.locator('[data-tour-stop]').count(),8)
 await p.screenshot({path:'output/p54/console-live.jpg',quality:89})
 if(process.argv.includes('--preflight')){
  await p.locator('[data-tour-check]').click()
  await p.waitForFunction(()=>document.querySelector('.sp-status')&&!document.querySelector('.sp-status').innerText.includes('检查中'),null,{timeout:60000})
  console.log((await p.locator('.sp-status').innerText()).replaceAll('\n',' '))
 }
 await p.locator('[data-tour-start]').click()
 await p.locator('.sp-controls').waitFor()
 for(const match of ['.paper-live .ring-paper','.station','.paper-live .dc-berth','.plex-studio[open]','[data-select]','.course-screen','.ow-node']){
   await p.locator('.sp-controls [aria-label="下一站"]').click()
   await p.locator(match).first().waitFor()
 }
 await p.locator('.sp-controls [aria-label="播放片尾"]').click()
 await p.locator('.pilot-tab').waitFor()
 assert.deepEqual(errors,[])
 console.log('real local gate, ordinary student rejected, demo student and 8 stops ok')
}catch(e){
 console.log(String(e).slice(0,540));await p?.screenshot({path:'output/p54/console-check.jpg'});process.exitCode=1
}finally{await b.close()}
