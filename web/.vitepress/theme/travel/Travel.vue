<script setup lang="ts">
import {onBeforeUnmount,ref} from 'vue'
import {ArrowDownToLine,BookOpen,FileUp} from 'lucide-vue-next'
import {updateLearning} from '../learning-store'
import {scene,traces,clean,type Trace} from '../fieldbook/hub'
import {chapters,combine,readRecords} from './contract'
import {buildHandbook,contents,ticket} from './edition'

const selected=ref([scene.value.chapter]),notice=ref(''),picker=ref<HTMLInputElement>()
const busy=ref(false)
let action:AbortController|undefined
onBeforeUnmount(()=>action?.abort())

async function start(operation:(signal:AbortSignal)=>Promise<void>){
  if(busy.value)return
  busy.value=true
  notice.value='正在核对本次登录…'
  action=new AbortController()
  try{await operation(action.signal)}
  catch(error){
    const message=error instanceof Error?error.message:''
    notice.value=action.signal.aborted?'已取消。':/[\u4e00-\u9fff]/.test(message)?message:'操作未完成，请检查网络、登录或文件后再试。'
    action.abort()
  }finally{busy.value=false}
}

function make(){
  start(async signal=>{
    const list=[...selected.value].sort((a,b)=>a-b)
    const file=await buildHandbook(list,signal,value=>notice.value=value)
    signal.throwIfAborted()
    const url=URL.createObjectURL(file)
    const link=document.createElement('a')
    link.href=url
    link.download='PLEX-离线手册-'+(list.length===chapters.length?'全册':list.join('-'))+'.html'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(url),60000)
    notice.value='已生成 '+list.length+' 章 · '+(file.size/1048576).toFixed(1)+' MB，在下载目录用浏览器打开 HTML 即可。'
  })
}
function restore(){
  const input=picker.value
  const file=input?.files?.[0]
  if(!input||!file)return
  input.value=''
  start(async signal=>{
    if(file.size>2500000||!file.name.toLowerCase().endsWith('.json'))throw Error('请选择手册导出的作答 JSON 文件。')
    const data=JSON.parse(await file.text())
    const manifest=await contents(signal)
    const batch=readRecords(data,await ticket(signal),manifest.pages)
    let count=0,skipped=0
    signal.throwIfAborted()
    traces.value=await updateLearning<Trace[]>('fieldbook:log',[],previous=>{
      const result=combine(clean(previous),batch)
      count=result.count;skipped=result.skipped
      return result.rows
    })
    notice.value='研究档案已新增 '+count+' 条，重复 '+(batch.length-count-skipped)+' 条。'+(skipped?'档案仅保留最近 700 条，本次 '+skipped+' 条较早的记录未写入。':'')
  })
}
</script>
<template>
  <section class="travel">
    <aside>
      <div class="travel-photo" aria-hidden="true"></div>
      <small>PLEX　/　星轨编程</small>
      <h2>把一章带上路</h2>
      <p>用浏览器打开下载的 HTML，断网也能翻阅正文、逐帧看图解、操作章实验，写下自己的发现。</p>
      <p class="travel-caption">手册不含账号凭据或已有笔记。文件可直接打开，请妥善保管。小 E、Python 运行和在线同步需回到教材。</p>
    </aside>
    <div class="travel-body">
      <header><h3>选择章节</h3><button :disabled="busy" @click="selected=selected.length===chapters.length?[]:chapters.map(c=>c.chapter)">{{selected.length===chapters.length?'清空':'全选'}}</button></header>
      <div class="travel-pick">
        <label v-for="c in chapters" :key="c.chapter" :title="c.mission" :class="{selected:selected.includes(c.chapter)}">
          <input v-model="selected" type="checkbox" :value="c.chapter" :disabled="busy"/>
          <span>{{String(c.chapter).padStart(2,'0')}}</span>{{c.title}}
        </label>
      </div>
      <div class="travel-actions">
        <button class="make" :disabled="busy||!selected.length" @click="make"><ArrowDownToLine/>下载手册 · {{selected.length}} 章</button>
        <button v-if="busy" @click="action?.abort()">取消</button>
        <button v-else @click="picker?.click()"><FileUp/>导入作答</button>
        <input ref="picker" type="file" accept=".json,application/json" hidden aria-label="选择离线作答文件" @change="restore"/>
      </div>
      <p role="status" aria-live="polite">{{ notice }}</p>
      <p class="travel-guide"><BookOpen/>在手册里点击「导出作答」，再用同一账号导入 JSON。手记、实验结果和自测会合并到研究档案，重复导入只记一次。</p>
    </div>
  </section>
</template>
<style scoped>
.travel{display:grid;grid-template-columns:minmax(255px,.85fr) 1.25fr;gap:clamp(24px,4vw,55px);color:#112f59;align-items:start;font:16px/1.65 system-ui,sans-serif}
.travel-photo{height:clamp(160px,20vw,230px);border:1px solid #b39357;border-radius:50% 50% 3px 3px / 38% 38% 3px 3px;background:url('../voyage/port.webp') 57% 36%/cover;box-shadow:inset 0 0 10px #0002,0 4px #ac8449;margin:0 0 22px}
.travel aside h2,.travel-body h3{font:600 clamp(26px,2.8vw,38px)/1.3 STSong,"Songti SC",SimSun,serif;margin:9px 0 12px}
.travel-body header{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #bd995d80}
.travel-body h3{font-size:24px}
.travel .travel-caption,.travel .travel-guide{font:14px/1.75 system-ui,sans-serif;color:#665237}
.travel .travel-guide{display:flex;gap:9px;margin:6px 0 0}
.travel-guide svg{width:19px;flex:none}
.travel-pick{display:grid;grid-template-columns:1fr 1fr;padding:12px 0 16px;gap:3px}
.travel-pick label{display:flex;gap:8px;align-items:center;cursor:pointer;font-size:15px;margin:0;padding:7px 4px;line-height:1.5;border-radius:5px}
.travel-pick label:hover,.travel-pick label.selected{background:#a2782f18}
.travel-pick label span{font:14px Georgia,serif;color:#805021}
.travel-pick input{accent-color:#143562;cursor:pointer;width:16px;height:16px;flex:none;margin:0}
.travel-actions{display:flex;flex-wrap:wrap;gap:8px;border-top:1px solid #bd995d80;padding-top:16px}
.travel-body button{display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;font:600 15px/1.5 system-ui,sans-serif;padding:8px 15px;color:#102e55;border:1px solid #aa925e;border-radius:5px;background:#fff6e5}
.travel-body button.make,.travel-body button:hover:enabled{background:#112e55;color:#fff6e1;border-color:#102e54}
.travel-body button:disabled{opacity:.55;cursor:default}
.travel-body header button{border:0;background:transparent}
.travel-body button svg{width:18px;height:18px}
.travel-actions input[hidden]{display:none}
.travel-body [role=status]{font-size:15px;color:#7b4f15;font-weight:600}
@media(max-width:785px){
 .travel{display:block}.travel aside{display:flow-root}
 .travel-photo{float:right;width:30%;margin:6px 0 4px 12px;height:105px}
 .travel aside p{font-size:14px}.travel-pick label{font-size:14px;gap:5px}
 .travel-pick label span{font-size:12px}.travel-body button{font-size:14px;padding:7px 10px}
}
@media(max-width:360px){.travel-pick label span{display:none}}
</style>
