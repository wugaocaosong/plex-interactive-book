import type {Trace} from './templates'
export function studioRuntime(){
  let core:Worker|undefined, timer:number|undefined, active=false
  function stop(){
    clearTimeout(timer)
    active=false
    core?.terminate()
    core=undefined
  }
  function start(code:string,ready:()=>void,receive:(t:Trace)=>void,fail:(msg:string)=>void){
    if(active) stop()
    active=true
    const invalid=(msg:string)=>{stop();fail(msg)}
    try{
      const w=core??=new Worker(new URL('./trace.worker.ts',import.meta.url),{type:'module'})
      timer=window.setTimeout(()=>invalid('本地 Python 启动超时，请检查离线资源。'),35000)
      w.onerror=()=>{if(w===core)invalid('无法启动 Python 工作线程。请重新加载研究室。')}
      w.onmessage=({data})=>{
        if(w!==core||!active)return
        clearTimeout(timer)
        if(data.type==='ready'){
          ready()
          timer=window.setTimeout(()=>invalid('计算超过 5 秒，已终止本次运行。'),5000)
        }else if(data.type==='trace'){
          active=false
          receive(data.trace)
        }else invalid('未能加载本地 Python。请检查教材的离线资源。')
      }
      w.postMessage({code})
    }catch{invalid('设备无法启动本地 Python。')}
  }
  return {start,stop}
}
