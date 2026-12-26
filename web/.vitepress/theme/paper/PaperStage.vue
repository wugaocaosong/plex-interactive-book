<script setup lang="ts">
import { computed, inject, shallowRef, ref, onMounted, onBeforeUnmount, watch, nextTick, defineAsyncComponent } from 'vue'
import { ArrowRight, Maximize2, Minimize2, Volume2, VolumeX } from 'lucide-vue-next'
import { Timer } from 'lucide-vue-next'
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
const original=shallowRef<{toggleClock?:()=>void}>()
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
const paused=computed(()=>!!(projection.curtain || props.paused || props.moving || hidden.value || (!visible.value && !expanded.value)))
const fold=computed(()=>Math.min(1,(props.turn||0)*2.4))
const unfold=computed(()=>Math.max(0,rise.value*(1-fold.value)))
function lift(){
  cancelAnimationFrame(frame)
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){rise.value=1;return}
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
  observer?.disconnect()
  window.removeEventListener('keydown',escape,true)
  document.removeEventListener('visibilitychange',visibility)
  if(expanded.value){sheet.value?.close();emit('zoom',false)}
})
</script>
<template>
  <div ref="stage" class="paper-anchor" :class="{'paper-study':study}" :data-block="'paper-'+kind" data-text-ignore @click.stop @mouseup.stop>
    <Teleport to="#plex-cinema" :disabled="!inCinema">
    <dialog open ref="sheet" tabindex="-1" :data-lens="inCinema?projection.lens:undefined" class="paper-spread" :class="['paper-'+kind,{'film-quiet':inCinema&&!projection.tools,'film-fold':inCinema&&projection.leaving,'paper-expanded':expanded,'paper-moving':moving,'paper-ready':ready}]" :aria-label="names[kind]+'立体实验'"
      :role="expanded?'dialog':'region'" :data-unfold="unfold.toFixed(2)"
      :style="{'--paper-rise':unfold, '--paper-fold':fold}"
      @cancel.prevent="zoom(false)" @pointerdown="expanded && $event.stopPropagation()">
      <div class="paper-live" :class="{'curtain-hold':projection.curtain}" :inert="moving || paused && !expanded">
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
         <p>选择一站，翻到对应的立体书页。星标表示已完成的远征任务。</p>
         <div><button v-for="m in missions" :key="m.id" :class="{here:mission===m.id,done:finished.has(m.id)}" :data-jump="m.id" @click="change(m.id)"><small>{{finished.has(m.id)?'✦':'◇'}}　{{m.folio}} · {{m.subject}}</small><b>{{m.label}}</b></button></div>
        </section>
        <div v-if="!mapOpen" class="paper-bar">
          <span class="paper-logo"><i aria-hidden="true">✧</i> PLEX</span>
          <button v-if="kind in scenes" class="paper-advanced" :aria-pressed="advanced" @click="swap">{{advanced?'原版':'进阶'}}</button>
          <button class="paper-map-open" @click="chart">星图</button>
          <button v-if="mission>=0" type="button" class="paper-report" @click="inLab?book?.toggle('log'):journal=!journal">报告</button>
          <button v-if="inLab||kind==='ring'" class="clock-open" type="button" aria-label="算法时间机器" title="算法时间机器" @click="inLab?book?.toggle('clock'):original?.toggleClock?.()"><Timer :size="16"/></button>
          <button type="button" class="paper-review" aria-label="章节复盘" @click="inLab?book?.toggle('history'):review()">复盘</button>
          <button type="button" class="paper-volume" :aria-label="audible?'关闭书页音效':'开启书页音效'" :title="audible?'关闭书页音效':'开启书页音效'" :aria-pressed="audible" @click="setSound(!audible)">
            <Volume2 v-if="audible" :size="17"/><VolumeX v-else :size="17"/>
          </button>
          <button type="button" class="paper-zoom" :aria-label="expanded?'还原书页':'放大实验'" :title="expanded?'还原书页':'放大实验'" @click="zoom(!expanded)">
            <Minimize2 v-if="expanded" :size="16"/><Maximize2 v-else :size="16"/>
          </button>
          <button type="button" class="paper-read" @click="reading">读正文 <ArrowRight :size="14"/></button>
        </div>
      </div>
    </dialog>
    </Teleport>
  </div>
</template>
<style src="./paper.css"></style>
