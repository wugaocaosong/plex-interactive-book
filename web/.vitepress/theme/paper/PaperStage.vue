<script setup lang="ts">
import { computed, inject, shallowRef, ref, onMounted, onBeforeUnmount, watch, nextTick, defineAsyncComponent } from 'vue'
import { ArrowRight, Maximize2, Minimize2, Volume2, VolumeX } from 'lucide-vue-next'
import {pose} from './hinges'
import Rig from './Rig.vue'
import {launch,light,lens,snapshots,studios,type Tool} from '../fieldbook/hub'
import {classroomPaused} from '../classroom/state'
import { Timer,BookOpen,ChevronDown,Orbit,Scan,Code2,MessageCircle,NotebookPen } from 'lucide-vue-next'
import { type PaperKind, names, missionFor } from './leaves'
import {openCoach,sectionFor} from './coach'
import {projection,liveLabs,exitProjection} from './projection'
const LiveGuide=defineAsyncComponent(()=>import('./LiveGuide.vue'))
import { audible, setSound, sound } from './sound'
import {labNavigation} from '../voyage/navigation'
import {missions} from '../voyage/catalog'
import type {Pin,Result} from '../voyage/timeline'
import {getLearning,putLearning} from '../learning-store'
import '../voyage/voyage.css'
const props=defineProps<{kind:PaperKind; turn?:number; moving?:boolean; paused?:boolean; study?:boolean}>()
const emit=defineEmits<{ read:[]; zoom:[active:boolean] }>()
const LabReport=defineAsyncComponent(()=>import('./LabReport.vue'))
const journal=ref(false)
watch(()=>props.kind,()=>journal.value=false)
const scenes = {
  ring:defineAsyncComponent(()=>import('./Ring.vue')),
  doors:defineAsyncComponent(()=>import('./Doors.vue')),
  dispatch:defineAsyncComponent(()=>import('./Dispatch.vue')),
  merge:defineAsyncComponent(()=>import('./Merge.vue'))
}
const field=defineAsyncComponent(()=>import('./Field.vue'))
const scene=computed(()=>Object.hasOwn(scenes,props.kind)?scenes[props.kind as keyof typeof scenes]:field)
const stage=ref<HTMLElement>(),sheet=ref<HTMLDialogElement>()
const expanded=ref(false),visible=ref(!props.study),hidden=ref(false),rise=ref(0)
const mission=computed(()=>missionFor(props.kind))
const inCinema=computed(()=>projection.chapter>=0 && projection.chapter===mission.value && visible.value && !props.moving)
const nav=inject(labNavigation)
const advanced=ref(false), mapOpen=ref(false)
const inLab=computed(()=>mission.value>=0&&(!(props.kind in scenes)||advanced.value))
const Voyage=defineAsyncComponent(()=>import('../voyage/Voyage.vue'))
const book=ref<InstanceType<typeof Voyage>>(), pin=shallowRef<Pin>()
const original=shallowRef<{toggleClock?:()=>void;snapshot?:()=>{state:any;seed:number;challenge:boolean}}>()
const finished=shallowRef(new Set<number>())
watch([()=>nav?.requested.value,mission,visible],([req,n,vis])=>{
  if(!vis||!req||req.id!==n||!nav)return
  journal.value=false;mapOpen.value=false
  advanced.value=!!(req.pin||req.advanced)
  pin.value=req.pin
  nav.requested.value=undefined
},{immediate:true})
watch([mission,visible],([n,vis])=>{
  if(vis&&n>=0&&typeof window!=='undefined'&&!props.study&&props.kind in scenes)void putLearning('voyage-last',n).catch(()=>{})
},{immediate:true})
function swap(){pin.value=undefined;journal.value=false;advanced.value=!advanced.value}
async function chart(){
  journal.value=false
  mapOpen.value=true
  const rows=await getLearning<Result[]>('voyage-results',[])
  finished.value=new Set(rows.filter(x=>x.done).map(x=>x.chapter))
}
function change(id:number,p?:Pin){
  mapOpen.value=false
  if(inCinema.value)exitProjection()
  if(expanded.value)zoom(false)
  nav?.open(id,p)
}
const ready=ref(false)
let observer:IntersectionObserver|undefined
let frame=0
const menu=ref(false)
const paused=computed(()=>!!(classroomPaused.value || lens.value || menu.value || projection.curtain || props.paused || props.moving || hidden.value || (!visible.value && !expanded.value)))
const fold=computed(()=>Math.sin(Math.min(1,(props.turn||0)/.67)*Math.PI/2))
const unfold=computed(()=>Math.max(0,rise.value*(1-fold.value)))
const inspectable=computed(()=>liveLabs.includes(mission.value)&&!(advanced.value&&props.kind==='ring'))
const mechanical=computed(()=>inspectable.value&&!light.value)
const upright=pose(1)
const style=computed(()=>{
 const n=unfold.value,p=pose(n)
 return {'--open-back':p.back.rise/upright.back.rise,'--open-deck':p.deck.rise/upright.deck.rise,'--open-front':p.front.rise/upright.front.rise,
   '--hold':Math.min(1,n*3+.05),'--press':.72+.28*n,'--strut':Math.sin(n*Math.PI)*.86}
})
let glow=0
function tilt(e?:PointerEvent){
 if(!mechanical.value||e&&(paused.value||e.pointerType==='touch'||matchMedia('(prefers-reduced-motion: reduce)').matches))return
 cancelAnimationFrame(glow)
 glow=requestAnimationFrame(()=>{
  const el=sheet.value
  if(!el)return
  const r=el.getBoundingClientRect()
  if(!r.width||!r.height)return
  const x=e?(e.clientX-r.left)/r.width:.5,y=e?(e.clientY-r.top)/r.height:.5
  el.style.setProperty('--yaw',String(x*2-1));el.style.setProperty('--pitch',String(y*2-1));el.style.setProperty('--shine',x*100+'%')
 })
}
const snapshot=()=>inLab.value?book.value?.snapshot():original.value?.snapshot?.()
watch([mission,visible,ready],([id,vis,ok],_,cleanup)=>{
 if(!vis||!ok||id<0)return
 snapshots.set(id,snapshot)
 cleanup(()=>{if(snapshots.get(id)===snapshot)snapshots.delete(id)})
},{immediate:true})
function tools(t:Tool){
 menu.value=false
 const obj=snapshot()
 if(expanded.value)zoom(false)
 launch(t,mission.value,obj?.state,obj?.seed,obj?.challenge,sectionFor(props.kind))
}
function inspect(e:MouseEvent){
 if(!inspectable.value||paused.value||!(e.target instanceof Element)||e.target.closest('button,a,input,select,textarea,[role="button"],.vx-panel,.vx-map,.paper-bar,.live-guide'))return
 e.preventDefault();tools('inspect')
}
watch([mission,()=>props.moving,()=>props.paused],()=>menu.value=false)
function lift(){
  cancelAnimationFrame(frame)
  if(light.value||matchMedia('(prefers-reduced-motion: reduce)').matches){rise.value=1;return}
  const start=performance.now()
  const draw=(now:number)=>{
    const t=Math.max(0,Math.min(1,(now-start)/690))
    rise.value=1-Math.pow(1-t,3)
    if(t<1) frame=requestAnimationFrame(draw)
  }
  frame=requestAnimationFrame(draw)
}
function enter(){ready.value=true;lift()}
watch(inCinema,v=>{
  if(v&&expanded.value)zoom(false)
  if(v&&ready.value)lift()
})
watch(()=>projection.curtain,(v,was)=>{if(was&&!v&&ready.value&&!inCinema.value&&visible.value)lift()})
function visibility(){hidden.value=document.hidden}
function escape(e:KeyboardEvent){
  if(e.key==='Escape'&&menu.value){menu.value=false;e.stopPropagation();e.preventDefault();return}
  if(e.key==='Escape'&&mapOpen.value){mapOpen.value=false;e.stopPropagation();e.preventDefault();return}
  if(sheet.value?.querySelector('.vx-panel'))return
  if(expanded.value && e.key==='Escape'){e.stopPropagation();e.preventDefault();zoom(false)}
}
function zoom(state:boolean){
  const dialog=sheet.value
  if(!dialog || expanded.value===state)return
  expanded.value=state
  emit('zoom',state)
  if(state){
    dialog.removeAttribute('open')
    dialog.showModal()
  } else {
    dialog.close()
    dialog.open=true
  }
  nextTick(()=>sheet.value?.querySelector<HTMLButtonElement>('.paper-zoom')?.focus({preventScroll:true}))
}
function review(){
  if(expanded.value)zoom(false)
  openCoach(sectionFor(props.kind),true)
}
function reading(){
  if(expanded.value)zoom(false)
  emit('read')
}
watch(()=>props.moving,(now,was)=>{if(now && expanded.value)zoom(false); if(was&&!now && ready.value && rise.value<1)lift()})
onMounted(()=>{
  document.addEventListener('visibilitychange',visibility)
  window.addEventListener('keydown',escape,true)
  if(props.study && stage.value) {
    observer=new IntersectionObserver(([item])=>{visible.value=item.isIntersecting},{threshold:.01})
    observer.observe(stage.value)
  }
})
onBeforeUnmount(()=>{
  cancelAnimationFrame(frame)
  cancelAnimationFrame(glow)
  observer?.disconnect()
  window.removeEventListener('keydown',escape,true)
  document.removeEventListener('visibilitychange',visibility)
  if(expanded.value){sheet.value?.close();emit('zoom',false)}
})
</script>
<template>
  <div ref="stage" class="paper-anchor" :class="{'paper-study':study}" :data-block="'paper-'+kind" data-text-ignore @click.stop @mouseup.stop>
    <Teleport to="#plex-cinema" :disabled="!inCinema">
    <dialog open ref="sheet" tabindex="-1" :data-lens="inCinema?projection.lens:undefined" class="paper-spread" :class="['paper-'+kind,{'film-quiet':inCinema&&!projection.tools,'film-fold':inCinema&&projection.leaving,'paper-expanded':expanded,'paper-moving':moving,'paper-ready':ready,mechanical}]" :aria-label="names[kind]+'立体实验'"
      :role="expanded?'dialog':'region'" :data-unfold="unfold.toFixed(2)"
      @pointermove.passive="tilt" @pointerleave="tilt()" @dblclick.stop="inspect" :style="{...style,'--paper-rise':unfold, '--paper-fold':fold}"
      @cancel.prevent="zoom(false)" @pointerdown="expanded && $event.stopPropagation()">
      <div class="paper-live" :class="{'curtain-hold':projection.curtain}" :inert="classroomPaused || moving || (!!lens || (paused && !menu && !expanded))">
        <div v-if="!ready" class="paper-wait" role="status">正在展开{{names[kind]}}…</div>
        <Voyage v-if="(visible||expanded)&&inLab" :key="mission" ref="book" :pin="pin" :chapter="mission"
          :paused="paused||mapOpen" :place="{sectionId:sectionFor(kind),blockId:'paper-'+kind,offset:0}"
          @change="change" @vue:mounted="enter"/>
        <component v-else-if="visible || expanded" ref="original" :is="scene" :key="kind" v-bind="scene===field?{kind}:{}" :unfold="unfold" :paused="paused||journal||mapOpen" @sound="sound" @vue:mounted="enter"/>
        <LiveGuide v-if="ready && liveLabs.includes(mission) && visible && !(advanced && kind==='ring')" :id="mission" :paused="paused||journal||mapOpen" @guide="inLab?book?.toggle('hints'):review()" />
        <LabReport v-if="journal" :kind="kind" @close="journal=false"/>
        <div v-if="mapOpen" class="vx-dismiss" aria-hidden="true" @click="mapOpen=false"></div>
        <section v-if="mapOpen" class="vx-map" @keydown.esc.stop="mapOpen=false" @wheel.stop>
         <header><h2>远征星图</h2><button @click="mapOpen=false" aria-label="关闭星图">关闭</button></header>

         <div><button v-for="m in missions" :key="m.id" :class="{here:mission===m.id,done:finished.has(m.id)}" :data-jump="m.id" @click="change(m.id)"><small>{{finished.has(m.id)?'✦':'◇'}}　{{m.folio}} · {{m.subject}}</small><b>{{m.label}}</b></button></div>
        </section>
        <div v-if="!mapOpen" class="paper-bar">
          <button v-if="mission>=0" class="workbench-key" aria-label="实验工具" title="实验工具" :aria-expanded="menu" @click="menu=!menu"><BookOpen/><b>工具</b><ChevronDown/></button>
          <span v-else class="paper-logo"><i aria-hidden="true">✧</i> PLEX</span>
          <button type="button" class="paper-volume" :aria-label="audible?'关闭书页音效':'开启书页音效'" :title="audible?'关闭书页音效':'开启书页音效'" :aria-pressed="audible" @click="setSound(!audible)">
            <Volume2 v-if="audible" :size="17"/><VolumeX v-else :size="17"/>
          </button>
          <button type="button" class="paper-zoom" :aria-label="expanded?'还原书页':'放大实验'" :title="expanded?'还原书页':'放大实验'" @click="zoom(!expanded)">
            <Minimize2 v-if="expanded" :size="16"/><Maximize2 v-else :size="16"/>
          </button>
          <button type="button" class="paper-read" @click="reading">读正文 <ArrowRight :size="14"/></button>
        </div>
        <template v-if="menu">
          <button class="workbench-drape" aria-label="收起研究台" @click="menu=false"/>
          <nav class="workbench-drop" aria-label="实验工具" @wheel.stop @click="menu=false">
          <button v-if="kind in scenes" class="paper-advanced" :aria-pressed="advanced" @click="swap">{{advanced?'基础实验':'进阶实验'}}</button>
          <button class="paper-map-open" @click="chart">切换实验</button>
          <button v-if="mission>=0" type="button" class="paper-report" @click="inLab?book?.toggle('log'):journal=!journal">实验报告</button>
          <button v-if="inLab||kind==='ring'" class="clock-open" type="button" aria-label="算法时间机器" title="算法时间机器" @click="inLab?book?.toggle('clock'):original?.toggleClock?.()">时间回放</button>
          <button type="button" class="paper-review" aria-label="章节复盘" @click="inLab?book?.toggle('history'):review()">章节复盘</button>
 <div class="vx-line" v-if="inLab&&book">
  <div class="vx-modes">
   <button :aria-pressed="!book.challenge" @click="book.challenge&&book.restart(false,false)">练习</button>
   <button :aria-pressed="book.challenge" @click="!book.challenge&&book.restart(false,true)">挑战</button>
  </div>
  <button @click="book.toggle('profile')" aria-label="远征档案">档案</button>
  <button v-if="mission===0" @click="book.toggle('intro')">入门练习</button>
  <button v-if="mission===6||mission===13" @click="book.toggle('holo')">全息模拟</button>
  <button @click="book.restart(true)" data-new>换题</button>
  <button @click="book.restart()" title="重新开始本题">重试</button>
 </div>

           <button v-if="inspectable" @click="tools('inspect')"><Scan/>立体观察</button>
           <button v-if="studios.includes(mission)" @click="tools('python')"><Code2/>代码室</button>
           <button @click="tools('tutor')"><MessageCircle/>请小 E 演示</button>
           <button @click="tools('map')"><Orbit/>轨道星图</button>
           <button @click="tools('ledger')"><NotebookPen/>研究档案</button>
           <button @click="tools('desk')"><BookOpen/>研究台</button>
          </nav>
        </template>
      </div>
      <Rig v-if="mechanical && unfold<.999" :open="unfold"/>
    </dialog>
    </Teleport>
  </div>
</template>
<style src="./paper.css"></style>
<style src="./kinetic.css"></style>
