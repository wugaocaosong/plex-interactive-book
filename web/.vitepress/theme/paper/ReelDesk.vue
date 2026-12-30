<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, watch, nextTick} from 'vue'
import {useRouter} from 'vitepress'
import {Play, Pause, X, SkipBack, SkipForward, RotateCcw, Maximize, List, ChevronLeft, ArrowUpRight} from 'lucide-vue-next'
import {voyageURL} from '../voyage/catalog'
import type {PilotCue} from '../pet-path'
import {flushLearning} from '../learning-flush'
import {classroomPaused} from '../classroom/state'
import {previewStep,setPreview} from './reel-demo'
import {reducedMotion} from './projection'
import {missionKind} from './leaves'
import {close, lens} from '../fieldbook/hub'
import MuseumVial from '../MuseumVial.vue'
import {reelStops as stops,stamp,elapsedFor,stopTime} from './reel'
import './reel.css'

const props=defineProps<{
 authorize:()=>Promise<void>
 cuePet:(cue:PilotCue,url:string,signal:AbortSignal)=>Promise<void>
 cueTools:(mode:'board'|'journey'|'close')=>Promise<void>
 present:(id:number,url:string)=>Promise<void>
 binary:string
 preload:()=>Promise<void>
}>()
const emit=defineEmits<{back:[console:boolean]}>()
const router=useRouter()
const stage=ref(-1),running=ref(false),busy=ref(false),elapsed=ref(0),quiet=ref(false)
const fault=ref(''),preview=ref(0),prepared=ref(false),ready=ref(false)
const current=computed(()=>stops[Math.max(stage.value,0)])
const clock=computed(()=>elapsedFor(stage.value,elapsed.value))
const home=ref<HTMLButtonElement>()
const curtain=ref(false)
let last=0,frame=0,timeout=0,ownsFullscreen=false,disposed=false
let request:AbortController|undefined
function reveal(){
  quiet.value=false;clearTimeout(timeout)
  if(running.value&&matchMedia('(hover:hover)').matches)timeout=window.setTimeout(()=>quiet.value=true,2800)
}
function pause(){
  running.value=false
  reveal()
}
function toggle(){
  if(running.value){pause();return}
  if(busy.value||stage.value<0||fault.value||classroomPaused.value)return
  running.value=true
  last=performance.now()
  reveal()
}
function visibility(){
  if(document.hidden)pause()
}
let shot=-1,manual=false
function resetPreview(){
  setPreview('',-1)
  shot=-1
}
function tick(now:number){
  if(!running.value||busy.value||stage.value<0||disposed)return
  elapsed.value+=Math.max(0,Math.min(.5,(now-last)/1000))
  last=now
  const step=previewStep(current.value.key,elapsed.value)
  if(!manual&&step>=0&&step!==shot&&!reducedMotion()){
    shot=step
    setPreview(current.value.key,step)
  }
  if(elapsed.value>=current.value.seconds){
    if(stage.value>=stops.length-1)void exit(true)
    else void go(stage.value+1)
    return
  }
  frame=requestAnimationFrame(tick)
}
watch([running,busy],()=>{
  cancelAnimationFrame(frame)
  if(running.value&&!busy.value){last=performance.now();frame=requestAnimationFrame(tick)}
},{flush:'sync'})
watch(classroomPaused,v=>{if(v){pause();request?.abort()}})
function setScene(i:number){
 const root=document.documentElement
 if(i>=0)root.dataset.reel=stops[i].key
 else delete root.dataset.reel
}
async function waitFor(selector:string,signal:AbortSignal){
 const end=performance.now()+15000
 while(!signal.aborted){
   if([...document.querySelectorAll<HTMLElement>(selector)].some(e=>e.getClientRects().length))return
   if(performance.now()>end||document.querySelector('.reader-error'))throw Error('这一站加载较慢，可以重试或跳到下一站。')
   await new Promise(resolve=>setTimeout(resolve,60))
 }
 signal.throwIfAborted()
}
async function scene(i:number,signal:AbortSignal,from:number){
 const key=stops[i].key
 if(lens.value)close()
 document.querySelector<HTMLButtonElement>('.paper-expanded .paper-zoom')?.click()
 await flushLearning()
 signal.throwIfAborted()
 if(from===8||from===9||document.querySelector('.board-window,.navigation-dialog,.content-dialog'))await props.cueTools('close')
 signal.throwIfAborted()
 if(key==='library'){
   await router.go('/library/')
   await waitFor('.galaxy-canvas[data-surfaces=ready],.edition-cover:enabled,.static-book',signal)
 }else if(key==='book'){
   await router.go('/read/cover')
   await waitFor('.cover-scene .cover-book',signal)
 }else if(key==='orbit'){
   await router.go('/library/plex-programming/contents')
   await waitFor('.solar-directory[data-ready=true],.solar-catalog,.solar-directory[data-simple=true]',signal)
 }else if(key==='pet'||key==='search'){
   // Let the same live question continue across the two consecutive stops.
   if(!(from===3&&key==='search'&&document.querySelector('.pet-question'))){
     await props.cuePet(key==='pet'?'sequence':'visit',props.binary,signal)
   }
   if(key==='search')await waitFor('.pet-question',signal)
 }else if(key==='board'||key==='journey'){
   if(!document.querySelector('.book-host .book-leaf[aria-hidden=false] .bs-sky-left,.study-article[data-section="chapter_searching/binary_search"]')){
     await router.go(props.binary)
     await waitFor('.book-host .book-leaf[aria-hidden=false] .bs-sky-left,.study-article[data-section="chapter_searching/binary_search"]',signal)
   }
   signal.throwIfAborted()
   await props.cueTools(key)
   await waitFor(key==='board'?'.blackboard-canvas':'.journey',signal)
 }else if(key!=='outro'){
   const id=key==='doors'?0:key==='ring'?4:9
   await props.present(id,voyageURL(id))
   await waitFor('.paper-ready.paper-'+missionKind(id)+' .paper-live',signal)
 }
}
async function go(index:number,play=running.value){
 if(busy.value||classroomPaused.value||index<0)return
 if(index>=stops.length){await exit(true);return}
 resetPreview()
 manual=false
 request?.abort()
 const local=new AbortController()
 const signal=local.signal
 request=local
 const from=stage.value
 busy.value=true
 running.value=play
 fault.value=''
 elapsed.value=0
 stage.value=index
 setScene(index)
 curtain.value=!reducedMotion()&&from!==index&&!(from===3&&index===4)
 reveal()
 try{
   await props.authorize()
   signal.throwIfAborted()
   if(curtain.value)await new Promise(resolve=>setTimeout(resolve,190))
   signal.throwIfAborted()
   await scene(index,signal,from)
   signal.throwIfAborted()
   if(!ready.value && index===0)void prepare()
   await nextTick()
 }catch(e){
   if(!signal.aborted){pause();fault.value=e instanceof Error?e.message:'加载失败，请重试。'}
 }finally{
   if(request===local){
     busy.value=false
     curtain.value=false
     reveal()
   }
 }
}
async function prepare(){
 if(prepared.value||ready.value)return
 prepared.value=true
 try{await props.preload();ready.value=true}
 catch{ready.value=false}
 finally{prepared.value=false}
}
function start(full=false){
 if(full&&!document.fullscreenElement&&document.fullscreenEnabled){
  void document.documentElement.requestFullscreen().then(()=>{ownsFullscreen=true}).catch(()=>{})
 }
 void go(0,true)
}
function clear(){
  resetPreview()
  pause()
  request?.abort()
  request=undefined
  busy.value=false
  curtain.value=false
  setScene(-1)
  if(ownsFullscreen&&document.fullscreenElement===document.documentElement)void document.exitFullscreen().catch(()=>{})
  ownsFullscreen=false
}
async function exit(toDesk:boolean){
 const old=stage.value
 clear()
 stage.value=-1
 fault.value=''
 if(old===8||old===9){
   try{await props.cueTools('close')}catch{fault.value='书页仍在保存，可稍后返回。'}
 }
 if(!toDesk)emit('back',false)
 else {await nextTick();home.value?.focus({preventScroll:true})}
}
function key(e:KeyboardEvent){
 if(e.isComposing||e.repeat||e.defaultPrevented||e.ctrlKey||e.metaKey)return
 if(!e.altKey&&running.value&&stage.value>=0&&['Enter','Space','ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.code)
   &&(e.target as Element)?.closest?.('button,input,select,textarea,[contenteditable],[role="button"]')
   &&!(e.target as Element).closest('.reel-controller')){
   touch(e)
   return
 }
 const shortcut=e.altKey&&e.shiftKey
 if(e.code==='Escape'||(shortcut&&e.code==='KeyP')){
    if(document.querySelector('dialog:modal')&&!shortcut)return
    e.preventDefault();e.stopImmediatePropagation()
    if(shortcut){void exit(true).then(()=>emit('back',true))}
    else if(stage.value<0)emit('back',true)
    else void exit(false)
    return
 }
 if(!shortcut&&e.code==='Space'&&stage.value>=0&&!(e.target as Element)?.closest('button,input,textarea,[contenteditable]')){
    e.preventDefault();e.stopImmediatePropagation();toggle();return
 }
 if(stage.value<0||busy.value||!shortcut||classroomPaused.value)return
 const digit=/^(Digit|Numpad)[0-9]$/.test(e.code)?Number(e.code.slice(-1)):-1
 if(digit<0&&!['Space','ArrowRight','ArrowLeft','KeyR','KeyF'].includes(e.code))return
 e.preventDefault();e.stopImmediatePropagation()
 if(digit>=0)void go((digit||10)-1)
 else if(e.code==='Space')toggle()
 else if(e.code==='KeyR')void go(stage.value)
 else if(e.code==='KeyF')void go(stops.length-1,true)
 else void go(stage.value+(e.code==='ArrowRight'?1:-1))
}
function touch(e:Event){
 if(stage.value<0||busy.value||(e.target as Element)?.closest('.reel-controller,.reel-title'))return
 if(running.value)pause()
 manual=true
}
onMounted(()=>{
 window.addEventListener('keydown',key,true)
 window.addEventListener('pointermove',reveal,{passive:true})
 window.addEventListener('pointerdown',touch,true)
 document.addEventListener('visibilitychange',visibility)
 home.value?.focus({preventScroll:true})
 void prepare()
})
onBeforeUnmount(()=>{
 disposed=true;clear();clearTimeout(timeout);cancelAnimationFrame(frame)
 window.removeEventListener('keydown',key,true)
 window.removeEventListener('pointermove',reveal)
 window.removeEventListener('pointerdown',touch,true)
 document.removeEventListener('visibilitychange',visibility)
})
</script>
<template>
 <section v-if="stage<0" class="pilot-shade reel-shade" @click.self="emit('back',true)">
  <section class="pilot-room reel-room" aria-label="作品精华" role="dialog" aria-modal="true">
   <header><button @click="emit('back',true)"><ChevronLeft :size="16"/>汇报台</button><span>PLEX</span>
   <button aria-label="关闭作品精华" @click="emit('back',false)"><X :size="17"/></button></header>
   <div class="reel-banner">
    <div class="reel-art"><MuseumVial :index="stops[preview].art"/></div>
    <div><h2>作品精华</h2><p>星轨编程　/　{{stamp(stopTime)}}</p>
     <div class="reel-actions"><button data-reel-play ref="home" :disabled="classroomPaused" @click="start()"><Play :size="16" fill="currentColor"/>开始放映</button>
     <button :disabled="classroomPaused" @click="start(true)"><Maximize :size="16"/>全屏</button></div>
    </div>
   </div>
   <nav aria-label="作品精华目录"><button v-for="(stop,index) in stops" :key="stop.key" :data-reel-stop="index"
     :disabled="classroomPaused" @focus="preview=index" @mouseenter="preview=index" @click="go(index,false)">
     <span>{{String(index+1).padStart(2,'0')}}</span>{{stop.label}}<ArrowUpRight :size="14"/></button>
   </nav>
   <footer><span aria-live="polite">{{fault||(classroomPaused?'课堂暂停中':ready?'素材已就绪':prepared?'正在预载…':'将按需加载')}}</span>
   <span>操作书页自动暂停　·　Alt + Shift + ← / → 切换</span></footer>
  </section>
 </section>
 <template v-else>
  <div v-if="current.key==='outro'" class="reel-title" :key="stage"><strong>PLEX</strong><span>把好奇心写成代码</span></div>
  <div class="reel-eclipse" :class="{visible:curtain}" aria-hidden="true"></div>
  <nav class="reel-controller" :class="{quiet:quiet&&!busy&&!fault&&running}" aria-label="作品精华放映控制" @pointerenter="reveal" @focusin="reveal" @keydown.stop @click.stop @pointerdown.stop>
    <p v-if="fault" role="alert">{{fault}}</p>
    <button aria-label="作品精华目录" @click="exit(true)"><List :size="17"/></button>
    <button aria-label="上一幕" :disabled="stage===0||busy" @click="go(stage-1)"><SkipBack :size="16"/></button>
    <button class="reel-play" :aria-label="running?'暂停放映':'继续放映'" :disabled="busy||!!fault||classroomPaused" @click="toggle"><Pause v-if="running" :size="18" fill="currentColor"/><Play v-else :size="18" fill="currentColor"/></button>
    <button aria-label="下一幕" :disabled="busy" @click="go(stage+1)"><SkipForward :size="16"/></button>
    <div class="reel-label"><b>{{current.label}}</b><time>{{busy?'就位中':stamp(clock)}}</time>
     <div><i :style="{width:clock/stopTime*100+'%'}"></i></div></div>
    <button aria-label="重播本幕" :disabled="busy" @click="go(stage)"><RotateCcw :size="16"/></button>
    <button aria-label="退出精华放映" @click="exit(false)"><X :size="18"/></button>
  </nav>
 </template>
</template>