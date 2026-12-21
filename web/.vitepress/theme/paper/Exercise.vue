<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import type {Lesson} from './lessons'
import {names,type FieldKind} from './leaves'
const props=defineProps<{lesson:Lesson;kind:FieldKind;round:number;solved:boolean}>()
const emit=defineEmits<{next:[];answer:[ok:boolean,msg:string,option:string]}>()
const frame=ref(props.solved||props.round?2:0)
const trial=computed(()=>props.lesson.trials[props.round])
const wrong=ref(-1)
watch(()=>props.round,()=>{wrong.value=-1})
function check(i:number){
  const ok=i===trial.value[2]
  wrong.value=ok?-1:i
  emit('answer',ok,ok?'答对了。'+trial.value[3]:'再看看第 '+(frame.value+1)+' 步，试试其他选项。',trial.value[1][i])
}
</script>
<template>
  <div class="f-scene f-atlas f-exercise" :class="{
    'f-ground':['order','guide','types','insert','sort'].includes(kind),
    'f-climb':['growth','tower','heap','undo'].includes(kind)
  }">
    <div class="f-half">
      <div class="f-label"><div class="f-title">{{names[kind]}}</div>{{lesson.lead}}
        <div class="f-modes"><button v-for="(_,i) in lesson.frames" :key="i" :aria-pressed="frame===i" @click="frame=i">0{{i+1}}</button></div>
      </div>
    </div>
    <div class="f-half f-night">
      <div class="f-frame" :key="frame">
        <div class="f-eq">{{lesson.frames[frame][0]}}</div>
        <div>{{lesson.frames[frame][1]}}</div>
        <button @click="frame=(frame+1)%3">{{frame===2?'从头推演 ↺':'下一步 →'}}</button>
      </div>
      <div class="f-test">
        <div>{{round?'再想一步':'试一试'}}　{{trial[0]}}</div>
        <button v-for="(option,i) in trial[1]" :key="option" :disabled="solved" :aria-pressed="solved&&i===trial[2]" :class="{wrong:wrong===i}" @click="check(i)">{{option}}</button>
        <div v-if="solved"><button @click="emit('next')">{{round?'重新练习':'再想一步'}} →</button></div>
      </div>
    </div>
  </div>
</template>
