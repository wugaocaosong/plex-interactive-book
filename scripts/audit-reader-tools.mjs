import {chromium} from 'playwright'
import atlas from '../web/.vitepress/theme/reader-atlas.json' with {type:'json'}
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE})
let count=0,fail=0
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>{console.log(e.message);fail++})
 for(const c of atlas){
   for(const s of c.sections){
     const tests=c.labs.filter(x=>x.id===s.id&&['动画','互动','图解'].includes(x.kind))
     if(!tests.length)continue
     await p.goto('http://127.0.0.1:'+(process.env.PLEX_TEST_PORT||5190)+'/read/'+s.id+'#'+s.block+'@0')
     await p.locator('.book-leaf[aria-hidden=false] [data-block="'+s.block+'"]').first().waitFor({timeout:15000})
     const bad=await p.evaluate(({tests,id})=>{
       const source=document.querySelector('.source-stage')
       const leaves=[...document.querySelectorAll('.book-host .leaf-content')].filter(e=>e.dataset.section===id)
       return tests.flatMap(t=>{
         const selector='[data-block="'+t.key+'"]'
         const el=leaves.map(e=>e.querySelector(selector)).find(Boolean)
         if(!el||el.classList.contains('expanded-block'))return [[t.key,t.title,source?.querySelector(selector)?.className,el?.className]]
         if(t.kind==='图解'&&!el.querySelector('.dt-player,[data-cargo-lab]'))return [[t.key,t.title,'missing player']]
         if(t.kind==='动画'&&!el.querySelector('[data-action=step-play]'))return [[t.key,t.title,'missing frames']]
         return []
       })
     },{tests,id:s.id})
     count+=tests.length;fail+=bad.length
     if(bad.length)console.log(s.id,bad)
   }
 }
}finally{await browser.close()}
console.log({count,fail})
if(fail)process.exitCode=1
