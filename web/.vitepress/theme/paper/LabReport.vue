<script setup lang="ts">
import {computed,ref,onMounted,onBeforeUnmount} from 'vue'
import {names,type PaperKind} from './leaves'
import {historyFor,sectionFor,guideFor,type Entry} from './coach'
import {localLearningKey} from '../learning-scope'
import {download} from '../learning-store'
const props=defineProps<{kind:PaperKind}>()
const emit=defineEmits<{close:[]}>()
const id=sectionFor(props.kind),key=localLearningKey('report:'+id),guide=guideFor(id)
const prompts:Record<string,string>={
 doors:'先选一扇门。主持人知道奖品位置，必开另一扇羊门并允许换门。你预测保留和换门哪种更容易赢？',
 ring:'7 人从 1 号开始报数，每数到 3 就出列。第二位出列的是谁？谁会留下？',
 dispatch:'按配送优先级和按最少跳数搜索，第一站会一样吗？',
 merge:'两个有序队列的下一个最小值可能藏在队尾吗？'}
const transfer:Record<string,string>={doors:'换成 100 扇门，主持人打开 98 扇羊门后，换门胜率是多少？',ring:'把间隔改成 2，写出前 3 个出列编号。',dispatch:'如果不同航段耗时不同，最少跳数还能保证最快吗？',merge:'如果增加第三列有序货箱，下一次要比较哪些位置？'}
const report=ref({prediction:'',why:'',apply:'',start:0}),events=ref<Entry[]>([]),status=ref(''),runs=ref(0),wins=ref(0)
const question=prompts[props.kind]
const rows=computed(()=>events.value.filter(e=>e.section===id&&e.at>=report.value.start&&e.action!=='hint'))
const summary=computed(()=>rows.value.length+' 次操作 · '+rows.value.filter(e=>e.action==='retry').length+' 次重试')
function save(){try{localStorage.setItem(key,JSON.stringify({...report.value,runs:runs.value,wins:wins.value}));status.value='已保存到本机'}catch{status.value='保存失败，请先导出'}}
function simulate(){
 let n=0
 for(let i=0;i<1000;i++)if(Math.floor(Math.random()*3)!==0)n++
 wins.value=n;runs.value=1000;save()
}
const simulation=computed(()=>runs.value?'模拟 1000 轮 · 换门赢 '+wins.value+' 次，保留赢 '+(1000-wins.value)+' 次。':'')
function exportText(){
 const body=[names[props.kind]+' · 实验报告',new Date().toLocaleString(),question,'我的预测：'+report.value.prediction,summary,...rows.value.map(r=>new Date(r.at).toLocaleTimeString()+' '+r.text),simulation.value,'解释：'+report.value.why,transfer[props.kind],'迁移：'+report.value.apply].join('\n')
 download(names[props.kind]+'-实验报告.txt','\ufeff'+body,'text/plain;charset=utf-8')
}
function again(){if(!confirm('开始新一轮记录？原有操作仍保留在章节复盘中，请先导出需要保留的报告。'))return
 report.value={prediction:'',why:'',apply:'',start:Date.now()};runs.value=wins.value=0;save()}
async function read(){events.value=await historyFor(id)}
onMounted(()=>{
 try{const data=JSON.parse(localStorage.getItem(key)||'null');if(data){report.value=data;runs.value=data.runs;wins.value=data.wins}}catch{}
 void read();window.addEventListener('plex-coach-step',read)
})
onBeforeUnmount(()=>window.removeEventListener('plex-coach-step',read))
</script>
<template><aside class="lab-journal" role="dialog" aria-label="实验报告" @keydown.stop @keydown.esc="emit('close')" @pointerdown.stop @wheel.stop>
<header><strong>{{names[kind]}} · 实验报告</strong><button @click="emit('close')">返回实验</button></header>
<label>01　提出问题<br>{{question}}</label>
<label>02　我的预测<textarea v-model="report.prediction" maxlength="600" @input="save" placeholder="先写下直觉和理由，再返回实验验证。"/></label>
<b>03　动手验证 · {{summary}}</b>
<p v-if="!rows.length">返回实验完成操作，结果将自动记录在这里。</p>
<ol><li v-for="(r,i) in rows" :key="i">{{r.text}}</li></ol>
<template v-if="kind==='doors'"><button @click="simulate">模拟 1000 轮</button><p>{{simulation}}</p></template>
<label>04　解释结果<textarea v-model="report.why" maxlength="1500" @input="save" :placeholder="guide[0]"/></label>
<label>05　迁移应用<br>{{transfer[kind]}}<textarea v-model="report.apply" maxlength="1000" @input="save"/></label>
<footer><button @click="exportText">导出报告</button><button @click="again">新一轮</button> {{status}}</footer>
</aside></template>
<style scoped>
.lab-journal{position:absolute;z-index:90;inset:4% 4% 4% auto;width:min(440px,92%);padding:20px;background:#0a1e34fa;color:#e0efff;box-sizing:border-box;overflow:auto;overscroll-behavior:contain;pointer-events:auto;text-align:left;font:14px/1.7 system-ui;border-radius:20px;box-shadow:0 12px 50px #0006}
header,footer{display:flex;align-items:center;gap:8px;flex-wrap:wrap}header{justify-content:space-between;font-size:17px}
label,b{display:block;margin:14px 0;color:#b8eaff}textarea{display:block;width:100%;box-sizing:border-box;background:#132e4e;border:1px solid #446985;color:white;padding:8px;border-radius:9px;font:inherit}
.lab-journal button{background:#164e83;padding:6px 11px;border:0;color:white;border-radius:10px;cursor:pointer}ol{padding-left:20px;max-height:140px;overflow:auto}
</style>