<script setup lang="ts">
import {ref,onMounted,onBeforeUnmount,nextTick} from 'vue'
import {missions,preloadStages,classics as defaults,voyageURL} from './voyage/catalog'
import {localLearningKey} from './learning-scope'
import {restorePilot,download,getLearning} from './learning-store'
import {flushLearning} from './learning-flush'
import {bookChat} from './ebook-chat'
import {account} from './plex-client'
const slots=ref([...defaults])
const selected=ref(6)
try{const old=JSON.parse(localStorage.getItem(localLearningKey('voyage-pins'))||'null');if(Array.isArray(old)&&old.length===4&&new Set(old).size===4&&old.every(i=>Number.isInteger(i)&&missions[i]))slots.value=old}catch{}
async function pinScenes(){
 if(new Set(slots.value).size!==4){note.value='请为四个展位选择不同任务';return}
 localStorage.setItem(localLearningKey('voyage-pins'),JSON.stringify(slots.value))
 window.dispatchEvent(new Event('plex-voyage-pins'));note.value='已更新本机汇报账号的展品'
}
import {computed,watch} from 'vue'
import {projection,reducedMotion} from './paper/projection'
import {useDirector} from './paper/director'
import FilmCurtain from './paper/FilmCurtain.vue'
import {Clapperboard, Aperture, Scan, Focus, Timer, RotateCw, Flag,Maximize,Minimize} from 'lucide-vue-next'
import {audible,setSound} from './paper/sound'
import {library} from './library'
import {useRoute} from 'vitepress'
import {ArrowUpRight,ChevronLeft,ChevronRight,X,Play,Check,Orbit} from 'lucide-vue-next'
import hashPreview from './voyage/previews/show-6.jpg'
import treePreview from './voyage/previews/show-7.jpg'
import queenPreview from './voyage/previews/show-13.jpg'
import cargoPreview from './voyage/previews/show-14.jpg'
import ringPreview from './voyage/previews/show-4.jpg'
const props=defineProps<{present:(id:number,url:string)=>Promise<void>}>()
const route=useRoute()
const showcase=[
 {id:6,name:'消失的十一号',subject:'哈希表',image:hashPreview,tip:'先清空 6 号找 11，再留下删除标记，比较探测器在哪里停下。'},
 {id:7,name:'失衡的轨道电梯',subject:'二叉搜索树',image:treePreview,tip:'让 10 号舱左旋，再搜索 30 号。请大家数数，少经过了几层？'},
 {id:13,name:'月面信标禁区',subject:'回溯',image:queenPreview,tip:'先试第 1、3 列，遇到死路后撤回。再按 2、4、1、3 列依次摆放。'},
 {id:14,name:'最后十吨',subject:'整件装舱',image:cargoPreview,tip:'先试最贵的甲，再清空货舱换成乙和丙，比较总价值。'},
 {id:4,name:'约瑟夫环',subject:'数组与链表',image:ringPreview,tip:'请观众猜谁先登艇，点选一名探险员。开始报数，看看谁留到最后。'}
]
const current=computed(()=>showcase.findIndex(x=>route.path.replace(/\.html$/,'')===voyageURL(x.id).split('#')[0]))
const {visit,leave,interrupt,idle,cinema,film,selected:projected,previous,changeLens,clock,repeatCue,end,interact}=useDirector(showcase,props.present,()=>{open.value=false})
const lenses=['front','detail','above'] as const
const preview=ref(0)
const focusItem=computed(()=>showcase[preview.value])
const warmed=ref(false),tab=ref<HTMLButtonElement>(),tools=ref(false)
const binary='/read/chapter_searching/binary_search#bs-sky-left@0'
const scenes=[
 ['星轨书库','/'],['翻开教材','/read/cover'],['章节星系','/library/plex-programming/contents'],
 ['三门问题',voyageURL(0)],['星际配送',voyageURL(9)],['星舰分治',voyageURL(12)],
 ['小 E 答疑',binary,'7'],['学习档案',binary,'8']
]
const open=ref(false),active=ref(sessionStorage.getItem('plex-stage')==='yes'),valid=ref(true),busy=ref(false)
const note=ref(''),checks=ref<string[]>([]),backup=ref(false)
const tips=showcase.map(x=>x.name+' · '+x.tip)
watch(open,show=>{
 if(show){
  preview.value=Math.max(current.value,0)
  tools.value=false
  backup.value=false
  note.value=''
  checks.value=[]
 }
})
function close(){
 open.value=false
 if(cinema.value){interact();document.querySelector<HTMLElement>('#plex-cinema .paper-spread')?.focus({preventScroll:true})}
 else tab.value?.focus({preventScroll:true})
}
async function authorized(){
 const ok=account()?.username==='GeniusPilot'&&(await fetch('/__plex/demo-records',{cache:'no-store'})).ok
 if(!ok){leave();valid.value=false;open.value=false;active.value=false;sessionStorage.removeItem('plex-stage')}
 return ok
}
async function windowClear(){window.dispatchEvent(new Event('plex-reset-dialogue'));note.value='本次聊天已清空'}
function toggle(){if(active.value)leave();active.value=!active.value;sessionStorage.setItem('plex-stage',active.value?'yes':'no')}
async function launch(i:number){
 await run(async()=>{
  leave()
  const [,url,action]=scenes[i]
  await flushLearning()
  if(!active.value)toggle()
  if(action)sessionStorage.setItem('pilot-action',action)
  if(location.pathname===url.split('#')[0]){
   history.replaceState(history.state,'',url)
   location.reload()
  }else location.assign(url)
 })
}
function finish(){
 if(!film.value)void run(async()=>{if(!active.value)toggle();await flushLearning();await end()})
}
function showLab(id:number,mode:'plain'|'opening'|'cinema'='plain'){
 return run(async()=>{
  if(!active.value)toggle()
  await visit(id,voyageURL(id),current.value,mode)
 })
}
function step(delta:number){
 const i=current.value<0?(delta>0?0:showcase.length-1):(current.value+delta+showcase.length)%showcase.length
 void showLab(showcase[i].id)
}
function key(e:KeyboardEvent){
 if(!valid.value||e.defaultPrevented||e.repeat||e.isComposing)return
 if(film.value){
   if(['Escape','Space','Enter'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();interrupt()}
   return
 }
 if(e.code==='Escape'&&cinema.value&&!open.value){
   if(document.querySelector('#plex-cinema :is(.vx-panel,.chronograph,.lab-journal,.vx-map,.dc-log,.cq-panel,.w-panel),dialog:modal'))return
   e.preventDefault();e.stopImmediatePropagation();leave();return
 }
 if(e.code==='Escape'&&open.value){
   e.preventDefault();e.stopImmediatePropagation();close();return
 }
 if(!e.altKey||!e.shiftKey||e.ctrlKey||e.metaKey)return
 if(e.code==='KeyP'){
  e.preventDefault();e.stopImmediatePropagation()
  if(open.value)close();else open.value=true
  return
 }
 if(!active.value||(e.target as Element)?.closest?.('input,textarea,select,[contenteditable],.cm-editor'))return
 if(e.code==='KeyC'||e.code==='KeyF'){
  e.preventDefault();e.stopImmediatePropagation()
  if(e.code==='KeyF')finish()
  else if(cinema.value)leave()
  else void showLab(showcase[Math.max(0,current.value)].id,'cinema')
  return
 }
 const pos=/^(Digit|Numpad)[1-5]$/.test(e.code)?Number(e.code.slice(-1))-1:-1
 if(pos<0&&e.code!=='ArrowRight'&&e.code!=='ArrowLeft')return
 e.preventDefault();e.stopImmediatePropagation()
 if(pos>=0)void showLab(showcase[pos].id)
 else step(e.code==='ArrowRight'?1:-1)
}
async function run(fn:()=>Promise<void>){
 if(busy.value||!valid.value)return
 busy.value=true
 try{if(await authorized())await fn()}
 catch(e){
  open.value=true
  await nextTick()
  note.value=e instanceof Error?e.message:'连接失败，请检查本机服务。'
 }finally{busy.value=false}
}
async function check(){
 checks.value=[];note.value='正在检查设备并用一道二分查找问题测试模型…'
 const gl=document.createElement('canvas').getContext('webgl2')
 checks.value.push(gl?'WebGL 2 可用':'请使用简化目录');gl?.getExtension('WEBGL_lose_context')?.loseContext()
 const mic=await navigator.mediaDevices?.enumerateDevices().catch(()=>[])
 checks.value.push(mic?.some(d=>d.kind==='audioinput')?'检测到麦克风':'未检测到麦克风')
 const reply=await bookChat({request_id:crypto.randomUUID(),message:'请用一句话说出二分查找的前提。'},AbortSignal.timeout(30000),()=>{})
 checks.value.push(reply.source?.startsWith('llm')?'模型已响应':'服务已响应 · '+reply.source);note.value=reply.reply.slice(0,110)
}
async function warm(){
 note.value='正在准备五个实验的书页和插图…'
 warmed.value=false
 await Promise.all([
  ...[library.books[0].cover!,new URL('./paper/midnight.webp',import.meta.url).href].map(src=>{const img=new Image();img.src=src;return img.decode()}),
  preloadStages(),import('./voyage/Voyage.vue'),import('./paper/Ring.vue'),import('./paper/ring-model'),
  ...showcase.map(async x=>{
   const preview=new Image();preview.src=x.image
   const r=await fetch('/book/pages/'+missions[x.id].section+'.json')
   if(!r.ok)throw Error('预加载失败 · '+x.name)
   await Promise.all([r.json(),preview.decode()])
  }),
  ...[new URL('./paper/ring-sky.webp',import.meta.url),new URL('./voyage/shuttle.png',import.meta.url),
      new URL('./voyage/relay.webp',import.meta.url),new URL('./voyage/port.webp',import.meta.url)].map(url=>{
      const img=new Image();img.src=url.href;return img.decode()
  })
 ])
 warmed.value=true
 note.value='五个实验的书页和插图已就绪'
}
async function recover(){
 const copy=await getLearning('pilot-recovery',null)
 if(!copy){note.value='尚未执行过恢复操作';return}
 download('GeniusPilot-recovery.json',JSON.stringify(copy));note.value='已导出上次恢复前的备份'
}
async function reset(){
 if(!confirm('将下载当前汇报账号的备份，并恢复此浏览器中的初始学习记录。继续吗？'))return
 await flushLearning();await restorePilot();window.dispatchEvent(new Event('plex-reset-dialogue'));location.replace('/')
}
onMounted(async()=>{
 window.addEventListener('keydown',key,true)
 const action=sessionStorage.getItem('pilot-action');sessionStorage.removeItem('pilot-action')
 if(!action||!active.value)return
 await nextTick()
 for(let n=0;n<100;n++){
 await new Promise(r=>setTimeout(r,120))
 if(!document.querySelector('.book-host .bs-sky-left,.study-reader')||document.querySelector('.book-holder.loading'))continue
 if(action==='7')window.dispatchEvent(new Event('plex-pet-open'))
 else document.querySelector<HTMLButtonElement>('.bottom-progress')?.click()
 return
 }
 note.value='请等待书页加载后手动打开工具';open.value=true
})
onBeforeUnmount(()=>window.removeEventListener('keydown',key,true))
</script>
<template>
 <Teleport to="body">
  <div v-if="valid" class="pilot">
   <FilmCurtain v-if="film" :phase="film" :scene="projected" :from="previous" :labs="showcase" @skip="interrupt"/>
   <nav v-if="cinema&&!film&&!open" class="film-desk" aria-label="放映控制" :class="{expired:idle}" @keydown.stop @pointerenter="interact">
    <button aria-label="上一站" :disabled="busy" @click="step(-1)"><ChevronLeft/></button>
    <button class="film-station" title="选择实验" aria-label="选择实验" @click="open=true"><small>0{{current+1}}</small>{{projected.name}}</button>
    <button aria-label="下一站" :disabled="busy" @click="step(1)"><ChevronRight/></button>
    <button v-for="(label,i) in ['全景','特写','俯视']" :key="label" :aria-label="label" :title="label" :aria-pressed="projection.lens===lenses[i]" @click="changeLens(lenses[i])">
     <component :is="[Scan,Focus,Aperture][i]"/><span>{{label}}</span>
    </button>
    <button aria-label="时间机器" title="时间机器" @click="clock"><Timer/><span>回放</span></button>
    <button v-if="!reducedMotion()" aria-label="重放展开" title="重放展开动画" @click="repeatCue"><RotateCw/></button>
    <button aria-label="播放片尾" title="播放片尾" @click="finish"><Flag/><span>片尾</span></button>
    <button aria-label="退出影院" title="退出影院 · Esc" @click="leave"><Minimize/><span>退出</span></button>
   </nav>
   <button ref="tab" class="pilot-tab" :aria-expanded="open" aria-controls="pilot-room" title="打开汇报台 · Alt + Shift + P" @click="open=!open">
    <Orbit :size="15"/>{{active?'汇报中':'汇报台'}}<span v-if="active&&current>=0">{{current+1}}/5</span>
   </button>
   <template v-if="open">
    <div class="pilot-shade" @click="close"></div>
    <section id="pilot-room" class="pilot-room" aria-label="汇报控制台" @keydown.stop :aria-busy="busy">
     <header>
      <div><strong>PLEX</strong><span>汇报台</span></div>
      <button class="pilot-toggle" :aria-pressed="active" @click="toggle" :disabled="busy">{{active?'退出':'开启'}}演示模式</button>
      <button class="pilot-x" @click="close" aria-label="关闭汇报台"><X :size="18"/></button>
     </header>
     <div class="pilot-deck">
      <div class="pilot-visual">
       <button class="pilot-print" :data-scene="focusItem.id" :aria-label="'演示'+focusItem.name" @click="showLab(focusItem.id)" :disabled="busy">
        <img :key="focusItem.id" :src="focusItem.image" alt="" />
       </button>
       <div class="pilot-caption">
        <span>第 {{focusItem.id}} 章　/　{{focusItem.subject}}</span>
        <b>{{focusItem.name}}</b>
        <p>{{focusItem.tip}}</p>
       </div>
      </div>
      <div class="pilot-lineup">
       <div class="pilot-label"><span>精选实验</span><span>点击直达正文</span></div>
       <nav aria-label="精选实验">
        <button v-for="(lab,i) in showcase" :key="lab.id" :data-pilot-lab="lab.id" :class="{preview:i===preview}" :aria-current="i===current?'location':undefined" :disabled="busy"
          @pointerenter="preview=i" @focus="preview=i" @click="showLab(lab.id)">
         <span class="pilot-n">0{{i+1}}</span>
         <span><b>{{lab.name}}</b><small>{{lab.subject}}</small></span>
         <ArrowUpRight :size="15"/>
        </button>
       </nav>
      </div>
     </div>
     <div class="pilot-controls">
      <button class="pilot-primary" :disabled="busy" @click="showLab(showcase[0].id,'opening')"><Play :size="14" fill="currentColor"/>从头演示</button>
      <button @click="step(-1)" :disabled="busy" aria-label="上一站"><ChevronLeft :size="16"/>上一站</button>
      <button @click="step(1)" :disabled="busy" aria-label="下一站">下一站<ChevronRight :size="16"/></button>
      <div class="film-tools">
       <button class="film-direct" :disabled="busy" @click="cinema?leave():showLab(focusItem.id,'cinema')" title="Alt + Shift + C"><component :is="cinema?Minimize:Maximize"/>{{cinema?'退出影院':'影院放映'}}</button>
       <button :aria-pressed="audible" @click="setSound(!audible)">音效{{audible?'开':'关'}}</button>
       <button class="film-end" :disabled="busy" @click="finish" title="Alt + Shift + F"><Clapperboard/>片尾</button>
      </div>
      <button @click="run(warm)" :disabled="busy" class="pilot-warm"><Check v-if="warmed" :size="15"/>{{warmed?'已预加载':'预加载实验'}}</button>
     </div>
     <div class="pilot-help"><span>演示中按 <kbd>Alt</kbd> + <kbd>Shift</kbd> 再按 <kbd>1–5</kbd> 直达，<kbd>←</kbd> <kbd>→</kbd> 切换</span>
      <button :aria-expanded="tools" @click="tools=!tools">{{tools?'收起':'更多'}}{{tools?' −':' ＋'}}</button>
     </div>
     <p role="status" v-if="note">{{note}}</p>
     <div class="pilot-tools" v-if="tools">
      <nav aria-label="其他场景"><button v-for="([title],i) in scenes" :key="title" @click="launch(i)">{{title}}</button></nav>
      <details class="pilot-voyage"><summary>远征实验 · 选展与跳转</summary>
       <select v-model="selected" aria-label="选择远征任务"><option v-for="m in missions" :value="m.id" :key="m.id">{{m.folio}} · {{m.label}}</option></select>
       <button @click="showLab(selected)">打开任务</button>
       <label v-for="(_,i) in slots" :key="i">展位 {{i+1}} <select v-model="slots[i]"><option v-for="m in missions" :key="m.id" :value="m.id">{{m.label}}</option></select></label>
       <button @click="slots=[...defaults]">经典四瓶</button><button @click="run(pinScenes)">保存展位</button>
      </details>
      <footer :inert="busy">
       <button @click="run(check)">设备与模型实测</button><button @click="backup=!backup">备用讲解</button>
       <button @click="run(windowClear)">清空临时聊天</button><button @click="run(reset)">备份并恢复初始记录</button><button @click="run(recover)">导出上一次备份</button>
      </footer>
      <p v-if="checks.length">{{checks.join('　·　')}}</p>
      <div v-if="backup"><p v-for="t in tips" :key="t">{{t}}</p></div>
     </div>
    </section>
   </template>
  </div>
 </Teleport>
</template>
<style src="./pilot.css"></style>
<style src="./paper/cinema.css"></style>
