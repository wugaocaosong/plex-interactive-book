<script setup lang="ts">
import {computed,ref} from 'vue'
import {record} from './hub'
const loc=ref([[12,41],[48,24],[84,41],[49,78]])
const links=ref([1,2,-1,-1])
const tags=['A','B','C','D']
const chosen=ref(0),target=ref(3),paper=ref<SVGSVGElement>()
let held=-1
const code=ref('cur = A')
const message=ref('移动站点，看看访问顺序会不会变。')
const order=computed(()=>{
 const visited=new Set<number>()
 let i=0
 while(i>=0&&!visited.has(i)){visited.add(i);i=links.value[i]}
 return [...visited].map(v=>tags[v]).join(' → ')+(i>=0?' → '+tags[i]+'（环）':' → None')
})
function drag(i:number,e:PointerEvent){
 held=i;chosen.value=i;paper.value?.setPointerCapture(e.pointerId)
}
function move(e:PointerEvent){
 if(held<0||!paper.value)return
 const matrix=paper.value.getScreenCTM()
 if(matrix){
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse())
 loc.value[held]=[Math.max(10,Math.min(90,p.x/5)),Math.max(17,Math.min(83,p.y/2.6))]
 message.value='位置改变了。沿着 next 走，顺序仍取决于引用。'
 }
}
function setLink(to:number){
 const i=chosen.value
 links.value[i]=to
 code.value=tags[i]+'.next = '+(tags[to]||'None')
 message.value=order.value.includes('环')?'形成了环。若只等 None 才停，遍历会一直继续。':'从 A 开始，检查还有哪些站能到达。'
 void record('链表改线',code.value+' · '+order.value)
}
function insert(){
 links.value=[3,2,-1,1];code.value='D.next = A.next\nA.next = D'
 message.value='从初始链重新插入。若先改 A.next，再让 D 指向 A.next，D 将会指向自己。'
 void record('插入节点',code.value+' · '+order.value)
}
function reset(){links.value=[1,2,-1,-1];message.value='三座相连，D 在等待接入。';code.value='cur = A'}
</script>
<template>
<section class="station">
<svg viewBox="0 0 500 260" ref="paper" @pointermove="move" @pointerup="held=-1" @lostpointercapture="held=-1" aria-label="拖动空间站改变位置，使用下方控件调整引用">
<defs><marker id="fd-tip" markerUnits="userSpaceOnUse" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="12" markerHeight="12" orient="auto"><path d="M0 0L10 5 0 10Z" fill="#fed486"/></marker></defs>
<g v-for="(p,i) in loc" :key="i" :transform="'translate('+p[0]*5+' '+p[1]*2.6+')'">
<g v-if="links[i]>=0" :transform="'rotate('+180*Math.atan2((loc[links[i]][1]-p[1])*2.6,(loc[links[i]][0]-p[0])*5)/Math.PI+')'"><path :d="links[i]===i?'M -15 -19 C -48 -68 48 -68 15 -19':'M 23 0 H '+Math.max(23,Math.hypot((loc[links[i]][1]-p[1])*2.6,(loc[links[i]][0]-p[0])*5)-25)" stroke="#fed486" stroke-width="2" fill="none" marker-end="url(#fd-tip)"/></g></g>
<g v-for="(p,i) in loc" :key="'s'+i" :transform="'translate('+p[0]*5+' '+p[1]*2.6+')'" @pointerdown="drag(i,$event)" style="cursor:grab">
<ellipse rx="41" ry="10" cy="10" stroke="#e2bc7f" fill="none" transform="rotate(-15)"/><circle r="22" :fill="chosen===i?'#fad78b':'#ebf1f7'" stroke="#b38951" stroke-width="3"/><path d="M-15 -17 Q0 -31 15 -17" fill="#9eb1d6"/><text y="7" font-size="23" text-anchor="middle" fill="#112e56">{{tags[i]}}</text>
</g></svg>
<strong>{{order}}</strong>
<div class="fd-row"><select v-model.number="chosen" aria-label="起点"><option v-for="(t,i) in tags" :key="t" :value="i">{{t}}.next</option></select> → <select v-model.number="target" aria-label="目标站"><option v-for="(t,i) in tags" :key="t" :value="i">{{t}}</option></select>
<button @click="setLink(target)">接线</button><button @click="setLink(-1)">断开</button><button @click="insert">演示插入 D</button><button @click="reset">重置</button></div>
<pre>{{code}}</pre><p aria-live="polite">{{message}}</p></section>
</template>
<style scoped>.station svg{display:block;width:100%;max-height:275px;background:radial-gradient(ellipse at 8% 20%,#304d73,#041933);touch-action:none;user-select:none}.station strong{display:block;margin:12px 0}.station pre{padding:10px 16px;background:#efe2c7;white-space:pre-wrap}</style>