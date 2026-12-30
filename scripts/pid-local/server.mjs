import { DatabaseSync } from 'node:sqlite'
import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { readFile,realpath,stat } from 'node:fs/promises'
import { join,resolve,extname,sep } from 'node:path'
import { Readable } from 'node:stream'
import { data,sites,random,startWorkers } from './workers.mjs'
import { growth } from './growth.mjs'

const workers=await startWorkers()
const db=new DatabaseSync(join(data,'pid.sqlite'))
db.exec('PRAGMA foreign_keys=ON; CREATE TABLE IF NOT EXISTS identities (pid TEXT PRIMARY KEY, plex INTEGER UNIQUE NOT NULL); CREATE TABLE IF NOT EXISTS links(pid TEXT REFERENCES identities, site TEXT, id INTEGER NOT NULL, account TEXT NOT NULL, PRIMARY KEY(pid,site), UNIQUE(site,id));')
const sessions=new Map(), clients=new Map(), attempts=new Map()
const port=Number(process.env.PID_PORT||5194)
const roots=Object.fromEntries(Object.keys(sites).map((s,i)=>[s,'http://127.0.0.1:'+(port+i)]))
const cookie='pulian_'+port
function fail(status,message){throw Object.assign(Error(message),{status})}
function reply(res,status,body){
  res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'})
  res.end(JSON.stringify(body))
}
async function read(req,max=8192){
  const chunks=[]
  let n=0
  for await(const c of req){if((n+=c.length)>max)fail(413,'请求太大');chunks.push(c)}
  return Buffer.concat(chunks)
}
function rateLimit(){
  const minute=Math.floor(Date.now()/60000)
  const count=(attempts.get(minute)||0)+1
  attempts.clear();attempts.set(minute,count)
  if(count>30)fail(429,'请稍后再试')
}
function current(req){
  const sid=req.headers.cookie?.split(/;\s*/).find(c=>c.startsWith(cookie+'='))?.slice(cookie.length+1)
  const session=sessions.get(sid)
  if(session && session.until>Date.now())return session
}
function expire(s){
  if(!s)return
  sessions.delete(s.sid)
  for(const id of Object.values(s.refs))clients.delete(id)
  workers.omnia.revoke(s.omnia?.token)
}
setInterval(()=>{for(const s of sessions.values())if(s.until<Date.now())expire(s)},60000).unref()
function identity(s){
  if(!s)return null
  const {pid,profile}=s
  return {pid,name:profile.real_name||profile.username,username:profile.username,role:profile.role,
    links:['link','omnia'].map(site=>({site,account:s[site]?.account,role:s[site]?.role,
      bound:!!db.prepare('SELECT 1 FROM links WHERE pid=? AND site=?').get(pid,site)}))}
}
async function post(worker,path,body){
  return (await worker(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)})).json()
}
async function attach(s,site,action,fields){
  if(!['link','omnia'].includes(site))fail(400,'站点不存在')
  const row=db.prepare('SELECT * FROM links WHERE site=? AND pid=?').get(site,s.pid)
  if(row && action!=='resume')fail(409,'此站点已关联')
  if(!row && action==='resume')return
  let result
  if(site==='link'){
    const value=action==='bind'
      ?await post(workers.link,'/api/auth/login',{account:fields.username,password:fields.password})
      :await post(workers.link,'/_local/identity',row||{create:true,name:s.profile.real_name||s.profile.username})
    if(value.user && value.access_token)result={...value.user,token:value.access_token}
  }else{
    result=await workers.omnia.authorize(action,row||{...fields,name:'E_'+s.pid.slice(4,16)})
  }
  if(!result?.id)fail(400,'验证失败，请检查该站原账号和密码或稍后重试。')
  if(!row){
    const r=db.prepare('INSERT OR IGNORE INTO links VALUES(?,?,?,?)').run(s.pid,site,result.id,result.account)
    if(!r.changes)fail(409,'该账号已有关联，未更改原绑定。')
  }
  s[site]=result
}
async function pid(req,res,path){
  let s=current(req)
  if(path==='me' && req.method==='GET')return reply(res,200,{user:identity(s),roots})
  if(path==='growth' && req.method==='GET'){
    if(!s || req.headers.authorization!=='Bearer '+s.refs.book || !s.refs.book)fail(401,'请重新登录 PID')
    const result=await growth(s,workers)
    if(current(req)!==s)fail(401,'账号已切换')
    return reply(res,200,result)
  }
  if(req.method!=='POST'||req.headers.origin!==roots.book||!req.headers['content-type']?.startsWith('application/json'))fail(403,'请从谱联宇宙发起操作')
  if(path==='logout'){
    expire(s)
    res.setHeader('Set-Cookie',cookie+'=; Path=/__pid/; HttpOnly; SameSite=Strict; Max-Age=0')
    return reply(res,200,{user:null})
  }
  let form
  try{form=JSON.parse(await read(req))}catch{fail(400,'无效请求')}
  rateLimit()
  if(['login','register'].includes(path)){
    if(typeof form?.username!=='string'||typeof form.password!=='string'||form.password.length>128)fail(400,'请填写账号密码')
    const value=await post(workers.plex,'/api/v1/auth/'+path,{username:form.username,password:form.password})
    if(value.code!==0 || !value.data?.access_token)fail(400,value.message||'登录失败')
    const {access_token,refresh_token,role,id,username,real_name}=value.data
    db.prepare('INSERT OR IGNORE INTO identities VALUES(?,?)').run('PID-'+randomUUID(),id)
    const row=db.prepare('SELECT pid FROM identities WHERE plex=?').get(id)
    expire(s)
    s={pid:row.pid,profile:{id,username,real_name,role:role?.name||role},plex:{token:access_token,refresh:refresh_token},
       refs:{},sid:random(),until:Date.now()+8*3600000}
    await Promise.allSettled(['link','omnia'].map(site=>attach(s,site,'resume')))
    sessions.set(s.sid,s)
    res.setHeader('Set-Cookie',cookie+'='+s.sid+'; HttpOnly; SameSite=Strict; Path=/__pid/; Max-Age=28800')
  }else if(['bind','create'].includes(path)){
    if(!s)fail(401,'请重新登录')
    if(s.linking)fail(409,'正在处理关联')
    s.linking=true
    try{await attach(s,form.site,path,form)}finally{s.linking=false}
  }else fail(404,'无此操作')
  reply(res,200,{user:identity(s),roots})
}

// Only an opaque, per-site handle reaches the app. Native bearer tokens remain here.
function boot(req,res,site){
  if(req.headers['sec-fetch-site']!=='same-origin' || req.headers['sec-fetch-dest']!=='script')fail(403,'仅限本页')
  const s=current(req)
  const allowed=s && (site==='book'||s[site])
  if(allowed && !s.refs[site]){
    const ref='pid.'+random()
    s.refs[site]=ref
    clients.set(ref,{s,site})
  }
  const payload={site,portal:roots.book,ref:allowed?s.refs[site]:null,profile:allowed&&['book','plex'].includes(site)?s.profile:null}
  res.writeHead(200,{'content-type':'application/javascript','cache-control':'private, no-store','Cross-Origin-Resource-Policy':'same-origin'})
  res.end('('+initClient.toString()+')('+JSON.stringify(payload).replace(/</g,'\\u003c')+')')
}
function initClient({site,portal,ref,profile}){
  const local=localStorage,tab=sessionStorage
  function put(store,k,v){
    if(v)store.setItem(k,v)
    else if(store.getItem(k)?.startsWith('pid.'))store.removeItem(k)
  }
  if(site==='book'){
    window.__PID_LOCAL__=true
    if(ref){
      tab.setItem('plex-account',JSON.stringify(profile))
      tab.setItem('plex-session',JSON.stringify({access_token:ref,refresh_token:ref}))
    }else if(tab.getItem('plex-session')?.includes('pid.')){
      tab.removeItem('plex-session');tab.removeItem('plex-account')
    }
  }else {
    window.addEventListener('DOMContentLoaded',()=>{
      if(window.top!==window.self)return
      const home=document.createElement('a')
      home.href=ref?portal+'/#growth':portal
      home.textContent=ref?'↖ 成长星图':'↖ 谱联宇宙'
      home.style.cssText='position:fixed;left:12px;bottom:12px;z-index:10000;background:#07172adb;color:#fff;border:1px solid #cee3ff70;border-radius:25px;padding:7px 14px;font:14px/1.4 Microsoft YaHei,sans-serif;text-decoration:none;box-shadow:0 3px 15px #10234220'
      document.body.append(home)
    })
    if(site==='link')put(local,'link_token',ref)
    if(site==='omnia')put(tab,'wanzhi.science.session',ref)
    if(site==='plex'){
      if(ref || local.getItem('a3_access_token')?.startsWith('pid.')){
        if(ref)local.setItem('a3_user_profile',JSON.stringify(profile))
        else local.removeItem('a3_user_profile')
        for(const k of ['a3_access_token','a3_refresh_token'])put(local,k,ref)
      }
    }
  }
  if(ref){
    const check=async()=>{try{
      const r=await fetch('/__pid/check',{headers:{Authorization:'Bearer '+ref}})
      if(r.status===401)location.replace(portal)
    }catch{}}
    window.addEventListener('focus',check)
    window.addEventListener('pageshow',e=>{if(e.persisted)check()})
    setInterval(check,12000)
  }
}
async function api(req,res,site,path){
  const raw=req.headers.authorization||''
  const client=clients.get(raw.replace(/^Bearer /,''))
  const s=client?.s
  if(raw.startsWith('Bearer pid.') && (!s||client.site!==site||s.until<=Date.now()))fail(401,'PID 已失效')
  if(path==='/__pid/check')return reply(res,s && current(req)===s?200:401,{ok:!!s})
  const native=site==='book'?'plex':site
  const access=s?.[native]
  if(s && site==='book' && req.headers['x-plex-account'] && req.headers['x-plex-account']!==String(s.profile.id))fail(401,'账号已切换')
  if(site==='omnia'){
    if(path==='/api/atlas'){
      const atlas=await (await fetch('http://127.0.0.1:'+(process.env.PID_ATLAS_PORT||'42340')+'/api/atlas')).json()
      return reply(res,200,atlas)
    }
    if(req.method!=='POST'||req.headers.origin!==roots.omnia)fail(403,'请从万象志打开')
    if(s && path==='/api/logout'){clients.delete(s.refs.omnia);delete s.refs.omnia;return reply(res,200,{ok:true})}
    const body=JSON.parse(await read(req,12000000))
    const out=await workers.omnia.call(path,body,access?.token||raw.replace(/^Bearer /,''))
    return reply(res,out.status,out.result)
  }
  if(s && path==='/api/v1/auth/logout'){
    expire(s)
    return reply(res,200,{code:0,data:{}})
  }
  const headers=new Headers()
  for(const key of ['accept','content-type','x-tenant-id','x-link-tenant','range'])if(req.headers[key])headers.set(key,req.headers[key])
  if(raw)headers.set('authorization',access?'Bearer '+(path==='/api/v1/auth/refresh'?access.refresh:access.token):raw)
  const upstream=await workers[native](req.url,{method:req.method,headers,body:['GET','HEAD'].includes(req.method)?undefined:await read(req,16000000)})
  if(s && path==='/api/v1/auth/refresh' && upstream.ok){
    const r=await upstream.json()
    if(r.data?.access_token){access.token=r.data.access_token;r.data.access_token=s.refs[site]}
    if(r.data?.refresh_token){access.refresh=r.data.refresh_token;r.data.refresh_token=s.refs[site]}
    return reply(res,upstream.status,r)
  }
  res.writeHead(upstream.status,{'content-type':upstream.headers.get('content-type')||'application/octet-stream','cache-control':'no-store'})
  if(upstream.body)Readable.fromWeb(upstream.body).pipe(res)
  else res.end()
}
const mime={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.glb':'model/gltf-binary','.woff2':'font/woff2','.woff':'font/woff','.wasm':'application/wasm','.mp4':'video/mp4','.mp3':'audio/mpeg','.webm':'video/webm','.gif':'image/gif','.avif':'image/avif','.ico':'image/x-icon'}
async function serve(req,res,site){
  const host=new URL(roots[site])
  if(req.headers.host!==host.host|| !req.url.startsWith('/') || req.url.startsWith('//'))fail(403,'Invalid host')
  if(req.headers.origin && req.headers.origin!==host.origin)fail(403,'Invalid origin')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Referrer-Policy','no-referrer')
  const path=new URL(req.url,host).pathname
  if(path==='/__pid/bootstrap.js')return boot(req,res,site)
  if(path==='/__pid/check'||path.startsWith('/api/'))return api(req,res,site,path)
  if(site==='book' && path.startsWith('/__pid/'))return pid(req,res,path.slice(7))
  if(!['GET','HEAD'].includes(req.method))fail(405,'Unsupported')
  const base=sites[site]
  const file=resolve(base,'.'+decodeURIComponent(path))
  if(file!==base && !file.startsWith(base+sep))fail(403,'Invalid file')
  const paths=[file,file+'.html',join(file,'index.html')]
  if(site!=='book'&&!extname(file))paths.push(join(base,'index.html'))
  for(const candidate of paths){
    if(!(await stat(candidate).catch(()=>null))?.isFile())continue
    const filename=await realpath(candidate)
    if(!filename.startsWith((await realpath(base))+sep))fail(403,'Outside app')
    const ext=extname(filename)
    if(ext==='.html'){
      const html=await readFile(filename,'utf8')
      res.writeHead(200,{'content-type':'text/html;charset=utf-8','cache-control':'no-store'})
      return res.end(html.replace(/<head\b[^>]*>/i,'$&<script src="/__pid/bootstrap.js"></script>'))
    }
    res.writeHead(200,{'content-type':mime[ext]||'application/octet-stream','cache-control':'no-cache'})
    return createReadStream(filename).on('error',()=>res.destroy()).pipe(res)
  }
  fail(404,'Not found')
}
for(const [site,address] of Object.entries(roots)){
  const server=createServer((req,res)=>serve(req,res,site).catch(err=>{
    if(res.headersSent)return res.destroy()
    if(!err.status)console.error(site,err.name,err.code||'internal')
    reply(res,err.status||500,{message:err.status?err.message:'本地服务暂不可用'})
  }))
  server.listen(Number(new URL(address).port),'127.0.0.1',()=>console.log(site,address))
}
