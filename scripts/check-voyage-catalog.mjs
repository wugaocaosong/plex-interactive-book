import {chromium} from '@playwright/test'
import {createStaticServer} from './serve-dist.mjs'
import fs from 'node:fs'

import assert from 'node:assert/strict'
const dst='output/p54/lab'
fs.mkdirSync(dst,{recursive:true})
const installed='C:/Program Files/Google/Chrome/Application/chrome.exe'
const b=await chromium.launch({executablePath:process.env.CHROME_PATH || (fs.existsSync(installed)?installed:undefined)})
const serv=createStaticServer('web/.vitepress/dist','off',{gated:false})
await new Promise(r=>serv.listen(0,'127.0.0.1',r))
const base='http://127.0.0.1:'+serv.address().port

const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
p.setDefaultTimeout(10500)
const errors=[]
p.on('pageerror',e=>{console.log('ERR',String(e).slice(0,200));errors.push(String(e))})
p.on('console',e=>{if(e.type()==='error'&&!e.text().includes('Failed to load resource'))console.log(e.text().slice(0,150))})
const l=s=>p.locator(s).first()
const btn=(name)=>p.getByRole('button',{name,exact:true}).first()
const click=async(...keys)=>{for(const k of keys)await l('[data-voyage-act="'+k+'"]').click()}


import {routes} from '../web/.vitepress/theme/voyage/routes.ts'
const archive=async()=>{await p.locator('.reader-rail-right button').filter({hasText:'实验舱'}).click();await l('.ar-bottle').waitFor()}
const chapter=async i=>{await archive();await btn('全部实验').click();await l('.lab-canopy button[aria-label^="第'+i+'章"]').click()}
const key=i=>({0:'doors',4:'ring',9:'dispatch',12:'merge'}[i]||'voyage-'+i)
const entries=[]
const preps=['guide','order','growth','types','insert','dock','bucket','atlas','heap','graph','edge','sort','tower','undo','steps','mint','terms']
const arrived=async(i,h)=>{await p.waitForURL(base+'/read/'+routes[i][0]+'#paper-'+h+'@0',{waitUntil:'domcontentloaded',timeout:15000});await l('.paper-ready.paper-'+h+' .paper-live:not([inert])').waitFor(); if(h.startsWith('voyage'))await l('[data-voyage-chapter="'+i+'"]>*').waitFor()}
try{
await p.goto(base+'/read/'+routes[6][0],{waitUntil:'domcontentloaded'})
const toggle=l('.toolbar-toggle')
if(await toggle.getAttribute('aria-pressed')!=='true')await toggle.click()
await l('.vx-open').click()
await arrived(6,key(6));await click('clear','next');await archive();await btn('实验日志').click();await l('.ar-log summary').waitFor()
assert.match(await l('.ar-log>div').innerText(),/消失的十一号/)
await l('.ar-log>div button').click();await arrived(6,key(6))
for (const i of [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16]){
 await chapter(i)
 const title=await l('.lab-main b').innerText()
 await l('[data-voyage="'+i+'"]').click()
 await arrived(i,key(i))
 const record={i,title,route:p.url().slice(base.length)}
 await chapter(i)
 const prep=l('.vx-brief button:has-text("准备练习")')
 assert.ok(await prep.count(),'缺少准备练习 '+i)
 await prep.click();await l('.paper-ready .field').waitFor();await p.waitForTimeout(200)
 await l('.paper-ready .field-'+preps[i]).waitFor()
 record.prep=p.url().slice(base.length)
 assert.equal(new URL(p.url()).hash,'#paper-'+preps[i]+'@0')
 entries.push(record); console.log(i,record.route,record.prep)
 await l('.paper-read').click();await l('.paper-ready .field').waitFor({state:'hidden'})
}
await chapter(4);await l('.vx-brief button:has-text("进阶")').click();await arrived(4,'ring')
await l('[data-voyage-chapter="4"] .fr-seat').waitFor();await l('.workbench-key').click();await l('.paper-advanced').click()
await l('.paper-ring .ring-paper').waitFor()
await archive();await btn('拓展挑战').click();await p.locator('.ar-bottle').nth(0).click()
await arrived(0,'doors');await l('[data-voyage-chapter="0"]').waitFor()
assert.deepEqual(errors,[]);console.log('OK',entries.length,errors)
}catch(e){console.log('FAILED',entries.length,p.url().slice(base.length),e.message.slice(0,400));await p.screenshot({path:dst+'/catalog-fail.jpg'});process.exitCode=1}
finally{fs.writeFileSync(dst+'/catalog.json',JSON.stringify({entries,errors},null,2));await b.close();serv.closeAllConnections();serv.close()}
