<script setup lang="ts">
import {computed,ref,onBeforeUnmount,watch} from 'vue'
import World from '../creator/World.vue'
import {study,valid} from '../creator/engine'
import type {Share} from './api'
const props=defineProps<{shares:Share[]}>()
const at=ref(0),auto=ref(false)
const panes=computed(()=>props.shares.map((s,i)=>{
 const design=s.design&&valid(s.design)?s.design:null
 const lane=design?study(design).lanes[0]:undefined
 const frames=lane?.frames||s.steps.map(caption=>({caption}))
 return {title:i?'方案乙':'方案甲',name:s.title,design,lane,frames,frame:frames[Math.min(at.value,frames.length-1)]}
}))
const last=computed(()=>Math.max(0,...panes.value.map(p=>p.frames.length-1)))
let timer:number|undefined
watch(()=>props.shares.map(s=>s.id).join(),()=>{auto.value=false;at.value=0})
watch(auto,v=>{
 clearInterval(timer)
 if(v){
  if(at.value===last.value)at.value=0
  timer=window.setInterval(()=>{if(++at.value>=last.value)auto.value=false},1250)
 }
})
onBeforeUnmount(()=>clearInterval(timer))
</script>
<template>
<section class="comparison" aria-label="两种解法">
 <h2>两种解法</h2>
 <div class="sheets">
  <div v-for="pane in panes" :key="pane.title">
   <h3>{{pane.title}} · {{pane.name}}</h3>
   <World v-if="pane.design" :design="pane.design" :frame="pane.frame"/>
   <ol v-else>
    <li v-for="(f,i) in pane.frames" :key="i" :class="{here:i===Math.min(at,pane.frames.length-1)}" v-show="Math.abs(i-Math.min(at,pane.frames.length-1))<=1" :value="i+1">{{f.caption}}</li>
   </ol>
   <p v-if="pane.design">{{pane.lane?.name}}　{{pane.frame.caption}}</p>
  </div>
 </div>
 <div class="controls">
  <button :disabled="!at" @click="auto=false;at--">上一步</button>
  <button :disabled="!last" @click="auto=!auto">{{auto?'暂停':'同步回放'}}</button>
  <button :disabled="at===last" @click="auto=false;at++">下一步</button>
  <input type="range" min="0" :max="last" v-model.number="at" aria-label="对照进度" @input="auto=false"/>
  {{at+1}} / {{last+1}}
 </div>
</section>
</template>
<style scoped>
.comparison{color:#10294a;background:#fff6e3;box-shadow:inset 0 0 0 1px #b58a4f,inset 0 0 0 5px #fff7e6,inset 0 0 0 6px #ccb48b;padding:24px;margin:12px auto;overflow-wrap:anywhere}
.comparison h2,.comparison h3{font-family:"STZhongsong",SimSun,serif;text-align:center;margin:0 0 .55em;color:#10294a}.comparison h2{font-size:clamp(25px,3.5vw,43px)}.comparison h3{font-size:clamp(19px,2.2vw,28px)}
.sheets{display:grid;grid-template-columns:1fr 1fr;gap:28px;background:linear-gradient(90deg,transparent 48%,#835e3020 49.8%,#93673250 50%,#fffdf3 50.3%,transparent 52%)}.sheets>div{min-width:0}
.comparison p,.comparison li{text-align:center;font-size:clamp(16px,1.6vw,22px);line-height:1.6}.comparison li{list-style-type:decimal;text-align:left;opacity:.72;padding:9px}.comparison li.here{opacity:1;color:#0c3160;background:#f9e5bd;font-weight:bold}
.controls{display:flex;justify-content:center;align-items:center;gap:10px;flex-wrap:wrap;margin-top:15px}.controls button{color:#173153;background:#fffaf0;border:1px solid #947544;padding:10px 15px;border-radius:4px;font:inherit;cursor:pointer}.controls button:nth-child(2){background:#122e55;color:#fff4d6}.controls button:disabled{opacity:.5;cursor:default}.controls input{accent-color:#122e55}
@media(max-width:650px){.sheets{grid-template-columns:1fr;background:none;gap:8px}.comparison{padding:16px}}
</style>