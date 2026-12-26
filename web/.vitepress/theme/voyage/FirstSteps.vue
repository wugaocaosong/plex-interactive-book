<script setup lang="ts">
import {ref,computed} from 'vue'
import {putLearning,getLearning} from '../learning-store'
const guess=ref<number>(),trail=ref<number[]>([]),turn=ref(2),undone=ref(false),saved=ref<number[]>(),restored=ref(false),message=ref('')
const pos=computed(()=>trail.value.at(-1)??0)
const mark='voyage-training'
const caption=computed(()=>restored.value?'已从记录返回。下一步可以在正式实验里用手记保存任意画面。':
 saved.value?'点「恢复记录」，让探测车回到刚才保存的位置。':
 !undone.value?(guess.value==null?'预测探测车连续前进两次后停在哪一格。':trail.value.length<2?'每次前进 2 格，点击「前进」试试。':(guess.value===pos.value?'预测准确。':'预测和结果不同。')+'撤回一次，试试改变第二条指令。'):
 trail.value.length<2?'把第二次前进改为 1 格，开到信标旁。':'现在保存这个现场。')
function reset(){guess.value=undefined;trail.value=[];undone.value=false;turn.value=2;saved.value=undefined;restored.value=false;message.value=''}
async function save(){
 try{await putLearning(mark,[...trail.value]);saved.value=trail.value;trail.value=[]}
 catch{message.value='本机存储不可用，请检查浏览器设置。'}
}
async function recover(){
 const record=await getLearning<number[]>(mark,[])
 if(Array.isArray(record)&&record.join()==='2,3'){trail.value=record;restored.value=true}
 else message.value='没有找到这次记录，请重新试一次。'
}
</script>
<template>
<section class="vx-training">
 <h3>首次出舱 · 探测车</h3>
 <div class="road">
  <button v-for="i in 5" :key="i" :aria-pressed="guess===i-1" :disabled="!!trail.length||!!saved" @click="guess=i-1"><small>{{i-1}} {{i===4?'⚑':''}}</small></button>
  <svg viewBox="0 0 80 60" aria-hidden="true" :style="{left:pos*20+'%'}">
   <path d="M23 40L32 15H55L65 40ZM42 20V5H55" stroke="#acdaf8" stroke-width="3" fill="#1876ad"/>
   <rect x="10" y="29" width="60" height="16" rx="6" fill="#f4d094"/>
   <circle v-for="i in 3" :key="i" :cx="i*21-2" cy="47" r="7.5" fill="#0c1c3e" stroke="#c4e5ff" stroke-width="3"/>
  </svg>
 </div>
 <p role="status">{{message||caption}}</p>
 <template v-if="!saved">
  <button v-if="undone&&trail.length<2" @click="turn=1" :aria-pressed="turn===1">改为 1 格</button>
  <button v-if="trail.length<2" :disabled="guess==null||undone&&turn!==1" @click="trail.push(pos+turn)">前进 {{turn}} 格</button>
  <button v-else-if="!undone" @click="trail.pop();undone=true">撤回一步</button>
  <button v-else @click="save">保存现场</button>
 </template>
 <button v-else-if="!restored" @click="recover">恢复记录</button>
 <button @click="reset">重新试驾</button>
</section>
</template>
<style scoped>
.vx-training{max-width:580px;margin:10px auto;text-align:center}
.road{display:flex;position:relative;margin:24px 0 16px}
.road button{flex:1;height:100px;align-items:flex-end!important;background:linear-gradient(#1b447c00 63%,#4688be 63%,#164060 65%);margin:0 1px}
.road button[aria-pressed=true]{outline:2px solid #eaba72}
.road button:disabled{opacity:.9}
.road svg{position:absolute;top:14px;width:20%;height:55px;pointer-events:none;transition:left .6s ease-in-out}
.vx-training p{min-height:48px}
.vx-training>button{margin:4px;border:1px solid #69a5d8!important;padding:7px 12px}
</style>
