import { existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { sites,link } from './workers.mjs'

const url='http://127.0.0.1:'+(process.env.PID_PORT||5194)
const current=await fetch(url+'/__pid/me',{signal:AbortSignal.timeout(1800)}).then(r=>r.json()).catch(()=>null)
if(current?.roots?.book===url){
  console.log('已在运行  '+url)
  process.exit(0)
}
if(!existsSync(join(sites.link,'index.html'))){
  const cwd=join(link,'frontend')
  execFileSync(process.execPath,['node_modules/vite/bin/vite.js','build','--outDir',sites.link],{cwd,stdio:'inherit'})
}
await import('./server.mjs')
