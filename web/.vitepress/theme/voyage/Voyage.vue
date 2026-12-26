<script setup lang="ts">
import {computed,defineAsyncComponent,nextTick,onBeforeUnmount,onMounted,ref,watch} from 'vue'
import {ChevronLeft,ChevronRight,Bookmark,NotebookPen,Code2,History,RotateCcw,Shuffle,X,PenLine,Download,Send,FlaskConical} from 'lucide-vue-next'
import type {StageStep} from './contract'
import {missions,related} from './catalog'
import {append,jump,move,round,statistics,report,saveResult,validRound,type Result,type Pin,type Round} from './timeline'
import {bookEvent} from '../book-activity'
import {getLearning,updateLearning,putLearning,download} from '../learning-store'
import {registerLearningFlush} from '../learning-flush'
import {bookChat} from '../ebook-chat'
import {labProfile} from './profile'
import {personalChat} from '../personal-chat'
import type {ReadingLocator} from '../types'
import {sound} from '../paper/sound'
import {liveLabs} from '../paper/projection'
import {logStep} from '../paper/coach'
import {missionKind} from '../paper/leaves'
import Chronograph from './Chronograph.vue'
import {routeFrames, type ReplayFrame} from './chronicle'

const Hologram=defineAsyncComponent(()=>import('./Hologram.vue'))
const Frontier=defineAsyncComponent(()=>import('./Frontier.vue'))
const Discovery=defineAsyncComponent(()=>import('./Discovery.vue'))
const Workshop=defineAsyncComponent(()=>import('./Workshop.vue'))
const Rescue=defineAsyncComponent(()=>import('./Rescue.vue'))
const FirstSteps=defineAsyncComponent(()=>import('./FirstSteps.vue'))
const PythonTrace=defineAsyncComponent(()=>import('./PythonTrace.vue'))
const Blackboard=defineAsyncComponent(()=>import('../Blackboard.vue'))
const props=defineProps<{chapter:number;pin?:Pin;paused?:boolean;place:ReadingLocator}>()
const emit=defineEmits<{change:[id:number,pin?:Pin]}>()
const id=props.chapter,info=missions[id],slot='voyage:v1:'+id
const stage=id===16?Rescue:[6,13,14,15].includes(id)?Discovery:[5,7,8,10,11].includes(id)?Workshop:Frontier
const ready=ref(false),drawer=ref(''),notice=ref('')
const r=ref<Round>(round(id)),pins=ref<Pin[]>([]),history=ref<Result[]>([]),prev=ref<Round>()
const current=computed(()=>r.value.frames[r.value.pos])
const hint=computed(()=>r.value.levels[r.value.pos]||0)
const hints=computed(()=>current.value?.hints||[info.question,info.goal,'先走一步，再对照轨迹和代码观察变化。'])
const error=ref(''),draft=ref(''),ask=ref(''),reply=ref(''),pending=ref(false),proactive=ref(true),compare=ref<number>()
const preview=ref<ReplayFrame>(), autoplay=ref(false)
const track=computed(()=>routeFrames(r.value))
const previousTrack=computed(()=>prev.value && routeFrames(prev.value))
const shown=computed(()=>preview.value ? preview.value.state : current.value?.state)
const completed=computed(()=>new Set(history.value.filter(x=>x.done).map(x=>x.chapter)))
const code=computed(()=>current.value?.code.split('\n')||[])
const frameKey=computed(()=>r.value.run+':'+r.value.pos)
const summary=computed(()=>statistics(r.value))
const titles:Record<string,string>={history:'操作时间轴',code:'代码追踪',log:'实验手记',hints:'小 E 伴学',board:'随手黑板',holo:'立体观测台',profile:'远征档案',intro:'操作训练'}

let sessionId:string|undefined
let aborted:AbortController|undefined,disposed=false,timer=0
function say(txt:string){notice.value=txt;clearTimeout(timer);timer=window.setTimeout(()=>notice.value='',3200)}
function cancel(){
 aborted?.abort();aborted=undefined;pending.value=false
}
function stop(){preview.value=undefined;autoplay.value=false}
function seek(i:number){stop();jump(r.value,i);changed()}
function travel(d:number){stop();move(r.value,d);changed()}
function replay(play=false){
 if(preview.value){stop();return}
 if(!ready.value)return
 drawer.value=''
 if(!r.value.frames.length){say('先动手操作一步，就能在这里倒带、回放和对照代码。');return}
 autoplay.value=play
 preview.value=track.value.frames[play?0:track.value.cursor]
}
function changed(){cancel();sessionId=undefined;reply.value='';void save()}
function dataError(){error.value='本机记录保存失败，请先导出手记。'}
let saving=Promise.resolve()
function save(){
 if(!ready.value)return Promise.resolve()
 const copy=JSON.parse(JSON.stringify(r.value)) as Round
 saving=saving.then(()=>putLearning(slot,copy)).catch(dataError)
 return saving
}
const off=registerLearningFlush(save)
function updateStats(){
 const row=statistics(r.value)
 history.value=saveResult(history.value,row)
 void updateLearning<Result[]>('voyage-results',[],rows=>saveResult(rows,row)).catch(dataError)
}
function step(s:StageStep){
 if(preview.value)return
 if((id===14||id===15)&&s.state.proof&&!current.value?.state.proof)r.value.assisted=3
 const first=!r.value.frames.length,solved=summary.value.done
 append(r.value,s)
 window.dispatchEvent(new CustomEvent('plex-live-step',{detail:{id,step:s,challenge:r.value.challenge,proactive:proactive.value}}))
 sound(s.outcome==='success'?'success':s.outcome==='mistake'?'fold':id===7&&s.text.includes('旋。')?'lift':id===13&&s.text.includes('回到')?'move':'tick')
 logStep(missionKind(id),s.outcome==='success'?'solve':s.outcome==='mistake'?'retry':'try',s.text)
 if(first)bookEvent('start',info.title,info.topic)
 if(s.outcome==='success'&&!solved){
  bookEvent('complete',info.title,info.topic)
  bookEvent('correct',['远征',id,r.value.challenge?1:0,r.value.seed>0?1:0,r.value.assisted].join('|'),info.topic,r.value.run)
 }
 if(s.outcome==='mistake'){
  bookEvent('incorrect','远征|'+id+'|'+(s.reason||'需要复查操作').slice(0,50),info.topic,r.value.run+'-'+r.value.frames.length)
  if(!liveLabs.includes(id)&&proactive.value&&!r.value.challenge&&r.value.frames.filter(f=>f.outcome==='mistake').length===2)
   say('小 E · 需要一起看看刚才的两次尝试吗？')
 }
 changed();updateStats()
}
async function restart(next=false,challenge=r.value.challenge){
 stop();cancel()
 if(r.value.frames.length||r.value.prediction||r.value.explanation||r.value.transfer){
  prev.value=JSON.parse(JSON.stringify(r.value))
  void putLearning(slot+':previous',prev.value).catch(dataError)
 }
 r.value=round(id,r.value.seed+(next?1:0),challenge);compare.value=undefined;reply.value='';drawer.value=''
 changed()
}
async function restore(){
 if(!prev.value)return
 stop();const old=r.value;r.value=prev.value;prev.value=old
 await putLearning(slot+':previous',old).catch(dataError);compare.value=undefined;changed()
}
function toggle(name:string){if(name==='clock'){replay();return}stop();drawer.value=drawer.value===name?'':name}
function help(){
 stop()
 r.value.levels[r.value.pos]=Math.min(3,hint.value+1)
 r.value.assisted=Math.max(r.value.assisted,hint.value)
 void save()
}
async function chat(){
 const q=ask.value.trim()||info.question
 cancel();const ctl=aborted=new AbortController()
 reply.value='';pending.value=true;r.value.assisted=3;void save()
 const local=()=>['本地实验提示 · '+info.title,current.value?.text,...(current.value?hints.value.slice(1,3):[info.question])].filter(Boolean).join('\n')
 const message=info.subject+' · '+info.title+'。'+q+' 请结合当前操作，用简短的中文给出下一步提示，保留让我自己验证的部分。'
 const text=[info.goal,'当前操作 '+(current.value?.text||'刚打开实验'),'对应代码 '+(current.value?.code||'暂无'),'本步观察 '+hints.value.slice(0,2).join(' ')].join('\n')
 const body={message,request_id:crypto.randomUUID(),session_id:sessionId,history:[],
   reading_context:{version:frameKey.value,section_id:info.section,block_id:'voyage-'+id,text,latex:'',image:''}}
 const signal=AbortSignal.any([ctl.signal,AbortSignal.timeout(30000)])
 const delta=(s:string)=>{if(!signal.aborted)reply.value+=s}
 try{
  const p=labProfile()
  const res=p?await personalChat(p,body,signal,delta):await bookChat(body,signal,()=>{},delta)
  if(signal.aborted)throw Error('timeout')
  sessionId=res.session_id
  reply.value=res.source==='rules'||!res.reply?.trim()
    ? local()+'\n\n在线服务未返回针对本步的解释。'
    : res.reply
 }catch{if(!ctl.signal.aborted)reply.value=local()+'\n\n在线答疑暂不可用。'}
 finally{if(aborted===ctl){pending.value=false;aborted=undefined}}
}
async function pin(){
 if(!current.value){say('先操作一步，再保存实验现场。');return}
 const entry:Pin={id:crypto.randomUUID(),at:Date.now(),chapter:id,seed:r.value.seed,challenge:r.value.challenge,step:JSON.parse(JSON.stringify(current.value)),note:draft.value.trim(),guide:reply.value||hints.value.slice(0,hint.value).join(' '),place:props.place}
 try{pins.value=await updateLearning<Pin[]>('voyage-pins',[],list=>[entry,...list]);say('实验现场已加入我的书签'+(entry.note?'和我的笔记':''));draft.value=''}catch{dataError()}
}
function recover(p:Pin){
 if(id!==p.chapter){emit('change',p.chapter,p);return}
 stop()
 if(r.value.frames.length||r.value.prediction||r.value.explanation||r.value.transfer){prev.value=r.value;void putLearning(slot+':previous',prev.value).catch(dataError)}
 r.value=round(id,p.seed,p.challenge);append(r.value,p.step);r.value.assisted=3
 draft.value=p.note;compare.value=undefined;drawer.value='';changed();say('已从收藏的现场继续，原来的进度可在时间轴找回。')
}
function exit(){stop();drawer.value=''}
defineExpose({toggle})
watch(()=>props.pin,p=>{if(p&&ready.value)recover(p)})
watch(()=>props.paused,p=>{if(p)stop()})
function follow(line:string){
 const active=r.value.frames.map((s,i)=>s.code.split('\n').some(l=>l.trim().startsWith('›')&&l.replace('›','').trim()===line.replace('›','').trim())?i:-1).filter(n=>n>=0)
 if(!active.length){say('本轮尚未执行这一行。');return}
 seek(active.find(n=>n>r.value.pos)??active[0])
}
onMounted(async()=>{
 const [saved,previous,marks,results,enabled]=await Promise.all([getLearning(slot,round(id)),getLearning<Round|undefined>(slot+':previous',undefined),getLearning<Pin[]>('voyage-pins',[]),getLearning<Result[]>('voyage-results',[]),getLearning('voyage-proactive',true)])
 if(disposed)return
 if(validRound(saved,id))r.value=saved
 if(previous&&validRound(previous,id))prev.value=previous
 pins.value=marks;history.value=results;proactive.value=enabled
 ready.value=true;void putLearning('voyage-last',id).catch(dataError)
 if(props.pin)recover(props.pin)
 await nextTick()
})
watch(drawer,()=>{if(drawer.value!=='hints')cancel()})
onBeforeUnmount(()=>{disposed=true;stop();cancel();clearTimeout(timer);off();void save()})
</script>
<template>
<section class="voyage" :data-lab="id" :aria-label="info.title" @keydown.stop @keydown.esc="exit" @wheel.stop>
 <div v-if="drawer" class="vx-dismiss" aria-hidden="true" @click="exit"></div>
 <div class="vx-line" v-if="ready" :inert="!!preview">
  <div class="vx-modes">
   <button :aria-pressed="!r.challenge" @click="r.challenge&&restart(false,false)">练习</button>
   <button :aria-pressed="r.challenge" @click="!r.challenge&&restart(false,true)">挑战</button>
  </div>
  <button @click="toggle('profile')" aria-label="远征档案"><FlaskConical/>档案</button>
  <button v-if="id===0" @click="toggle('intro')">首次出舱</button>
  <button v-if="id===6||id===13" @click="toggle('holo')">3D 观测</button>
  <button @click="restart(true)" data-new><Shuffle/>换题 · {{r.seed+1}}</button>
  <button @click="restart()" title="重新开始本题"><RotateCcw/>重试</button>
 </div>
 <div v-if="ready" class="voyage-stage" :inert="!!preview||!!drawer||paused" :data-voyage-chapter="id">
  <component :is="stage" :paused="paused||!!preview||!!drawer" :key="r.run" :chapter="id" :state="shown??null" :seed="r.seed" :challenge="r.challenge" @step="step"/>
 </div>
 <div v-else class="voyage-stage">读取实验记录…</div>
 <Chronograph v-if="preview" :track="track" :previous="previousTrack" :autoplay="autoplay" @seek="preview=$event" @close="stop"/>
 <div v-if="!preview" class="vx-result" :class="current?.outcome" role="status">
  <span>{{notice||error||current?.text||'试着先做一次预测，再动手验证。'}}</span>
  <button v-if="!r.frames.length" @click="toggle('log')">{{r.prediction?'查看预测':'写下预测'}}</button>
  <button v-if="current?.outcome==='success'" @click="toggle('log')">记录发现　↗</button>
 </div>
 <footer v-if="!preview" class="vx-foot">
  <button aria-label="回退一步" :disabled="r.pos<0" @click="travel(-1)"><ChevronLeft/></button>
  <button @click="toggle('history')" aria-label="操作时间轴"><History/><span>第 {{r.pos+1}} 步</span></button>
  <button aria-label="前进一步" :disabled="!r.trail.length" @click="travel(1)"><ChevronRight/></button>
  <input v-if="r.frames.length" type="range" min="-1" :max="r.frames.length-1" :value="r.pos" aria-label="跳到记录步骤" @input="seek(+($event.target as HTMLInputElement).value)">
  <div class="vx-spacer"></div>
  <button @click="toggle('code')" aria-label="代码追踪"><Code2/><span>代码</span></button>
  <button @click="pin" aria-label="收藏现场"><Bookmark/><span>收藏</span></button>
  <button @click="toggle('board')" aria-label="随手黑板"><PenLine/><span>黑板</span></button>
  <button @click="toggle('log')" aria-label="实验手记"><NotebookPen/><span>手记</span></button>
  <button class="vx-assist" @click="toggle('hints')" aria-label="小 E 伴学"><img alt="" src="/brand/little-e-front.png"> 小 E</button>
 </footer>
 <aside class="vx-panel" v-if="drawer" :class="{wide:drawer==='board'}">
 <header><b>{{titles[drawer]}}</b><button @click="exit" aria-label="关闭侧栏"><X/></button></header>
 <FirstSteps v-if="drawer==='intro'"/>
 <template v-if="drawer==='history'">
  <p>回退后重新操作会保留旧路线。每步前面的数字标记它从哪一步出发。</p>
  <div class="vx-row"><button @click="replay(true)" :disabled="!r.frames.length">回放当前路线</button><button v-if="prev" @click="restore">切换至上一轮</button></div>
  <p v-if="summary.reason" class="vx-tip">首次偏差　{{summary.reason}}</p>
  <div v-if="compare!=null&&r.frames[compare]" class="vx-tip">对照第 {{compare+1}} 步　{{r.frames[compare].text}}<br>当前　{{current?.text||'起点'}}</div>
  <button @click="seek(-1)">回到起点</button>
  <div v-for="(f,i) in r.frames" :key="i" class="vx-row vx-record" :class="{here:r.pos===i}"><button @click="seek(i)">{{f.parent+1}} → {{i+1}}　{{f.text}}</button><button @click="compare=compare===i?undefined:i">{{compare===i?'取消':'对照'}}</button></div>
 </template>
 <template v-if="drawer==='code'">
  <p>操作后这里会标出相应的 Python 步骤。点击高亮行可回到对应步骤。这里展示的是算法片段。</p>
  <div class="vx-code"><button v-for="(line,n) in code" :key="n" :class="{active:line.includes('›')}" @click="follow(line)">{{line.replace('›','')}}</button></div>
  <p v-if="current">{{current.text}}</p>
  <PythonTrace v-if="id===1&&current" :s="current.state"/>
  <button @click="toggle('history')">查看时间轴</button>
 </template>
 <template v-if="drawer==='log'">
  <p>{{info.question}}</p>
  <label v-if="r.frames.length">首次操作前的预测<p>{{r.firstPrediction||'未记录'}}</p></label>
  <label>{{r.frames.length?'现在的想法':'实验前的预测'}}<textarea v-model="r.prediction" maxlength="600" @input="save"/></label>
  <label>发生了什么，为什么？<textarea v-model="r.explanation" maxlength="1200" @input="save"/></label>
  <label>更换条件后的发现<textarea v-model="r.transfer" maxlength="1200" @input="save"/></label>
  <button @click="download(info.title+'-实验手记.txt','\ufeff'+report(info.title,r),'text/plain;charset=utf-8')"><Download/> 导出本轮记录</button>
  <label>把这一步收进书签与笔记<textarea v-model="draft" maxlength="800" placeholder="写下想保留的发现"/></label>
  <button :disabled="!current" @click="pin">保存现场与批注</button>
  <div v-for="p in pins.filter(p=>p.chapter===id)" :key="p.id"><button @click="recover(p)">{{p.note||p.step.text}} ↗</button></div>
 </template>
 <template v-if="drawer==='hints'">
  <p class="vx-tip">{{info.question}}</p>
  <p v-for="(t,i) in hints.slice(0,hint)" :key="frameKey+'-'+i">{{i+1}}　{{t}}</p>
  <button :disabled="hint>=3" @click="help">{{hint>=3?'已展开全部提示':'本地提示　'+(hint+1)+' / 3'}}</button>
  <label><input v-model="proactive" type="checkbox" @change="putLearning('voyage-proactive',proactive).catch(dataError)"> 练习中允许小 E 主动提醒</label>
  <label>问小 E<textarea maxlength="500" v-model="ask" placeholder="为什么会这样？" @keydown.ctrl.enter.prevent="chat"/></label>
  <small>将把本题、当前操作、提示和代码发给{{labProfile()?'自定义接口':'教材答疑服务'}}。使用在线答疑计入三级帮助。</small>
  <p aria-live="polite">{{reply||(pending?'正在思考…':'')}}</p>
  <button @click="pending?cancel():chat()"><Send/> {{pending?'停止回答':'结合这一步提问'}}</button>
 </template>
 <template v-if="drawer==='profile'">
  <p>完成 {{completed.size}} 项任务，含序幕和终章。仅记录本机当前账号。可从这里回到实验继续挑战。</p>
  <button @click="emit('change',related[id])">跨章对照 · {{missions[related[id]].title}} ↗</button>
  <button class="vx-history" v-for="h in history.slice(0,24)" :key="h.run" @click="h.chapter===id?exit():emit('change',h.chapter)">
   <b>{{missions[h.chapter].title}} · 题组 {{h.seed+1}}</b>
   <small>{{h.done?(h.level?'提示后达成':'无提示达成'):'进行中'}} · {{h.mistakes}} 次偏差 · {{h.challenge?'挑战':'练习'}}</small>
   <span v-if="h.reason">{{h.reason}}</span>
  </button>
 </template>
 <Hologram v-if="drawer==='holo'" :chapter="id" :state="current?.state??null" :seed="r.seed" :challenge="r.challenge" @step="step"/>
 <template v-if="drawer==='board'"><div id="board-header-actions"></div><div class="board-window"><Blackboard :section-id="info.section" compact/></div></template>
 </aside>
</section>
</template>
