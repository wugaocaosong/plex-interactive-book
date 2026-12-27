<script setup lang="ts">
import {computed,ref,onBeforeUnmount} from 'vue'
import {depth,lens,scene,record,levels} from './hub'
import {specimen} from './plates'
import {scratch} from './scratch'
import Ink from './Ink.vue'
import Station from './Station.vue'
const s=specimen(scene.value.section,scene.value.chapter)
const n=ref(0),pick=ref<number>(),note=scratch('reason'),saved=ref(false),ink=ref(s.variant===5),use=ref(depth.value)
const frames=computed(()=>use.value===2&&pick.value===undefined?1:use.value===0?3:n.value+1)
const timer=ref(0)
const order=ref([1,2,0])
const held=ref<number>()
const solved=computed(()=>order.value.every((a,b)=>a===b))
function move(from:number,to:number){
 if(from<0||from>=3||to<0||to>=3||from===to)return
 const was=solved.value
 const copy=order.value.slice()
 copy.splice(to,0,...copy.splice(from,1))
 order.value=copy
 if(!was&&solved.value){n.value=2;void record('顺序推演',s.steps.join(' → '),true)}
}
function place(pos:number){
 if(held.value!==undefined)move(held.value,pos)
 held.value=undefined
}
function play(){
 clearInterval(timer.value)
 if(n.value===2)n.value=0
 timer.value=window.setInterval(()=>{if(++n.value>=2)clearInterval(timer.value)},1100)
}
onBeforeUnmount(()=>clearInterval(timer.value))
function answer(i:number){
 if(pick.value!=null)return
 pick.value=i
 void record('页边预测',s.q+'　我选了'+s.choices[i],i===s.key)
}
async function write(){if(!note.value.trim())return;await record('推理手记',s.challenge+'\n'+note.value.trim());saved.value=true;note.value=''}
</script>
<template>
<div class="fd-split" :data-variant="s.variant">
 <div>
 <h2>{{s.title}}</h2>
 <Ink v-if="ink"/>
 <Station v-else-if="s.token==='linked_list'"/>
 <template v-else>
 <div v-if="s.variant===4&&use!==0&&(use===1||pick!=null)" class="step-order">
  <h3>{{solved?'顺序正确':'排列这三步'}}</h3>
  <div v-for="(item,i) in order" :key="item" draggable="true" @dragstart="held=i" @dragend="held=undefined" @dragover.prevent @drop.prevent="place(i)">
   <strong>{{s.steps[item]}}</strong>
   <button :disabled="i===0" :aria-label="'上移'+s.steps[item]" @click="move(i,i-1)">↑</button>
   <button :disabled="i===2" :aria-label="'下移'+s.steps[item]" @click="move(i,i+1)">↓</button>
  </div>
  <button v-if="solved" @click="order=[2,0,1];n=0">再试一次</button>
 </div>
 <div v-else-if="s.variant===1" class="chain-view">
  <button v-for="(item,i) in s.steps" :key="i" :aria-pressed="n===i" :disabled="use===2&&pick==null" @click="n=i"><b>0{{i+1}}</b>{{frames>i?item:'？'}}</button>
 </div>
 <div v-else-if="s.variant!==3" class="fd-art" :class="'fd-type-'+s.variant"><span>{{s.steps[use===0?n:frames-1]}}</span></div>
 <div v-if="(use!==2||pick!=null)&&!(s.variant===4&&use===1)&&s.variant!==1" class="fd-row sequence"><button v-for="(step,i) in s.steps" :key="i" :aria-pressed="n===i" @click="n=i">0{{i+1}}　{{frames>i?step:'…'}}</button><button v-if="use===1" @click="play">连续推演</button></div>
 <blockquote v-if="s.variant===0">{{s.steps[0]}}。下一步，将发生什么？</blockquote>
 <div v-if="s.variant===3" class="fd-versus"><div v-for="(c,i) in s.choices"><small>假设 {{i+1}}</small><p>{{c}}</p><strong v-if="pick!=null">{{s.key===i?"与实验一致":"与实验不符"}}</strong></div></div>

 </template>
 </div>
 <section><div class="fd-row"><button v-for="(v,i) in levels" :aria-pressed="i===use" @click="use=i">{{v}}</button></div>
 <h3>{{s.q}}</h3>
 <p v-if="use===0">先看这三步　{{s.steps.join(' → ')}}。{{s.why.split('。')[0]}}。</p>
 <div class="fd-row"><button v-for="(c,i) in s.choices" :aria-pressed="i===pick" :disabled="pick!=null" @click="answer(i)">{{c}}</button></div>
 <p aria-live="polite" v-if="pick!=null"><b>{{pick===s.key?'判断正确。':'再想一想。'}}</b>{{s.why}} <button @click="pick=undefined">重试</button></p>
 <div v-if="use===2||s.variant===5||pick!=null"><h3>{{s.challenge}}</h3>
 <textarea v-model="note" maxlength="1000" placeholder="写出依据或反例…" @input="saved=false"/><button @click="write" :disabled="!note.trim()||saved">{{saved?'已收进研究档案':'保存推理'}}</button></div>
 <div class="fd-row"><button :aria-pressed="ink" @click="ink=!ink">{{ink?"回到图解":"手写推理"}}</button><button @click="lens='tutor'">请小 E 带我练习 ↗</button></div>
 </section>
</div>
</template>
<style scoped>
.fd-split h3{font-size:clamp(22px,2vw,32px);line-height:1.45}
.step-order>div{display:flex;align-items:center;gap:6px;border-bottom:1px solid #97743066;padding:14px 0;cursor:grab;font-size:19px}
.step-order strong{margin-right:auto}
.chain-view{display:flex;flex-direction:column;align-items:center;gap:30px;padding:14px}
.chain-view button{position:relative;font-size:19px;width:90%;border-radius:36px;min-height:64px}
.chain-view b{margin-right:1em;color:#b38b43}
.chain-view button+button:before{position:absolute;content:'↓';top:-31px;left:48%;color:#966826}
[data-variant="2"] .sequence{display:grid;grid-template-columns:repeat(3,1fr);align-items:stretch}
[data-variant="2"] .sequence button:last-child{grid-column:1/-1}
[data-variant="0"] .fd-art{aspect-ratio:1.3;border-radius:4px}
.fd-versus{font-size:17px}
.fd-versus{display:grid;grid-template-columns:1fr 1fr;gap:12px}.fd-versus>div{background:#b89b5a12;padding:12px;border-block:1px solid #a17f4877}</style>
