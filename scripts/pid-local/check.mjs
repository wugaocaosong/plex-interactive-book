import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
const base='http://127.0.0.1:'+(process.env.PID_PORT||5194)
const account=()=>({username:'pilot'+randomBytes(5).toString('hex'),password:randomBytes(22).toString('hex')})
const a=account(),b=account()
let cookie=''
async function post(route,form={},expected=200,origin=base) {
 const res=await fetch(base+'/__pid/'+route,{method:'POST',headers:{cookie,origin,'content-type':'application/json'},body:JSON.stringify(form)})
 const body=await res.json()
 assert.equal(res.status,expected,body.message)
 if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0]
 return body
}
await post('register',a,403,'http://localhost:1000')
const first=await post('register',a)
assert.equal(first.user.role,'student')
assert.ok(first.user.links.every(l=>!l.bound))
await post('bind',{site:'omnia',username:a.username,password:a.password},400)
await post('create',{site:'link'})
const done=await post('create',{site:'omnia'})
assert.ok(done.user.links.every(l=>l.account))
assert.equal(done.user.links[0].role,'student')
const old=cookie
await post('logout')
assert.equal((await (await fetch(base+'/__pid/me',{headers:{cookie:old}})).json()).user,null)
const second=await post('register',b)
assert.notEqual(first.user.pid,second.user.pid)
assert.ok(second.user.links.every(l=>!l.bound))
await post('logout')
const again=await post('login',a)
assert.deepEqual(again.user,done.user)
await post('logout')
console.log('PASS · cross-origin denial, anonymous and student sessions, failed linking, independent users, logout, stable PID and both mappings')

// Same name at three providers does not imply the same owner.
const same=account(), other=account(), native=account().password
async function register(origin,path,body){
  const response=await fetch(origin+path,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)})
  const result=await response.json()
  assert.ok(response.ok,result.message||result.error)
}
await register(first.roots.link,'/api/auth/register',{name:'本机教师',account:same.username,password:native,role:'teacher',
  security_question:'你最喜欢的书是什么？',security_answer:account().password})
await register(first.roots.omnia,'/api/register',{name:same.username,password:native})
const entry=await post('register',same)
assert.ok(entry.user.links.every(l=>!l.bound))
const bind=(site,password=native,status=200)=>post('bind',{site,username:same.username,password},status)
await bind('link',same.password,400)
await bind('link')
const linked=await bind('omnia')
assert.equal(linked.user.role,'student')
assert.equal(linked.user.links[0].role,'teacher')
assert.ok(linked.user.links.every(l=>l.account===same.username))
const refs=[]
for(const origin of Object.values(entry.roots)){
  const source=await (await fetch(origin+'/__pid/bootstrap.js',{headers:{cookie,'sec-fetch-site':'same-origin','sec-fetch-dest':'script'}})).text()
  const token=source.match(/"ref":"(pid\.[\w-]+)"/)?.[1]
  assert.ok(token)
  refs.push([origin,token])
}
const check=async(origin,token)=>(await fetch(origin+'/__pid/check',{headers:{cookie,authorization:'Bearer '+token}})).status
for(const [origin,token] of refs)assert.equal(await check(origin,token),200)
assert.equal(await check(refs[0][0],refs[1][1]),401)
await post('logout')
for(const [origin,token] of refs)assert.equal(await check(origin,token),401)
await post('register',other)
for(const site of ['link','omnia'])await bind(site,native,409)
await post('logout')
assert.deepEqual((await post('login',same)).user,linked.user)
await post('logout')
console.log('PASS · explicit same-name binding, native teacher role, duplicate rejected, site isolation and all four handles revoked')
