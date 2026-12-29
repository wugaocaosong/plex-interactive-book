<script setup lang="ts">
import {computed,ref} from 'vue'
import {X,Sparkles} from 'lucide-vue-next'
type Quiz = {question:string;answer:number;hint:string;reason:string}
const props=defineProps<{topic:string;quiz?:Quiz;question:string}>()
const emit=defineEmits<{dismiss:[];discuss:[text:string];answer:[passed:boolean]}>()
const selected=ref<number>()
const passed=computed(()=>selected.value!==undefined&&selected.value===props.quiz?.answer)
const choices=computed(()=>{
  if(!props.quiz)return []
  const n=props.quiz.answer
  const values=[n,n>0?n-1:n+2,n+1]
  const i=Math.floor(Math.random()*3)
  return values.slice(i).concat(values.slice(0,i))
})
function answer(n:number){
  selected.value=n
  emit('answer',passed.value)
}
</script>
<template>
  <section class="pet-question" role="region" aria-label="小 E 提问" @keydown.stop @keydown.esc="emit('dismiss')">
    <header><Sparkles :size="16"/><strong>{{topic}}</strong><button aria-label="收起提问" @click="emit('dismiss')"><X :size="17"/></button></header>
    <p aria-live="polite">{{question}}</p>
    <div v-if="quiz" class="pet-choices">
      <button v-for="n in choices" :key="n" :aria-pressed="n===selected" :disabled="passed" @click="answer(n)">{{n}}</button>
    </div>
    <p role="status" v-if="quiz&&selected!==undefined">{{passed?'猜对啦！'+quiz.reason:'再想想，'+quiz.hint}}。</p>
    <footer><button @click="emit('discuss',question)">一起想想 ↗</button>
    <button @click="emit('dismiss')">{{passed?'继续阅读':'稍后再说'}}</button></footer>
  </section>
</template>
<style scoped>
.pet-question{position:fixed;z-index:698;box-sizing:border-box;width:min(274px,100vw - 24px);max-height:calc(100dvh - 116px);overflow:auto;padding:13px 12px 12px;border:1px solid #8fccfc87;border-radius:20px;background:radial-gradient(ellipse at top left,#17477e,#0b1f3afc 78%);box-shadow:0 12px 36px #020e2655;color:#f5fcff;font:500 15px/1.55 'Noto Sans SC',sans-serif}
.pet-question header,.pet-question footer,.pet-choices{display:flex;align-items:center;gap:7px}
.pet-question header{color:#a0eaff;font-size:14px}
.pet-question strong{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;flex:1}
.pet-question p{margin:6px 0 10px}
.pet-question button{display:grid;place-items:center;border:0;background:none;color:inherit;min-height:30px;padding:2px;cursor:pointer;font:inherit}
.pet-question footer{font-size:13px;justify-content:space-between;color:#a5deff;margin-top:6px;white-space:nowrap}
.pet-question button:hover{color:white}
.pet-question .pet-choices button{flex:1;font:600 17px/1.6 system-ui;background:#25538390;border:1px solid #80c8ff66;border-radius:10px}
.pet-question .pet-choices button:is(:hover,[aria-pressed=true]){color:#052342;background:#a3f0ff}
.pet-question [role=status]{font-size:14px;color:#fcdfa3}
.pet-question .pet-choices button[aria-pressed=true]:not([disabled]){background:#ffdfa1;color:#452a0c}
</style>
