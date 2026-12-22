<script setup lang="ts">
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
const main=Object.entries(expeditions)
const bottles={doors:'01',ring:'02',dispatch:'03',merge:'04'}
const classics=Object.entries(chapters).map(([id,k])=>({id,title:names[k],number:bottles[k]})).sort((a,b)=>a.number.localeCompare(b.number))
const current=computed(()=>props.sectionId.startsWith('unit/lab/')?9:props.sectionId.startsWith('unit/monty/')?1:atlas.findIndex(c=>c.sections.some(s=>s.id.split('/')[0]===props.sectionId.split('/')[0])))
const branch=ref<number>(),filter=ref(''),algorithm=ref(''),error=ref('')
const exercises=ref<ExerciseDefinition[]>([]),exercise=ref<ExerciseDefinition>()
const number=computed(()=>branch.value??0)
const chapter=computed(()=>atlas[number.value])
const nodes=atlas
function select(i:number){branch.value=i;filter.value=''}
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
    <section class="learning-experiments" aria-label="实验树">
      <template v-if="branch===undefined">
        <div class="lab-grove">
          <div>
            <h2>实验之树</h2>
            <nav class="learning-tree-scene" aria-label="立体实验">
              <img class="learning-tree-image" src="/assets/lab/experiment-tree.png" alt="">
              <button v-for="e in classics" :key="e.id" class="learning-tree-bottle" :class="'bottle-'+e.number" :aria-label="'立体实验 · '+e.title" @click="emit('paper',e.id)">
                <img src="/assets/lab/monty-message-bottle-no-branch.png" alt="">
                <span class="learning-bottle-number">{{e.number}}</span><span class="tree-title">{{e.title}}</span>
              </button>
            </nav>
            <nav class="tree-classic" aria-label="经典实验"><button @click="emit('monty')">三门故事</button><button @click="josephusOpen=true">约瑟夫环演示</button></nav>
          </div>
          <nav class="lab-canopy" aria-label="章节实验">
            <strong>章节实验</strong>
            <button v-for="(n,i) in nodes" :key="n.name" :class="{here:i===current}" :aria-current="i===current?'location':undefined" @click="select(i)" :aria-label="'第'+i+'章 · '+n.name">
              <b>{{String(i).padStart(2,'0')}}</b>{{n.name}}</button>
          </nav>
        </div>
      </template>
      <section v-else class="lab-shelf" :class="{working:exercise||algorithm}">
        <header><button @click="back">← {{exercise||algorithm?'本章实验':'实验树'}}</button>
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
      <div class="josephus-panel"><header><span>实验二 · 约瑟夫环</span><button class="josephus-back" aria-label="返回实验树" @click="josephusOpen=false">← 返回实验树</button></header>
      <JosephusScene/><p>先看 7 位探险员的环形站位。按住甲板拖动视角。</p></div>
    </section>
  </div>
</template>
