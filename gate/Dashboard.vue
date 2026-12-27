<script setup lang="ts">
const subject=['三门问题','初识算法','复杂度分析','数据结构','数组与链表','栈与队列','哈希表','树','堆','图','搜索','排序','分治','回溯','动态规划','贪心','最后的远征']
import Classroom from './Classroom.vue'
import {request} from '../web/.vitepress/theme/classroom/api'
import {ref,onMounted,computed} from 'vue';
const cls=ref(''),chapter=ref(''),day=ref(''),student=ref(''),result=ref<any>(),error=ref('');let sequence=0;
async function load(){const serial=++sequence;error.value='';try{const data=await request('overview?'+new URLSearchParams({class_id:cls.value,chapter:chapter.value,since:day.value,student_id:student.value}));if(serial===sequence)result.value=data;}catch(e){if(serial===sequence){error.value=String(e);result.value=undefined;}}}
async function leave(){await fetch('/__plex/logout',{method:'POST'});sessionStorage.removeItem('plex-account');location.assign('/sign-in');}
const metrics=computed(()=>result.value?[
  ['活跃学生',result.value.active],['已读小节',result.value.sections],
  ['实验完成',result.value.completed+' / '+result.value.started],
  ['完成率',result.value.started?Math.round(100*result.value.completed/result.value.started)+'%':'—']
]:[])
function label(value:string){
 const m=/^远征\|(\d+)\|(.+)/.exec(value)
 return m?subject[Number(m[1])]+' · '+m[2]:value
}
onMounted(load);
</script>
<template><main class="dashboard"><header><b>PLEX · 教材管理</b><a href="/">返回书库</a><button @click="leave">退出登录</button></header><Classroom v-if="result" :classes="result.classes" :selected="cls"/><h1>学生学习概览</h1>
<form @submit.prevent="student='';load()"><label>班级<select v-model="cls"><option value="">全部班级</option><option v-for="c in result?.classes" :value="c.id" :key="c.id">{{c.name}}</option></select></label><label>起始日期<input v-model="day" type="date"/></label><label>章节<select v-model="chapter"><option value="">全部章节</option><option v-for="c in result?.chapters" :key="c">{{c}}</option></select></label><button>应用筛选</button></form>
<p v-if="error" role="alert">{{error}}</p><template v-if="result"><dl class="metrics"><div v-for="([label,n]) in metrics" :key="label"><dt>{{label}}</dt><dd>{{n}}</dd></div></dl>
<section v-if="result.voyage" class="mission-diagnosis">
<h2>实验诊断</h2>
<p v-if="!result.voyage.length">当前范围暂无远征记录。</p>
<table v-else><thead><tr><th>任务</th><th>无提示</th><th>借助提示</th><th>换题无提示</th><th>挑战达成</th><th>提示等级<br>一 / 二 / 三</th><th>常见偏差</th></tr></thead>
<tbody><tr v-for="v in result.voyage" :key="v.chapter"><td>{{subject[v.chapter]}}</td><td>{{v.independent}}</td><td>{{v.assisted}}</td><td>{{v.transfer}}</td><td>{{v.challenge}}</td><td>{{v.hints.slice(1).join(' / ')}}</td><td><span v-for="e in v.reasons" :key="e.label">{{e.label}} × {{e.count}}<br></span></td></tr></tbody></table>
</section>
<h2>常见卡点</h2><p v-if="!result.difficult.length">当前范围暂无错题记录。</p><ul><li v-for="x in result.difficult" :key="x.target">{{label(x.target)}} · {{x.count}} 次答错</li></ul>
<h2>学生记录</h2><div class="roster"><button v-if="student" @click="student='';load()">查看全部学生</button><p v-if="!result.students.length">当前筛选范围暂无学习记录。</p><table v-else><thead><tr><th>学生</th><th>已读小节</th><th>完成实验</th><th>最近活动</th></tr></thead><tbody><tr v-for="s in result.students" :key="s.id"><td><button @click="student=String(s.id);load()">{{s.name}}</button></td><td>{{s.sections}}</td><td>{{s.completed}}</td><td>{{s.last}}</td></tr></tbody></table><ol v-if="student"><li v-for="e in result.timeline" :key="e.id">{{e.time}} · {{e.label}} · {{e.section}}</li></ol></div></template></main></template>
<style scoped>
.dashboard{margin:3vh auto;background:#faf4e5;color:#102b4e;padding:clamp(16px,3.2vw,45px);max-width:1140px;min-height:90vh;box-sizing:border-box;box-shadow:inset 0 0 0 5px #fffaed,inset 0 0 0 6px #bd9c67;font:16px/1.6 system-ui,"Microsoft Yahei",sans-serif}
.dashboard header,.dashboard form{display:flex;gap:16px;align-items:center;flex-wrap:wrap}
.dashboard header b{margin-right:auto;font-size:20px;letter-spacing:.06em}
.dashboard label{display:grid;gap:5px;min-width:0}
.dashboard form{align-items:end}.dashboard form label{flex:1 1 152px}
.dashboard th,.dashboard td{padding:10px 12px;border-bottom:1px solid #dccdaf;text-align:left}
.mission-diagnosis,.roster{overflow:auto;color:#162e54}.mission-diagnosis td{min-width:76px}.mission-diagnosis td:last-child{min-width:145px}
.dashboard table{width:100%;border-collapse:collapse}.dashboard th{background:#f4ead4}
.dashboard button,.dashboard select,.dashboard input{padding:8px 12px;border:1px solid #ae956c;border-radius:4px;background:#fffbf1;color:#15325b;font:inherit;min-width:0;min-height:42px}
.dashboard button{cursor:pointer}.dashboard button:hover,.dashboard button:focus-visible,.dashboard form button{background:#17345d;color:#fff6e3}
.dashboard a{color:#17345d}.dashboard h2,.dashboard h1{margin:26px 0 14px;font:700 25px SimSun,serif}
.metrics{display:grid;grid-template-columns:repeat(4,1fr);margin:26px 0;border-block:1px solid #c2a875;text-align:center;padding:20px 0;gap:16px}
.metrics dd{margin:0;font:700 clamp(24px,3.5vw,38px) Georgia,serif}
@media(max-width:650px){.metrics{grid-template-columns:repeat(2,1fr)}.dashboard header{gap:10px}.dashboard header b{width:100%}.dashboard{margin:0}}
</style>