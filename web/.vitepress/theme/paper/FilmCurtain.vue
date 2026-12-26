<script setup lang="ts">
import {ref,onMounted} from 'vue'
import {library} from '../library'
import type {Exhibit} from './director'
import MatchCut from './MatchCut.vue'
import Robot from '../HandbookRobot.vue'
import {reducedMotion} from './projection'
import {SkipForward, X} from 'lucide-vue-next'
defineProps<{phase:string;scene:Exhibit;from?:Exhibit;labs:Exhibit[]}>()
const emit=defineEmits<{skip:[]}>()
const part=ref<HTMLElement>()
const stars=[[64,140],[267,67],[459,120],[674,34],[921,93]]
const still=reducedMotion()
onMounted(()=>part.value?.focus({preventScroll:true}))
</script>
<template>
 <div ref="part" class="meridian" :class="'cue-'+phase" :data-to="scene.id" :data-from="from?.id" tabindex="-1" role="dialog" aria-modal="true" aria-label="星轨放映" @keydown.tab.prevent="($event.currentTarget as HTMLElement).querySelector('button')?.focus()">
  <div class="star-breath" aria-hidden="true"></div>
  <template v-if="phase==='travel'">
   <div class="astrolabe" aria-hidden="true">
    <svg viewBox="-255 -255 510 510">
     <defs>
      <linearGradient id="brass" x1="0" y1=".25" x2="1" y2=".57">
       <stop stop-color="#8c481b"/><stop offset=".17" stop-color="#ffd78b"/><stop offset=".4" stop-color="#fff2c4"/><stop offset=".53" stop-color="#bb721d"/><stop offset=".71" stop-color="#fae8af"/><stop offset="1" stop-color="#9d5017"/>
      </linearGradient>
      <radialGradient id="dial"><stop stop-color="#16426a"/><stop offset="1" stop-color="#071935"/></radialGradient>
     </defs>
     <circle r="221" fill="url(#dial)" stroke="url(#brass)" stroke-width="15"/>
     <g fill="none" stroke="url(#brass)">
      <circle v-for="r in [237,218,209,184,164,146,109,63]" :key="r" :r="r" :stroke-width="r===184?5:1.2"/>
      <path d="M-185 0H185 M0 -185V185 M-130 -130L130 130 M-130 130L130 -130" stroke-width=".8"/>
      <ellipse rx="164" ry="74" transform="rotate(-31)"/>
      <ellipse rx="164" ry="74" transform="rotate(31)"/>
     </g>
     <g class="dial-wheel">
      <path v-for="i in 120" :key="i" :transform="'rotate('+i*3+')'" :d="'M0 -207v'+(i%5?8:18)" :stroke-width="i%5?1:2" stroke="#ffe1a0"/>
      <g v-for="i in 8" :key="'d'+i" :transform="'rotate('+i*45+') translate(0 -224)'">
       <path d="M0 -28L10 0L0 28L-10 0Z" fill="url(#brass)" stroke="#ffeac6"/>
       <circle r="4" fill="#14304c"/>
      </g>
     </g>
     <g class="dial-orbit">
      <ellipse rx="241" ry="97" stroke="#ffcc74" stroke-width="2" fill="none"/>
      <circle cx="241" r="7" fill="#ffffcf"/>
     </g>
    </svg>
    <MatchCut :from="from?.id" :to="scene.id"/>
   </div>
   <div class="transit"><small>{{scene.subject}}</small><strong>{{scene.name}}</strong></div>
  </template>
  <template v-if="phase==='overture'||phase==='closing'">
   <div class="orbits" aria-hidden="true"><i></i><i></i></div>
   <div class="codex-object" aria-hidden="true">
    <div class="codex-back"></div>
    <div v-for="(book,i) of labs" :key="book.id" class="codex-leaf" :style="{'--i':i}"><div><img :src="book.image" alt=""/></div><div class="verso"><img :src="labs[i+1]?.image||book.image" alt=""/></div></div>
    <div class="codex-lid"><img :src="library.books[0].cover" alt=""/><div class="verso">✧</div></div>
   </div>
   <div v-if="phase==='overture'" class="overture-text">星 轨 编 程</div>
  </template>
  <div v-if="phase==='credits'" class="constellation" aria-label="PLEX 把好奇心写成代码">
   <svg viewBox="0 0 1000 200" aria-hidden="true">
    <polyline :points="stars.map(t=>t.join(',')).join(' ')" fill="none" stroke="#ffdf9b" stroke-width="1.8" pathLength="1"/>
    <g v-for="([x,y],i) in stars" :key="x" :transform="'translate('+x+' '+y+')'">
     <title>{{labs[i].name}}</title>
     <path :style="{'--i':i}" d="M0 -37L4 -5L30 0L4 4L0 37L-4 5L-30 0L-4 -4Z" fill="#fff2c5"/>
     <circle r="4" fill="white"/>
    </g>
   </svg>
   <div class="end-type"><b>✦</b>PLEX</div>
   <p>把好奇心写成代码</p>
   <Robot class="finale-e" state="encourage" :paused="still"/>
  </div>
  <button class="meridian-skip" type="button" @click="emit('skip')">
    <template v-if="phase==='credits'"><X :size="15"/>返回书页</template>
    <template v-else><SkipForward :size="14"/>跳过</template>
  </button>
 </div>
</template>
<style src="./curtain.css"></style>
