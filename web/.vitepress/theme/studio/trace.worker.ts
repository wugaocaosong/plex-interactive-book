import tracer from './tracer.py?raw'
import type {Trace} from './templates'

interface LocalPython {
  globals: {set:(key:string,value:string)=>void}
  runPython:(program:string)=>string
}
const scope=self as unknown as DedicatedWorkerGlobalScope
let runtime:LocalPython|undefined
scope.onmessage=async({data}:{data:{code:string}})=>{
  try{
    if(!runtime){
      const indexURL=new URL('/vendor/pyodide/',scope.location.origin).href
      const {loadPyodide}=await import(/* @vite-ignore */ indexURL+'pyodide.mjs')
      runtime=await loadPyodide({indexURL, jsglobals:Object.create(null)}) as LocalPython
      runtime.runPython(tracer)
    }
    scope.postMessage({type:'ready'})
    // Send the editor contents strictly as data. The trusted Python driver validates
    // the AST and runs with a fresh global scope and a small numeric capability set.
    runtime.globals.set('_plex_source',data.code)
    const trace:Trace=JSON.parse(runtime.runPython('json.dumps(trace_plex(_plex_source), ensure_ascii=False)'))
    scope.postMessage({type:'trace',trace})
  }catch(error){
    scope.postMessage({type:'startup',message:String(error).slice(0,120)})
  }
}
