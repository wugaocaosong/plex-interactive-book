<script setup lang="ts">
import {computed,ref,watch,onUnmounted} from 'vue'
import { vCarry } from './carry'
import type {StageProps,StageStep} from './contract'
import {bayStart,bayMove,bayModes,liftStart,liftMove,cabinView,arrayStart,arrayMove,reference,tapeStart,tapeMove,
 raceStart,raceMove,raceStats,sorts,type Bay,type Lift,type ArrayState,type Tape,type Race} from './workshop'
const props=defineProps<StageProps>()
const emit=defineEmits<{step:[step:StageStep]}>()
const bay=computed<Bay>(()=>props.state??bayStart(props.seed))
const incoming=computed(()=>bay.value.source.slice(bay.value.out.length+bay.value.queue.length))
const lift=computed<Lift>(()=>props.state??liftStart(props.seed))
const newKey=ref<number|string>(25)
const validKey=computed(()=>Number.isInteger(newKey.value)&&Number(newKey.value)>=1&&Number(newKey.value)<=99&&!lift.value.keys.includes(Number(newKey.value)))
const spatial=ref(false),yaw=ref(-21)
const tree=computed(()=>cabinView(lift.value.root,yaw.value,spatial.value))
const beforeTurn=ref<Lift>()
const stencil=computed(()=>beforeTurn.value && cabinView(beforeTurn.value.root,yaw.value,spatial.value))
const clockwise=computed(()=>{
 const prior=beforeTurn.value
 if(!prior)return false
 const hinge=tree.value.nodes.find(n=>n.v===prior.pivot)
 return hinge?.parent!=null && hinge.parent<prior.pivot
})
watch(lift,(now,prev)=>{
 if(props.chapter!==7 || !now?.turns || now.turns<prev.turns)beforeTurn.value=undefined
 else if(now.turns===prev.turns+1){
   beforeTurn.value={...prev,pivot:now.pivot}
 }
})
let drag:{id:number;x:number;angle:number}|undefined
function spinStart(e:PointerEvent){
  if(!spatial.value||(e.target as HTMLElement).closest('button'))return
  drag={id:e.pointerId,x:e.clientX,angle:yaw.value}
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}
function endSpin(){drag=undefined}
function spinMove(e:PointerEvent){
  if(!drag||drag.id!==e.pointerId)return
  yaw.value=Math.min(30,Math.max(-30,Math.round(drag.angle+(e.clientX-drag.x)*.27)))
}
const available=computed(()=>lift.value.keys.filter(k=>!tree.value.nodes.some(n=>n.v===k)))
const dish=computed<ArrayState>(()=>props.state??arrayStart(props.seed))
const pulse=computed(()=>dish.value.stream[dish.value.head])
const referenceSet=computed(()=>reference(dish.value).map(v=>v.power).join(' · '))
const tape=computed<Tape>(()=>props.state??tapeStart(props.seed))
const middle=computed(()=>Math.floor((tape.value.lo+tape.value.hi)/2))
const cursor=ref(0)
const streaming=ref(false)
const seconds=ref(6)
let clock:ReturnType<typeof setInterval>|undefined
function pauseFeed(){
  streaming.value=false
  clearInterval(clock)
}
function feed(){
  if(streaming.value){pauseFeed();return}
  streaming.value=true
  clock=setInterval(()=>{
    if(document.hidden||!pulse.value){pauseFeed();return}
    if(dish.value.sift>=0)return
    seconds.value--
    if(seconds.value===0){seconds.value=6;go('timeout',true)}
  },1000)
}
const race=computed<Race>(()=>props.state??raceStart(props.seed))
const lanes=computed(()=>raceStats(race.value))
const point=(i:number)=>({x:[50,28,72,16,40][i],y:(dish.value.heap.length<4?[22,73,73]:[16,50,50,84,84])[i]})
const parentAt=(i:number)=>point(Math.floor((i-1)/2))
const pos=(x:number,y:number)=>({left:x+'%',top:y+'%'})
const cssNum=(n:number)=>String(n).padStart(2,'0')
const ranks='甲乙丙丁戊己'
const auto=ref(false)
let timer:ReturnType<typeof setTimeout>|undefined
function halt(){auto.value=false;clearTimeout(timer)}
function crate(i:number,j:number,c:string){
  const act=!i?'in':!j&&bay.value.mode!==0?'front':'tail'
  return {label:'货箱 '+c,accepts:(to:string)=>to===String(i+1),drop:()=>go(act)}
}
function rotateCabin(key:number){
  if(available.value.length||props.paused||waitNode.value)return false
  const pair=(other:string)=>tree.value.edges.find(({a,b})=>
    (a.v===key&&b.v===Number(other))||(b.v===key&&a.v===Number(other)))
  return {label:key+' 号舱',accepts:(to:string)=>!!pair(to),drop:(to:string)=>{
    const edge=pair(to)
    if(!edge)return
    go('promote:'+edge.a.v+':'+edge.b.v)
  }}
}
function addCabin(k:number){
  return {label:k+' 号舱',accepts:(to:string)=>to==='tree'||tree.value.nodes.some(n=>n.v===Number(to)),drop:()=>go('add'+k)}
}
function signal(id:number,power:number){
  if(!pulse.value||id!==pulse.value.id||dish.value.sift>=0||streaming.value)return false
  return {label:String(power),accepts:(to:string)=>to==='0'||to==='skip',drop:(to:string)=>go(to==='0'?'keep':'skip')}
}
function sink(i:number,power:number){
  if(dish.value.sift!==i)return false
  return {label:String(power),accepts:(to:string)=>[2*i+1,2*i+2].includes(Number(to)),drop:(to:string)=>go('drop'+to)}
}
function carryFrame(i:number){
  return {label:String(tape.value.series[i]),accepts:(to:string)=>Number(to)!==i,drop:(to:string)=>{
    const payload=tapeMove({...tape.value,selected:i},'frame'+to,props.seed,props.challenge)
    cursor.value=Number(to)
    emit('step',payload)
  }}
}
function go(act:string,timed=false){
  if(!timed)halt()
  if(props.chapter===8){
    seconds.value=6
    if(!['skip','keep','timeout'].includes(act)&&!act.startsWith('drop'))pauseFeed()
  }
  const {chapter,seed,challenge}=props
  const payload=chapter===5?bayMove(bay.value,act,seed,challenge):chapter===7?liftMove(lift.value,act,seed,challenge):
    chapter===8?arrayMove(dish.value,act,seed,challenge):chapter===10?tapeMove(tape.value,act,seed,challenge):raceMove(race.value,act)
  if(chapter===8&&!payload.state.stream[payload.state.head])pauseFeed()
  if(chapter===10)cursor.value=Math.min(payload.state.series.length-1,Math.floor((payload.state.lo+payload.state.hi)/2))
  emit('step',payload)
}
function toggle(){
  if(auto.value){halt();return}
  auto.value=true
  function tick(){
    if(!auto.value||race.value.tick>=lanes.value.last){halt();return}
    go('advance',true)
    timer=setTimeout(tick,660)
  }
  tick()
}
watch(()=>props.state,(s,p)=>{if(props.chapter===11&&s?.tick!==(p?.tick??0)+1)halt()})
watch(()=>props.state,(s,p)=>{
  if(props.chapter===8&&(!s||s.head<p?.head))pauseFeed()
  if(props.chapter===10&&cursor.value>=tape.value.series.length)cursor.value=0
})
watch(()=>props.paused,p=>{if(p){halt();pauseFeed()}})
onUnmounted(()=>{halt();pauseFeed()})
const panel=ref(false)
const gates=computed(()=>[incoming.value,bay.value.queue,bay.value.out])
const waitNode=computed(()=>props.chapter===7&&props.challenge&&lift.value.path.length>0&&lift.value.path.at(-1)!==lift.value.goal)
const wording=computed(()=>{
  switch(props.chapter){
    case 5:return ['双轨救援港','栈与队列','货箱按字母顺序入港。','试着改变交付顺序。','装置与任务']
    case 7:return ['轨道电梯','平衡搜索树','将舱室调整到 '+Math.ceil(Math.log2(lift.value.keys.length+1))+' 层，','再寻找 '+lift.value.goal+' 号舱。','建树与视角']
    case 8:return ['深空监听','小顶堆','接收连续信号，','只保留最强的 '+dish.value.heap.length+' 条。','接收规则']
    case 10:return ['黑匣子','寻找第一帧','找到读数首次',(tape.value.upper?'大于':'不小于')+' '+tape.value.target+' 的位置。','调整阈值']
    default:return ['星港分拣赛','排序与稳定性','两条线收到相同货物。','甲、乙、丙表示先后。','切换货单']
  }
})
function adjust(act:string){
  go(act)
  panel.value=false
}
function openPanel(){
  halt();pauseFeed()
  panel.value=!panel.value
}
watch(()=>props.paused,p=>{if(p)panel.value=false})
</script>
<template>
<section class="w-lab" data-workbench :class="'w-lab-'+chapter" @keydown.esc="if(panel){$event.preventDefault();panel=false}">
  <header class="w-copy">
    <h2>{{wording[0]}}</h2>
    <h3>{{wording[1]}}</h3>
    <p>{{wording[2]}}<br>{{wording[3]}}</p>
    <button class="w-tab" :aria-expanded="panel" @click="openPanel">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2 6H6M10 6H22M2 12H14M18 12H22M2 18H7M11 18H22"/><circle cx="8" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="9" cy="18" r="2"/></svg>
      {{wording[4]}}
    </button>
    <div v-if="chapter===7 && stencil" class="w-record" :key="lift.turns">
      <svg viewBox="0 0 100 95" aria-hidden="true">
        <path v-for="e in stencil.edges" :key="e.b.v" :d="'M'+e.a.x+' '+e.a.y+'L'+e.b.x+' '+e.b.y" fill="none" stroke="currentColor" stroke-width="1.5"/>
        <g v-for="n in stencil.nodes" :key="n.v" :transform="'translate('+n.x+' '+n.y+')'">
          <circle r="9" fill="#fff4dc" stroke="currentColor"/><text y="3.75" fill="currentColor" font-size="10" text-anchor="middle">{{n.v}}</text>
        </g>
      </svg>
      <span>旋转前<br>{{stencil.levels}} 层 → {{tree.levels}} 层</span>
    </div>
  </header>
  <div class="w-instrument" :inert="panel">
    <svg width="0" height="0" class="w-defs" aria-hidden="true">
      <defs>
        <linearGradient id="ws-brass"><stop stop-color="#805423"/><stop offset=".08" stop-color="#e6ae5f"/><stop offset=".29" stop-color="#fff1bb"/><stop offset=".45" stop-color="#d49345"/><stop offset=".67" stop-color="#83440e"/><stop offset=".82" stop-color="#d8a351"/><stop offset=".96" stop-color="#fce69b"/><stop offset="1" stop-color="#825323"/></linearGradient>
        <linearGradient id="ws-rail" x2="0" y2="1"><stop stop-color="#fff1ce"/><stop offset=".15" stop-color="#f2ce80"/><stop offset=".32" stop-color="#d09240"/><stop offset=".56" stop-color="#784117"/><stop offset=".77" stop-color="#c69048"/><stop offset=".9" stop-color="#fbe5a5"/><stop offset="1" stop-color="#633714"/></linearGradient>
        <linearGradient id="ws-ink" x2=".34" y2="1"><stop stop-color="#486592"/><stop offset=".33" stop-color="#1a396c"/><stop offset=".74" stop-color="#0e2448"/><stop offset="1" stop-color="#273e66"/></linearGradient>
        <linearGradient id="ws-ivory" x2="0" y2="1"><stop stop-color="#fff8ea"/><stop offset="1" stop-color="#d3b481"/></linearGradient>
        <pattern id="ws-frame" patternUnits="userSpaceOnUse" width="32" height="30"><path d="M0 0L16 30L32 0" stroke="#9a672d" stroke-width="6"/><path d="M0 -2L16 27L32 -2" stroke="#ffe4a2" stroke-width="4" fill="none"/></pattern>
        <g id="ws-wheel">
          <circle r="24" stroke="#8f602f" fill="url(#ws-rail)"/>
          <circle r="19" stroke="#f4d792" fill="url(#ws-ink)"/>
          <path d="M0 17L3 3L17 0L3 -3L0 -17L-3 -3L-17 0L-3 3Z" fill="#ffde96"/>
          <circle r="6" fill="url(#ws-brass)"/>
        </g>
      </defs>
    </svg>
    <template v-if="chapter===5">
      <div class="w-bay">
        <svg viewBox="0 0 800 410" preserveAspectRatio="none" aria-hidden="true">
          <g v-for="x in [40,760]" :key="x" :transform="'translate('+x+' 0)'">
            <path d="M-12 62H12L21 313H-21Z" stroke="#704021" fill="url(#ws-brass)"/>
            <path d="M-8 67H8L15 310H-15Z" fill="url(#ws-ink)" stroke="#fee1ac" stroke-width="2"/>
            <path v-for="i in 7" :key="i" :d="'M-10 '+(i*30+35)+'l20 29m-20 0l20 -29'" stroke="#e9be7a" stroke-width="2.8"/>
            <path d="M-28 315V279H-20V259H20V279H28V315Z" fill="url(#ws-brass)" stroke="#965f20"/>
            <path d="M-23 276H23M-26 288H26" stroke="#162f52" stroke-width="6"/>
            <path d="M-16 44Q-16 28 0 24Q16 28 16 44Z" fill="url(#ws-ink)" stroke="#f3cd8a" stroke-width="2"/>
            <circle cy="22" r="6" fill="url(#ws-brass)"/>
          </g>
          <path d="M27 70L145 156L204 84M773 70L655 156L596 84" fill="none" stroke="#72401a" stroke-width="11"/>
          <path d="M27 67L145 153L204 81M773 67L655 153L596 81" fill="none" stroke="#ffe6a9" stroke-width="8"/>
          <rect x="14" y="40" width="772" height="48" rx="6" fill="url(#ws-rail)" stroke="#735133"/>
          <rect x="22" y="48" width="756" height="30" fill="url(#ws-ink)"/>
          <rect x="22" y="48" width="756" height="30" fill="url(#ws-frame)"/>
          <path d="M11 87H789M25 40H775" stroke="#fceac6" stroke-width="3"/>
          <use v-for="x in [40,760]" :key="x" href="#ws-wheel" :x="x" y="63"/>
          <path d="M3 335L52 304H748L797 335V364H3Z" fill="url(#ws-ink)" stroke="#9d6330" stroke-width="3"/>
          <path d="M4 335L52 304H748L796 335Z" fill="url(#ws-ivory)" stroke="#f8d592" stroke-width="3"/>
          <path d="M4 357H796" stroke="#f3c77e" stroke-width="4"/>
          <g class="w-hook" :style="{transform:'translateX('+(bay.out.includes(bay.last)&&bay.last?250:bay.queue.length?0:-250)+'px)'}">
            <path d="M379 74V119M421 74V119" stroke="#102952" stroke-width="8"/>
            <path d="M379 74V119M421 74V119" stroke="#e8bc70" stroke-width="4"/>
            <path d="M352 175V135L379 110H421L448 135V175L431 181V141L417 130H383L369 141V181Z" fill="url(#ws-brass)" stroke="#6e3b19" stroke-width="2"/>
            <rect x="353" y="30" width="94" height="66" rx="10" fill="url(#ws-brass)" stroke="#8e5316" stroke-width="2"/>
            <rect x="359" y="36" width="82" height="54" rx="5" fill="url(#ws-ink)" stroke="#fff2c2"/>
            <use href="#ws-wheel" x="400" y="63"/>
            <path d="M383 134H417L462 305H338Z" fill="#ffe39c" opacity=".24"/>
          </g>
        </svg>
        <div class="w-dock" :data-berth="i" v-for="(lane,i) in gates" :key="i">
          <div class="w-bin" :class="{stack:i===1&&bay.mode===0}">
            <button v-for="(c,j) in lane" :key="c" class="w-crate" v-carry="i!==2&&crate(i,j,c)" :class="{gold:c===bay.last}" :disabled="bay.proven||i===2||(!i&&!!j)||(i===1&&!((j===0&&bay.mode!==0)||(j===lane.length-1&&bay.mode!==1)))"
              :aria-label="'货箱 '+c" @click="go(!i?'in':!j&&bay.mode!==0?'front':'tail')">{{c}}</button>
          </div>
          <span class="w-placard">{{ ['进港带',bayModes[bay.mode],'接收站'][i] }} · {{lane.length}}</span>
        </div>
      </div>
    </template>
    <template v-else-if="chapter===7||chapter===8">
      <div v-if="chapter===8" class="w-spectrum" aria-label="来波序列">
        <div v-for="(v,i) in dish.stream" :key="v.id" v-carry="signal(v.id,v.power)" :class="{now:i===dish.head,done:i<dish.head}">
          <i v-for="j in 9" :key="j" :style="{height:Math.min(96,(j===5?5:2)*(1+v.power*Math.abs(Math.cos((j-5)*.6))))+'%'}"></i>
          <em>{{ v.power }}</em>
        </div>
      </div>
      <div v-else-if="spatial" class="w-turntable">
        <label>视角<input type="range" min="-30" max="30" v-model.number="yaw" aria-label="轨道观察视角"></label>
        <button data-voyage-act="orbit" aria-pressed="true" @click="spatial=false">返回正视</button>
      </div>
      <svg class="w-dial" viewBox="-360 -175 720 350" preserveAspectRatio="none" aria-hidden="true">
        <g transform="scale(1 .49)">
          <circle r="335" fill="#ecd09a" stroke="#94613c" stroke-width="3"/>
          <circle r="326" fill="url(#ws-ivory)" stroke="#976a34" stroke-width="3"/>
          <circle r="299" fill="none" stroke="#1e416e" stroke-width="13" stroke-dasharray="1.7 6.128"/>
          <circle r="266" fill="none" stroke="#76532d" stroke-width="2"/>
          <circle r="254" fill="none" stroke="#d6a451" stroke-width="5"/>
          <circle r="199" fill="none" stroke="#2b507c" stroke-width="1.3"/>
          <g v-for="i in 16" :key="i" :transform="'rotate('+i*22.5+')'">
            <path :d="'M0 '+(i%2?-137:-246)+'L-22 -63H0Z'" fill="#946134"/>
            <path :d="'M0 '+(i%2?-137:-246)+'L22 -63H0Z'" fill="#f1b968"/>
            <circle cy="-316" r="4" fill="#234174"/>
          </g>
          <circle r="76" fill="url(#ws-rail)"/><circle r="57" fill="url(#ws-ink)"/>
          <g v-if="chapter===7" :key="lift.turns" class="w-gear" :class="{clockwise}">
            <circle r="78" pathLength="22" stroke-dasharray=".57 .43" fill="none" stroke="#925813" stroke-width="18"/>
            <circle r="77" pathLength="22" stroke-dasharray=".5 .5" fill="none" stroke="#f8cc7a" stroke-width="14"/>
            <circle r="72" fill="none" stroke="url(#ws-brass)" stroke-width="10"/>
            <circle v-for="i in 12" :key="i" cy="-63" r="4" fill="#694223" :transform="'rotate('+i*30+')'"/>
          </g>
          <path d="M0 -53L11 -12L48 0L11 12L0 53L-11 12L-48 0L-11 -12Z" fill="url(#ws-brass)"/>
        </g>
      </svg>
      <div class="w-tree" data-berth="tree" :class="{'w-orbit':spatial,'w-receiver':chapter===8}" @pointerdown="spinStart" @pointermove="spinMove" @lostpointercapture="endSpin">
        <template v-if="chapter===7">
          <svg v-if="stencil" :key="'traces-'+lift.turns" width="100%" height="100%" aria-hidden="true" class="w-imprint">
            <line v-for="e in stencil.edges" :key="'track'+e.b.v" :x1="e.a.x+'%'" :y1="e.a.y+'%'" :x2="e.b.x+'%'" :y2="e.b.y+'%'"/>
            <circle v-for="n in stencil.nodes" :key="'node'+n.v" :cx="n.x+'%'" :cy="n.y+'%'" r="6%"/>
          </svg>
          <svg v-if="stencil" :key="'swing-'+lift.turns" class="w-swing" :class="{clockwise}" viewBox="0 0 800 400" preserveAspectRatio="none" fill="none" aria-hidden="true">
            <path d="M693 205C657 359 124 372 105 205C89 62 492 22 670 139" pathLength="1" stroke="#c57720" stroke-width="7"/>
            <path d="M693 205C657 359 124 372 105 205C89 62 492 22 670 139" pathLength="1" stroke="#fff5ae" stroke-width="3"/>
            <path d="M665 118L687 151L644 150L663 137Z" fill="#ffec9d" stroke="#b37b23" stroke-width="2"/>
          </svg>
          <svg width="100%" height="100%" aria-hidden="true">
            <g v-for="edge in tree.edges" :key="edge.b.v" :class="{glide:lift.path.includes(edge.b.v)}">
              <line v-for="i in 3" :key="i" :x1="edge.a.x+'%'" :y1="edge.a.y+'%'" :x2="edge.b.x+'%'" :y2="edge.b.y+'%'"/>
            </g>
          </svg>
          <span class="w-branch" v-for="edge in tree.edges" :key="'edge'+edge.b.v"
            :style="pos((edge.a.x+edge.b.x)/2,(edge.a.y+edge.b.y)/2)">{{edge.b.v<edge.a.v?'左':'右'}}</span>
          <button v-for="(n,i) in tree.nodes" :key="n.v" :style="{...pos(n.x,n.y),transform:'translate(-50%,-50%) scale('+n.scale+')',zIndex:Math.round(n.depth+85),'--clock':(220+i*72)+'ms'}" class="w-cabin" v-carry="rotateCabin(n.v)" :data-berth="n.v" :class="{focus:lift.pivot===n.v,lit:lift.path.includes(n.v),target:n.v===lift.goal}" :data-voyage-act="'node'+n.v" @click="go('node'+n.v)">
            <span>{{n.v}}</span><small v-if="lift.goal===n.v">目标</small>
          </button>
        </template>
        <template v-else>
          <svg width="100%" height="100%" aria-hidden="true">
            <g v-for="i in dish.heap.length-1" :key="i">
              <line v-for="j in 3" :key="j" :x1="parentAt(i).x+'%'" :y1="parentAt(i).y+'%'" :x2="point(i).x+'%'" :y2="point(i).y+'%'"/>
            </g>
          </svg>
          <button v-for="(v,i) in dish.heap" :key="v.id" :style="pos(point(i).x,point(i).y)" class="w-cabin" v-carry="sink(i,v.power)" :data-berth="i"
            :disabled="dish.sift<0" :class="{focus:i===dish.sift,lit:!i&&dish.sift<0}" :data-voyage-act="'drop'+i" @click="go('drop'+i)"><span>{{v.power}}</span><small>#{{v.id+1}}</small></button>
        </template>
      </div>
      <div v-if="chapter===7" class="w-inorder w-placard">{{ available.length?'接入舱室':'中序刻度' }}
        <button v-for="k in available" :key="k" v-carry="addCabin(k)" :data-voyage-act="'add'+k" @click="go('add'+k)">{{k}}</button>
        <span v-for="n in tree.nodes" :key="n.v" :class="{lit:lift.path.includes(n.v)}">{{n.v}}</span>
      </div>
      <div v-else class="w-inorder w-placard">堆数组
        <button v-for="(v,i) in dish.heap" :key="i" :class="{lit:dish.sift===i}" :disabled="dish.sift<0" @click="go('drop'+i)"><small>{{i}}</small>{{v.power}}</button>
      </div>
    </template>
    <template v-else-if="chapter===10">
      <div class="w-tape">
        <div class="w-limit" :style="{bottom:(15+tape.target*5)+'%'}"><span>{{tape.target}}</span></div>
        <button v-for="(v,i) in tape.series" :key="i" :class="{now:middle===i&&tape.hi>tape.lo,dim:i<tape.lo||i>=tape.hi,marked:tape.selected===i,seek:i===cursor}"
          :data-berth="i" v-carry="carryFrame(i)" :data-voyage-act="'frame'+i" :aria-label="'第 '+i+' 帧，值 '+v" @click="go('frame'+i)">
          <i :style="{height:5*v+'%'}"><b>{{v}}</b></i>
          <small>{{cssNum(i)}}</small>
        </button>
      </div>
      <label class="w-slider w-placard">逐帧查看<input v-model.number="cursor" type="range" min="0" :max="tape.series.length-1" aria-label="逐帧查看">下标 {{cursor}}　值 {{tape.series[cursor]}}</label>
    </template>
    <template v-else-if="chapter===11">
      <div class="w-line" v-for="(f,i) in lanes.current" :key="i">
        <div class="w-lanehead">
          <label>{{i?'乙':'甲'}}线
            <select :value="race.algo[i]" :data-voyage-act="'line'+i" @change="go('plan'+i+'-'+($event.target as HTMLSelectElement).value)">
              <option v-for="(algo,j) in sorts" :key="algo" :value="j">{{algo}}排序</option>
            </select>
          </label>
          <span>{{f.note}}</span>
          <b :class="{'w-warn':lanes.first[i]>0&&race.tick>=lanes.first[i]}">{{lanes.first[i]>0&&race.tick>=lanes.first[i]?'第 '+lanes.first[i]+' 帧逆序':'等值未逆序'}}</b>
        </div>
        <div class="w-conveyor">
          <button v-for="(v,j) in f.a" :key="v.id" class="w-crate" :style="{left:(j+.5)*100/f.a.length+'%'}"
           :class="{gold:f.pair.includes(j),active:race.selected===v.id,pickable:race.pick>=0&&lanes.paths[i][race.tick+1]?.pair.includes(j)}" :disabled="race.pick>=0&&!lanes.paths[i][race.tick+1]" :data-voyage-act="'box'+v.id+'-'+i" @click="go(race.pick<0?'box'+v.id:'operate'+i+'-'+j)">
            {{v.v}}<small>{{ranks[v.id]}}</small>
          </button>
        </div>
        <div class="w-measures"><span>比较 {{f.turns}}</span><span>主带写 {{f.writes}}</span><span>缓冲写 {{f.temp}}</span><span>暂存峰值 {{f.extra}} 箱</span></div>
      </div>
    </template>
  </div>
  <footer class="w-strip" :inert="panel">
    <template v-if="chapter===5">
      <div><strong>按 {{bay.order.split('').join(' → ')}} 出港</strong>
        <p>{{bay.proven?'已经证明当前任务无解。':bay.out===bay.order?'所有货箱已依次出港。':'下一件交付 '+bay.order[bay.out.length]+'。'+['只能从栈顶取出。','只能从队首取出。','可从两端取出。'][bay.mode]}}</p>
      </div>
      <div class="w-actions">
        <button data-voyage-act="in" :disabled="!incoming||bay.proven" class="prime" @click="go('in')">装入 {{incoming[0]}}</button>
        <button v-if="bay.mode!==0" data-voyage-act="front" :disabled="!bay.queue||bay.proven" @click="go('front')">队首出港</button>
        <button v-if="bay.mode!==1" data-voyage-act="tail" :disabled="!bay.queue||bay.proven" @click="go('tail')">{{bay.mode?'队尾出港':'栈顶出港'}}</button>
        <button class="w-reset" data-voyage-act="retry" aria-label="复位" title="复位" @click="go('retry')">↺</button>
      </div>
    </template>
    <template v-else-if="chapter===7">
      <div><strong>{{available.length?'先接入剩余舱室':waitNode?'接下来搜哪座舱？':'以 '+lift.pivot+' 号为支点'}}</strong>
        <p>共 {{tree.nodes.length?tree.levels:0}} 层　{{lift.path.length?'路径 '+lift.path.join(' → ') :available.length?'拖入舱室建树。':'将子舱拖向父舱旋转。'}}</p>
      </div>
      <div class="w-actions">
        <button data-voyage-act="left" :disabled="!!available.length" @click="go('left')">左旋</button>
        <button data-voyage-act="right" :disabled="!!available.length" @click="go('right')">右旋</button>
        <button class="prime" data-voyage-act="search" :disabled="!!available.length" @click="go('search')">搜索 {{lift.goal}}</button>
        <button data-voyage-act="reset" class="w-reset" aria-label="复位" title="复位" @click="go('reset')">↺</button>
      </div>
    </template>
    <template v-else-if="chapter===8">
      <div><strong>{{dish.sift>=0?'该往哪一侧下沉？':pulse?'收到强度 '+pulse.power+' 的信号':'信号接收完毕'}}</strong>
        <p>{{dish.sift>=0?'点选较弱的孩子，恢复小顶堆。':pulse?'已接收 '+dish.head+' / '+dish.stream.length+'　同强度留'+(dish.latest?'较晚':'较早')+'者。':dish.mistakes?'有 '+dish.mistakes+' 次判断偏差。':'全程与基准一致。'}}</p>
      </div>
      <div class="w-actions">
        <template v-if="dish.sift<0&&pulse">
          <button data-voyage-act="keep" class="prime" @click="go('keep')">替换堆顶</button>
          <button data-voyage-act="skip" data-berth="skip" @click="go('skip')">跳过</button>
        </template>
        <strong v-else-if="dish.sift>=0">堆顶 {{dish.heap[0].power}}　↓</strong>
        <strong v-else>{{referenceSet}}</strong>
        <button v-if="challenge" :disabled="!pulse" data-voyage-act="timed" @click="feed">{{streaming?(dish.sift>=0?'暂停来波':seconds+' 秒 · 暂停'):'限时接收'}}</button>
        <button data-voyage-act="reset" class="w-reset" aria-label="复位" title="复位" @click="go('reset')">↺</button>
      </div>
    </template>
    <template v-else-if="chapter===10">
      <div><strong>{{tape.lo===tape.hi?'边界在 '+tape.lo+' 吗？':'中点 '+middle+'，读数 '+tape.series[middle]}}</strong>
        <p>区间 [{{tape.lo}}, {{tape.hi}})　{{tape.trail.length?'中点 '+tape.trail.join(' → '):'拖动两帧，交换位置。'}}</p>
      </div>
      <div v-if="tape.lo<tape.hi" class="w-actions">
        <button data-voyage-act="left" title="hi = m" @click="go('left')">保留中点</button>
        <button data-voyage-act="right" title="lo = m + 1" @click="go('right')">排除中点</button>
        <button v-if="!challenge" data-voyage-act="auto" class="prime" @click="go('auto')">单步</button>
      </div>
      <div v-else class="w-actions">
        <button data-voyage-act="check" class="prime" @click="go('check')">逐帧核查</button>
        <template v-if="tape.first>0">首次误排
          <button v-for="(m,i) in tape.trail" :key="i" :data-voyage-act="'proof'+(i+1)" @click="go('proof'+(i+1))">{{i+1}}</button>
        </template>
      </div>
    </template>
    <template v-else>
      <div><strong>{{race.result?'比较次数 '+lanes.current[0].turns+' 对 '+lanes.current[1].turns:race.pick<0?'哪条线比较更少？':'第 '+race.tick+' 帧 · '+['预测甲线','预测乙线','预测相同'][race.pick]}}</strong>
        <p>{{race.result?'换一批货，结论还成立吗？':race.pick<0?'预测前，点击两个箱子交换位置。':race.tick>=lanes.last?'观察等值货箱，再核对预测。':'点击虚线框内的货箱执行下一步。'}}</p>
      </div>
      <div class="w-actions" v-if="race.pick<0">
        <button v-for="(v,n) in ['甲线','乙线','相同']" :key="v" :data-voyage-act="'pick'+n" @click="go('pick'+n)">{{v}}</button>
      </div>
      <div class="w-actions" v-else>
        <button data-voyage-act="advance" :disabled="race.tick>=lanes.last" @click="go('advance')">单步</button>
        <button data-voyage-act="play" :disabled="race.tick>=lanes.last" @click="toggle">{{auto?'暂停':'播放'}}</button>
        <button data-voyage-act="flip" :disabled="!lanes.first.some(n=>n>0)" @click="go('flip')">首次逆序</button>
        <button v-if="race.tick<lanes.last" class="prime" data-voyage-act="finish" @click="go('finish')">到终点</button>
        <button v-else data-voyage-act="score" class="prime" @click="go('score')">核对预测</button>
      </div>
    </template>
  </footer>
  <div v-if="panel" class="w-leaf" @click.self="panel=false">
    <aside>
      <header><h3>{{wording[4]}}</h3><button aria-label="收起设置" @click="panel=false">×</button></header>
      <template v-if="chapter===5">
        <p>货箱按 {{bay.source.split('').join(' → ')}} 入港，中途不能绕过装置。切换装置将重新开始。</p>
        <div class="w-actions">
          <button v-for="(v,i) in bayModes" :key="v" :aria-pressed="bay.mode===i" :data-voyage-act="'mode'+i" @click="adjust('mode'+i)">{{v}}</button>
        </div>
        <p>最后入栈的货箱先出。队列从队尾装入，队首取出。双向队列可从两端取货。</p>
        <div class="w-actions">
          <button data-voyage-act="order" @click="adjust('order')">切换任务单</button>
          <button data-voyage-act="verify" :disabled="bay.proven||bay.out===bay.order" @click="adjust('verify')">提交无解证据</button>
        </div>
      </template>
      <template v-else-if="chapter===7">
        <p>左旋升起右孩子，右旋升起左孩子。中序刻度会改变吗？</p>
        <form v-if="!challenge&&!available.length" class="w-actions w-key-editor" @submit.prevent="validKey&&lift.keys.length<6&&adjust('insert:'+newKey)">
          <label>舱号 <input v-model.number="newKey" type="number" min="1" max="99" required aria-label="新舱号"></label>
          <button type="submit" data-voyage-act="insert" :disabled="!validKey||lift.keys.length>=6">插入</button>
          <button type="button" data-voyage-act="remove" :disabled="lift.keys.length<=2||lift.pivot===lift.goal" @click="adjust('remove')">移除 {{lift.pivot}} 号</button>
        </form>
        <p>初始路径　{{lift.original.join(' → ')||'—'}}<br>搜索路径　{{lift.path.join(' → ')||'待搜索'}}<br>旋转次数　{{lift.turns}}</p>
        <div class="w-actions">
          <button data-voyage-act="manual" @click="adjust('manual')">自己建树</button>
          <button v-if="!spatial" data-voyage-act="orbit" @click="spatial=true;panel=false">立体观察</button>
          <button v-else @click="spatial=false;panel=false">返回正视</button>
        </div>
      </template>
      <template v-else-if="chapter===8">
        <p>最弱的入选信号在堆顶，# 表示抵达顺序。更换规则将从头接收。挑战模式可限时接收，每条信号有 6 秒。</p>
        <div class="w-actions">槽位
          <button v-for="k in [2,3,4,5]" :key="k" :data-voyage-act="'slots'+k" :aria-pressed="dish.heap.length===k" @click="adjust('slots'+k)">{{k}}</button>
        </div>
        <button data-voyage-act="tie" @click="adjust('tie')">同强度留{{dish.latest?'较晚':'较早'}}者 ⇄</button>
        <p>当前基准　{{referenceSet}}</p>
        <p v-if="dish.first" class="w-warn">{{dish.first}}</p>
      </template>
      <template v-else-if="chapter===10">
        <p>若没有符合条件的帧，则边界是整个序列的长度。暗色帧已排除。连点任意两帧可以调换顺序。</p>
        <div class="w-actions">
          <button data-voyage-act="bound" @click="adjust('bound')">{{tape.upper?'上界 ＞':'下界 ≥'}}　⇄</button>
          <label>阈值 <select :value="tape.target" @change="adjust('target'+($event.target as HTMLSelectElement).value)"><option v-for="n in 14" :key="n" :value="n">{{n}}</option></select></label>
        </div>
        <div class="w-actions">
          <button data-voyage-act="glitch" @click="adjust('glitch')">注入乱序</button>
          <button data-voyage-act="reset" @click="adjust('reset')">重置</button>
        </div>
      </template>
      <template v-else>
        <p>每次比较或搬运占一帧，交换会写两格。暂存按货箱数计，不含递归栈。一次没有出现逆序，能证明算法稳定吗？</p>
        <div class="w-actions">
          <label>货单 <select :value="race.kind" data-voyage-act="sample" @change="adjust('sample'+($event.target as HTMLSelectElement).value)">
            <option v-if="race.kind===-1" value="-1">自定义</option>
            <option v-for="(kind,n) in ['同号货物','近乎有序','完全逆序','重复密集','交错排列']" :key="n" :value="n">{{kind}}</option>
          </select></label>
          <button data-voyage-act="reset" @click="adjust('reset')">复位</button>
        </div>
        <div class="w-actions" v-if="race.pick>=0&&!race.tick">修改预测
          <button v-for="(v,n) in ['甲线','乙线','相同']" :key="v" :data-voyage-act="'pick'+n" :aria-pressed="race.pick===n" @click="adjust('pick'+n)">{{v}}</button>
        </div>
      </template>
    </aside>
  </div>
</section>
</template>
<style scoped src="./workshop.css"></style>
