// Run against a dedicated PID_DATA instance, never the user's live profile.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {join,resolve} from 'node:path'
const port=Number(process.env.PID_PORT)
const base='http://127.0.0.1:'+port
const root=join(process.env.LOCALAPPDATA,'PulianUniverse','ReviewGrowth')
if(port!==5214||resolve(process.env.PID_DATA||'')!==resolve(root))throw Error('Use a separate ReviewGrowth instance on port 5214')
// The local catalog may contain only Python exercises. A single isolated MCQ
// lets us exercise the native grading endpoint without a code execution service.
const db=new DatabaseSync(join(root,'plex.sqlite'))
let fixture=db.prepare("SELECT id FROM problems WHERE problem_no='PIDMCQ'").get()
if(!fixture){
  const row=db.prepare('SELECT * FROM problems ORDER BY id LIMIT 1').get()
  assert.ok(row,'A seeded PLEX problem bank is required')
  delete row.id
  Object.assign(row,{problem_no:'PIDMCQ',title_cn:'循环执行次数',description_cn:'range(7) 产生几个数字？',
    question_type:'mcq',options_json:'["6","7","8"]',correct_index:1,source_ref:'pid-mcq',legacy_problem_name:'pid-mcq'})
  const sql='insert into problems ('+Object.keys(row).join(',')+') values ('+Object.keys(row).map(()=>'?').join(',')+')'
  fixture={id:db.prepare(sql).run(...Object.values(row)).lastInsertRowid}
}
db.close()
let cookie='',roots
async function call(action,form={}){
  const r=await fetch(base+'/__pid/'+action,{method:'POST',headers:{cookie,origin:base,'content-type':'application/json'},body:JSON.stringify(form)})
  assert.ok(r.ok,action+' '+r.status)
  if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
  const data=await r.json()
  roots=data.roots
}
async function ref(site){
  const js=await(await fetch(roots[site]+'/__pid/bootstrap.js',{headers:{cookie,'sec-fetch-site':'same-origin','sec-fetch-dest':'script'}})).text()
  const id=js.match(/"ref":"(pid\.[\w-]+)"/)?.[1]
  assert.ok(id)
  return id
}
async function save(site,route,payload){
 const origin=roots[site]
 const r=await fetch(origin+route,{method:'POST',headers:{origin,'content-type':'application/json',authorization:'Bearer '+await ref(site)},body:JSON.stringify(payload)})
 if(!r.ok)console.log('rejected',site,r.status,(await r.text()).slice(0,130))
 assert.ok(r.ok,site)
}
const user=()=>({username:'pilot'+randomUUID().slice(0,8),password:randomUUID()})
const account=user()
await call('register',account)
const book=await ref('book')
const read=token=>fetch(base+'/__pid/growth',{headers:{cookie,authorization:'Bearer '+token}})
const fresh=await (await read(book)).json()
assert.deepEqual(fresh.errors,[])
assert.ok(['book','plex','link','omnia'].every(key=>!fresh[key].length))
await call('create',{site:'link'});await call('create',{site:'omnia'})
await save('book','/api/v1/ebook/events',{kind:'complete',key:randomUUID(),section:'chapter_graph/graph_traversal',target:'图的遍历'})
await save('link','/api/journals',{body:'试讲复盘 · 下次请学生先预测遍历顺序，再用图示验证。'})
await save('omnia','/api/save',{version:0,state:{version:1,visited:['water'],entries:[{uid:randomUUID(),id:'water',title:'观察水的变化',observation:'对照两次观察，记录出现的差异。',created:Date.now(),source:'lab'}]}})
await save('plex','/api/v1/student/practice-submissions/bank-'+fixture.id,{request_id:randomUUID(),code:'',selected_index:1})
const saved=await (await read(book)).json()
console.log('source errors',saved.errors)
assert.deepEqual(saved.errors,[])
for(const key of ['book','plex','link','omnia'])assert.equal(saved[key].length,1,key)
assert.equal((await read(await ref('link'))).status,401)
await call('logout')
assert.equal((await read(book)).status,401)
await call('register',user())
const other=await(await read(await ref('book'))).json()
assert.ok(['book','plex','link','omnia'].every(key=>!other[key].length))
await call('logout')
if(process.env.PID_TEST_UI==='1'){
  const {verifyGrowth}=await import('./check-growth-ui.mjs')
  await verifyGrowth(account)
}
console.log('PASS · four native writes, no phantom stars, cross-site and cross-account isolation, logout')
