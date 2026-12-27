import fs from 'node:fs'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import sharp from 'sharp'
const {login,username,password}=JSON.parse(fs.readFileSync('output/p12-account.json','utf8'))
fs.mkdirSync('output/p34',{recursive:true})
const base=process.env.PLEX_TEST_URL||'http://127.0.0.1:5190'
const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe'
const b=await chromium.launch({executablePath:process.env.CHROME_PATH||(fs.existsSync(chrome)?chrome:undefined)})
const reduced=process.argv.includes('reduced'), mobile=process.argv.includes('mobile')
const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},reducedMotion:reduced?'reduce':'no-preference'})
const prefix=mobile?'small-':reduced?'reduced-':''
const dir='output/p34/'+prefix
const report={passed:[],errors:[],cues:[],events:[],bounds:[]}
const mark=msg=>{report.passed.push(msg);console.log(msg)}
p.setDefaultTimeout(11000)
p.on('pageerror',e=>{console.log('JS',e.message.slice(0,155));report.errors.push(e.message.slice(0,200))})
p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/WebGL|GPU stall|deprecated|canvas2d|preloaded|passive|software rendering|font/i.test(m.text()))console.log(m.type(),m.text().slice(0,135))})
p.on('response',r=>{if(r.status()>=400&&!r.url().includes('favicon'))console.log(r.status(),r.url().split('?')[0].slice(-95))})
const wait=ms=>p.waitForTimeout(ms)
async function snap(n,delay=0){
 if(delay)await wait(delay)
 await sharp(await p.screenshot({type:'jpeg',quality:93})).resize({width:mobile?390:1120}).jpeg({quality:91}).toFile(dir+n+'.jpg')
}
const el=s=>p.locator(s).first()
const hit=s=>el(s).click()
const scene=s=>'#plex-cinema '+s
const toolbar=s=>'.film-desk [aria-label="'+s+'"]'
const action=x=>hit(scene('[data-voyage-act="'+x+'"]'))
const shot=async(id)=>{
 await el(scene(id===4?'.ring-paper':'[data-voyage-chapter="'+id+'"] > *')).waitFor({timeout:24000})
 await el('.meridian').waitFor({state:'hidden'})
 await wait(reduced?180:840)
 const bounds=await el(scene('.paper-spread')).evaluate(e=>{const a=e.getBoundingClientRect(),s=e.querySelector('.voyage-stage');return [a.width,a.height,a.left,a.top,s?s.scrollWidth-s.clientWidth:0,s?s.scrollHeight-s.clientHeight:0]})
 report.bounds.push([id,...bounds]);console.log('screen',id,bounds)
 assert.ok(bounds[2]>=-1 && bounds[3]>=-1 && bounds[4]<=2 && bounds[5]<=2)
}
const key=x=>p.keyboard.press('Alt+Shift+'+x)
const guide=async n=>{
 await wait(520)
 const text=await p.locator(scene('.guide-tutor p')).allTextContents()
 assert.ok(text.length||mobile,'missing cue '+n);report.cues.push([n,text]);console.log('cue',n,...text)
 await snap(n,140)
 if(text.length)await hit(scene('.guide-close'))
}
try{
 await p.route('**/api/v1/ebook/events',route=>route.fulfill({json:{code:0,data:{}}}))
 await p.addInitScript(()=>{window.shots=[];window.addEventListener('plex-live-step',e=>window.shots.push([e.detail.id,e.detail.step.text]))})
 await p.goto(base+'/sign-in')
 await el('[autocomplete=username]').fill(login||username)
 await el('[type=password]').fill(password)
 await hit('.primary')
 await el('.pilot-tab').waitFor({timeout:27000})
 await hit('.pilot-tab')
 await snap('panel',420)
 await hit('.pilot-warm')
 await p.locator('.pilot-room [role=status]').filter({hasText:'就绪'}).waitFor({timeout:24000})
 mark('login, warm')
 await hit('.pilot-primary')
 if(!reduced)await snap('intro',920)
 await shot(6)
 await snap('hash')
 await action('clear')
 await guide('guide6')
 if(!mobile){
  await hit(toolbar('俯视'));await snap('above',590)
  await hit(toolbar('特写'));await snap('detail',590)
  await hit(toolbar('全景'));await wait(590)
 }
 for(const a of ['next','next','mark','next','next','next'])await action(a)
 await snap('paths',720)
 mark('cinema, hash, lenses')
 const clock=async(id)=>{
  const before=await p.evaluate(()=>window.shots.length)
  await hit(toolbar('时间机器'))
  await el(scene('.chronograph')).waitFor()
  await hit(scene('[aria-label="标记关键帧"]'))
  await hit(scene('[aria-label="回放上一步"]'))
  await el(scene('.chrono-glass')).waitFor()
  assert.equal(await el(scene('.chrono-source')).evaluate(e=>e.scrollWidth<=e.clientWidth+2),true)
  await hit(scene('[aria-label="回放倍速"]'))
  await hit(scene('[aria-label="自动回放"]'))
  await wait(850)
  await hit(scene('[aria-label="回放上一步"]'))
  await snap('clock'+id,300)
  await hit(scene('[aria-label="退出回放"]'))
  await el(scene('.chronograph')).waitFor({state:'hidden'})
  assert.equal(await p.evaluate(()=>window.shots.length),before)
 }
 await clock(6)
 await key('ArrowRight')
 if(!reduced){await el('.cue-travel').waitFor();await snap('change',340)}
 await shot(7)
 await action('left')
 await guide('guide7')
 await action('search');await clock(7)
 await key('Digit3');await shot(13)
 for(const a of ['queen-0','queen-6'])await action(a)
 await guide('dead')
 await action('queen-8');await guide('beam')
 await action('undo')
 await clock(13)
 await key('Digit4');await shot(14)
 await action('load-0');await guide('guide14')
 await action('empty')
 await action('load-1');await action('load-2')
 await snap('flight',900);await snap('cargo',1480)
 await clock(14)
 await key('Digit5');await shot(4)
 await hit(scene('.workbench-key'))
 assert.equal(await el(scene('.paper-advanced')).getAttribute('aria-pressed'),'false')
 await hit(scene('.workbench-key'))
 await el(scene('.workbench-drop')).waitFor({state:'hidden'})
 await hit(scene('[data-astronaut="3"]'))
 for(let k=0;k<18;k++)await hit(scene('[data-ring="next"]'))
 await snap('finish',1470)
 await clock(4)
 report.events=await p.evaluate(()=>window.shots)
 mark('five stages with clock, undo, inspect, unchanged events')
 await hit(toolbar('播放片尾'))
 if(!reduced){await el('.cue-closing').waitFor();await snap('leaves',800);await snap('closing',1950)}
 await el('.cue-credits').waitFor()
 await snap('credits',reduced?350:2960)
 await hit('.meridian-skip')
 await el('.film-desk').waitFor({state:'hidden'})
 await el('.book-host .ring-paper').waitFor()
 assert.equal(await el('.book-host .ring-paper').getAttribute('data-step'),'18')
 await key('KeyC');await shot(4)
 await p.keyboard.press('Escape')
 await el('.film-desk').waitFor({state:'hidden'})
 await el('.book-host .ring-paper').waitFor()
 mark('credits, Esc, exact live page restored')
 if(!mobile){
  await hit('.reader-rail-right button:has-text("实验舱")')
  await el('.ar-bottle').waitFor()
  await snap('archive',890)
  assert.equal(await p.locator('.ar-bottle').count(),4)
  await hit('.ar-bottle')
  await el('.paper-ready.paper-doors .doors-scene').waitFor()
  mark('classic bottle opened textbook doors')
 }
 assert.equal(report.errors.length,0)
}catch(e){process.exitCode=1;report.errors.push(e.message.slice(0,460));console.log('FAIL',e.message.slice(0,450));await snap('failed').catch(()=>{});console.log(await p.evaluate(()=>[location.pathname,document.querySelector('.pilot-room [role=status]')?.textContent,document.querySelector('#plex-cinema')?.outerHTML.slice(0,230),document.querySelector('.paper-spread')?.outerHTML.slice(0,230)]))}
finally{fs.writeFileSync(dir+'report.json',JSON.stringify(report,null,2));await b.close()}
