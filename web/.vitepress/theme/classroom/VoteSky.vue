<script setup lang="ts">
import {computed} from 'vue'
import type {Poll} from './api'
const props=defineProps<{poll?:Poll;seats:number}>()
const stars=computed(()=>{
 const n=props.poll?.options.length||0
 return props.poll?.options.map((title,i)=>{
  const count=props.poll?.totals?.[i]||0
  const percent=Math.round(count/Math.max(1,props.poll?.votes||0)*100)
  const angle=(n===2?Math.PI: -Math.PI/2)+2*Math.PI*i/n
  const x=210+Math.cos(angle)*(n===3?130:120)
  const y=135+Math.sin(angle)*(n===2?0:78)
  return {title,count,percent,x,y,idx:i,letter:'ABCDE'[i]}
 })||[]
})
</script>
<template>
<div class="orb-vote" :aria-label="poll?.question||'等待预测'">
<svg viewBox="0 0 420 270" aria-hidden="true">
  <defs>
    <pattern id="sky-grid" width="81" height="67" patternUnits="userSpaceOnUse"><path fill="#ffefbe" d="M17 8l.6 2.9 3 .7-3 .7-.6 3-.7-3-3-.7 3-.7z"/><circle cx="59" cy="46" r="1.1" fill="#dde6eb"/><circle cx="28" cy="51" r=".7" fill="#e8b776"/></pattern>
    <radialGradient id="sky-glow"><stop stop-color="#fff1b6"/><stop offset=".35" stop-color="#fea736" stop-opacity=".5"/><stop offset="1" stop-color="#f19633" stop-opacity="0"/></radialGradient>
  </defs>
  <path fill="url(#sky-grid)" d="M0 0H420V270H0Z" />
  <g fill="none" stroke="#dfc499" stroke-width=".5" opacity=".45" transform="rotate(-14 210 135)">
    <ellipse v-for="n of 6" :key="n" cx="210" cy="135" :rx="46+n*34" :ry="20+n*22" stroke-dasharray="2,4" />
  </g>
  <template v-if="poll?.totals">
    <polygon :points="stars.map(s=>s.x+','+s.y).join(' ')" fill="#dca65122" stroke="#ebba79" stroke-width="1.5" />
    <g v-for="s in stars" :key="s.idx" :transform="'translate('+s.x+' '+s.y+')'">
      <title>{{s.title}}</title>
      <circle :r="13+s.percent*.4" fill="url(#sky-glow)" />
      <path d="M0 -14L3 -3 14 0 3 3 0 14 -3 3 -14 0 -3 -3Z" fill="#ffefc6" />
      <text text-anchor="middle" x="0" :y="s.y<100?-19:34" font-size="20" fill="#fff2c7">{{s.letter}} · {{s.percent}}%</text>
    </g>
  </template>
  <template v-else>
    <text text-anchor="middle" x="210" y="132" font-size="56" fill="#ffedc3">{{poll?poll.votes:seats}}</text>
    <text text-anchor="middle" x="210" y="163" font-size="15" fill="#fff3d8">{{poll?'已提交，分布保密':'人已加入'}}</text>
  </template>
</svg>
<div v-if="poll?.totals" class="tally" aria-live="polite"><span v-for="s in stars" :key="s.idx">{{s.letter}} {{s.title}}　<b v-if="poll.baseline">上轮 {{poll.baseline[s.idx]}} → 本轮 {{s.count}} 票</b><b v-else>{{s.count}} 票</b></span></div>
</div>
</template>
<style scoped>
.orb-vote{background:radial-gradient(ellipse at 30% 75%,#204580,#0a2146 63%,#031127);border:1px solid #c6a46e;color:#f6e4bc;border-radius:47% 47% 2px 2px/14% 14% 2px 2px;box-shadow:0 0 0 3px #fff3d4,0 0 0 4px #b39769,inset 0 3px 18px #0008;overflow:hidden;min-width:0}
.orb-vote svg{width:100%;display:block;max-height:310px;font-family:Georgia,"Songti SC",serif}
.tally{display:flex;gap:6px 16px;flex-wrap:wrap;justify-content:center;font-size:16px;padding:8px 12px 12px;overflow-wrap:anywhere}
.tally b{color:#fff;font-weight:500}
</style>
