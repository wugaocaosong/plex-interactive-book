<script setup lang="ts">
import {computed,nextTick,onBeforeUnmount,onMounted,ref,shallowRef,watch} from 'vue'
import {ArrowLeft,Bookmark,Check,ChevronLeft,ChevronRight,CircleHelp,Pause,Play,RotateCcw,Square,StepForward,X} from 'lucide-vue-next'
import {localLearningKey} from '../learning-scope'
import {describe,ints,lesson,patchInputs,program,safeQueen,sceneFor,swapStatement,type Bindings,type Edition,type Trace} from './templates'
import {studioRuntime} from './runtime'
import CodeBook from './CodeBook.vue'
import Apparatus from './Apparatus.vue'
import './studio.css'
const props=defineProps<{chapter:number;state?:unknown}>()
const emit=defineEmits<{close:[];record:[entry:Edition]}>()
const panel=ref<HTMLDialogElement>(),editor=ref<InstanceType<typeof CodeBook>>()
const id=computed(()=>lesson(props.chapter)),meta=computed(()=>describe(id.value))
function inputState(){
  if(id.value===4&&!props.state&&typeof window!=='undefined'){
    try{return JSON.parse(localStorage.getItem(localLearningKey('paper:ring:v1'))||'null')}catch{return null}
  }
  return props.state
}
const original=ref(sceneFor(id.value,inputState()))
const initial=ref<Bindings>({...original.value})
const code=ref(program(id.value,initial.value))
const selected=ref(-1),breaks=ref<number[]>([]),trace=shallowRef<Trace>()
const at=ref(0), playing=ref(false), speed=ref(1), help=ref(false), busy=ref('')
const notice=ref(''),saved=ref(false)
const engine=studioRuntime()
let timer:number|undefined,swaps=0
const frames=computed(()=>trace.value?.frames??[])
const frame=computed(()=>frames.value[at.value-1])
const length=computed(()=>frames.value.length)
const end=computed(()=>at.value>=length.value)
const current=computed(()=>frame.value?.vars??{})
const result=computed(()=>trace.value?.output.slice(0,frame.value?.output||0).join('\n')||'')
const summary=computed(()=>{
  const s={...initial.value,...current.value}
  if(id.value===11)return '序列　'+ints(s.arr).join('   ')
  if(id.value===10)return '目标 '+s.target+'　区间 ['+s.lo+', '+s.hi+')'+(s.lo===s.hi?'　边界 '+s.lo:'')
  if(id.value===7)return '足迹　'+(ints(s.path).join(' → ')||'等待访问')
  if(id.value===4)return '登艇　'+(ints(s.gone).join(' → ')||'等待报数')
  return (s.found===false?'该分支无解　':'信标列　')+(ints(s.cols).map(n=>n+1).join(' → ')||'等待布设')
})
const note=computed(()=>busy.value||notice.value||trace.value?.error||(!trace.value?meta.value.help:playing.value?'正在回放实际执行轨迹':end.value?'已到达执行终点。可拖动时间轴或修改源码再次运行。':'已暂停，点击单步或继续回放。'))
const draftKey=()=>localLearningKey('studio:draft:'+id.value)
const draft=ref('')
function getDraft(){
  try{draft.value=localStorage.getItem(draftKey())||''}catch{draft.value=''}
}
function preserve(){
  if(!code.value.trim())return
  try{localStorage.setItem(draftKey(),code.value);draft.value=code.value}catch{/* local storage unavailable */}
}
function pause(){playing.value=false;clearTimeout(timer)}
function cancel(){
  pause()
  if(busy.value)engine.stop()
  busy.value=''
}
function clean(){
  cancel()
  at.value=0;selected.value=-1;trace.value=undefined;notice.value='';saved.value=false
}
function edit(value:string){
  if(value===code.value)return
  clean()
  code.value=value
  breaks.value=breaks.value.filter(l=>l<=code.value.split('\n').length)
  preserve()
}
function reset(){
  const before=code.value
  clean()
  swaps=0;breaks.value=[]
  initial.value={...original.value};code.value=program(id.value,initial.value)
  if(before!==code.value) draft.value=before
}
function recover(){
  const prior=draft.value
  clean()
  swaps=0;breaks.value=[]
  code.value=prior
  notice.value='已载入草稿。运行后按代码里的变量绘制场景。'
}
watch(id,()=>{
  original.value=sceneFor(id.value,inputState())
  reset();getDraft()
})
function toggle(line:number){
  breaks.value=breaks.value.includes(line)?breaks.value.filter(i=>i!==line):[...breaks.value,line]
  notice.value=breaks.value.includes(line)?'第 '+line+' 行已设断点':'断点已移除'
}
function seek(n:number){
  if(!length.value)return
  pause();notice.value=''
  at.value=Math.max(0,Math.min(length.value,n))
}
function schedule(){
  if(end.value)return pause()
  const interval=Math.min(420,Math.max(55,9700/length.value))/speed.value
  timer=window.setTimeout(()=>{
    if(!playing.value)return
    at.value++
    if(breaks.value.includes(frame.value?.line)){
      pause();notice.value='已在第 '+frame.value.line+' 行断点暂停'
    }else schedule()
  },interval)
}
function play(){
  if(playing.value){pause();return}
  if(!trace.value){execute();return}
  if(!length.value)return
  if(end.value)at.value=0
  playing.value=true;notice.value=''
  schedule()
}
function execute(single=false){
  if(busy.value)return
  clean();busy.value='正在启动本机 Python…'
  engine.start(code.value,()=>busy.value='正在采集运行轨迹…',t=>{
    trace.value=t;busy.value=''
    if(t.error){at.value=t.frames.length;return}
    if(!t.frames.length){notice.value='代码未执行任何可视步骤。';return}
    if(single)seek(1)
    else play()
  },s=>{notice.value=s;busy.value=''})
}
function alter(changes:Bindings){
  const updated=patchInputs(code.value,initial.value,changes)
  if(updated===undefined){
    notice.value='该输入行已被手动修改。请直接编辑代码，或点还原后再操作。';return
  }
  clean()
  initial.value={...initial.value,...changes}
  code.value=updated
  preserve()
  notice.value='输入已同步。点击运行，查看 Python 实际执行轨迹。'
}
function onTap(i:number){
  if(busy.value||playing.value||at.value)return
  const v=initial.value
  if(id.value===11){
    if(selected.value<0){selected.value=i;notice.value='再选择一格，生成对应的交换语句。';return}
    const from=selected.value
    selected.value=-1
    if(i===from)return
    const arr=ints(v.arr).slice()
    const lines=code.value.split('\n')
    const loc=lines.findIndex(l=>/^arr\s*=/.test(l))
    if(loc<0||swaps>=30){notice.value='请还原初始输入后再换位。';return}
    const where=loc+1+swaps
    const text=swapStatement(from,i)
    lines.splice(where,0,text)
    swaps++
    breaks.value=breaks.value.map(b=>b>where?b+1:b)
    ;[arr[from],arr[i]]=[arr[i],arr[from]]
    initial.value={...v,arr}
    edit(lines.join('\n'))
    notice.value='已写入第 '+(where+1)+' 行　'+text
  }else if(id.value===4){
    const cursor=ints(v.alive).indexOf(i)
    if(cursor>=0)alter({cursor})
  }else if(id.value===10){
    const series=ints(v.series)
    alter({target:series[i],lo:0,hi:series.length})
  }else if(id.value===7)alter({root:i})
  else{
    const path=ints(v.cols)
    if(!safeQueen(path,i)){notice.value='这里与已有信标同列或斜线冲突，试试其他位置。';return}
    alter({cols:[...path,i]})
  }
}
function save(){
  if(!trace.value||trace.value.error||!length.value||saved.value)return
  preserve()
  const last=frames.value.at(-1)!
  emit('record',{chapter:id.value,title:meta.value.title,code:code.value,output:trace.value.output.join('\n')||JSON.stringify(last.vars),steps:length.value,cost:last.checks,createdAt:Date.now()})
  saved.value=true
  notice.value='已提交本次研究记录。'
}
function close(){cancel();engine.stop();panel.value?.close();emit('close')}
function hotkey(e:KeyboardEvent){
  if(e.key==='Escape'){
    e.preventDefault();if(help.value)help.value=false;else close()
  }
}
onMounted(()=>{
  getDraft()
  panel.value?.showModal()
  nextTick(()=>panel.value?.focus({preventScroll:true}))
})
onBeforeUnmount(()=>{cancel();engine.stop();panel.value?.close()})
</script>
<template>
<Teleport to="body">
<dialog class="plex-studio" ref="panel" tabindex="-1" aria-label="算法研究室" @keydown.stop="hotkey" @cancel.prevent="close" @click.stop @wheel.stop>
  <div class="st-book" :data-lesson="id">
    <header>
      <h2><span>✦</span> 算法研究室</h2>
      <span class="st-place">第 {{id}} 章　{{meta.title}}</span>
      <button aria-label="使用说明" @click="help=!help"><CircleHelp/><span>说明</span></button>
      <button v-if="draft&&draft!==code" title="恢复最近编辑的程序" @click="recover">草稿</button>
      <button aria-label="还原实验输入和代码" @click="reset"><RotateCcw/><span>还原</span></button>
      <button aria-label="关闭算法研究室" @click="close"><X/></button>
    </header>
    <section v-if="help" class="st-help">
      <h3>从书页到程序</h3>
      <p>{{meta.help}} 研究室使用书页的输入副本，可以放心试验。手动改动输入后，以运行得到的变量为准。</p>
      <p>点行号可设置回放断点。运行会先在独立线程执行，再逐步回放每次赋值、分支、循环和函数调用。暂停或拖动滑杆可看每一步，回到起点可继续操作装置。</p>
      <p>变量沿用示例名称时，左页会自动更新，单个场景展示最多 16 项。比较按实际执行的比较表达式计，写入统计赋值目标、循环绑定和列表增删。空间为当前快照的变量和嵌套值项数，独立于字节大小。</p>
      <p>本机 Python 支持整数、条件、列表、循环、自定义函数和递归。可用 range、len、abs、min、max、sum、print、append 与 pop。禁止导入与文件、网络访问。最多 150 行、6000 步、28 层递归与 5 秒计算。</p>
      <button @click="help=false">返回实验</button>
    </section>
    <section class="st-left">
      <div class="st-params" v-if="!at">
        <template v-if="id===4">
          <label>每数到 <select :value="initial.stride" @change="alter({stride:Number(($event.target as HTMLSelectElement).value),count:0})">
            <option v-for="i in 7" :key="i">{{i}}</option></select> 登艇</label>
          <button v-if="ints(initial.gone).length" @click="alter(sceneFor(4,null))">重开一轮</button>
        </template>
        <template v-if="id===7">
          <button v-for="(n,i) in ['前序','中序','后序']" :key="i" :aria-pressed="i===initial.order" @click="alter({order:i})">{{n}}</button>
        </template>
        <template v-if="id===10">
          <button v-for="(b,i) in ['首个 ≥','首个 >']" :key="i" :aria-pressed="Boolean(i)===initial.upper" @click="alter({upper:Boolean(i),lo:0,hi:ints(initial.series).length})">{{b}}</button>
        </template>
        <template v-if="id===13">
          <button v-for="n in [4,5,6]" :key="n" :aria-pressed="n===initial.n" @click="alter({n,cols:[]})">{{n}} × {{n}}</button>
          <button :disabled="!ints(initial.cols).length" @click="alter({cols:ints(initial.cols).slice(0,-1)})">退一行</button>
        </template>
        <template v-if="id===11"><b>换位装置</b> <span>点两格交换</span></template>
      </div>
      <div v-else class="st-params"><button @click="seek(0)"><ArrowLeft/> 调整输入</button><b>第 {{frame?.line}} 行</b><span v-if="frame?.condition!==undefined">判断为 {{frame.condition?'真':'假'}}</span></div>
      <Apparatus :id="id" :initial="initial" :vars="current" :turn="at" :selected="selected" :locked="playing||!!busy||at>0" @tap="onTap"/>
      <div class="st-summary" data-visual>{{summary}}</div>
      <div class="st-meters">
        <div v-for="[label,n] in [['比较',frame?.checks],['写入',frame?.writes],['空间项',frame?.words],['递归层',frame?.depth]]" :key="String(label)">{{label}} <b>{{n||0}}</b></div>
      </div>
      <div class="st-vars" aria-label="当前变量">
        <template v-if="frame"><span v-for="(v,k) in current" :key="k"><b>{{k}}</b> = {{JSON.stringify(v)}}</span></template>
        <i v-else>运行程序后，这里会显示每一步的变量值。</i>
      </div>
    </section>
    <section class="st-right">
      <div class="st-codehead"><b>{{meta.file}}</b><button :class="{active:breaks.length}" @click="toggle(editor?.current()||1)">● 断点 {{breaks.length||''}}</button>
        <button v-if="busy" class="st-run" @click="cancel"><Square/> 终止</button>
        <button v-else class="st-run" @click="execute()"><Play/> 运行</button>
      </div>
      <CodeBook ref="editor" :code="code" :line="frame?.line??0" :fault="trace?.error?trace.line:undefined" :breaks="breaks"
       @toggle="toggle" @edit="edit" @run="execute()"/>
      <div class="st-console" :class="{fault:!!trace?.error}" data-output><b>输出</b>
        <span>{{result || (trace?.error?'第 '+trace.line+' 行 · '+trace.error:busy||'点行号设断点，按 Ctrl + Enter 运行。')}}</span>
      </div>
    </section>
    <footer>
      <div class="st-play">
        <button aria-label="回到起点" :disabled="!at" @click="seek(0)"><RotateCcw/></button>
        <button aria-label="上一步" :disabled="!at" @click="seek(at-1)"><ChevronLeft/></button>
        <button :aria-label="playing?'暂停':'播放'" class="st-start" :disabled="!!busy||!!trace?.error" @click="play"><Pause v-if="playing"/><Play v-else/></button>
        <button aria-label="单步" :disabled="!!busy||!!trace&&end" @click="trace?seek(at+1):execute(true)"><ChevronRight/></button>
        <button aria-label="跳到结尾" :disabled="end" @click="seek(length)"><StepForward/></button>
        <input type="range" aria-label="执行轨迹" :min="0" :max="length||1" :disabled="!length" :value="at" @input="seek(Number(($event.target as HTMLInputElement).value))"/>
        <span>{{at}} / {{length}}</span>
        <select v-model.number="speed" aria-label="播放速度"><option v-for="rate in [0.25,0.5,1,2,4,8]" :key="rate" :value="rate">{{rate}}×</option></select>
        <button class="st-save" aria-label="保存到研究档案" :disabled="!length||!!trace?.error||saved" @click="save">
           <Check v-if="saved"/><Bookmark v-else/><span>{{saved?'已记录':'存入档案'}}</span>
        </button>
      </div>
      <p role="status" :class="{fault:!!trace?.error}">{{note}}</p>
    </footer>
  </div>
</dialog>
</Teleport>
</template>
