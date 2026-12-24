<script setup lang="ts">
import BottleWorld from './BottleWorld.vue'
import ExperimentArchive from './ExperimentArchive.vue'
import {onMounted,ref,computed,defineAsyncComponent} from 'vue'
import type {ExerciseDefinition} from './types'
import {algorithms} from './algorithm-labs'
import AlgorithmLab from './AlgorithmLab.vue'
import CodePanel from './CodePanel.vue'
import {chapters,names,expeditions} from './paper/leaves'
import atlas from './reader-atlas.json'
import {conceptEntries,conceptTitles} from './concept-activities'
import {flushLearning} from './learning-flush'
const props=defineProps<{sectionId:string;initialJosephus?:boolean}>()
const emit=defineEmits<{monty:[];paper:[id:string];experiment:[id:string,kind:string,key:string]}>()
const JosephusScene=defineAsyncComponent(()=>import('./JosephusScene.vue'))
const josephusOpen=ref(!!props.initialJosephus)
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
const main=Object.entries(expeditions)
const bottles={doors:'01',ring:'02',dispatch:'03',merge:'04'}
const classics=Object.entries(chapters).map(([id,k])=>({id,title:names[k],number:bottles[k]})).sort((a,b)=>a.number.localeCompare(b.number))
const current=computed(()=>props.sectionId.startsWith('unit/lab/')?9:props.sectionId.startsWith('unit/monty/')?1:atlas.findIndex(c=>c.sections.some(s=>s.id.split('/')[0]===props.sectionId.split('/')[0])))
const catalog=ref(false)
const branch=ref<number>(),filter=ref(''),algorithm=ref(''),error=ref('')
const exercises=ref<ExerciseDefinition[]>([]),exercise=ref<ExerciseDefinition>()
const number=computed(()=>branch.value??0)
const chapter=computed(()=>atlas[number.value])
const nodes=atlas
function related(index:number,step:number){
  if(index===0){
    const topic=['cases','explain','compare','practice','reflection'][step]
    emit('experiment','unit/monty/'+topic,'专题','')
  }else if(index===1)emit('experiment','chapter_array_and_linkedlist/josephus-code','专题','')
  else if(index===2){
    if(step<4)emit('experiment','chapter_graph/'+(step<2?'graph_operations':'graph_traversal'),'交互',step<2?'graph':'traversal')
    else emit('experiment',step===7?'unit/lab/report':'unit/lab/sort-search','专题','')
  }else emit('experiment','chapter_divide_and_conquer/divide_and_conquer','分治',step<2?'lab-merge':'code-merge')
}
function select(i:number){catalog.value=true;branch.value=i;filter.value=''}
function lessonNumber(id:string){
  if(id.startsWith('monty-'))return 1
  const [,group,item]=id.split('-').map(Number)
  if(group===5)return [1,4].includes(item)?7:9
  if(group===6)return item===4?12:2
  return [0,4,5,10,11][group]
}
const items=computed(()=>[
  ...classics.filter(c=>({ '01':1,'02':4,'03':9,'04':12 } as Record<string,number>)[c.number]===number.value).map(c=>({kind:'立体',title:c.title,id:c.id,key:''})),
  ...chapter.value.sections.map(s=>({kind:'互动',id:s.id,title:s.title,key:s.block})),
  ...conceptEntries.filter(e=>chapter.value.sections.some(s=>s.id===e.section)).map(e=>({kind:'交互',title:conceptTitles[e.id],key:e.id,id:e.section})),
  ...chapter.value.labs.filter(x=>!['示例','专题'].includes(x.kind)),
  ...algorithms.filter(a=>(a.id.startsWith('graph-')?9:[4,5,10,11,7,2][a.group])===number.value).map(a=>({id:a.id,key:'',kind:'推演',title:a.title})),
  ...exercises.value.filter(x=>lessonNumber(x.id)===number.value).map(x=>({id:x.id,key:'',kind:'编程',title:x.title})),
  ...chapter.value.labs.filter(x=>['示例','专题'].includes(x.kind))
])
function launch(x:typeof items.value[number]){
  if(x.kind==='立体')emit('paper',x.id)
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
onMounted(async()=>{
  try{
    const r=await fetch('/learning/exercises.json')
    if(!r.ok)throw Error()
    exercises.value=await r.json()
  }catch{error.value='编程练习未能加载，请重新打开实验室。'}
})
</script>
<template>
  <div class="learning-hub">
    <section class="learning-experiments" aria-label="实验舱">
      <ExperimentArchive v-if="branch===undefined" :classics="classics" :catalog="catalog" @related="related" @paper="emit('paper',$event)">
          <nav class="mission-links" aria-label="正文大实验"><button v-for="c in classics" :key="c.id" @click="emit('paper',c.id)">{{c.title}}</button></nav>
          <div class="orbit-navigation"><button aria-label="向前浏览章节" @click="slide(-1)">←</button><strong>章节实验</strong><button aria-label="向后浏览章节" @click="slide(1)">→</button></div>
          <nav ref="track" class="lab-canopy" aria-label="章节实验" @wheel="wheel">
            <button v-for="(n,i) in nodes" :key="n.name" :class="{here:i===current}" :aria-current="i===current?'location':undefined" @click="select(i)" :aria-label="'第'+i+'章 · '+n.name">
              <b>CH　{{String(i).padStart(2,'0')}}</b><span :class="['ar-flask','f'+i%4]" :style="{'--phase':-(i*.52)+'s'}"><BottleWorld :index="i"/></span>{{n.name}}</button>
          </nav>
      </ExperimentArchive>
      <section v-else class="lab-shelf" :class="{working:exercise||algorithm}">
        <header><button @click="back">← {{exercise||algorithm?'本章实验':'档案馆'}}</button>
          <strong>第 {{number}} 章　{{chapter.name}}</strong></header>
        <CodePanel v-if="exercise" :exercise="exercise" :key="exercise.id"/>
        <AlgorithmLab v-else-if="algorithm" :initial-id="algorithm"/>
        <template v-else>
          <button class="lab-main" @click="emit('paper',main[number][0])"><small>章节主实验</small>{{names[main[number][1]]}}　→</button>
          <nav><button v-for="kind in ['',...new Set(items.map(x=>x.kind))]" :key="kind" :aria-pressed="filter===kind" @click="filter=kind">{{kind||'全部'}}</button></nav>
          <p v-if="error" role="alert">{{error}}</p>
          <div class="lab-options"><button v-for="(x,i) in items.filter(x=>!filter||x.kind===filter)" :key="x.kind+x.id+x.key+i" @click="launch(x)"><small>{{x.kind}}</small>{{x.title}}<span>↗</span></button></div>
        </template>
      </section>
    </section>
    <section v-if="josephusOpen" class="josephus-overlay" aria-label="约瑟夫环实验预览">
      <div class="josephus-panel"><header><span>实验二 · 约瑟夫环</span><button class="josephus-back" aria-label="返回档案馆" @click="josephusOpen=false">← 返回档案馆</button></header>
      <JosephusScene/><p>先看 7 位探险员的环形站位。按住甲板拖动视角。</p></div>
    </section>
  </div>
</template>
