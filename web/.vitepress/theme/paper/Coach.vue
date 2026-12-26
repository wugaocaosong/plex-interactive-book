<script setup lang="ts">
import './coach.css'
import {computed,ref,watch,nextTick,onMounted,onBeforeUnmount} from 'vue'
import {getLearning,putLearning} from '../learning-store'
import {exitProjection,projection} from './projection'
import {petHost} from '../pet-host'
import {localLearningKey} from '../learning-scope'
import type {AnnotationRecord,BookSection,ReadingLocator} from '../types'
import {paperFor,expeditions} from './leaves'
import {chapterOf,guideFor,historyFor,track,titleFor,type Entry} from './coach'
import {BookOpen, Feather, Send, X, ArrowLeft, ChevronDown} from 'lucide-vue-next'

const props=defineProps<{section:string;sections:BookSection[];blocked:boolean;place:()=>ReadingLocator;notes:AnnotationRecord[]}>()
const emit=defineEmits<{active:[value:boolean];saved:[];go:[place:ReadingLocator];notes:[]}>()
const dialog=ref<HTMLDialogElement>()
const mode=ref<'hint'|'review'>('hint')
const active=ref(false), muted=ref(true), saving=ref(false),loaded=ref(false)
const nudge=ref<Entry>(),rows=ref<Entry[]>([]),opened=ref(0),draft=ref(''),status=ref(''),saved=ref(false)
const origin=ref<ReadingLocator>(),section=ref('')
const page=computed(()=>props.sections.find(p=>p.id===section.value))
const label=computed(()=>titleFor(section.value)||page.value?.title||'星轨编程')
const current=computed(()=>rows.value.filter(r=>r.section===section.value&&r.action!=='hint').at(-1))
const guide=computed(()=>guideFor(section.value,current.value))
const question=computed(()=>guide.value[0])
const noteList=computed(()=>props.notes.filter(n=>chapterOf(n.sectionId)===chapterOf(section.value)&&n.id.startsWith('journal-')))
const recommendation=computed(()=>{
  const list=rows.value.filter(r=>r.action!=='hint')
  if(!list.length)return ''
  const last=list.at(-1)!
  const problem=[...list].reverse().find(r=>r.action==='retry'&&!list.some(next=>next.section===r.section&&next.action==='solve'&&next.at>r.at))
  if(problem)return '建议重试 · '+(titleFor(problem.section)||props.sections.find(p=>p.id===problem.section)?.title||'本节')+'。'+guideFor(problem.section,problem)[1]
  if(last.action==='solve'&&list.some(r=>r.action==='retry'&&r.section===last.section))return '你已经改对了。试着说清楚，哪一步改变了结果？'
  if(last.action==='observe')return '对照两次实验，只改变一个条件，观察结果是否变化。'
  return '先预测下一步，再动手验证。'
})
const displayRows=computed(()=>[...rows.value].reverse())
const chapterLab=computed(()=>Object.keys(expeditions).find(id=>chapterOf(id)===chapterOf(section.value)))
const actionNames={retry:'再试一次',solve:'验证通过',observe:'观察结果',hint:'查看提示',try:'逐步推演'}
const seen=new Set<string>()
const manualEvent='plex-coach-open'
let serial=0, timer=0, goodbye=0
function dismiss(){
  clearTimeout(timer);clearTimeout(goodbye);nudge.value=undefined
}
const intervention=ref('')
const misses=new Map<string,number>()
let dwell=0
function arm(){
 clearTimeout(dwell)
 const section=props.section
 if(!section)return
 dwell=window.setTimeout(()=>{
 if(!document.hidden&&!props.blocked&&!active.value&&!petHost.open&&!document.querySelector('textarea:focus,input:focus'))offer({section,at:Date.now(),action:'retry',text:'停留提示'},'要不要用一个小例子走一遍？'+guideFor(section)[1])
 },90000)
}
function offer(entry:Entry,reason=''){
  dismiss()
  if(active.value||muted.value||props.blocked||seen.has(entry.section)&&!reason)return
  if(!['observe','retry','solve'].includes(entry.action))return
  timer=window.setTimeout(()=>{
    if(active.value||props.blocked||muted.value||document.hidden||!petHost.visible||petHost.open||document.querySelector('dialog:modal,.lab-journal,.pilot section'))return
    if(paperFor(entry.section)){
      const bounds=document.querySelector('.paper-'+paperFor(entry.section)+'.paper-ready')?.getBoundingClientRect()
      if(!bounds||bounds.bottom<80||bounds.top>innerHeight-80)return
    }
    if(!paperFor(entry.section)&&entry.section!==props.section)return
    seen.add(entry.section)
    intervention.value=reason
    nudge.value=entry
    goodbye=window.setTimeout(dismiss,14000)
  },entry.action==='retry'?480:1700)
}
function step(e:Event){
 const entry=(e as CustomEvent<Entry>).detail
 arm()
 if(entry.kind && ['voyage-6','voyage-7','voyage-13','voyage-14','ring'].includes(entry.kind)){dismiss();return}
 const count=entry.action==='retry'?(misses.get(entry.section)||0)+1:0
 misses.set(entry.section,count)
 const guide=guideFor(entry.section,entry)
 if(count===3)offer(entry,'连续三次未命中。'+guide[2])
 else if(entry.action==='solve'&&!seen.has(entry.section+'-solved')){
 seen.add(entry.section+'-solved');offer(entry,'验证通过。'+guide[3])
 }else if(entry.text.includes('保留')&&!seen.has('switch-trial')){
 seen.add('switch-trial');offer(entry,'一轮不能判断胜率。打开「报告」模拟 1000 轮，比较换门和保留。')
 }else if(entry.action==='retry'&&paperFor(entry.section)==='ring'&&count===1)offer(entry,entry.text+'。退回上一步，从空位后的队员重新报 1。')
 else offer(entry)
}
async function resumeTip(){
 const id=props.section
 if(!id)return
 const last=(await historyFor(id)).filter(x=>x.section===id&&x.action!=='hint').at(-1)
 if(last&&id===props.section&&last.action==='retry'&&new Date(last.at).toDateString()!==new Date().toDateString())offer(last,'上次停在这里：'+last.text+'。'+guideFor(id,last)[1])
}
function manual(e:Event){
  const d=(e as CustomEvent).detail
  if(props.sections.some(p=>p.id===d.section))void open(d.section,d.review)
}
function draftKey(id:string){return localLearningKey('coach:draft:'+id)}
function storeDraft(){
  if(!section.value)return
  try{
    if(draft.value)localStorage.setItem(draftKey(section.value),draft.value)
    else localStorage.removeItem(draftKey(section.value))
  }catch{status.value='草稿未能暂存，请先保存笔记。'}
}
function goReview(){
  mode.value='review'
  nextTick(()=>dialog.value?.querySelector<HTMLTextAreaElement>('textarea')?.focus({preventScroll:true}))
}
async function open(id:string,review=false){
  if(active.value||!id||!dialog.value)return
  dismiss()
  const token=++serial
  section.value=id
  const point=props.place()
  const kind=paperFor(id)
  origin.value=kind?{sectionId:id,blockId:'paper-'+kind,offset:0}:point.sectionId===id?point:{sectionId:id,blockId:'b0',offset:0}
  rows.value=[];status.value='';saved.value=false;opened.value=0;loaded.value=false
  try{draft.value=localStorage.getItem(draftKey(id))||''}catch{draft.value=''}
  mode.value=review?'review':'hint'
  active.value=true;emit('active',true)
  await nextTick()
  if(token!==serial||!dialog.value)return
  dialog.value.showModal()
  dialog.value.scrollTop=0
  const history=await historyFor(id)
  if(token!==serial)return
  rows.value=history;loaded.value=true
}
function backdrop(e:MouseEvent){
  const box=dialog.value?.getBoundingClientRect()
  if(box&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))close()
}
function close(){
  if(!active.value)return
  serial++;dialog.value?.close()
  active.value=false;emit('active',false)
}
function edit(){
  saved.value=false;status.value='';storeDraft()
}
function showHint(i:number){
  if(opened.value===i){opened.value=0;return}
  opened.value=i
  const text='第 '+i+' 条 · '+guide.value[i]
  track(section.value,'hint',text)
  rows.value=[...rows.value.slice(-59),{section:section.value,text,action:'hint',at:Date.now()}]
}
async function toggle(){
  const next=!muted.value
  try{await putLearning('prompt:disabled',next);muted.value=next;window.dispatchEvent(new CustomEvent('plex-prompt-setting',{detail:next}))}
  catch{status.value='设置未能保存，请重试。'}
}
function discuss(){
  if(projection.chapter>=0)exitProjection()
  const context='我正在学习《'+label.value+'》。'+(current.value?'刚刚的操作是「'+current.value.text+'」。':'')
  const request=context+question.value+' 请结合我的操作，先提示我下一步该怎样想。'
  close()
  window.dispatchEvent(new CustomEvent('plex-coach-chat',{detail:request}))
}
async function save(){
  if(!origin.value||saving.value||saved.value)return
  const text=draft.value.trim()
  if(!text&&!current.value){status.value='先写下一点想法，或回到书页试一试。';return}
  const token=serial,now=new Date().toISOString()
  const entry:AnnotationRecord={id:'journal-'+crypto.randomUUID(),blockNote:true,kind:'note',sectionId:section.value,
    start:origin.value,end:origin.value,createdAt:now,updatedAt:now,status:'located',color:'violet',prefix:'',suffix:'',
    exact:'实验笔记 · '+label.value+'　'+guide.value[3],
    note:[current.value?'实验记录　'+current.value.text:'',text].filter(Boolean).join('\n')}
  saving.value=true
  try{
    await putLearning('annotation:'+entry.id,entry)
    emit('saved')
    if(token!==serial)return
    saved.value=true;status.value='已保存到「我的笔记」'
    try{localStorage.removeItem(draftKey(section.value))}catch{ /* persisted in notebook */ }
  }catch{if(token===serial)status.value='未能保存，请复制文字后重试。'}
  finally{saving.value=false}
}
function jump(id:string){
  const kind=paperFor(id)
  close()
  if(kind)emit('go',{sectionId:id,blockId:'paper-'+kind,offset:0})
}
function setting(e:Event){muted.value=!!(e as CustomEvent).detail;if(muted.value)dismiss()}
watch(()=>props.section,()=>{dismiss();close();arm();void resumeTip()})
watch(()=>props.blocked,v=>{if(v)dismiss()})
watch(()=>petHost.open,v=>{if(v)dismiss()})
onMounted(()=>{
  window.addEventListener(manualEvent,manual)
  window.addEventListener('plex-coach-step',step)
  window.addEventListener('plex-prompt-setting',setting)
  void getLearning('prompt:disabled',false).then(value=>{muted.value=value;arm();void resumeTip()})
})
onBeforeUnmount(()=>{
  clearTimeout(dwell);dismiss();close()
  window.removeEventListener(manualEvent,manual)
  window.removeEventListener('plex-coach-step',step)
  window.removeEventListener('plex-prompt-setting',setting)
})
</script>
<template>
  <Teleport to="body">
    <aside v-if="nudge" class="e-slip" aria-live="polite" @keydown.esc.stop="dismiss">
      <b>✦　小 E · {{nudge.action==='retry'?'想一想':'再想一步'}}</b>
      <div>{{intervention||guideFor(nudge.section,nudge)[nudge.action==='retry'?0:3]}}</div>
      <button @click="open(nudge.section,nudge.action!=='retry')">{{nudge.action==='retry'?'给我提示':'写下想法'}}</button>
      <button @click="dismiss">稍后</button>
    </aside>
    <dialog ref="dialog" aria-label="小 E 伴学" class="e-coach" :class="{'is-review':mode==='review'}" @click.self="backdrop" @cancel.prevent="close" @keydown.stop @pointerdown.stop @click.stop>
      <template v-if="active">
        <button class="ec-close" aria-label="关闭伴学" @click="close"><X :size="20"/></button>
        <div v-if="mode==='hint'" class="ec-guide">
          <div class="ec-heading"><div><small>✦　PLEX</small><h2>小 E 伴学</h2></div><img src="/brand/handbook-e/portrait.png" alt=""></div>
          <div class="ec-folio">{{page?.group}}　·　{{label}}</div>
          <div v-if="loaded" class="ec-body">
            <h3>{{question}}</h3>
            <p v-if="current" class="ec-last">{{actionNames[current.action]}}　{{current.text}}</p>
            <div v-for="i in [1,2]" :key="i" class="ec-clue">
              <button :aria-expanded="opened===i" @click="showHint(i)"><i>{{i}}</i>{{i===1?'从哪里想起':'再往前一步'}}<ChevronDown :size="18"/></button>
              <p v-if="opened===i">{{guide[i]}}</p>
            </div>
            <button class="ec-main ec-wide" @click="goReview"><Feather :size="17"/> 写入实验笔记</button>
            <button class="ec-wide" @click="goReview"><BookOpen :size="17"/> 章节复盘 · {{rows.length}} 条记录</button>
            <button class="ec-chat ec-wide" @click="discuss">带着问题问小 E <Send :size="16"/></button>
            <small>仅填入对话草稿，由你决定是否发送。</small>
          </div>
          <div class="ec-base"><button role="switch" :aria-checked="!muted" @click="toggle">主动提问　{{muted?'已关闭':'已开启'}}</button><span role="status">{{status}}</span></div>
        </div>
        <div v-else class="ec-book">
          <section class="ec-log">
            <small>✦　PLEX　 /　{{page?.group}}</small>
            <h2>章节复盘</h2>
            <div class="ec-line"><b>操作回顾</b><span>{{rows.length}} 条</span></div>
            <ol v-if="rows.length">
              <li v-for="(r,i) in displayRows" :key="i">
                <button v-if="paperFor(r.section)" @click="jump(r.section)">{{titleFor(r.section)}} ↗</button>
                <b>{{actionNames[r.action]}}</b><time>{{new Date(r.at).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})}}</time><div>{{r.text}}</div>
              </li>
            </ol>
            <p v-else>{{loaded?'本章还没有实验记录。试着完成一次推演，这里会留下你做过的选择。':'正在整理本章记录…'}}</p>
            <div v-if="recommendation" class="ec-advice">{{recommendation}}</div>
            <small>本机记录 · 最近 60 条操作</small>
          </section>
          <section class="ec-reflect">
            <div class="ec-heading"><img src="/brand/handbook-e/portrait.png" alt=""><b>✧　小 E 的追问</b></div>
            <h3>{{guide[3]}}</h3>
            <div class="ec-line"><label for="ec-thought">我的思考</label><button @click="close();emit('notes')">我的笔记 · 本章实验 {{noteList.length}} ↗</button></div>
            <textarea id="ec-thought" placeholder="我原先以为……试过之后，我发现……" v-model="draft" maxlength="2000" :readonly="saving" @input="edit"></textarea>
            <div role="status">{{status||(!saved&&draft?'草稿暂存于本机':'')}}</div>
            <div class="ec-actions">
              <button class="ec-main" :disabled="saving||saved||!loaded" @click="save"><Feather :size="17"/>{{saved?'已保存':'保存笔记'}}</button>
              <button v-if="paperFor(section)" @click="jump(section)">回到实验</button>
              <button v-else-if="chapterLab" @click="jump(chapterLab)">本章实验</button>
              <button v-else @click="close">回到正文</button>
            </div>
            <button class="ec-back" @click="mode='hint'"><ArrowLeft :size="15"/> 分步提示</button>
          </section>
        </div>
      </template>
    </dialog>
  </Teleport>
</template>
