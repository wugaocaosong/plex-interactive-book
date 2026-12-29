<script setup lang="ts">
import {computed,defineAsyncComponent,ref,watch,onMounted,onBeforeUnmount,nextTick} from 'vue'
import {Settings2,FlaskConical,Shapes,X,ArrowLeft,ArrowUpRight,Orbit,Scan,NotebookPen,Code2,RadioTower,Cloud,GraduationCap,Ship,Feather,BookOpen,Download} from 'lucide-vue-next'
import {missions,fromSection} from '../voyage/catalog'
import {liveLabs} from '../paper/projection'
import {plate,specimen} from './plates'
import {practice} from './practice'
import {advance,guess,stationAction,watchBerth} from './micro'
import {lens,scene,snapshots,launch,studios,close,record,remember,depth,levels,savePrefs,light,recommend,notice,recollections,reviseRecall,type Tool} from './hub'
import {updateLearning} from '../learning-store'
import {watchSteps,lastStep} from './tutoring'
import './desk.css'
const Creator=defineAsyncComponent(()=>import('../creator/Creator.vue'))
const PythonStudio=defineAsyncComponent(()=>import('../studio/PythonStudio.vue'))
const OrbitWorld=defineAsyncComponent(()=>import('../world/OrbitWorld.vue'))
const Inspection=defineAsyncComponent(()=>import('../paper/Inspection.vue'))
const Travel=defineAsyncComponent(()=>import('../travel/Travel.vue'))
const Ledger=defineAsyncComponent(()=>import('./Ledger.vue'))
const Tutor=defineAsyncComponent(()=>import('./Tutor.vue'))
const Leaf=defineAsyncComponent(()=>import('./Leaf.vue'))
defineProps<{path:string}>()
const emit=defineEmits<{jump:[id:number];room:[]}>()
const dlg=ref<HTMLDialogElement>()
const info=computed(()=>missions[scene.value.chapter])
const focus=computed(()=>specimen(scene.value.section,scene.value.chapter))
const plan=computed(()=>recommend(info.value.id))
const current=computed(()=>scene.value.chapter)
const due=computed(()=>remember.value?recollections.value.find(x=>Date.now()-x.at>2*86400000):undefined)
const revising=ref<number>(),changeText=ref('')
function correct(id:number){if(changeText.value.trim()){void reviseRecall(id,changeText.value);revising.value=undefined}}
const heads={create:'创作舱',desk:'研究台',plate:'页边实验',reader:'阅读深度',ledger:'研究档案',tutor:'小 E 导师',travel:'离线手册',python:'Python',rescue:'远航',map:'星图',inspect:'观察'}
const nested=['create','map','rescue','inspect','python']
const names=['先用图和三个关键步骤建立直觉，再动手试一次。','先预测，逐步推演，再对照原理。','隐藏过程，独立判断后写出证据、边界条件或反例。']
type Shelf='labs'|'code'|'stars'|'prefs'
const shelf=ref<Shelf>()
const groups={labs:'实验舱',code:'代码室',stars:'星际探索',prefs:'偏好与存档'}
watch(lens,()=>{shelf.value=undefined})
function back(){if(shelf.value)shelf.value=undefined;else if(lens.value!=='desk')lens.value='desk';else close()}
function go(id:number){close();emit('jump',id)}
function room(cloud=false){close();if(cloud)window.dispatchEvent(new CustomEvent('plex-cloud'));else emit('room')}
function change(id:number,which:Tool='desk'){
 const v=lastStep.get(id)
 launch(which,id,snapshots.has(id)?null:v?.step.state)
}
function open(e:Event){
 if(lens.value)return
 const btn=(e.target as HTMLElement)?.closest?.<HTMLButtonElement>('button[data-op],button[data-predict],button[data-rewire],button[data-berth],button[data-moment]')
 const leaf=btn?.closest<HTMLElement>('.ink-leaf')
 if(btn&&leaf){
  e.stopImmediatePropagation();e.preventDefault()
  if(btn.dataset.suppress)return
  if(btn.dataset.op){
    practice(leaf,btn.dataset.op,()=>advance(leaf,leaf.querySelector<HTMLElement>('[data-moment="0"]')!))
    return
  }
  if(btn.hasAttribute('data-moment')){advance(leaf,btn);return}
  if(btn.dataset.rewire||btn.hasAttribute('data-berth')){stationAction(leaf,btn);return}
  const name=btn.dataset.section||'',id=fromSection(name)??0
  const task=specimen(name,id),choice=Number(btn.dataset.predict)
  const target=leaf.querySelector('output')
  if(!target||btn.getAttribute('aria-pressed')==='true')return
  for(const b of leaf.querySelectorAll<HTMLElement>('[data-predict]'))b.setAttribute('aria-pressed',String(b===btn))
  guess(leaf,task,choice===task.key)
  void record('页边预测',task.q+'　我选了'+task.choices[choice],choice===task.key,id,name)
  return
 }
 const el=(e.target as HTMLElement)?.closest?.<HTMLElement>('[data-miniature]')
 const section=el?.dataset.miniature
 if(section){e.stopImmediatePropagation();e.preventDefault();launch('plate',fromSection(section)??0,null,0,false,section)}
}
function showTutor(e:Event){
 const id=(e as CustomEvent<number>).detail
 change(id,'tutor')
}
function key(e:KeyboardEvent){
 if(!lens.value||nested.includes(lens.value))return
 if(e.key==='Escape'){e.preventDefault();back()}
 if(!e.ctrlKey&&!e.altKey&&!e.metaKey)e.stopPropagation()
}
async function saveCode(item:{chapter:number;title:string;code:string;output:string;createdAt:number}){
 try{
  await updateLearning<typeof item[]>('fieldbook:code',[],rows=>[item,...(Array.isArray(rows)?rows:[])].slice(0,60))
  await record('代码作品',item.title+' · '+item.output.slice(0,180),undefined,item.chapter,missions[item.chapter].section)
 }catch{notice.value='作品写入失败，请先复制代码。'}
}
async function prefs(){await savePrefs().catch(()=>{notice.value='阅读偏好未保存。'})}
let stop:()=>void,releaseBerth:()=>void
onMounted(()=>{
 releaseBerth=watchBerth()
 document.addEventListener('click',open,true)
 window.addEventListener('plex-tutor',showTutor)
 window.addEventListener('keydown',key,true)
 stop=watchSteps()
})
onBeforeUnmount(()=>{releaseBerth?.();stop?.();document.removeEventListener('click',open,true);window.removeEventListener('plex-tutor',showTutor);window.removeEventListener('keydown',key,true)})
watch(lens,async()=>{
 await nextTick()
 if(dlg.value){if(!dlg.value.open)dlg.value.showModal();dlg.value.scrollTop=0;dlg.value.querySelector<HTMLButtonElement>('header button')?.focus({preventScroll:true})}
},{immediate:true})
</script>
<template>
<Teleport to="body">
<button v-if="!path.startsWith('/read/')&&!lens" class="fd-exterior" @click="launch('desk',0)"><BookOpen :size="17"/>研究台</button>
<dialog v-if="lens&&!nested.includes(lens)" ref="dlg" class="fd" :aria-label="heads[lens]" :style="plate(current)" @cancel.prevent="close" @click.self="close" @wheel.stop>
<div class="fd-page">
<header><button v-if="lens!=='desk'||shelf" @click="back"><ArrowLeft/>研究台</button><b v-else>✧　研究台</b><span v-if="shelf">{{groups[shelf]}}</span><span v-else-if="lens!=='desk'">{{heads[lens]}}</span><button v-if="lens==='desk'&&!shelf" class="desk-prefs" title="偏好与存档" aria-label="偏好与存档" @click="shelf='prefs'"><Settings2/></button><button aria-label="返回教材" @click="close"><X/></button></header>
<p v-if="notice" role="alert">{{notice}}</p>
<main v-if="lens==='desk'" class="fd-home fd-split">
<div class="fd-left">
 <div class="fd-art" aria-hidden="true"></div>
 <select aria-label="选择研究站" :value="current" @change="change(Number(($event.target as HTMLSelectElement).value))"><option v-for="m in missions" :value="m.id">{{m.folio}}　·　{{m.label}}</option></select>
 <div v-if="due" class="fd-row"><button @click="change(due.chapter,'tutor')">回访　·　{{missions[due.chapter].label}} ↗</button></div>
</div>
<nav :aria-label="shelf?groups[shelf]:'研究工具'" :key="shelf">
 <template v-if="!shelf">
  <button @click="shelf='labs'"><FlaskConical/><strong>实验舱</strong><ArrowUpRight/></button>
  <button @click="shelf='code'"><Code2/><strong>代码室</strong><ArrowUpRight/></button>
  <button @click="shelf='stars'"><Orbit/><strong>星际探索</strong><ArrowUpRight/></button>
  <button @click="lens='ledger'"><NotebookPen/><strong>研究档案</strong><ArrowUpRight/></button>
  <button @click="room()"><RadioTower/><strong>我的课堂</strong><ArrowUpRight/></button>
 </template>
 <template v-else-if="shelf==='labs'">
  <button @click="go(current)"><FlaskConical/><strong>{{info.title}}</strong><ArrowUpRight/></button>
  <button v-if="liveLabs.includes(current)&&!(current===4&&scene.state&&!scene.state.alive)" @click="lens='inspect'"><Scan/><strong>立体观察</strong><ArrowUpRight/></button>
  <button @click="lens='plate'"><Feather/><strong>页边实验</strong><ArrowUpRight/></button>
  <button @click="lens='create'"><Shapes/><strong>创作舱</strong><ArrowUpRight/></button>
  <button @click="lens='tutor'"><GraduationCap/><strong>小 E 伴学</strong><ArrowUpRight/></button>
 </template>
 <template v-else-if="shelf==='code'">
  <button v-for="id in studios" :key="id" @click="id===current?lens='python':change(id,'python')"><Code2/><strong>{{missions[id].label}}</strong><ArrowUpRight/></button>
 </template>
 <template v-else-if="shelf==='stars'">
  <button @click="lens='map'"><Orbit/><strong>失落的轨道</strong><ArrowUpRight/></button>
  <button @click="lens='rescue'"><Ship/><strong>星际救援</strong><ArrowUpRight/></button>
 </template>
 <template v-else>
  <button @click="lens='reader'"><BookOpen/><strong>阅读深度</strong><ArrowUpRight/></button>
  <button @click="lens='travel'"><Download/><strong>离线手册</strong><ArrowUpRight/></button>
  <button @click="room(true)"><Cloud/><strong>云端存档</strong><ArrowUpRight/></button>
 </template>
</nav>
</main>
<main v-else-if="lens==='reader'" class="fd-split">
<div><div class="fd-art"><span>{{levels[depth]}}</span></div><h2>{{focus.title}}</h2><p>{{focus.q}}</p>
<p v-if="depth===0">{{focus.steps.join(' → ')}}　{{focus.why}}</p>
<p v-else-if="depth===1">从「{{focus.steps[0]}}」开始，选择答案，再展开下一步。</p>
<p v-else>{{focus.challenge}}</p>
<button class="fd-main" @click="lens='plate'">体验这一节 ↗</button></div>
<div><h2>选择阅读深度</h2>
<p>{{plan.why}}</p>
<button class="fd-mode" v-for="(l,i) in levels" :aria-pressed="depth===i" @click="depth=i;prefs()"><b>{{l}} {{i===plan.index?' · 建议':''}}</b>　{{names[i]}}</button>
<label><input type="checkbox" v-model="remember" @change="prefs"> 小 E 记住难点，48 小时后提醒</label>
<label><input type="checkbox" v-model="light" @change="prefs"> 轻量显示，减少动效并使用平面观察台</label>
<details class="e-recall">
 <summary>管理小 E 的记忆（{{recollections.length}}）</summary>
 <p>只记下开启后遇到的难点。移除记忆会保留研究档案。</p>
 <section v-for="r in recollections" :key="r.chapter">
  <strong>{{missions[r.chapter].label}}</strong>
  <template v-if="revising===r.chapter">
   <textarea aria-label="修正难点" maxlength="180" v-model="changeText"/>
   <button :disabled="!changeText.trim()" @click="correct(r.chapter)">保存</button><button @click="revising=undefined">取消</button>
  </template>
  <template v-else>
   <p>{{r.idea}}</p>
   <button @click="change(r.chapter,'tutor')">再试一次</button>
   <button @click="revising=r.chapter;changeText=r.idea">修正</button>
   <button @click="reviseRecall(r.chapter,'')">移除</button>
  </template>
 </section>
</details></div>
</main>
<main v-else-if="lens==='plate'"><Leaf/></main>
<main v-else-if="lens==='tutor'"><Tutor/></main>
<main v-else-if="lens==='ledger'"><Ledger @jump="go"/></main>
<main v-else-if="lens==='travel'"><Travel/></main>
</div>
</dialog>
</Teleport>
<Creator v-if="lens==='create'" :chapter="current" @close="close"/>
<PythonStudio v-if="lens==='python'" :chapter="current" :state="scene.state" @close="close" @record="saveCode"/>
<OrbitWorld v-if="lens==='map'||lens==='rescue'" :initial="lens" @jump="go" @close="close"/>
<Inspection v-if="lens==='inspect'" :model="scene" @close="close"/>
</template>