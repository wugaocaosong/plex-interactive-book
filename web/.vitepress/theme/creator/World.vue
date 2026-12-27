<script setup lang="ts">
import {computed,ref} from 'vue'
import {fmt,type Frame,type Design,type Point} from './engine'
const props=defineProps<{design:Design;frame?:Frame;edit?:boolean;selected?:number;edge?:number}>()
const emit=defineEmits<{position:[id:number,p:Point];node:[id:number];link:[id:number]}>()
const root=ref<SVGSVGElement>()
const plot=computed(()=>props.design.kind==='graph'?props.design.nodes:[])
const lines=computed(()=>{
 if(props.design.kind!=='graph')return []
 return props.design.links.map(([a,b,w,on])=>{
  const [x,y]=plot.value[a],[u,v]=plot.value[b]
  const lit=props.frame?.path?.some((n,i,p)=>i>0&&((n===a&&p[i-1]===b)||(n===b&&p[i-1]===a)))
  return {x,y,u,v,w,on,lit}
 })
})
let drag:number|undefined
function down(e:PointerEvent,i:number){
 if(!props.edit||e.button!==0)return
 root.value!.setPointerCapture(e.pointerId)
 drag=i;emit('node',i)
}
function move(e:PointerEvent){
 if(drag===undefined)return
 const m=root.value!.getScreenCTM()
 if(!m)return
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse())
 const next:Point=[Math.max(40,Math.min(660,Math.round(p.x))),Math.max(40,Math.min(300,Math.round(p.y)))]
 if(plot.value.every(([x,y],i)=>i===drag||Math.hypot(x-next[0],y-next[1])>67))emit('position',drag,next)
}
const bars=computed(()=>{
 if(props.design.kind!=='sort')return []
 const v=props.design.values
 return (props.frame?.order||v.map((_,i)=>i)).map((n,i)=>({n,x:32+(i+.5)*636/v.length,h:v[n]/Math.max(...v)*211,w:428/v.length,value:v[n],active:props.frame?.focus?.includes(i)}))
})
const boxes=computed(()=>{
 if(props.design.kind!=='cargo')return []
 const n=props.design.items.length
 return props.design.items.map(([weight,value],i)=>({x:32+(i+.5)*636/n,h:weight/Math.max(...(props.design.kind==='cargo'?props.design.items.map(p=>p[0]):[]))*160+26,w:464/n,f:props.frame?.load?.[i]||0,weight,value}))
})
</script>
<template>
<svg ref="root" class="firmament" :class="{editable:edit}" viewBox="0 0 700 340" :aria-label="design.kind==='graph'?'星际航线':design.kind==='cargo'?'货舱装载':'序列排序'" @pointermove="move" @pointerup="drag=undefined" @pointercancel="drag=undefined" @lostpointercapture="drag=undefined">
 <g fill="none" stroke="#f0ca89" opacity=".36" transform="rotate(-12 350 170)">
  <ellipse v-for="n in 7" :key="n" cx="350" cy="170" :rx="n*79" :ry="n*42" stroke-width=".8" :stroke-dasharray="n%2?'2 5':undefined"/>
  <path v-for="n in 12" :key="n" d="M350 169H850" :transform="'rotate('+n*30+' 350 170)'" stroke-width=".6"/>
 </g>
 <g fill="#ffefcf"><circle v-for="n in 95" :key="n" :cx="(n*n*131+13*n)%700" :cy="(n*31453)%339" :r="n%5?.85:1.6" :opacity=".4+(n%7)*.08"/>
 <path v-for="n in 8" :key="n" d="M0-11 1.5-1.5 9 0 1.5 1.5 0 11-1.5 1.5-9 0-1.5-1.5Z" :transform="'translate('+((n*193)%682+9)+' '+((n*131)%319+11)+') scale('+(n%2?.92:.56)+')'"/></g>
 <template v-if="design.kind==='graph'">
  <g v-for="(l,i) in lines" :key="i" :class="{target:edit}" @click="edit&&emit('link',i)">
   <line :x1="l.x" :y1="l.y" :x2="l.u" :y2="l.v" :stroke="l.lit?'#ffca61':edge===i?'#fff':'#9bb7d4'" :opacity="l.on?1:.48" :stroke-dasharray="!l.on?'8 10':undefined" :stroke-width="l.lit||edge===i?6:3"/>
   <line :x1="l.x" :y1="l.y" :x2="l.u" :y2="l.v" stroke="transparent" stroke-width="24"/>
   <g :transform="'translate('+((l.x+l.u)/2)+' '+((l.y+l.v)/2)+')'">
    <circle r="16" fill="#0e254a" :stroke="l.lit||edge===i?'#f4ba57':'#98abc0'"/>
    <text fill="#fff1d2" y="1" font-size="20">{{l.on?l.w:'×'}}</text>
   </g>
  </g>
  <g v-for="([x,y],i) in plot" :key="i" :transform="'translate('+x+' '+y+')'" :class="{target:edit}" @pointerdown.prevent="down($event,i)">
   <circle r="31" :fill="frame?.path?.includes(i)?'#efbd6a':'#fff0c8'" stroke="#c09454" stroke-width="3"/>
   <circle r="26" fill="none" stroke="#aa7d3c"/>
   <circle v-if="selected===i||frame?.path?.at(-1)===i" r="36" fill="none" stroke-width="2" stroke-dasharray="9 5" stroke="#ffe092"/>
   <text font-size="31" y="2" font-weight="700" fill="#102b54">{{i+1}}</text>
   <template v-if="i===design.start||i===design.end">
    <circle cx="23" cy="-23" r="14" fill="#132c52" stroke="#e8c577"/>
    <text x="23" y="-21" fill="#ffefcf" font-size="17">{{i===design.start?'起':'终'}}</text>
   </template>
  </g>
 </template>
 <g v-for="b in bars" :key="b.n" class="column" :style="{transform:'translateX('+b.x+'px)'}">
  <rect :x="-b.w/2" :y="278-b.h" :width="b.w" :height="b.h" rx="5" :fill="b.active?'#f6bc57':'#f6e8c5'" stroke="#bc8e54" stroke-width="2"/>
  <text :y="257-b.h" font-size="25" fill="#fff2da">{{b.value}}</text>
  <text y="305" fill="#f0cc89" font-size="20">{{'ABCDEFGHIJ'[b.n]}}</text>
 </g>
 <g v-for="(b,i) in boxes" :key="i" :transform="'translate('+b.x+' 0)'">
  <rect :x="-b.w/2" :y="256-b.h" :width="b.w" :height="b.h" rx="5" fill="#102749" stroke="#e9c982" stroke-width="2"/>
  <rect :x="-b.w/2" :y="256-b.h*b.f" :width="b.w" :height="b.h*b.f" fill="#eab86b"/>
  <text :y="230-b.h" fill="#fff2da" font-size="24">{{b.weight}} t</text>
  <text y="239" :fill="b.h*b.f>=30?'#102749':'#fff2da'" font-size="23">{{'ABCDEFG'[i]}}</text>
  <text y="289" fill="#fff2da" font-size="22">¥{{b.value}}</text>
  <text v-if="b.f" y="318" fill="#fbc96c" font-size="19">{{fmt(b.f*100)}}%</text>
 </g>
</svg>
</template>
<style scoped>
.firmament{display:block;background:radial-gradient(ellipse at 46% 48%,#244778,#0d2752 59%,#051736);border-radius:6px;box-shadow:inset 0 0 0 2px #bc996a;width:100%;user-select:none;overflow:hidden;max-height:50vh}
.firmament text{font-family:Georgia,"SimSun",serif;text-anchor:middle;dominant-baseline:central;pointer-events:none}
.editable{touch-action:none}.target{cursor:pointer}.target:hover{filter:brightness(1.25)}
@media(prefers-reduced-motion:no-preference){.column{transition:transform .38s ease}}
</style>