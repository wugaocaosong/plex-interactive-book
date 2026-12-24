<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount, watch, nextTick, defineAsyncComponent } from 'vue'
import { ArrowRight, Maximize2, Minimize2, Volume2, VolumeX } from 'lucide-vue-next'
import { type PaperKind, names } from './leaves'
import {openCoach,sectionFor} from './coach'
import { audible, setSound, sound } from './sound'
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
const ready=ref(false)
let observer:IntersectionObserver|undefined
let frame=0
const paused=computed(()=>!!(props.paused || props.moving || hidden.value || (!visible.value && !expanded.value)))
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
function visibility(){hidden.value=document.hidden}
function escape(e:KeyboardEvent){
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
    <dialog open ref="sheet" class="paper-spread" :class="['paper-'+kind,{'paper-expanded':expanded,'paper-moving':moving,'paper-ready':ready}]" :aria-label="names[kind]+'立体实验'"
      :role="expanded?'dialog':'region'" :data-unfold="unfold.toFixed(2)"
      :style="{'--paper-rise':unfold, '--paper-fold':fold}"
      @cancel.prevent="zoom(false)" @pointerdown="expanded && $event.stopPropagation()">
      <div class="paper-live" :inert="moving || paused && !expanded">
        <div v-if="!ready" class="paper-wait" role="status">正在展开{{names[kind]}}…</div>
        <component v-if="visible || expanded" :is="scene" :key="kind" v-bind="scene===field?{kind}:{}" :unfold="unfold" :paused="paused||journal" @sound="sound" @vue:mounted="enter"/>
        <LabReport v-if="journal" :kind="kind" @close="journal=false"/>
        <div class="paper-bar">
          <span class="paper-logo"><i aria-hidden="true">✧</i> PLEX</span>
          <button v-if="kind in scenes" type="button" class="paper-report" @click="journal=!journal">报告</button>
          <button type="button" class="paper-review" aria-label="章节复盘" @click="review">复盘</button>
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
  </div>
</template>
<style src="./paper.css"></style>
