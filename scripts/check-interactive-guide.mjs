// Run from the checkout root with the local reader running.
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright'

const guide=readFileSync('docs/interactive-reading-guide.md','utf8')
const links=[...guide.matchAll(/^- \[([^\]]+)\]\((http:\/\/127\.0\.0\.1:5190\/read\/[^)]+)\)/gm)]
const manifest=JSON.parse(readFileSync('web/public/book/manifest.json','utf8'))
const routes=new Set(links.map(([, ,href])=>new URL(href).pathname))
const missing=manifest.pages.filter(p=>/^第 (?:[1-9]|1[0-5]) /.test(p.group)
  && !/(index|summary|exercises|josephus|josephus-code)$/.test(p.id) && !routes.has(p.route))
if(missing.length || routes.size!==links.length || routes.size<69)
  throw Error('Check guide coverage: '+missing.map(p=>p.id).join(', '))
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE})
let failed=0
try{
  const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  for(const [,title,href] of links){
    errors.length=0
    const url=new URL(href)
    if(process.env.PLEX_TEST_PORT)url.port=process.env.PLEX_TEST_PORT
    try{
      await page.goto(url.href)
      const leaves=page.locator('.book-leaf[aria-hidden=false]')
      const block=url.hash.slice(1).split('@')[0]
      await leaves.locator('[data-block="'+block+'"]').first().waitFor({state:'visible',timeout:10000})
      await page.evaluate(()=>document.fonts.ready)
      const sheets=leaves.locator('.bs-sheet:visible,.ai-sheet:visible,.field-inline:visible,.fs-lab:visible,.fs-diagram:visible')
      const overflow=await sheets.evaluateAll(els=>els.map(el=>Math.max(el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight)))
      if(!overflow.length||Math.max(...overflow)>3||!await leaves.locator('button:visible').count()||errors.length)
        throw Error(JSON.stringify({overflow,errors}))
    }catch(e){
      failed++
      console.error(title,url.href,e.message)
    }
  }
}finally{await browser.close()}
console.log(links.length+' links checked, '+failed+' failures')
if(failed)process.exitCode=1
