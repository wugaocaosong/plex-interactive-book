<script setup lang="ts">
import {onPreview} from './reel-demo'
import {logStep} from './coach'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ChevronLeft, RotateCcw, Play, Pause } from 'lucide-vue-next'
import { crew, ringAt, restoreRing, ringRules, maxCrew } from './ring-state'
import { buildRing, position as orbitPosition } from './ring-model'
import { vCarry } from '../voyage/carry'
import { localLearningKey } from '../learning-scope'
import Chronograph from '../voyage/Chronograph.vue'
import {ringFrames, type ReplayTrack} from '../voyage/chronicle'
const props=defineProps<{unfold:number;paused:boolean}>()
const emit=defineEmits<{sound:[kind:'tick'|'move'|'success']}>()
const key=localLearningKey('paper:ring:v1')
const step=ref(0),pick=ref(0),playing=ref(false),message=ref('')
const seats=ref(crew.slice()),every=ref(3)
const total=computed(()=>(seats.value.length-1)*every.value)
const position=(id:number)=>orbitPosition(id,seats.value)
const angleFor=(id:number)=>seats.value.indexOf(id)*Math.PI*2/seats.value.length
const trackFor=(end:number)=>ringFrames(end,seats.value.slice(),every.value)
function resize(size:number,k:number){
  if(step.value||checkpoint||props.paused)return
  const next=seats.value.filter(n=>n<=size)
  while(next.length<size)next.push(next.length+1)
  seats.value=next;every.value=k;previous.value=undefined
  scrub(0);save();emit('sound','move')
}
function swap(id:number,to:number){
  if(step.value||checkpoint||props.paused||id===to||!seats.value.includes(to))return
  seats.value=seats.value.map(n=>n===id?to:n===to?id:n)
  previous.value=undefined;scrub(0);save();emit('sound','move')
}
function carry(id:number){
  if(step.value||props.paused||reel.value)return false
  return {label:id+' 号',accepts:(target:string)=>Number(target)!==id,drop:(target:string)=>swap(id,Number(target))}
}
function nudge(id:number,offset:number){
  const a=seats.value
  swap(id,a[(a.indexOf(id)+offset+a.length)%a.length])
}
const reel=ref<ReplayTrack>(), previous=ref<ReplayTrack>()
let checkpoint:{step:number;pick:number;message:string}|undefined
function scrub(n:number){
  step.value=n;pick.value=0;message.value='';exit=0
  targetAngle=fromAngle=angle=angleFor(active.value.focus)
  draw()
}
let beforeShow:{step:number;pick:number;seats:number[];every:number;message:string}|undefined
onPreview('ring',n=>{
  if(!beforeShow){
    stop();closeClock()
    beforeShow={step:step.value,pick:pick.value,seats:seats.value.slice(),every:every.value,message:message.value}
    seats.value=crew.slice();every.value=3;scrub(0)
  }
  if(n!==step.value)change(n)
},()=>{
 if(!beforeShow)return
 const prev=beforeShow
 stop();closeClock()
 seats.value=prev.seats;every.value=prev.every;scrub(prev.step);pick.value=prev.pick;message.value=prev.message
 beforeShow=undefined;draw()
})
function closeClock(){
  if(!checkpoint)return
  const c=checkpoint;checkpoint=undefined;reel.value=undefined
  scrub(c.step);pick.value=c.pick;message.value=c.message;draw()
}
function toggleClock(){
  if(checkpoint){closeClock();return}
  if(props.paused)return
  stop()
  if(!step.value&&!previous.value){message.value='先报一次数，再打开时间机器。';return}
  checkpoint={step:step.value,pick:pick.value,message:message.value}
  reel.value=step.value?trackFor(step.value):previous.value
  scrub(reel.value!.cursor)
}
defineExpose({toggleClock,snapshot:()=>({state:{...active.value,step:step.value,count:step.value,seats:seats.value.slice(),every:every.value},seed:0,challenge:false})})
const canvas=ref<HTMLCanvasElement>()
const active=computed(()=>ringAt(step.value,seats.value,every.value))
const three=ref(false), tilt=ref(0)
let model:ReturnType<typeof buildRing>|undefined
let observer:ResizeObserver|undefined
let timer:number|undefined,frame=0,exit=0,start=0
let angle=0,fromAngle=0,targetAngle=0
const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches
const question=computed(()=>{
  const n=step.value
  if(active.value.finished)return '最后留下的是 '+active.value.next+' 号。'
  if(message.value)return message.value
  if(pick.value)return '你选了 '+pick.value+' 号，继续报数验证。'
  if(!n)return '谁会先登艇？'
  if(n%every.value===0)return active.value.last+' 号登艇，从 '+active.value.next+' 号继续。'
  return active.value.last+' 号报到 '+n%every.value+'，下一位是 '+active.value.next+' 号。'
})
const hint=computed(()=>{
  if(active.value.finished)return '登艇顺序　'+active.value.gone.join(' → ')
  if(!step.value&&!pick.value)return '拖动换座，点击预测。'
  const current=Math.floor(step.value/every.value)+1
  return '第 '+current+' 轮　·　还剩 '+active.value.alive.length+' 人'
})
function save(){
  if(checkpoint||beforeShow)return
  try{localStorage.setItem(key,JSON.stringify({step:step.value,pick:pick.value,seats:seats.value,every:every.value}))}catch{/* optional */}
}
function stop(){playing.value=false;window.clearTimeout(timer)}
function schedule(){
  clearTimeout(timer)
  if(playing.value && !props.paused)timer=window.setTimeout(()=>advance(true),step.value%every.value===0?1210:755)
}
function predict(id:number){
  if(checkpoint||active.value.finished)return
  stop();pick.value=pick.value===id?0:id
  message.value='';emit('sound','tick');save();draw()
}
function change(n:number){
  if(checkpoint)return
  const prev=step.value
  if(n===0&&prev)previous.value=trackFor(prev)
  const old=active.value
  step.value=n
  const after=active.value
  exit=n>prev && n%every.value===0?after.last:0
  if(n===prev+1)window.dispatchEvent(new CustomEvent('plex-ring-count',{detail:{number:(n-1)%every.value+1,exit}}))
  message.value=''
  if(exit&&!beforeShow)logStep('ring',pick.value?(pick.value===exit?'solve':'retry'):'observe',(pick.value?'预测 '+pick.value+' 号，':'')+'第 '+n/every.value+' 轮 '+exit+' 号登艇')
  if(exit&&!beforeShow)window.dispatchEvent(new CustomEvent('plex-live-step',{detail:{
    id:4,challenge:false,proactive:true,step:{
      state:{...after,count:n,step:n,seats:seats.value.slice(),every:every.value},
      outcome:after.finished||pick.value===exit?'success':pick.value?'mistake':'progress',
      text:(pick.value?'预测 '+pick.value+' 号，':'')+'第 '+n/every.value+' 轮 '+exit+' 号登艇'
    }
  }}))
  if(exit && pick.value){
    message.value=(pick.value===exit?'猜对了，':'这轮是 ')+exit+' 号登艇。'
    pick.value=0
  }
  if(n<prev)pick.value=0
  if(n===total.value)stop()
  emit('sound',after.finished?'success':exit?'move':'tick')
  fromAngle=angle
  const tau=Math.PI*2
  const delta=(angleFor(after.focus)-angleFor(old.focus)+(n>prev?tau:-tau))%tau
  targetAngle+=delta
  if(n===0)targetAngle=fromAngle+Math.atan2(-Math.sin(fromAngle),Math.cos(fromAngle))
  start=performance.now()
  save()
  draw()
}
function advance(auto=false){
  if(!auto)stop()
  if(step.value>=total.value)return
  change(step.value+1)
  schedule()
}
function toggle(){
  if(playing.value){stop();return}
  if(step.value===total.value)change(0)
  playing.value=true;advance(true)
}
function draw(){
  cancelAnimationFrame(frame)
  if(!model)return
  const elapsed=performance.now()-start
  const motion=!props.paused&&!reduced()
  const p=motion?Math.min(1,elapsed/850):1
  const q=motion?Math.min(1,elapsed/390):1
  angle=fromAngle+(targetAngle-fromAngle)*(1-(1-q)**3)
  const s=active.value
  const wave=motion&&s.finished&&exit?Math.max(0,Math.min(1,(elapsed-510)/1500)):1
  model.render({seats:seats.value,step:step.value,fold:props.unfold,alive:s.alive,focus:s.focus,pick:pick.value,
    exit,progress:p,angle,tilt:tilt.value,wave})
  if(q<1 || (exit&&p<1)||wave<1)frame=requestAnimationFrame(draw)
}
function track(e:PointerEvent){
  if(!model||props.paused||reduced()||e.pointerType!=='mouse')return
  const r=(e.currentTarget as HTMLElement).getBoundingClientRect()
  tilt.value=(e.clientX-r.left)*2/r.width-1
}
watch(()=>props.paused,paused=>{if(paused){stop();closeClock()}})
watch(()=>props.unfold,()=>{if(model) draw()})
watch(tilt,()=>{if(model){cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}})
function fallback(){
  cancelAnimationFrame(frame)
  observer?.disconnect()
  model?.dispose();model=undefined;three.value=false
}
onMounted(()=>{
  try{
    const raw=JSON.parse(localStorage.getItem(key)||'null')
    const rules=ringRules(raw),s=restoreRing(raw)
    seats.value=rules.seats;every.value=rules.every;step.value=s.step;pick.value=s.pick
  }catch{/* invalid record */}
  fromAngle=targetAngle=angle=angleFor(active.value.focus)
  const el=canvas.value!
  try{
    const context=el.getContext('webgl2',{antialias:true,alpha:true})
    if(!context)return
    model=buildRing(el,context)
    observer=new ResizeObserver(()=>{model?.size();draw()})
    observer.observe(el);model.size();draw()
    three.value=true
  }catch{fallback()}
})
onBeforeUnmount(()=>{stop();fallback()})
</script>

<template>
  <section class="ring-paper" data-workbench :data-step="step" :data-playing="playing" :data-renderer="three?'three':'svg'" @pointermove="track" @pointerleave="tilt=0">
    <div class="ring-sky"></div>
    <div class="ring-copy">
      <h2>约瑟夫环</h2>
      <h3>最后的席位</h3>
      <p v-if="step||reel">从 {{seats[0]}} 号开始报数。<br>每数到 {{every}}，一人登艇。</p>
      <div v-else class="ring-rules">
        <label><select aria-label="人数" :value="seats.length" @change="resize(Number(($event.target as HTMLSelectElement).value),every)">
          <option v-for="i in maxCrew-2" :key="i" :value="i+2">{{i+2}} 人</option>
        </select>从 {{seats[0]}} 号开始</label>
        <label>每数到<select aria-label="报数步长" :value="every" @change="resize(seats.length,Number(($event.target as HTMLSelectElement).value))">
          <option v-for="i in 8" :key="i" :value="i+1">{{i+1}}</option>
        </select>登艇</label>
      </div>
      <div v-if="step" class="ring-count" aria-hidden="true">
        <svg viewBox="0 0 90 90" fill="none" stroke="currentColor">
          <path d="M84 42A39 39 0 1 1 79 26M81 42A36 36 0 1 1 75 26"/>
          <path d="M81 32L68 23L76 24L80 16Z" fill="currentColor"/>
        </svg><span>{{active.finished?'✦':step%every || every}}</span>
      </div>
    </div>
    <div class="ring-model" :data-dense="seats.length>7" :inert="!!reel" :class="{flat:!three,'ring-last':active.finished}">
      <div class="ring-shadow"></div>
      <canvas ref="canvas" @webglcontextlost="fallback" aria-hidden="true"/>
      <div v-if="!three" class="ring-print" aria-hidden="true">
        <div class="ring-compass"><i :style="{transform:'rotate('+(seats.indexOf(active.focus)*360/seats.length)+'deg)'}"></i></div>
      </div>
      <template v-if="active.finished">
        <svg class="ring-voyage" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"
          :style="{'--winner-x':position(active.next).left,'--winner-y':position(active.next).top}">
          <polyline :points="active.gone.concat(active.next).map(id=>[parseFloat(position(id).left),parseFloat(position(id).top)].join(',')).join(' ')" pathLength="1" fill="none" stroke="#ffde88" stroke-width=".34"/>
          <g v-for="(id,i) in active.gone" :key="id" :transform="'translate('+parseFloat(position(id).left)+' '+parseFloat(position(id).top)+')'">
            <path d="M-2 0L-.42 -.58L0 -3L.42 -.58L2 0L.42 .58L0 3L-.42 .58Z" fill="#ffe9a9" stroke="#ac6416" stroke-width=".14" :style="{'--star':(470+i*132)+'ms'}"/>
          </g>
        </svg>
        <div class="ring-light" :style="position(active.next)" aria-hidden="true"></div>
      </template>
      <button v-for="id of active.alive" :key="id" type="button" :data-astronaut="id" :data-berth="id" v-carry="carry(id)"
        @keydown.alt.left.stop.prevent="nudge(id,-1)" @keydown.alt.right.stop.prevent="nudge(id,1)"
        class="ring-person" :class="{current:active.focus===id}" :style="position(id)" :aria-pressed="pick===id"
        :disabled="active.finished" :aria-label="active.finished?'留下的 '+id+' 号':'预测 '+id+' 号登艇'" @click="predict(id)">
        <svg v-if="!three" viewBox="0 0 60 98" aria-hidden="true" stroke="#192e53" stroke-width="1.6" fill="#fff4df">
          <rect x="9" y="37" width="42" height="34" rx="6" fill="#f6deac"/>
          <path d="M13 63h34v30H35l-5-20-5 20H13Z"/><path d="M13 92h13M34 92h13" stroke-width="6"/>
          <rect x="11" y="38" width="38" height="36" rx="14"/><rect x="3" y="45" width="12" height="28" rx="6"/>
          <rect x="45" y="45" width="12" height="28" rx="6"/><rect x="21" y="52" width="18" height="10" fill="#21477b"/>
          <circle cx="30" cy="26" r="24"/><ellipse cx="30" cy="26" rx="19" ry="17" fill="#102749"/>
          <path d="M18 23q3-7 11-7" stroke="#afdaf3" fill="none" stroke-width="3"/>
        </svg>
        <span>{{id}}</span>
      </button>
    </div>
    <Chronograph v-if="reel" :track="reel" :previous="previous!==reel?previous:undefined" @seek="scrub($event.state.count)" @close="closeClock"/>
    <footer v-else class="ring-footer">
      <div class="ring-outcome" role="status"><strong>{{question}}</strong><small>{{hint}}</small></div>
      <div class="ring-buttons">
        <button type="button" data-ring="back" :disabled="!step" aria-label="上一步" title="上一步" @click="stop();change(step-1)"><ChevronLeft :size="18"/></button>
        <button type="button" data-ring="play" @click="toggle"><Pause v-if="playing" :size="16"/><Play v-else :size="16"/>{{playing?'暂停报数':active.finished?'重新报数':step?'继续报数':'开始报数'}}</button>
        <button type="button" data-ring="next" :disabled="active.finished" @click="advance()">单步</button>
        <button type="button" data-ring="reset" title="重置" aria-label="重置" @click="stop();change(0);pick=0;save()"><RotateCcw :size="17"/></button>
      </div>
    </footer>
  </section>
</template>
<style src="./ring.css"></style>
<style>
.ring-rules{display:grid;gap:.35em;color:#112a55;font:500 clamp(14px,1.67cqw,22px)/1.4 var(--paper-serif)}
.ring-rules label{display:flex;align-items:center;gap:.38em;pointer-events:auto;width:max-content}
.ring-rules select{appearance:auto;color:#143058;cursor:pointer;font:inherit;font-weight:600;border:1px solid #bd9656;border-radius:.24em;background:#fff4dc;padding:.05em .24em}
.reader .ring-model[data-dense="true"] .ring-person{width:10%;height:25%}
@container ring (max-width:660px){.ring-rules{display:flex;gap:.65em;flex-wrap:wrap;font-size:clamp(13px,3.8cqw,18px);text-shadow:0 0 4px #fff4dd,0 0 8px #fff4dd}}
@container ring (min-width:661px) and (max-width:850px){.ring-rules{font-size:13px}}
</style>
