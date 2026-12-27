<script setup lang="ts">
import {ref,computed,onBeforeUnmount} from 'vue'
import {scratch} from './scratch'
import Robot from '../HandbookRobot.vue'
import {labProfile} from '../voyage/profile'
import {personalChat} from '../personal-chat'
import {bookChat} from '../ebook-chat'
import {explain} from './tutorial'
import {missions} from '../voyage/catalog'
import {scene,close,record,remember,light,traces} from './hub'
import {context,variant,probe,lastStep} from './tutoring'
import {specimen} from './plates'
const {chapter:id,state,section}=scene.value
const info=missions[id],s=specimen(section,id)
const branches=probe(state),at=ref(0),playing=ref(false)
const pick=ref<number>(),idx=ref(remember.value?traces.value.filter(t=>t.chapter===id&&t.kind==='迁移练习').length:0)
const trial=computed(()=>variant(id,idx.value,state))
const suggest=context(id)
const last=lastStep.get(id)?.step
const question=scratch('question'),reply=ref(''),phase=ref(''),busy=ref(false),failed=ref(false),teaching=ref(false)
const history=ref<{role:'user'|'assistant';content:string}[]>([])
function discuss(){
 const brief=[info.title,last?.text,trial.value.q,question.value||s.q,reply.value].filter(Boolean).join('\n').slice(0,1400)
 close()
 requestAnimationFrame(()=>window.dispatchEvent(new CustomEvent('plex-coach-chat',{detail:brief})))
}
const note=scratch('cue'),annotated=ref(false)
let clock=0,ctl:AbortController|undefined
const sketches=explain(id,state)
const frame=computed(()=>sketches[at.value])
const total=id===6?3:sketches.length?sketches.length-1:2
function pause(){clearInterval(clock);playing.value=false}
function play(){
 if(playing.value){pause();return}
 if(at.value>=total)at.value=0
 playing.value=true
 clock=window.setInterval(()=>{if(++at.value>=total)pause()},1550)
}
function answer(i:number){
 pick.value=i
 const t=trial.value
 void record('迁移练习',t.q+'　我选了 '+t.options[i]+'。'+t.why,t.correct===i)
}
function cancel(){ctl?.abort();ctl=undefined;busy.value=false;phase.value=''}
onBeforeUnmount(()=>{cancel();pause()})
async function ask(){
 cancel()
 const request=ctl=new AbortController()
 busy.value=true;failed.value=false;reply.value='';phase.value='正在联系小 E…'
 const q=question.value.trim()||last?.text||info.question
 const message=teaching.value?'这是我给你讲的解法。请扮演爱提问的学生，指出遗漏并追问一个边界条件。'+q:'请结合当前操作给一句提示和一个检查问题。'+q
 const text=[info.title,s.q,s.why,last?.text,last?.reason,frame.value?.caption||(at.value===total?s.challenge:s.steps[Math.min(2,at.value)])].filter(Boolean).join(' ')
 const body={message,request_id:crypto.randomUUID(),history:history.value.slice(-8),reading_context:{version:'fieldbook-'+id,section_id:section,block_id:'fieldbook-'+s.token,text,latex:'',image:''}}
 const signal=AbortSignal.any([request.signal,AbortSignal.timeout(25000)])
 const delta=(part:string)=>{if(!signal.aborted)reply.value+=part}
 try{
  const p=labProfile()
  const res=p?await personalChat(p,body,signal,delta):await bookChat(body,signal,()=>{},delta)
  if(ctl!==request)return
  if(res.reply)reply.value=res.reply
  if(!reply.value.trim())throw Error('没有收到回复')
  phase.value=res.source==='rules'?'教材提示':''
  history.value.push({role:'user',content:q},{role:'assistant',content:reply.value})
  void record(teaching.value?'教给小 E':'向小 E 提问',q+'\n'+reply.value)
 }catch(e){
  if(ctl!==request)return
  failed.value=true
  phase.value='暂时连不上小 E，问题已保留。'
  reply.value+=(reply.value?'\n':'')+'教材提示　'+(last?.hints?.[0]||s.why)+'　'+s.challenge
 }finally{if(ctl===request)busy.value=false}
}
</script>
<template>
<div class="fd-split tutor">
 <div>
 <div class="mentor"><Robot :paused="light" :state="playing?'answer':busy?'thinking':pick===trial.correct?'encourage':'idle'"/><div><h3>带我走一遍</h3></div></div>
 <p>{{suggest}}</p>
 <div class="exhibit">
 <template v-if="id===6">
 <div v-for="(path,k) in branches" :key="k">
 <b>{{k?'保留 ×':'直接清空'}}</b>
 <div class="docks"><span v-for="(ship,i) in path[Math.min(at,path.length-1)].v.slots" :key="i" :class="{pin:i===path[Math.min(at,path.length-1)].v.last}">{{ship??'空'}}<small>{{i}}</small></span></div>
 <p>{{path[Math.min(at,path.length-1)].text}}</p>
 </div>
 </template>
 <template v-else-if="frame">
 <svg viewBox="0 0 470 258" role="img" :aria-label="frame.caption">
 <path v-for="[i,j] in frame.edges" :d="'M'+frame.dots[i].x+' '+frame.dots[i].y+' L'+frame.dots[j].x+' '+frame.dots[j].y" stroke="#cda16c" stroke-width="4"/>
 <g v-for="d in frame.dots" :transform="'translate('+d.x+' '+d.y+')'">
 <circle :fill="d.lit?'#ffd177':d.warn?'#523733':'#244877'" :stroke="d.lit?'#fff2ce':'#cbaa70'" :r="id===14?53:id===13?16:21" stroke-width="1.5"/>
 <text :fill="d.lit?'#0d2544':'#fff0d6'" text-anchor="middle" y="6" font-size="18">{{d.text}}</text>
 </g>
 </svg><p aria-live="polite">{{frame.caption}}</p>
 </template>
 <template v-else>
 <div class="fd-art"><span>{{s.steps[at]}}</span></div>
 <ol><li v-for="(txt,i) in s.steps" :class="{pin:i===at}">{{txt}}</li></ol>
 <p>{{at===2?s.why:s.q}}</p>
 </template>
 </div>
 <div class="fd-row"><button @click="pause();at=0">还原</button><button v-if="total>0" class="fd-main" @click="play">{{playing?'暂停':at===0||at===total?'演示':'接着演示'}}</button><button :disabled="at>=total" @click="pause();at++">单步 {{at}} / {{total}}</button></div>

 <textarea v-model="note" @input="annotated=false" maxlength="750" placeholder="给当前演示步骤加批注…"/>
 <button :disabled="annotated||!note.trim()" @click="record('演示批注',info.title+' · 步骤 '+at+'　'+note);annotated=true;note=''">{{annotated?'已保存':'存入研究档案'}}</button>
 </div>
 <div>

 <h3>{{trial.q}}</h3>
 <div class="fd-row"><button v-for="(n,i) in trial.options" :disabled="pick!=null" :aria-pressed="pick===i" @click="answer(i)">{{n}}</button><button @click="idx++;pick=undefined">换一题 ↻</button></div>
 <blockquote v-if="pick!=null">{{pick===trial.correct?'答对了。':'注意这一步。'}}{{trial.why}}</blockquote>
 <hr>
 <div class="fd-row"><button :aria-pressed="!teaching" @click="teaching=false">继续追问</button><button :aria-pressed="teaching" @click="teaching=true">我教小 E</button></div>
 <p>{{teaching?s.challenge:last?.text||info.question}}</p>
 <textarea v-model="question" maxlength="900" :placeholder="teaching?'把你的思路讲给小 E…':'输入问题，或直接发送上面的提问…'"/>
 <button class="fd-main" :disabled="teaching&&!question.trim()" @click="busy?cancel():ask()">{{busy?'停止':failed?'重试':teaching?'听听小 E 的问题':'结合这一步提问 ↗'}}</button>
<button @click="discuss" :disabled="busy">转到对话</button>
 <details v-if="history.length>2"><summary>之前的问答</summary><p v-for="(turn,i) in history.slice(0,-2)" :key="i">{{turn.role==='user'?'我':'小 E'}}　{{turn.content}}</p></details>
 <p v-if="phase" role="status">{{phase}}</p><p aria-live="polite" class="feedback">{{reply}}</p>
 </div>
</div>
</template>
<style scoped>
.mentor{display:flex;align-items:center;gap:16px}.mentor h3{margin:0}.mentor :deep(.handbook-robot){width:86px;height:90px;position:relative;inset:auto;flex-shrink:0}.exhibit{background:#132e51;color:#fff1cd;padding:18px;border-radius:7px}.exhibit p{font-size:14px}.exhibit ol{display:flex;flex-wrap:wrap;gap:7px;padding:0;list-style:none}.exhibit li{border:1px solid #dfbc6a77;padding:4px 10px}.docks{display:flex;gap:4px;margin-top:10px}.docks span{flex:1;text-align:center;border:1px solid #ccac76;padding:6px 0;border-radius:24px 24px 4px 4px;font-size:17px}.docks small{display:block;color:inherit;opacity:.75}.exhibit .pin{background:#ffde96;color:#11284a;box-shadow:0 0 16px #ffce6c77}.feedback{white-space:pre-wrap;overflow-wrap:anywhere}.tutor hr{border:none;border-top:1px solid #af8d5e75;margin:26px 0}
</style>