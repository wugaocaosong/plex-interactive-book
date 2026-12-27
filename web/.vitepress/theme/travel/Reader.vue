<script setup lang="ts">
import {computed,nextTick,ref,shallowRef,watch} from 'vue'
import Frontier from '../voyage/Frontier.vue'
import Discovery from '../voyage/Discovery.vue'
import Workshop from '../voyage/Workshop.vue'
import Rescue from '../voyage/Rescue.vue'
import type {StageStep} from '../voyage/contract'
import {chapters,checks,type Handbook,type Journal,type Archive} from './contract'
import './reader.css'
import vueLicense from '../../../../licenses/dependencies/vue-LICENSE?raw'
import katexLicense from '../../../../licenses/dependencies/katex-LICENSE?raw'
import bookLicense from '../../../../licenses/hello-algo-CC-BY-NC-SA-4.0.txt?raw'

const props=defineProps<{handbook:Handbook}>()
const book=props.handbook
const pages=book.chapters.flatMap(c=>c.pages.map(p=>({...p,chapter:c.chapter})))
const storage='plex-travel:1:'+book.owner+':'+book.chapters.map(c=>c.chapter).join('-')
const persistent=ref(true)
function load(){
  try{return JSON.parse(localStorage.getItem(storage)||'{}')||{}}catch{persistent.value=false;return {}}
}
const saved=load()
const page=ref(Math.max(0,pages.findIndex(p=>p.id===saved.section)))
const current=computed(()=>pages[page.value])
const id=computed(()=>current.value.chapter)
const info=computed(()=>chapters[id.value])
const stage=computed(()=>id.value===16?Rescue:[6,13,14,15].includes(id.value)?Discovery:[5,7,8,10,11].includes(id.value)?Workshop:Frontier)
const pane=ref<'read'|'lab'|'notes'>('read')
const size=ref(18),article=ref<HTMLElement>(),message=ref(''),memo=ref('')
const journal=ref<Journal[]>(Array.isArray(saved.records)?saved.records.slice(0,500):[])
const question=computed(()=>checks[id.value])
const choice=ref<number>()
const run=ref(0),seed=ref(0),history=shallowRef<StageStep[]>([])
const last=computed(()=>history.value.at(-1))
function store(){
  try{localStorage.setItem(storage,JSON.stringify({section:current.value.id,records:journal.value}));persistent.value=true}
  catch{persistent.value=false}
}
function save(item:Pick<Journal,'mode'|'text'|'answer'>){
  const at=Math.max(Date.now(),1+(journal.value[0]?.at||0))
  journal.value=[{...item,chapter:id.value,section:current.value.id,at},...journal.value].slice(0,500)
  store()
}
function remember(){
  if(!memo.value.trim())return
  save({mode:'note',text:memo.value.trim()})
  memo.value='';message.value='手记已收好。'
}
function step(frame:StageStep){
  history.value=[...history.value.slice(-99),frame]
  if(frame.outcome==='success'||frame.outcome==='mistake')log()
}
function log(){
  if(!last.value)return
  const text=info.value.mission+' · 第 '+(seed.value+1)+' 题　'+last.value.text
  if(journal.value[0]?.text!==text)save({mode:'experiment',text:text.slice(0,1200)})
  message.value='实验结果已记入手册。'
}
function restart(change=false){
  if(change)seed.value=(seed.value+1)%30
  run.value++;history.value=[];message.value=''
}
function answer(i:number){
  choice.value=i
  save({mode:'question',answer:i})
  message.value='自测已记录。'
}
function download(){
  const data:Archive={format:'plex-fieldnotes',version:1,owner:book.owner,records:journal.value}
  const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
  const link=document.createElement('a')
  link.download='PLEX-离线作答-'+Date.now()+'.json';link.href=url;link.click()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
  message.value='请回到在线研究台，在离线手册页导入 JSON 文件。'
}
function change(index:number){
  if(index<0||index>=pages.length)return
  if(memo.value.trim())remember()
  page.value=index;pane.value='read'
}
function describe(item:Journal){
  return item.mode==='question'?checks[item.chapter][0]+'　'+checks[item.chapter][1][item.answer!]:item.text
}
function frameControls(){
  article.value?.querySelectorAll<HTMLImageElement>('img[data-picture]').forEach(img=>{
    img.src=book.images[img.dataset.picture!]
  })
  article.value?.querySelectorAll<HTMLElement>('[data-film]').forEach(figure=>{
    const frames=current.value.animations?.[Number(figure.dataset.film)]
    if(!frames?.length)return
    const image=figure.querySelector('img')!
    const label=figure.querySelector('figcaption')!
    let pos=0
    const show=(delta:number)=>{
      pos=(pos+delta+frames.length)%frames.length
      const frame=frames[pos]
      image.src=book.images[frame.src];image.alt=frame.alt;label.textContent=frame.caption
    }
    for(const [delta,text] of [[-1,'上一帧'],[1,'下一帧']] as const){
      const button=document.createElement('button')
      button.textContent=text;button.onclick=()=>show(delta)
      figure.append(button)
    }
    show(0)
  })
}
watch(page,()=>{
  choice.value=undefined;seed.value=0;restart();store()
})
watch([page,pane],async()=>{
  await nextTick()
  window.scrollTo(0,0)
  if(pane.value==='read')frameControls()
},{immediate:true})
</script>
<template>
  <header class="travel-head">
    <strong>✧ PLEX　离线研究手册</strong>
    <nav>
      <button :aria-pressed="pane==='read'" @click="pane='read'">正文</button>
      <button :aria-pressed="pane==='lab'" @click="pane='lab'">实验</button>
      <button :aria-pressed="pane==='notes'" @click="pane='notes'">手记 {{journal.length}}</button>
      <button :disabled="!journal.length" @click="download">导出作答</button>
    </nav>
  </header>
  <div class="travel-tools">
    <select aria-label="章节" :value="id" @change="change(pages.findIndex(p=>p.chapter===Number(($event.target as HTMLSelectElement).value)))">
      <option v-for="c in book.chapters" :key="c.chapter" :value="c.chapter">{{c.chapter}} · {{c.title}}</option>
    </select>
    <select aria-label="小节" :value="page" @change="change(Number(($event.target as HTMLSelectElement).value))">
      <template v-for="(p,i) in pages" :key="p.id"><option v-if="p.chapter===id" :value="i">{{p.title}}</option></template>
    </select>
    <button v-if="pane==='read'" @click="size=size===22?16:size+2">字号 {{size}}</button>
  </div>
  <p v-if="!persistent" class="travel-msg">这里无法自动保存。关闭前请导出作答。</p>
  <p v-if="message" role="status" class="travel-msg">{{message}}</p>
  <main v-if="pane==='read'" class="travel-leaf">
    <div class="travel-line"><small>第 {{id}} 章　{{info.title}}　/　{{page+1}} · {{pages.length}}</small><button @click="pane='lab'">{{info.mission}}　↗</button></div>
    <article :key="current.id" ref="article" :style="{fontSize:size+'px'}" v-html="current.html"></article>
    <p v-if="current.sourcePath" class="travel-caption">原文出处　{{current.sourcePath}}</p>
    <div class="travel-line">
      <button :disabled="!page" @click="change(page-1)">← 上一节</button>
      <button class="primary" @click="pane='lab'">动手实验</button>
      <button :disabled="page===pages.length-1" @click="change(page+1)">下一节 →</button>
    </div>
  </main>
  <main v-if="pane==='lab'" class="travel-lab">
    <div class="travel-line">
      <strong>第 {{id}} 章 · {{info.mission}}</strong>
      <div><button :disabled="!last" @click="history=history.slice(0,-1);run++">撤回</button><button @click="restart()">重试</button><button @click="restart(true)">换题</button><button :disabled="!last" @click="log">记录这步</button></div>
    </div>
    <div class="travel-map" :data-lab="id">
      <div class="voyage-stage">
        <component :is="stage" :key="run" :chapter="id" :state="last?.state??null" :seed="seed" :challenge="false" @step="step"/>
      </div>
    </div>
    <p aria-live="polite">{{last?.text||info.goal}}</p>
    <details v-if="last"><summary>查看代码与提示</summary><pre>{{last.code}}</pre><ol><li v-for="h in last.hints" :key="h">{{h}}</li></ol></details>
    <section class="travel-check">
      <small>章末自测</small>
      <h2>{{question[0]}}</h2>
      <button v-for="(option,i) in question[1]" :key="i" :aria-pressed="choice===i" @click="answer(i)">{{option}}</button>
      <p v-if="choice!==undefined" aria-live="polite">{{choice===question[2]?'答对了。':'再想一想。'}}{{question[3]}}</p>
    </section>
  </main>
  <main v-if="pane==='notes'" class="travel-leaf">
    <h1>航行手记</h1>
    <p>{{current.title}}　·　{{info.goal}}</p>
    <textarea v-model="memo" maxlength="1200" rows="4" placeholder="写下你的推理、实验观察或还想追问的地方。" aria-label="手记"></textarea>
    <div class="travel-line"><button :disabled="!memo.trim()" @click="remember">保存手记</button><button class="primary" :disabled="!journal.length" @click="download">导出作答</button></div>
    <p class="travel-caption">保留最近 500 条。浏览器可能限制本地文件的存储，请导出后妥善保管。使用同一账号登录研究台即可导入。</p>
    <ol class="travel-notes"><li v-for="entry in journal" :key="entry.at">
      <small>第 {{entry.chapter}} 章　{{new Date(entry.at).toLocaleString('zh-CN')}}</small><p>{{describe(entry)}}</p>
    </li></ol>
  </main>
  <footer>《星轨编程》离线节选 · PLEX 教学改编。<br>原作《Hello 算法》© krahets 及 Hello Algo 贡献者，github.com/krahets/hello-algo<br>原作及其改编遵循 CC BY-NC-SA 4.0，限非商业使用并相同方式共享。<br>creativecommons.org/licenses/by-nc-sa/4.0/　·　原作版本 {{book.sourceCommit}}<br>离线排版、实验、练习与手记由 PLEX 新增。<details><summary>原作与运行组件许可全文</summary><pre>{{bookLicense}}
Vue
{{vueLicense}}
KaTeX
{{katexLicense}}</pre></details></footer>
</template>
