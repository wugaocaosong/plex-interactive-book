<script setup lang="ts">
import {computed,onMounted,ref} from 'vue'
import {lastPrediction,forecastBlock} from './forecast'
import {worlds,loadArchive} from './archive'
const stars=loadArchive().filter((r,i)=>r.achieved===worlds[i].tasks.length).length
import atlas from './reader-atlas.json'
import {core,visits,readVisits,recordError} from './reader-journey'
import {chapterLearning} from './chapter-learning'
import {validQuizAnswer,correctQuizAnswer} from './chapter-quiz-model'
import {allLearning} from './learning-store'
import type {ExerciseAttempt} from './types'
import {useOrbit} from './world/progress'
import {routes} from './voyage/routes'
import {Orbit,Star,FlaskConical,CodeXml,ArrowRight} from 'lucide-vue-next'
const {lit,loaded}=useOrbit()
const chapterScores=ref<Record<number,number>>({})
const percentage=computed(()=>Math.round(opened.value.length/core.length*100))
const dots=computed(()=>atlas.slice(1).map((chapter,index)=>{
 const i=index+1
 const row=Math.floor(index/4),column=row%2?3-index%4:index%4
 const x=12+column*25+row%2*3,y=13+row*24+[2,-3,4,-2][column]
 const open=chapter.sections.filter(s=>visits.value[s.id]).length
 const passed=chapterScores.value[i]===chapterLearning[index].questions.length
 const lab=lit.value.includes(i)
 const label=chapter.name+' · 已打开 '+open+'/'+chapter.sections.length+(lab?' · 实验已点亮':'')+(passed?' · 测验全对':'')
 return {i,x,y,open,lab,passed,label}
}))
const props=defineProps<{current:string}>()
defineEmits<{go:[id:string,block:string];review:[];experiment:[id:number]}>()
const selected=ref(Math.max(0,atlas.findIndex(c=>c.sections.some(s=>s.id===props.current))))
const opened=computed(()=>core.filter(s=>visits.value[s.id]))
const active=computed(()=>opened.value.filter(s=>visits.value[s.id].active))
const revisit=computed(()=>opened.value.filter(s=>!visits.value[s.id].active).sort((a,b)=>visits.value[b.id].opened.localeCompare(visits.value[a.id].opened))[0])
const recommendation=computed(()=>{
 const attempt=lastPrediction.value
 const retry=attempt&&!attempt.passed&&core.find(s=>s.id===attempt.id)
 if(retry)return {text:'刚才的预测还可以再试一次 · '+retry.title,id:retry.id,block:forecastBlock(retry.id)}
 if(revisit.value)return {text:'刚读过，还没动手。试试预测题 · '+revisit.value.title,id:revisit.value.id,block:forecastBlock(revisit.value.id)}
 if(answered.value>correct.value)return {text:'有 '+(answered.value-correct.value)+' 道测验题需要回顾。回到对应章节',id:weak.value,block:''}
 if(!passed.value)return {text:'用 Python 验证一次换门策略',id:'unit/monty/practice',block:''}
 return null
})
const weak=ref('')
const next=computed(()=>core.find(s=>!visits.value[s.id]))
const passed=ref(0),correct=ref(0),answered=ref(0),failed=ref(false)
onMounted(async()=>{
  try{
    await readVisits()
    const records=await allLearning()
    for(const r of records){
      if(r.id.startsWith('attempt:')){
        const results=(r.value as ExerciseAttempt)?.results
        if(results?.length&&results.every(x=>x.passed))passed.value++
      }
      if(!r.id.startsWith('chapter-quiz:v2:'))continue
      const chapter=chapterLearning.find(c=>r.id==='chapter-quiz:v2:'+c.id)
      const saved=r.value as {responses?:{id:string;submitted:boolean;value:unknown}[]}
      for(const q of chapter?.questions||[]){
        const a=saved?.responses?.find(row=>row.id===q.id)
        if(!a?.submitted||!validQuizAnswer(q,a.value))continue
        answered.value++
        if(correctQuizAnswer(q,a.value)){
          correct.value++
          const i=chapterLearning.indexOf(chapter!)+1
          chapterScores.value[i]=(chapterScores.value[i]||0)+1
        }
        else if(!weak.value)weak.value=chapter!.end
      }
    }
  }catch{failed.value=true}
})
</script>
<template>
  <div class="journey">
    <p role="alert" v-if="failed||recordError">本机记录读取或保存失败，统计可能不完整。</p>
    <section class="flight-record">
      <div class="journey-hero">
        <div class="reading-dial">
          <svg viewBox="0 0 120 90" aria-hidden="true"><path d="M 15 79 A 50 50 0 1 1 105 79" pathLength="100"/>
            <path d="M 15 79 A 50 50 0 1 1 105 79" pathLength="100" :stroke-dasharray="percentage+' 100'"/></svg>
          <strong>{{percentage}}%</strong>
        </div>
        <h3>已打开 {{opened.length}} / {{core.length}} 节</h3>
        <dl>
          <div><dt><Orbit :size="15"/> 互动</dt><dd>{{active.length}} 节</dd></div>
          <div><dt><Star :size="15"/> 答对 / 已交</dt><dd>{{correct}} / {{answered}}</dd></div>
          <div><dt><FlaskConical :size="15"/> 实验点亮</dt><dd>{{loaded?lit.length:'–'}} / 17</dd></div>
          <div><dt><CodeXml :size="15"/> 编程通过</dt><dd>{{passed}} 题</dd></div>
        </dl>
        <button v-if="next" @click="$emit('go',next.id,next.block)" :title="next.title">下一节未读 <ArrowRight :size="16"/></button>
      </div>
      <div class="chart-wrap">
        <div class="chart-heading">
          <img src="/brand/handbook-e/portrait.png" alt=""/>
          <span>{{selected?'第 '+selected+' 章':'序章'}} · {{atlas[selected].name}}</span>
        </div>
        <nav aria-label="章节星图" class="flight-chart">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
           <ellipse v-for="k in 3" :key="k" cx="50" cy="52" :rx="k*12+17" :ry="k*9+9" transform="rotate(-21 50 50)"/>
           <polyline :points="dots.map(d=>d.x+','+d.y).join(' ')"/>
           <line v-for="(d,i) in dots.slice(1)" :key="i" :x1="dots[i].x" :y1="dots[i].y" :x2="d.x" :y2="d.y"
             :class="{lit:d.open&&dots[i].open}"/>
          </svg>
          <button v-for="d in dots" :key="d.i" :style="{left:d.x+'%',top:d.y+'%'}" :data-journey-star="d.i"
            :aria-label="d.label" :title="d.label" :aria-pressed="selected===d.i"
            :class="{visited:d.open,passed:d.passed,experiment:d.lab}" @click="selected=d.i">
            <span>{{String(d.i).padStart(2,'0')}}</span><Star v-if="d.lab" :size="14" fill="currentColor"/>
          </button>
        </nav>
        <div class="chart-key"><span>已打开</span><span>测验全对</span><span><Star :size="13" fill="currentColor"/>实验点亮</span></div>
      </div>
    </section>
    <div class="journey-chapters">
      <select v-model="selected" aria-label="进度章节">
        <option v-for="(c,i) in atlas" :key="i" :value="i">{{i?'第 '+i+' 章':'序章'}}　{{c.name}}　{{c.sections.filter(s=>visits[s.id]).length}} / {{c.sections.length}}</option>
      </select>
      <button class="chart-lab" @click="$emit('experiment',selected)"><FlaskConical :size="16"/> {{selected===4?'约瑟夫环':routes[selected][1]}} ↗</button>
    </div>
    <div class="chart-status" aria-live="polite">
      <span>打开 {{atlas[selected].sections.filter(s=>visits[s.id]).length}} / {{atlas[selected].sections.length}} 节</span>
      <span v-if="selected">测验答对 {{chapterScores[selected]||0}} / {{chapterLearning[selected-1].questions.length}}</span>
      <span>{{lit.includes(selected)?'实验已点亮':'实验未点亮'}}</span>
    </div>
    <div class="journey-list"><button v-for="s in atlas[selected].sections" :key="s.id" @click="$emit('go',s.id,s.block)">
      {{s.title}}<small>{{visits[s.id]?.active?'已互动':visits[s.id]?'已打开':'未打开'}}　↗</small></button></div>
    <button class="journey-advice" v-if="recommendation&&!failed" @click="$emit('go',recommendation.id,recommendation.block)">↗ {{recommendation.text}}</button>
    <footer>实验星章 {{stars}} / 4　·　阅读覆盖统计第 1 至 15 章正文。<button @click="$emit('review')">三门问题 · 单元回顾 ↗</button></footer>
  </div>
</template>
<style src="./journey-chart.css"/>
