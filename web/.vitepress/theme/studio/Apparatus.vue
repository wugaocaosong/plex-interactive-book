<script setup lang="ts">
import {computed} from 'vue'
import {ints,rows,type Lesson,type Bindings} from './templates'
const p=defineProps<{id:Lesson;initial:Bindings;vars:Bindings;selected:number;turn:number;locked:boolean}>()
const emit=defineEmits<{tap:[index:number]}>()
const s=computed(()=>({...p.initial,...p.vars}))
const list=computed(()=>ints(p.id===10?s.value.series:s.value.arr))
const queue=computed(()=>ints(s.value.alive))
const path=computed(()=>ints(s.value.path))
const seat=computed(()=>ints(s.value.gone))
const chairs=computed(()=>[...queue.value,...seat.value].sort((a,b)=>a-b).slice(0,14))
const count=computed(()=>Math.min(6,Math.max(1,Number(s.value.n)||4)))
const cols=computed(()=>ints(s.value.cols))
const root=computed(()=>Number(s.value.root))
const boarding=computed(()=>Number(s.value.cursor)%queue.value.length)
function ringPos(i:number){
  const a=i*Math.PI*2/Math.max(1,chairs.value.length)
  return {left:(50+Math.sin(a)*36)+'%',top:(50-Math.cos(a)*35.6)+'%'}
}
const nodes=computed(()=>{
  const tree=rows(s.value.tree)
  const set=new Set<number>()
  const result:{value:number;id:number;x:number;y:number;parent:number}[]=[]
  function branch(i:number,level:number,parent:number){
    if(!tree[i]||set.has(i))return
    set.add(i)
    branch(tree[i][1],level+1,i)
    result.push({value:tree[i][0],id:i,x:result.length,y:level,parent})
    branch(tree[i][2],level+1,i)
  }
  branch(0,0,-1)
  tree.forEach((_,i)=>branch(i,0,-1))
  const depth=Math.max(1,...result.map(n=>n.y))
  return result.map(n=>({...n,x:12+76*(result.length<2?.5:n.x/(result.length-1)),y:18+n.y*60/depth}))
})
const edges=computed(()=>nodes.value.flatMap(b=>{
  const a=nodes.value.find(c=>c.id===b.parent)
  return a?[{a,b}]:[]
}))
const broken=computed(()=>p.id===4?!queue.value.length:p.id===7?!nodes.value.length:p.id===13?false:!list.value.length)
</script>
<template>
<div class="st-apparatus" :class="'st-'+id">
  <svg class="st-scale" aria-hidden="true" viewBox="0 0 560 300" preserveAspectRatio="none">
    <defs>
      <linearGradient id="plexy-brass" x1="0" y1="0" x2=".3" y2="1">
        <stop stop-color="#67360d"/><stop offset=".22" stop-color="#f6c369"/><stop offset=".34" stop-color="#fff4bf"/><stop offset=".65" stop-color="#ab6224"/><stop offset=".87" stop-color="#703306"/><stop offset="1" stop-color="#f7c978"/>
      </linearGradient>
      <radialGradient id="plexy-blue"><stop stop-color="#31578c"/><stop offset="1" stop-color="#0e2242"/></radialGradient>
    </defs>
    <g v-if="id===11||id===10">
      <rect x="28" y="118" width="509" height="120" rx="32" fill="url(#plexy-blue)" stroke="url(#plexy-brass)" stroke-width="10"/>
      <g :transform="'translate(83,154) rotate('+ (turn*9) +')'" class="st-gear">
        <circle r="82" fill="#092443" stroke="url(#plexy-brass)" stroke-width="12"/>
        <path v-for="i in 12" :key="i" :transform="'rotate('+i*30+')'" d="M 0 0 V-77" stroke="url(#plexy-brass)" stroke-width="7"/>
        <circle r="34" fill="url(#plexy-brass)"/>
      </g>
      <rect x="40" y="158" width="475" height="20" fill="url(#plexy-brass)" rx="5"/>
      <g v-for="i in 25" :key="i"><path :d="'M'+(39+i*18.5)+' 180v'+(i%5?7:17)" stroke="#f3c980" stroke-width="2"/></g>
      <g v-for="j in 2" :key="j" :transform="'translate('+(j===1?48:508)+',172)'">
        <rect x="-12" y="-39" width="24" height="111" rx="6" fill="url(#plexy-brass)"/>
        <rect x="-26" y="66" width="52" height="12" rx="3" fill="url(#plexy-brass)"/>
        <circle r="20" fill="url(#plexy-brass)" stroke="#5e320c" stroke-width="2"/>
        <circle r="8" fill="#162e51" stroke="#ffdc9f" stroke-width="2"/>
      </g>
    </g>
    <g v-else-if="id===4" transform="translate(280 150)">
      <ellipse rx="220" ry="125" fill="url(#plexy-blue)" stroke="url(#plexy-brass)" stroke-width="10"/>
      <ellipse rx="155" ry="80" fill="none" stroke="#ffe0a8" stroke-width="1"/>
      <path d="M0 -78 15 -21 72 -40 30 -11 150 0 30 11 72 40 15 21 0 78 -15 21 -72 40 -30 11 -150 0 -30 -11 -72 -40 -15 -21 Z" fill="url(#plexy-brass)"/>
    </g>
  </svg>
  <div v-if="broken" class="st-error">当前变量没有可绘制的序列，请查看下方变量与输出。</div>
  <div v-else-if="id===11||id===10" class="st-rack">
    <button v-for="(n,i) in list" :key="i" :data-tap="i" :disabled="locked"
      :class="{chosen:selected===i||id===10&&s.mid===i||id===11&&typeof s.j==='number'&&(s.j===i||s.j+1===i),
        out:id===10&&(i<Number(s.lo)||i>=Number(s.hi)),landed:id===10&&s.lo===s.hi&&s.lo===i}"
      :aria-label="'第 '+(i+1)+' 格，值 '+n" @click="emit('tap',i)">
      <span>{{n}}</span><small>{{i}}</small>
    </button>
  </div>
  <template v-else-if="id===4">
    <button class="st-medal" v-for="(v,i) in chairs" :key="i" :style="ringPos(i)" :class="{ash:seat.includes(v),lit:v===queue[boarding]}" :disabled="locked||seat.includes(v)"
      :aria-label="'从 '+v+' 号开始'" :data-tap="v" @click="emit('tap',v)">{{v}}</button>
    <b class="st-count">{{Number(s.count)||0}}</b>
  </template>
  <template v-else-if="id===7">
    <svg class="st-tree" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <line v-for="({a,b},ix) in edges" :key="ix" :x1="a.x" :x2="b.x" :y1="a.y" :y2="b.y" stroke="url(#plexy-brass)" stroke-width="2"/>
    </svg>
    <button v-for="node in nodes" :key="node.id" class="st-medal" :style="{left:node.x+'%',top:node.y+'%'}"
      :class="{lit:s.i===node.id||(!('i' in vars)&&root===node.id),visited:path.includes(node.value)}"
      :data-tap="node.id" :disabled="locked" :aria-label="'从节点 '+node.value+' 开始遍历'" @click="emit('tap',node.id)">{{node.value}}</button>
  </template>
  <div v-else-if="id===13" class="st-board" :style="{gridTemplateColumns:'repeat('+count+',1fr)'}">
    <template v-for="r in count" :key="r">
      <button v-for="c in count" :key="c" :class="{night:(r+c)%2===0,checking:s.col===c-1&&s.row===r-1,conflict:s.col===c-1&&s.row===r-1&&s.safe===false}"
      :disabled="locked||r!==cols.length+1" :data-tap="c-1" :aria-label="'第 '+r+' 行第 '+c+' 列'" @click="emit('tap',c-1)"><span v-if="cols[r-1]===c-1">✦</span></button>
    </template>
  </div>
</div>
</template>
