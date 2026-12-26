<script setup lang="ts">
import BottleWorld from './BottleWorld.vue'
import ExperimentArchive from './ExperimentArchive.vue'
import {onMounted,onBeforeUnmount,ref,computed} from 'vue'
import type {ExerciseDefinition} from './types'
import {algorithms} from './algorithm-labs'
import AlgorithmLab from './AlgorithmLab.vue'
import CodePanel from './CodePanel.vue'
import {names,expeditions} from './paper/leaves'
import { missions, classics as mainIds, related as compare, fromSection } from './voyage/catalog'
import { getLearning } from './learning-store'
import './voyage/launch.css'
import atlas from './reader-atlas.json'
import {conceptEntries,conceptTitles} from './concept-activities'
import {flushLearning} from './learning-flush'
const props=defineProps<{sectionId:string}>()
const emit=defineEmits<{voyage:[n:number];extended:[n:number];paper:[id:string,kind?:string];experiment:[id:string,kind:string,key:string]}>()
const track=ref<HTMLElement>()
function slide(direction:number){
 const el=track.value
 if(el)el.scrollBy({left:direction*el.clientWidth*.8,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})
}
function wheel(e:WheelEvent){
 const el=track.value
 if(!el||Math.abs(e.deltaX)>Math.abs(e.deltaY)||e.ctrlKey)return
 e.preventDefault()
 el.scrollLeft+=e.deltaY
}
const current=computed(()=>fromSection(props.sectionId)??1)
const last=ref<number>()
const catalog=ref(false)
const branch=ref<number>(),filter=ref(''),algorithm=ref(''),error=ref('')
const exercises=ref<ExerciseDefinition[]>([]),exercise=ref<ExerciseDefinition>()
const number=computed(()=>branch.value??0)
const chapter=computed(()=>atlas[number.value])
const nodes=atlas
const mission=computed(()=>missions[number.value])
const prep=computed(()=>mission.value.prep)
const prepTitle=computed(()=>prep.value?names[expeditions[prep.value as keyof typeof expeditions]]:'')
const partner=computed(()=>missions[compare[number.value]])
function select(i:number){catalog.value=true;branch.value=i;filter.value=''}
function lessonNumber(id:string){
  if(id.startsWith('monty-'))return 1
  const [,group,item]=id.split('-').map(Number)
  if(group===5)return [1,4].includes(item)?7:9
  if(group===6)return item===4?12:2
  return [0,4,5,10,11][group]
}
const items=computed(()=>[
  ...chapter.value.sections.map(s=>({kind:'互动',id:s.id,title:s.title,key:s.block})),
  ...conceptEntries.filter(e=>chapter.value.sections.some(s=>s.id===e.section)).map(e=>({kind:'交互',title:conceptTitles[e.id],key:e.id,id:e.section})),
  ...chapter.value.labs.filter(x=>!['示例','专题'].includes(x.kind)),
  ...algorithms.filter(a=>(a.id.startsWith('graph-')?9:[4,5,10,11,7,2][a.group])===number.value).map(a=>({id:a.id,key:'',kind:'推演',title:a.title})),
  ...exercises.value.filter(x=>lessonNumber(x.id)===number.value).map(x=>({id:x.id,key:'',kind:'编程',title:x.title})),
  ...chapter.value.labs.filter(x=>['示例','专题'].includes(x.kind))
])
function launch(x:typeof items.value[number]){
  const lab=missions.find(m=>m.section===x.id)
  if(lab&&(x.kind==='互动'||(x.kind==='分治'&&x.key==='lab-merge')))emit('voyage',lab.id)
  else if(x.kind==='编程')exercise.value=exercises.value.find(e=>e.id===x.id)
  else if(x.kind==='推演')algorithm.value=x.id
  else emit('experiment',x.id,x.kind,x.key)
}
async function back(){
  if(algorithm.value||exercise.value){
    await flushLearning()
    algorithm.value=''
    exercise.value=undefined
  }else branch.value=undefined
}
async function refreshLast(e:Event){
  if((e as CustomEvent).detail?.id==='voyage-last')last.value=await getLearning<number|undefined>('voyage-last',undefined)
}
onBeforeUnmount(()=>window.removeEventListener('plex-learning-changed',refreshLast))
onMounted(async()=>{
  window.addEventListener('plex-learning-changed',refreshLast)
  last.value=await getLearning<number|undefined>("voyage-last",undefined)
  try{
    const r=await fetch('/learning/exercises.json')
    if(!r.ok)throw Error()
    exercises.value=await r.json()
  }catch{error.value='编程练习未能加载，请重新打开实验舱。'}
})
</script>
<template>
  <div class="learning-hub">
    <section class="learning-experiments" aria-label="实验舱">
      <ExperimentArchive v-if="branch===undefined" :current="current" @extended="emit('extended',$event)" :last="last" @voyage="emit('voyage',$event)" :catalog="catalog">
          <nav class="mission-links" aria-label="正文大实验"><button v-for="n in mainIds" :key="n" @click="emit('voyage',n)">{{ missions[n].label }}</button></nav>
          <div class="orbit-navigation"><button aria-label="向前浏览章节" @click="slide(-1)">←</button><strong>章节实验</strong><button aria-label="向后浏览章节" @click="slide(1)">→</button></div>
          <nav ref="track" class="lab-canopy" aria-label="章节实验" @wheel="wheel">
            <button v-for="(n,i) in nodes" :key="n.name" :class="{here:i===current}" :aria-current="i===current?'location':undefined" @click="select(i)" :aria-label="'第'+i+'章 · '+n.name">
              <b>CH　{{String(i).padStart(2,'0')}}</b><span :class="['ar-flask','f'+i%4]" :style="{'--phase':-(i*.52)+'s'}"><BottleWorld :index="i"/></span>{{n.name}}<small>{{missions[i].label}}</small></button>
          </nav>
      </ExperimentArchive>
      <section v-else class="lab-shelf" :class="{working:exercise||algorithm}">
        <header><button @click="back">← {{exercise||algorithm?'本章实验':'档案馆'}}</button>
          <strong>第 {{number}} 章　{{chapter.name}}</strong></header>
        <CodePanel v-if="exercise" :exercise="exercise" :key="exercise.id"/>
        <AlgorithmLab v-else-if="algorithm" :initial-id="algorithm"/>
        <template v-else>
          <div class="vx-brief">
            <button class="lab-main" @click="emit('voyage',number)" :data-voyage="number"><small>{{number===0?'序幕挑战':number===16?'综合挑战':'章节主实验'}}</small><b>{{mission.label}}　↗</b><span>{{mission.goal}}</span></button>
            <div><button v-if="prep" @click="emit('paper',prep,expeditions[prep as keyof typeof expeditions])">准备练习 · {{prepTitle}}</button>
            <button v-if="mission.classic" @click="emit('extended',number)">进阶 · {{mission.title}}</button>
            <button @click="emit('voyage',partner.id)">跨章对照 · {{partner.label}}</button></div>
          </div>
          <nav><button v-for="kind in ['',...new Set(items.map(x=>x.kind))]" :key="kind" :aria-pressed="filter===kind" @click="filter=kind">{{kind||'全部'}}</button></nav>
          <p v-if="error" role="alert">{{error}}</p>
          <div class="lab-options"><button v-for="(x,i) in items.filter(x=>!filter||x.kind===filter)" :key="x.kind+x.id+x.key+i" @click="launch(x)"><small>{{x.kind}}</small>{{x.title}}<span>↗</span></button></div>
        </template>
      </section>
    </section>
  </div>
</template>
