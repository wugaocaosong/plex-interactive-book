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
const props=defineProps<{current:string}>()
defineEmits<{go:[id:string,block:string];review:[]}>()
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
        if(correctQuizAnswer(q,a.value))correct.value++
        else if(!weak.value)weak.value=chapter!.end
      }
    }
  }catch{failed.value=true}
})
</script>
<template>
  <div class="journey">
    <p role="alert" v-if="failed||recordError">本机记录读取或保存失败，统计可能不完整。</p>
    <div class="journey-hero">
      <div class="journey-score"><strong>{{Math.round(opened.length/core.length*100)}}%</strong></div>
      <div><small>正文阅读覆盖</small><h3>已打开 {{opened.length}} / {{core.length}} 节</h3>
        <button v-if="next" @click="$emit('go',next.id,next.block)">下一节未读 · {{next.title}} ↗</button><span v-else>已浏览全部正文</span></div>
    </div>
    <dl><div><dt>参与互动</dt><dd>{{active.length}} 节</dd></div><div><dt>测验答对 / 已交</dt><dd>{{correct}} / {{answered}}</dd></div><div><dt>编程通过</dt><dd>{{passed}} 题</dd></div><div><dt>实验星章</dt><dd>{{stars}} / 4</dd></div></dl>
    <button class="journey-advice" v-if="recommendation&&!failed" @click="$emit('go',recommendation.id,recommendation.block)">↗ {{recommendation.text}}</button>
    <div class="journey-chapters">
      <select v-model="selected" aria-label="进度章节">
        <option v-for="(c,i) in atlas" :key="i" :value="i">第 {{i}} 章　{{c.name}}　{{c.sections.filter(s=>visits[s.id]).length}} / {{c.sections.length}}</option>
      </select>
      <span>{{atlas[selected].sections.filter(s=>visits[s.id]).length}} / {{atlas[selected].sections.length}} 节已打开</span>
    </div>
    <h4 class="bookmark-chapter">第 {{selected}} 章　{{atlas[selected].name}}</h4>
    <div class="journey-list"><button v-for="s in atlas[selected].sections" :key="s.id" @click="$emit('go',s.id,s.block)">
      {{s.title}}<small>{{visits[s.id]?.active?'已互动':visits[s.id]?'已打开':'未打开'}}　↗</small></button></div>
    <footer>实验星章 {{stars}} / 4　·　仅统计当前账号在本机的记录。阅读覆盖从本次升级开始，按第 1 至 15 章打开过的正文小节去重。操作页内练习计为参与。<button @click="$emit('review')">三门问题 · 单元回顾 ↗</button></footer>
  </div>
</template>
