<script setup lang="ts">
import {ref,shallowRef,watch,onMounted,onBeforeUnmount,nextTick} from 'vue'
import {X} from 'lucide-vue-next'
import Robot from '../HandbookRobot.vue'
import {getLearning} from '../learning-store'
import {petHost} from '../pet-host'
import {readScene,type LiveStep,type Cue} from './live-cues'
import {reducedMotion} from './projection'
import {nudge} from '../fieldbook/tutoring'
const props=defineProps<{id:number;paused:boolean}>()
const emit=defineEmits<{guide:[]}>()
const layer=ref<HTMLElement>(),cue=shallowRef<Cue>()
const point=ref({x:101,y:406})
const focus=ref<{x:number;y:number}|undefined>()
const muted=ref(true),quiet=ref(false),mutedMotion=ref(false)
let timer=0,revision=0,observer:ResizeObserver|undefined
// Replay only the route the student has actually visited. Never reveal a
// correct search path or a future legal square in challenge mode.
const route=ref<HTMLElement>(),walking=ref(false)
let prior:number[]=[],flight:Animation|undefined
function follow(d:LiveStep) {
  const state=d.step.state
  if(!petHost.allowMotion||mutedMotion.value||reducedMotion()||!Array.isArray(state?.path))return 0
  const search=d.id===7&&state.keys
  const backtrack=d.id===13&&state.kind==='queen'
  if(!search&&!backtrack)return 0
  const keys:number[]=search?state.path:state.path.map((v:number,i:number)=>i*state.size+v)
  const reverse=backtrack&&keys.length<prior.length&&d.step.text.startsWith('回到')
  const path=reverse?[...prior.slice(Math.max(0,keys.length-1))].reverse():keys
  prior=keys.slice()
  if(!path.length || d.step.outcome==='mistake'||!layer.value||layer.value.clientWidth<700)return 0
  if(search&&!d.step.text.startsWith('访问 '))return 0
  const points=path.slice(-8).map(k=>'[data-voyage-act="'+(search?'node':'queen-')+k+'"]')
  const duration=320+Math.min(1250,points.length*275)
  const seq=revision
  walking.value=true
  void nextTick().then(()=>{
    const el=layer.value,actor=route.value
    if(!el||!actor||seq!==revision)return
    const area=el.getBoundingClientRect()
    const frames:Keyframe[]=[]
    for(const key of points){
      const node=el.parentElement?.querySelector(key)
      if(!node)continue
      const r=node.getBoundingClientRect()
      if(!r.width||!r.height)continue
      // Fly beside each active node, leaving its label and hit area clear.
      const x=Math.max(0,Math.min(area.width-actor.offsetWidth,r.left-area.left-actor.offsetWidth+3))
      const y=Math.max(8,Math.min(area.height-actor.offsetHeight,r.top-area.top+r.height*.5-actor.offsetHeight*.78))
      frames.push({transform:'translate('+x+'px,'+y+'px)',opacity:1})
    }
    if(!frames.length){walking.value=false;return}
    const animation=flight=actor.animate([{...frames[0],opacity:0},...frames,{...frames[frames.length-1],opacity:0}],{duration,easing:'ease-in-out'})
    animation.onfinish=()=>{if(revision===seq)walking.value=false}
  })
  return duration
}
function dismiss(){
  flight?.cancel();walking.value=false
  revision++;clearTimeout(timer);cue.value=undefined;focus.value=undefined
}
function sync(e:Event){muted.value=!!(e as CustomEvent).detail;if(muted.value)dismiss()}
function place(){
  const el=layer.value, target=cue.value?.target
  if(!el||!target)return
  const node=el.parentElement?.querySelector(target)
  if(!node||!node.getClientRects().length)return
  const r=el.getBoundingClientRect(),a=node.getBoundingClientRect()
  const origin=el.querySelector('.guide-tutor .handbook-robot')?.getBoundingClientRect()
  if(origin)point.value={x:1000*(origin.right-r.left)/r.width,y:600*(origin.top+origin.height*.62-r.top)/r.height}
  const x=100*(a.x+a.width/2-r.left)/r.width, y=100*(a.y+a.height/2-r.top)/r.height
  if(x>0&&x<100&&y>0&&y<100)focus.value={x,y}
}
function listen(e:Event){
  const d=(e as CustomEvent<LiveStep>).detail
  if(d.id!==props.id)return
  dismiss()
  if(!d.proactive||d.challenge||muted.value||quiet.value||props.paused||document.hidden||petHost.open||!petHost.visible)return
  const delay=follow(d)
  const next=readScene(d)
  if(!next)return
  const seq=revision
  timer=window.setTimeout(async()=>{
    if(seq!==revision||document.hidden||petHost.open||props.paused)return
    cue.value=next
    await nextTick()
    if(seq!==revision)return
    place()
    if(!mutedMotion.value)window.setTimeout(()=>{if(seq===revision)place()},420)
    timer=window.setTimeout(dismiss,7600)
  },delay|| (d.id===4?460:320))
}
function demo(){dismiss();window.dispatchEvent(new CustomEvent('plex-tutor',{detail:props.id}))}
function more(){dismiss();emit('guide')}
function hush(){quiet.value=true;dismiss()}
function intercept(e:Event){
 if(!cue.value||!(e.target instanceof Element)||e.target.closest('.live-guide'))return
 if(e.target.closest('.paper-spread button,.paper-spread [role=button],.paper-spread input'))dismiss()
}
watch(()=>props.paused||petHost.open,blocked=>{if(blocked)dismiss()})
onMounted(()=>{
 void getLearning('prompt:disabled',false).then(v=>muted.value=v).catch(()=>{})
 mutedMotion.value=reducedMotion()
 window.addEventListener('plex-prompt-setting',sync)
 window.addEventListener('plex-live-step',listen)
 window.addEventListener('click',intercept,true)
 observer=new ResizeObserver(place)
 if(layer.value)observer.observe(layer.value)
})
onBeforeUnmount(()=>{
 dismiss();observer?.disconnect()
 window.removeEventListener('plex-prompt-setting',sync)
 window.removeEventListener('plex-live-step',listen)
 window.removeEventListener('click',intercept,true)
})
</script>
<template>
 <div class="live-guide" :data-lab-guide="id" ref="layer" :class="{'has-cue':cue}" aria-live="polite">
  <div v-if="walking" ref="route" class="e-lab-walk" aria-hidden="true"><Robot state="fly"/></div>
  <template v-if="cue">
   <svg v-if="focus" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
    <path :d="'M '+point.x+' '+point.y+' Q '+(point.x+focus.x*10)/2+' '+(focus.y*6+point.y)/2*.8+' '+focus.x*10+' '+focus.y*6" stroke="#412a1199" stroke-width="4" fill="none"/>
    <path :d="'M '+point.x+' '+point.y+' Q '+(point.x+focus.x*10)/2+' '+(focus.y*6+point.y)/2*.8+' '+focus.x*10+' '+focus.y*6" stroke="#ffdd7a" stroke-width="2" stroke-dasharray="7 5" fill="none"/>
    <circle :cx="focus.x*10" :cy="focus.y*6" r="13" fill="none" stroke="#ffd56d" stroke-width="4"/>
   </svg>
   <div class="guide-tutor" :data-mood="cue.mood">
    <Robot :state="cue.mood" :paused="mutedMotion"/>
    <aside @pointerdown.stop @keydown.stop>
     <button class="guide-close" aria-label="收起小 E 提示" @click="dismiss"><X :size="14"/></button>
     <p>{{nudge(id)||cue.text}}</p>
     <button @click="more">{{id===4?'一起复盘':'继续问小 E'}} ↗</button>
     <button @click="demo">看演示</button>
     <button @click="hush">本页不再提示</button>
    </aside>
   </div>
  </template>
 </div>
</template>
<style>
.live-guide{position:absolute;inset:0;z-index:33;pointer-events:none}
.live-guide .e-lab-walk{position:absolute;top:0;left:0;width:clamp(42px,6cqw,77px);aspect-ratio:5/6;pointer-events:none;opacity:0;filter:drop-shadow(0 3px 3px #0316386b)}
.live-guide .e-lab-walk .handbook-robot{height:100%}
body:has(.live-guide .e-lab-walk) .ebook-pet:not(:has(.tools-open)){visibility:hidden}
.live-guide>svg{position:absolute;width:100%;height:100%;filter:drop-shadow(0 1px 3px #59351266)}
.live-guide .guide-tutor{position:absolute;bottom:26%;left:2%;width:clamp(155px,21cqw,285px);display:grid;justify-items:start}
.live-guide .guide-tutor .handbook-robot{width:clamp(66px,10cqw,144px);height:clamp(78px,12cqw,174px);margin:0 0 -7% 10%;filter:drop-shadow(0 6px 5px #3b1f1738);z-index:1}
.live-guide aside{position:relative;pointer-events:auto;background:#fff6e6f7;box-shadow:0 5px 18px #34180730,inset 0 0 0 3px #f7ead1;border:1px solid #b1884b;border-radius:9px;padding:10px 11px 6px;width:100%;font:600 clamp(12px,1.18cqw,18px)/1.55 var(--paper-serif);color:#0c2b53}
.live-guide aside p{margin:2px 12px 4px 0}
.live-guide aside button{background:none;color:#774815;border:0;font:600 clamp(11px,.98cqw,14px)/1.6 "Noto Sans SC",sans-serif;cursor:pointer;margin:1px 10px 0 0;padding:1px 0}
.live-guide aside button:hover{text-decoration:underline}
.live-guide aside .guide-close{position:absolute;right:1px;top:0;margin:0;padding:4px}
body:has(.live-guide.has-cue) .ebook-pet:not(:has(.tools-open)){visibility:hidden}
.paper-live:has(.chronograph,.vx-panel,.vx-map,.lab-journal) .live-guide{display:none}
@container paper (min-width:691px){
 .live-guide[data-lab-guide="7"] .guide-tutor{bottom:45%;left:2.5%;width:24%}
 .live-guide[data-lab-guide="7"] .guide-tutor .handbook-robot{position:absolute;margin:0;width:8cqw;height:10cqw;bottom:0;left:97%}
 .live-guide[data-lab-guide="7"] .guide-tutor aside{translate:0 -48%}
 .paper-live:has(.live-guide[data-lab-guide="7"].has-cue) .w-copy p{visibility:hidden}
}
@container paper (max-width:690px){
 .live-guide .guide-tutor{bottom:auto;top:76px;left:2%;width:93%;grid-template-columns:50px 1fr;align-items:center}
 .live-guide .guide-tutor .handbook-robot{margin:0;width:54px;height:64px}
 .live-guide aside{padding:6px 7px}
 .live-guide>svg{display:none}
}
@media(prefers-reduced-motion:no-preference){
 .live-guide .guide-tutor{animation:guide-soar .38s cubic-bezier(.18,.75,.24,1)}
 .live-guide>svg path{animation:guide-line 1.5s linear infinite}
}
@keyframes guide-soar{from{opacity:0;transform:translate(-40%,20%) rotate(-8deg)}}
@keyframes guide-line{to{stroke-dashoffset:-48}}
</style>
