<script setup lang="ts">
import {ref,onMounted,onBeforeUnmount} from 'vue'
import type {Pin,Result} from './timeline'
import {getLearning,updateLearning} from '../learning-store'
import {missions} from './catalog'
const props=defineProps<{mode:string}>()
defineEmits<{open:[id:number,pin?:Pin];locate:[where:NonNullable<Pin['place']>]}>()
const pins=ref<Pin[]>([]),rows=ref<Result[]>([]),message=ref('')
async function read(){
 pins.value=(await getLearning<Pin[]>('voyage-pins',[])).filter(p=>missions[p.chapter]&&(props.mode!=='notes'||p.note))
 rows.value=await getLearning<Result[]>('voyage-results',[])
}
function refresh(e:Event){if(['voyage-pins','voyage-results'].includes((e as CustomEvent).detail.id))void read()}
async function discard(p:Pin){
 if(!confirm('移除此实验现场和附带的批注？实验进度会保留。'))return
 try{await updateLearning<Pin[]>('voyage-pins',[],a=>a.filter(v=>v.id!==p.id))}catch{message.value='移除失败，请重新尝试'}
}
onMounted(()=>{void read();window.addEventListener('plex-learning-changed',refresh)})
onBeforeUnmount(()=>window.removeEventListener('plex-learning-changed',refresh))
</script>
<template>
<details class="vx-shelf" v-if="mode==='journey'?rows.length:pins.length">
 <summary>{{mode==='journey'?'远征档案 · 已完成 '+new Set(rows.filter(x=>x.done).map(x=>x.chapter)).size+' / 17':'实验现场 · '+pins.length+' 条'}}</summary>
 <div v-if="mode==='journey'">
  <button v-for="row in rows" :key="row.run" @click="$emit('open',row.chapter)">{{missions[row.chapter].title}} · 第 {{row.seed+1}} 组 · {{row.done?row.level?'使用提示后达成':'无提示达成':'进行中'}} · {{row.mistakes}} 次偏差 ↗</button>
 </div>
 <div v-else><p v-if="message">{{message}}</p><article v-for="p in pins" :key="p.id">
 <b>{{missions[p.chapter].title}}</b>　<small>{{new Date(p.at).toLocaleString()}}</small>
 <p>{{p.note||p.step.text}}</p><p v-if="p.guide">小 E　{{p.guide.slice(0,240)}}</p>
 <button @click="$emit('open',p.chapter,p)">恢复现场 ↗</button>
 <button v-if="p.place" @click="$emit('locate',p.place)">返回当时的书页</button>
 <button @click="discard(p)">移除</button>
 </article></div>
</details></template>
<style>
.reader .vx-shelf{flex:none;margin:5px 18px;background:#121625;color:#f8f6ef;border:1px solid #718dff;border-radius:0;max-height:38vh;overflow:auto;padding:8px 15px;line-height:1.7;font-size:14px}
.vx-shelf>summary{cursor:pointer;color:#f8f6ef;font-weight:700}
.reader .vx-shelf button{font:inherit;background:none;color:#f8f6ef;border:1px solid #89a3ff;border-radius:0;padding:6px 9px;margin:4px;cursor:pointer}
.reader .vx-shelf button:hover,.reader .vx-shelf button:focus-visible{background:#224aff} .reader .vx-shelf p{color:#e7f4ff;overflow-wrap:anywhere;white-space:pre-wrap;margin:5px 0}
.vx-shelf article{padding:9px 0;border-top:1px solid #abdaff55}
</style>