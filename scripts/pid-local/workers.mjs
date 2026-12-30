import { spawn, execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createInterface } from 'node:readline'
import { Readable } from 'node:stream'

export const root = resolve(import.meta.dirname, '../..')
const env = process.env
const config=join(root,'output/pid-local/roots.json')
const paths=existsSync(config)?JSON.parse(readFileSync(config,'utf8').replace(/^\uFEFF/,'')):{}
const plex = env.PID_PLEX_ROOT || paths.plex
export const link = env.PID_LINK_ROOT || paths.link
const omnia = env.PID_OMNIA_ROOT || paths.omnia
if(!plex||!link||!omnia)throw Error('请按 scripts/pid-local/README.md 配置三个项目路径')
export const data = resolve(env.PID_DATA || join(env.LOCALAPPDATA, 'PulianUniverse','LocalPID'))
mkdirSync(data,{ recursive:true })
export const sites = {
  book: join(root,'web/.vitepress/dist'), plex: join(plex,'frontend/dist'),
  link: join(root,'output/pid-local/link-ui'), omnia: join(omnia,'dist')
}
export const random = () => randomBytes(32).toString('base64url')
const python = env.PID_PYTHON || 'python'
const bridge = join(import.meta.dirname, 'native.py')
const children = new Set()
process.on('exit',()=>{ for (const c of children) c.kill() })
process.on('SIGINT',()=>process.exit())
process.on('SIGTERM',()=>process.exit())

function worker(name, base, exe) {
  const key = random()
  const child = spawn(exe,[bridge,name,join(base,'backend'),data],{
    windowsHide:true, stdio:['pipe','pipe','inherit'],env:{...env,PYTHONUTF8:'1'}
  })
  children.add(child)
  child.stdin.write(key+'\n')
  return new Promise((ok,fail)=>{
    child.once('error',fail)
    child.once('exit',()=>{children.delete(child);fail(Error(name+' worker unavailable'))})
    createInterface({input:child.stdout}).on('line',line=>{
      if(!line.startsWith('PID_READY='))return
      const address = 'http://127.0.0.1:'+Number(line.slice(10))
      ok(async (path, options={})=>{
        if(child.exitCode!==null || !path.startsWith('/')) throw Error('worker unavailable')
        const headers = new Headers(options.headers)
        headers.set('x-local-worker',key)
        if(path.startsWith('/_local/'))headers.set('x-pid-internal','1')
        return fetch(address+path,{...options,headers,redirect:'manual',signal:AbortSignal.timeout(60000)})
      })
    })
  })
}

// Use an isolated copy of the real Omnia account module. The extra export only
// lives in this process. No PID endpoint is added to the native application.
async function labWorker() {
  const dir = join(data,'lab')
  mkdirSync(dir,{recursive:true})
  const db = join(dir,'learning.sqlite')
  if(!existsSync(db)){
    execFileSync(python,[bridge,'omnia',env.PID_OMNIA_DATA || join(env.LOCALAPPDATA,'Wanxiangzhi','LifeScience'),dir],
      {input:random()+'\n',windowsHide:true})
    if(existsSync(join(dir,'omnia.sqlite'))) copyFileSync(join(dir,'omnia.sqlite'),db)
  }
  env.WANXIANG_DATA=dir
  copyFileSync(join(omnia,'classroom.mjs'),join(dir,'classroom.mjs'))
  const native=readFileSync(join(omnia,'accounts.mjs'),'utf8')
  const file=join(dir,'accounts.mjs')
  writeFileSync(file,native+'\nexport {sessions,query,random}\n')
  const mod=await import(pathToFileURL(file).href)
  const call=async (path,body,token)=>{
    const req=Readable.from([Buffer.from(JSON.stringify(body))])
    req.method='POST'
    req.headers={origin:'local','content-type':'application/json',authorization:token?'Bearer '+token:''}
    let status, result
    await mod.account(req,{writeHead(s){status=s},end(s){result=JSON.parse(s)}},path,'local')
    return {status,result}
  }
  const nativeServer=spawn(process.execPath,[join(omnia,'server.mjs')],{
    windowsHide:true,stdio:['ignore','pipe','inherit'],
    env:{...env,WANXIANG_NO_OPEN:'1',WANXIANG_DATA:join(data,'lab-preview'),WANXIANG_PORT:env.PID_ATLAS_PORT||'42340'}
  })
  children.add(nativeServer)
  nativeServer.stdout.resume()
  nativeServer.once('exit',()=>children.delete(nativeServer))
  return {
    call,
    async authorize(action,fields) {
      if(action==='resume'){
        const row=mod.query.get(fields.id)
        if(!row || row.name!==fields.account) return null
        const token=mod.random()
        mod.sessions.set(token,{id:row.id,until:Date.now()+8*3600000})
        return {id:row.id,account:row.name,token}
      }
      const create=action==='create'
      const form=create?{name:fields.name,password:random()}:{name:fields.username,password:fields.password}
      const {result}=await call(create?'/api/register':'/api/login',form)
      const id=mod.sessions.get(result.token)?.id
      if(!id)return null
      return {id,account:mod.query.get(id).name,token:result.token}
    },
    revoke(token){mod.sessions.delete(token)}
  }
}

export async function startWorkers() {
  for(const [name,dir] of Object.entries(sites)) if(!existsSync(join(dir,'index.html'))) throw Error('Missing build: '+name)
  const [a,b,c]=await Promise.all([
    worker('plex',plex,env.PID_PLEX_PYTHON||python),
    worker('link',link,python),labWorker()
  ])
  return {plex:a,link:b,omnia:c}
}
