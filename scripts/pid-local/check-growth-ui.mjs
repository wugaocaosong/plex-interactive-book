import { chromium } from 'playwright'
import {mkdir} from 'node:fs/promises'

import assert from 'node:assert/strict'
const root='http://127.0.0.1:5214/'
export async function verifyGrowth(account){
const dest='output/universe/growth-live'
await mkdir(dest,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1440,height:810}})
const wait=n=>page.waitForTimeout(n)
const shot=async name=>{await wait(850);await page.screenshot({path:dest+'/'+name+'.png'})}
const errors=[]
page.on('pageerror',err=>{console.log('error',err.message);errors.push(err.message)})
page.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url().split('?')[0].slice(0,100))})
page.setDefaultTimeout(12000)
try{
await page.goto(root);await page.waitForSelector('.guide-e canvas');await wait(1550);await shot('home')
await page.getByText('成长星图',{exact:true}).click()
await page.waitForSelector('.greeter [data-renderer=glb]')
await shot('login')
await page.fill('input[autocomplete=username]',account.username)
await page.fill('input[autocomplete=current-password]',account.password)
await page.waitForSelector('.greeter [data-mood=cover]')
await shot('cover')
await page.setViewportSize({width:390,height:844})
await shot('mobile-cover')
await page.setViewportSize({width:1440,height:810})
await page.click('dialog[open] .submit')
await page.waitForSelector('.chart .node.lit')
await wait(1350)
console.log('count',await page.locator('.summary').innerText())
for(const k of ['book','link','omnia','plex']){
 await page.click('[data-world='+k+']');console.log(k,await page.locator('.growth aside').innerText())
}
await shot('growth')
const ticket=await page.context().request.get('http://127.0.0.1:5216/__pid/bootstrap.js',{headers:{'sec-fetch-site':'same-origin','sec-fetch-dest':'script'}})
const id=(await ticket.text()).match(/"ref":"(pid\.[\w-]+)"/)?.[1]
assert.ok(id)
const write=await page.context().request.post('http://127.0.0.1:5216/api/journals',{headers:{origin:'http://127.0.0.1:5216',authorization:'Bearer '+id},data:{body:'下一节课先请同学展示各自的遍历步骤。'}})
assert.equal(write.ok(),true)
await page.click('.refresh')
await page.waitForSelector('.companion [data-mood=catch]')
await wait(560);await page.screenshot({path:dest+'/arrival.png'})
await page.waitForSelector('.delivery',{state:'detached'})
assert.equal(await page.locator('.node.fresh').getAttribute('data-world'),'link')
await page.click('[data-world=plex]')
await page.locator('.add').click()
await page.fill('.sets input','我的探究')
await page.click('[data-world=omnia]')
await page.locator('.add').click()
await page.getByText(/保存 · 2/).click()
await shot('group')
await page.reload()
await page.waitForSelector('.node.lit')
await page.selectOption('.summary select',{index:1})
assert.equal(await page.locator('.picked').count(),2)
await page.setViewportSize({width:390,height:844});await shot('mobile-growth')
await page.getByText('宇宙全景',{exact:true}).click()
await shot('mobile-home')
await page.click('.pid-open');await shot('profile')
await page.click('dialog[open] .submit')
await page.getByText('登录 PID',{exact:true}).first().waitFor({state:'visible'})
assert.equal(errors.length,0)
console.log('PASS')
}catch(e){await shot('fault');throw e}finally{await browser.close()}
}
