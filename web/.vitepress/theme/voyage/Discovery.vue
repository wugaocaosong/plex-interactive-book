<script setup lang="ts">
import CargoQueen from './CargoQueen.vue'
import { computed, ref } from 'vue'
import { vCarry } from './carry'
import type { StageProps, StageStep } from './contract'
import {
  initial, hashLayout, hashAction, type Discovery,
} from './discovery'

const props = defineProps<StageProps>()
const emit = defineEmits<{ step:[step:StageStep] }>()
const lab = computed<Discovery>(()=>props.state ?? initial(props.chapter,props.seed,props.challenge))
const h = computed(()=>{
  const s=lab.value
  if(s.kind!=='hash') return
  const v=hashLayout(s)
  const angle = (i:number)=>Math.PI*2*(i-2)/v.capacity - Math.PI/2
  const xy = (i:number)=>({x:300+211*Math.cos(angle(i)),y:176+119*Math.sin(angle(i))})
  const docks=v.slots.map((value,i)=>({...xy(i),i,value}))
  // Use inner lanes so the flight logs stay legible beneath the parked ships.
  const tracks = (['clear','mark'] as const).map(mode=>{
    const current = s.deletion===mode
    const path = s.extra==='none' ? (current&&s.path.length ? s.path : s[mode]) : current ? s.path : []
    const a=mode==='mark'?128:94,b=a*.47
    const dots=path.map(i=>({i,x:300+a*Math.cos(angle(i)),y:176+b*Math.sin(angle(i))}))
    const arcs=dots.slice(1).map((p,i)=>`M${dots[i].x} ${dots[i].y} A${a} ${b} 0 0 1 ${p.x} ${p.y}`)
    return {mode,current,dots,arcs,stopped:mode==='clear' && dots.length>1}
  })
  const need = s.filled<3,ready=s.deletion!=='none',done=v.hit||v.miss
  const msg=need?`第 ${s.filled+1} 艘 · ${v.keys[s.filled]} 号`
    :!ready?`移走 ${v.keys[1]} 号船`
    :v.miss?'目标失联':v.hit?'找到目标':`寻找 ${v.target} 号船`
  const sub=need?'拖动飞船入港':!ready?'比较两种删除方式':v.miss?'空位导致提前返航':v.hit?`已探测 ${s.path.length} 格`:v.last==null?'点击第一个探测位置':v.slots[v.last]==='×'?'删除标记允许继续':'未命中，继续前进'
  return {...v,s,docks,tracks,need,ready,done,msg,sub}
})
const details=ref(false)
// A cross-brace joins each pair of adjacent points on the two rims.
const rim=(i:number,y:number)=>[300-284*Math.cos(i*Math.PI/26),y+144*Math.sin(i*Math.PI/26)].join(' ')
const truss=Array.from({length:26},(_,i)=>'M'+rim(i,176)+' L'+rim(i,201)+' L'+rim(i+1,176))
function inputValue(event:Event){return Number((event.target as HTMLInputElement).value)}
function pathText(path:number[]){return path.join(' → ')||'未探测'}
function ship(){
  const view=h.value
  if(!view||props.paused||!view.need||details.value)return false
  return {label:view.keys[view.s.filled]+' 号船',drop:(to:string)=>action('slot',Number(to))}
}
function action(key:string,index=-1){
  if(h.value)emit('step',hashAction(h.value.s,key,index))
  if(['dock','expand','reuse'].includes(key))details.value=false
}
</script>

<template>
  <CargoQueen v-if="chapter!==6" v-bind="props" @step="emit('step',$event)"/>
  <div v-else-if="h" class="dc-paper" data-workbench @keydown.esc.stop="details=false">
    <aside class="dc-label">
      <h2>消失的<br>{{ h.target===11?'十一':h.target }}号</h2>
      <h3>线性探测</h3>
      <p>移走 {{h.keys[1]}} 号，还能<br>找到 {{ h.target }} 号吗？</p>
      <button @click="details=true" :aria-expanded="details">探测日志与参数 ↗</button>
      <div v-if="h.s.extra==='none' && h.s.clear.length && h.s.mark.length" class="dc-legend">
        <span>清空　{{ h.s.clear.length }} 格 · 停止</span>
        <span>标记　{{ h.s.mark.length }} 格 · 命中</span>
      </div>
    </aside>
    <section class="dc-orbit" :style="{'--berth': h.capacity<=6?'23%':h.capacity<=8?'18.4%':'14%'}" :inert="details">
      <svg class="dc-ring" viewBox="0 0 600 356" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="dv-brass"><stop stop-color="#82491e"/><stop offset=".12" stop-color="#ffda8b"/><stop offset=".32" stop-color="#ad6b2e"/><stop offset=".48" stop-color="#f5c87e"/><stop offset=".58" stop-color="#fde7a7"/><stop offset=".71" stop-color="#a56124"/><stop offset=".91" stop-color="#efbe73"/><stop offset="1" stop-color="#71350d"/></linearGradient>
          <radialGradient id="dv-globe"><stop stop-color="#274886"/><stop offset=".91" stop-color="#102f5d"/><stop offset="1" stop-color="#041633"/></radialGradient>
          <linearGradient id="dv-vellum" x2=".45" y2="1"><stop stop-color="#dcaf6f"/><stop offset=".3" stop-color="#fff3d6"/><stop offset=".85" stop-color="#f4d8a4"/><stop offset="1" stop-color="#fff3d6"/></linearGradient>
        </defs>
        <ellipse cx="300" cy="204" rx="284" ry="144" fill="#182845" stroke="url(#dv-brass)" stroke-width="6"/>
        <g fill="none" stroke-linejoin="round">
          <path v-for="(d,i) in truss" :key="i" :d="d" stroke="#e6b668" stroke-width="5"/>
          <path v-for="d in truss" :key="'s'+d" :d="d" stroke="#ffe6ac" stroke-width="1.6" transform="translate(0 -2)"/>
          <path d="M16 200A284 144 0 0 0 584 200" stroke="url(#dv-brass)" stroke-width="7"/>
          <path d="M16 198A284 144 0 0 0 584 198" stroke="#ffedb2" stroke-width="1.8"/>
        </g>
        <ellipse cx="300" cy="180" rx="284" ry="144" fill="#c28b49" stroke="url(#dv-brass)" stroke-width="8"/>
        <ellipse cx="300" cy="176" rx="284" ry="144" fill="url(#dv-vellum)" stroke="#fff1c5" stroke-width="2.3"/>
        <g transform="translate(300 176) scale(1 .507)" fill="none">
          <circle r="279" stroke="#c3914d" stroke-width="2"/>
          <circle r="261" stroke="#9a7954" stroke-width="12" pathLength="120" stroke-dasharray=".07 .93"/>
          <circle r="236" stroke="#56462e" stroke-width="3" stroke-dasharray="1.8 8"/>
          <circle r="215" stroke="url(#dv-brass)" stroke-width="10" fill="url(#dv-globe)"/>
          <circle v-for="r in [50,95,144,185,209]" :key="r" :r="r" stroke="#d5b47f" stroke-width=".9" opacity=".86"/>
          <path v-for="i in 24" :key="i" d="M0 0 V-211" stroke="#dbc399" opacity=".7" :transform="'rotate('+i*15+')'"/>
          <g v-for="i in 16" :key="'p'+i" :transform="'rotate('+i*22.5+') scale('+(i%4===0?1:i%2===0?.83:.58)+')'">
            <path d="M0 -110L-14 -13L0 0Z" fill="#fff0bf"/><path d="M0 -110L14 -13L0 0Z" fill="#b17638"/>
          </g>
        </g>
        <ellipse cx="300" cy="176" rx="22" ry="13" fill="url(#dv-brass)"/>
        <ellipse cx="300" cy="171" rx="21" ry="11" fill="#a56728" stroke="#ffe1a3" stroke-width="4"/>
        <g v-for="lane in h.tracks" :key="lane.mode" class="dc-flight" :class="[lane.mode,{live:lane.current}]">
          <g v-for="d in lane.arcs" :key="d" class="dc-trail">
            <path :d="d" pathLength="1" stroke-width="9" stroke="#082044" fill="none"/>
            <path :d="d" pathLength="1" stroke-width="4" fill="none" class="dc-gilt"/>
          </g>
          <g v-for="(dot,i) in lane.dots" :key="dot.i" :transform="'translate('+dot.x+' '+dot.y+')'">
            <circle v-if="lane.current && i===lane.dots.length-1" r="8" fill="none" stroke="#fff0a8" stroke-width="2" class="dc-ping"/>
            <circle r="7" stroke="#ffdd83" fill="#10264c" stroke-width="2"/>
            <path v-if="lane.stopped && i===lane.dots.length-1" d="M-3 -3L3 3 M-3 3L3 -3" stroke="#ffe3ad" stroke-width="2"/>
            <circle v-else r="3.2" fill="#fff7d1"/>
          </g>
        </g>
      </svg>
      <div v-if="h.need" v-carry="ship()" class="dc-incoming">
        <img src="./shuttle.png" alt="" draggable="false"/>
        <b>{{h.keys[h.s.filled]}}</b>
      </div>
      <button :data-berth="p.i" v-for="p in h.docks" :key="p.i" class="dc-berth" :style="{left:p.x/6+'%',top:p.y/3.56+'%',zIndex:Math.round(p.y),'--arrival':(240+p.i*52)+'ms'}"
        :class="{active:h.last===p.i,visited:h.s.path.includes(p.i),deleted:p.value==='×'}" :data-voyage-act="'slot-'+p.i"
        :aria-label="p.i+' 号泊位，'+(p.value==='×'?'删除标记':p.value===null?'空':p.value+' 号飞船')" @click="action('slot',p.i)">
        <img v-if="typeof p.value==='number'" src="./shuttle.png" alt="" draggable="false"/>
        <b v-if="p.value!==null">{{p.value}}</b><small>泊位 {{p.i}}</small>
      </button>
    </section>
    <div class="dc-actions" :inert="details">
      <div aria-live="polite"><strong>{{h.ready||h.need?h.msg:'怎样移走 '+h.keys[1]+' 号？'}}</strong>
      <span>{{h.ready||h.need?h.sub+'　·　'+(h.need?h.keys[h.s.filled]:h.target)+' % '+h.capacity+' = '+((h.need?h.keys[h.s.filled]:h.target)%h.capacity):'比较清空泊位和留下标记两种做法'}}</span></div>
      <button data-voyage-act="clear" :disabled="h.need" :class="{chosen:h.s.deletion!=='mark'}" @click="action('clear')">清空 {{h.keys[1]}} 号</button>
      <button data-voyage-act="mark" :disabled="h.need" :class="{chosen:h.s.deletion==='mark' && h.s.extra==='none'}" @click="action('mark')">留下标记</button>
      <button v-if="!challenge&&h.ready" data-voyage-act="next" @click="action('next')">{{h.done?'重新探测':h.s.path.length?'前进一格 →':'发出探测器 →'}}</button>
    </div>
    <section class="dc-log" v-if="details">
      <button class="dc-close" @click="details=false">返回星盘</button>
        <div class="dc-byline"><span>探测日志</span><span>{{h.s.path.length}} 次 / {{h.capacity}} 个泊位</span></div>
        <h3>{{h.s.clear.length&&h.s.mark.length?'停下，还是继续？':h.miss?'明明在，为什么找不到？':'哪一格决定搜索的终点？'}}</h3>
        <p>编号按顺序停入，起点被占用就走到下一格，越过末尾回到 0。移走中间一艘后，{{challenge?'依次点击要检查的泊位':'点击泊位或单步探测'}}，比较两种删除方式。</p>
        <div class="dc-stat"><span>当前轨迹</span><b>{{pathText(h.s.path)}}</b></div>
        <div class="dc-stat"><span>直接清空</span><b>{{pathText(h.s.clear)}}{{h.s.clear.length?'　停止':''}}</b></div>
        <div class="dc-stat"><span>保留标记</span><b>{{pathText(h.s.mark)}}{{h.s.mark.length?'　命中':''}}</b></div>
        <p v-if="h.s.mark.length && h.s.clear.length" class="dc-remark">分歧发生在 {{(h.s.base+1)%h.s.size}} 号位。标记表示这里曾被占用，后面仍可能有目标。</p>
        <div class="dc-options">
          <label>泊位数 <select aria-label="泊位数" :value="h.s.size" @change="action('size',inputValue($event))"><option v-for="m in [5,6,7,8,9]" :key="m">{{m}}</option></select></label>
          <label>起点 <select aria-label="起点" :value="h.s.base" @change="action('base',inputValue($event))"><option v-for="n in h.s.size" :key="n">{{n-1}}</option></select></label>
          <button data-voyage-act="dock" @click="action('dock')">手动停靠</button>
        </div>
        <div v-if="h.s.mark.length" class="dc-options">
          <button :class="{chosen:h.s.extra==='reuse'}" data-voyage-act="reuse" @click="action('reuse')">复用标记位</button>
          <button :class="{chosen:h.s.extra==='expand'}" data-voyage-act="expand" @click="action('expand')">原船队扩容至 {{h.s.size+2}}</button>
        </div>
      </section>
  </div>
</template>
<style src="./discovery.css"></style>
<style>
.dc-incoming{pointer-events:auto;position:absolute;left:50%;top:48%;transform:translate(-50%,-50%);width:21%;text-align:center}
.dc-incoming img{width:100%;pointer-events:none;display:block;filter:drop-shadow(0 5px 5px #03143380)}
.dc-incoming b{display:block;margin:-8% auto 0;position:relative;border-radius:4px;background:#172e55;color:#fff4d7;border:2px solid #eabe76;width:max-content;padding:0 .5em;font:700 clamp(16px,2.6cqw,36px)/1.2 Georgia}
</style>
