<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref, shallowRef} from 'vue'
import {petHost} from './pet-host'
import HandbookRobot from './HandbookRobot.vue'
const props=defineProps<{compact?:boolean}>()
const target=ref<HTMLDivElement>(),watching=ref(false),west=ref(false),gaze=shallowRef({x:0,y:0})
let timer=0,parent:HTMLElement|null,media:MediaQueryList
function peek(e:PointerEvent){
  if(!petHost.visible||!petHost.allowMotion||media.matches||!(e.buttons&1)||
    !(e.target as Element)?.closest('.blackboard-canvas'))return
  const box=parent!.getBoundingClientRect()
  if(box.width<222||box.height<130)return
  const x=(e.clientX-box.left)/box.width, y=(e.clientY-box.top)/box.height
  if(!watching.value || x<.23||x>.77)west.value=x>.5
  watching.value=true
  gaze.value={x:west.value?x:x-1,y:y-1}
  clearTimeout(timer);timer=window.setTimeout(()=>watching.value=false,2250)
}
onMounted(()=>{
  media=matchMedia('(prefers-reduced-motion: reduce)')
  parent=target.value!.parentElement
  parent?.addEventListener('pointermove',peek,{passive:true})
})
onBeforeUnmount(()=>{clearTimeout(timer);parent?.removeEventListener('pointermove',peek)})
</script>
<template>
  <div ref="target" class="board-buddy" :class="{watching,west,small:props.compact}" aria-hidden="true">
    <HandbookRobot v-if="watching" :direction="west?1:-1" :gaze="gaze" state="watch"/>
  </div>
</template>
<style scoped>
.board-buddy{position:absolute;right:4%;bottom:0;pointer-events:none;display:grid;place-items:start;width:76px;height:58px;overflow:hidden;opacity:0}
.board-buddy.west{left:4%;right:auto}
.board-buddy.small{height:39px;width:50px}
.board-buddy.watching{opacity:1}
.board-buddy.watching :deep(.handbook-robot){height:93px;animation:board-peek 2.2s ease-out both}
.board-buddy.watching.small :deep(.handbook-robot){height:61px}
@keyframes board-peek{0%,100%{transform:translateY(80%)}22%,86%{transform:translateY(0)}}
@media(prefers-reduced-motion:reduce){.board-buddy{display:none}}
</style>