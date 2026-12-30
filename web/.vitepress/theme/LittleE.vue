<script setup lang="ts">
import {computed} from 'vue'
import HandbookRobot from './HandbookRobot.vue'
import type {Mood} from './little-e'
const props=withDefaults(defineProps<{mood:Mood;side?:number;tracking?:number}>(),{side:1,tracking:.68})
const state=computed(()=>props.mood==='success'?'celebrate':props.mood)
</script>
<template>
  <span class="pilot-e" :data-mood="mood" aria-hidden="true">
    <HandbookRobot portal :state="state" :direction="side" :gaze="mood==='watch'?{x:tracking,y:.3}:undefined"/>
    <span v-if="mood==='born'||mood==='catch'" class="nova">✦</span>
  </span>
</template>
<style scoped>
.pilot-e{display:block;position:relative;width:100%;height:100%;container-type:inline-size;pointer-events:none;transition:transform .5s ease}
.pilot-e :deep(.handbook-robot){height:100%}
.pilot-e[data-mood=fly]{animation:arc .74s ease-in-out}
@keyframes arc{50%{transform:translateY(-34%) rotate(16deg)}}
@media(prefers-reduced-motion:reduce){.pilot-e[data-mood=fly]{animation:none}}
.nova{position:absolute;top:54%;left:50%;transform:translate(-50%,-50%);color:#fff6c6;text-shadow:0 0 .2em #ffbf49,0 0 .55em #ee8e00;font-size:20cqw;animation:ignite .75s both}
@keyframes ignite{from{scale:.2;opacity:0}}
@media(prefers-reduced-motion:no-preference){.pilot-e[data-mood=idle]{animation:hover-e 3.4s ease-in-out infinite}@keyframes hover-e{50%{transform:translateY(-4%) rotate(4deg)}}}
</style>
