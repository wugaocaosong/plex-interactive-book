<script setup lang="ts">
import {computed,onBeforeUnmount,ref,watch} from 'vue'
import type {Landing} from './frontier'
const props=defineProps<{s:Landing}>()
const trace=ref(''),pending=ref(false)
let worker:Worker|undefined,timer=0
function stop(){
 clearTimeout(timer)
 worker?.terminate()
 worker=undefined
 pending.value=false
}
const program=computed(()=>{
 const {h,d,guard,mode}=props.s
 const first='height, step = '+Number(h)+', '+Number(d)
 const lines=[first,'print("初始高度", height)']
 if(guard)lines.push('if step <= 0: raise ValueError("步长必须为正数")')
 lines.push('while height > 0:')
 if(mode==='early')lines.push('    if height < step: break')
 lines.push('    before = height','    height -= '+(mode==='safe'?'min(height, step)':'step'),
   '    print(before, "→", height)','    if height == before:', '        print("高度不变，观测器终止循环")','        break')
 return lines.join('\n')
})
function run(){
 if(pending.value){stop();return}
 const id=crypto.randomUUID()
 trace.value=''
 pending.value=true
 const fail=(s:string)=>{stop();trace.value=s}
 try{
  const w=worker=new Worker('/python-worker.js',{type:'module'})
  timer=window.setTimeout(()=>fail('加载超时，仍可在主画面逐步试飞。'),30000)
  w.onerror=()=>fail('无法载入本地 Python，请稍后重试。')
  w.onmessage=({data})=>{
   if(w!==worker||data.runId!==id)return
   if(data.type==='ready')w.postMessage({type:'run',requestId:id,runId:id,code:program.value,path:'chapter_introduction/landing.py'})
   if(data.type==='stdout'||data.type==='stderr')trace.value+=data.text+'\n'
   if(data.type==='error'){trace.value+=String(data.text).trim().split('\n').at(-1);stop()}
   if(data.type==='done')stop()
  }
  w.postMessage({type:'init',requestId:id,runId:id})
 }catch{fail('设备不支持本地 Python。')}
}
watch(program,()=>{stop();trace.value=''})
onBeforeUnmount(stop)
</script>
<template>
 <details class="vx-python" open>
  <summary>着陆程序 · 本机 Python</summary>
  <pre>{{program}}</pre>
  <button @click="run">{{pending?'停止运行':'用 Python 复验'}}</button>
  <pre v-if="trace||pending" aria-live="polite">{{trace||'准备本地运行环境…'}}</pre>
 </details>
</template>
<style scoped>
.vx-python{margin:16px 0;color:#153562}
.vx-python summary{cursor:pointer}
.vx-python pre{font:13px/1.7 Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere;color:#173662;padding:12px;background:#f0e1c6}
.vx-python button{color:#092853;background:#efce96;padding:7px 16px;border-radius:6px}
</style>
