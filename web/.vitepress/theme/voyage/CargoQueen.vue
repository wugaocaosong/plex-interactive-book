<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { vCarry } from './carry'
import type { StageProps, StageStep } from './contract'
import {
  initial, attacks, queenMetrics, queenTree, pathLabel, queenAction,
  cargoMetrics, cargoAction, density, pretty, oneItem, type Discovery,
} from './discovery'

import shuttle from './shuttle.png'

const props = defineProps<StageProps>()
const emit = defineEmits<{ step:[step:StageStep] }>()
const lab = computed<Discovery>(()=>props.state ?? initial(props.chapter,props.seed,props.challenge))
const q = computed(()=>{
  const s=lab.value
  if(s.kind!=='queen') return
  const m=queenMetrics(s)
  const board=Array.from({length:s.size*s.size},(_,i)=>{
    const r=Math.floor(i/s.size), c=i%s.size
    const beacon=s.path[r]===c
    const locked=r===m.row&&s.lock===c
    const blocked=r>=m.row&&s.show&&attacks(s.path,r,c).length>0
    const cause=m.conflict.includes(r)&&beacon
    return {r,c,beacon,locked,blocked,cause,active:r===m.row,cell:i}
  })
  const beams=s.path.flatMap((c,r)=>[-1,0,1].flatMap(slope=>{
    const dist=Math.min(s.size-r-1,slope===-1?c:slope===1?s.size-c-1:s.size)
    if(!dist)return []
    return [{a:c+.5,b:r+.5,x:c+dist*slope+.5,y:r+dist+.5,key:r+'/'+c+'/'+slope}]
  }))
  return {...m,s,board,beams,tree:queenTree(s)}
})
const g = computed(()=>{
  const s=lab.value
  if(s.kind!=='cargo') return
  const m=cargoMetrics(s)
  const whole=s.mode==='whole'
  const trace=m.whole.trace
  const offsets=s.amounts.map((_,i)=>s.amounts.slice(0,i).reduce((sum,w)=>sum+w,0))
  return {...m,s,wholeMode:whole,trace,offsets,traceLabel:trace.map(item=>(item.take?'取':'跳过')+s.lots[item.row-1].name).join(' → '),fault:oneItem(s.reverse)}
})
function action(key:string,index=-1,k=0){
  const s=lab.value
  if(s.kind==='hash')return
  emit('step',s.kind==='queen'?queenAction(s,key,index):cargoAction(s,key,index,k))
}
const hover=ref(-1)
const preview=computed(()=>{
  const view=g.value
  if(!view||hover.value<0)return
  const lot=view.s.lots[hover.value]
  const weight=view.wholeMode?lot.weight:Math.min(view.remaining,lot.weight)
  const excess=Math.max(0,weight-view.remaining)
  return {excess,weight,value:view.value+weight*density(lot)}
})
function freight(i:number,unload=false){
  const view=g.value
  if(!view||props.paused||open.value||!!view.s.amounts[i]!==unload)return false
  const lot=view.s.lots[i]
  return {
    label:lot.name+' · '+(unload?view.s.amounts[i]:lot.weight)+' 吨',
    accepts:(to:string)=>to===(unload?'stock'+i:'hold'),
    move:(to:string|null)=>{hover.value=to==='hold'?i:-1},
    drop:()=>{if(view.s===g.value?.s||!props.state)action('load',i)}
  }
}
function beacon(){
  const view=q.value
  if(!view||props.paused||open.value||view.win)return false
  return {label:'第 '+(view.row+1)+' 行',drop:(to:string)=>action('tile',Number(to))}
}
function inputValue(event:Event){return Number((event.target as HTMLInputElement).value)}

const open=ref(false)
watch(()=>props.paused,paused=>{if(paused)open.value=false})
watch(()=>props.chapter,()=>{open.value=false})
const prefix='cq-'+useId().replace(/[^a-zA-Z0-9_-]/g,'')
const href=(part:string)=>'#'+prefix+part
const paint=(part:string)=>'url('+href(part)+')'
function key(e:KeyboardEvent,command:string,index:number){
  if(e.key==='Enter'||e.key===' '){e.preventDefault();action(command,index)}
}
// Perspective is calculated from the same grid for hit areas, light rays and tower feet.
function point(c:number,r:number,n:number){
 const fraction=r/n
 return [450+(c/n-.5)*(552+182*fraction),101+277*fraction+35*fraction*fraction]
}
const board=computed(()=>{
 const view=q.value
 if(!view)return
 const n=view.s.size
 const xy=(x:number,y:number)=>point(x,y,n)
 const cells=view.board.map(t=>{
  const {r,c}=t
  const shape=[xy(c,r),xy(c+1,r),xy(c+1,r+1),xy(c,r+1)].map(p=>p.join(',')).join(' ')
  const [x,y]=xy(c+.5,r+.5)
  return {...t,x,y,shape,scale:(.74+r/n*.22)*4/n}
 })
 const collisions=view.conflict.map(r=>({
   a:xy(view.s.path[r]+.5,r+.5),z:xy(view.s.lock+.5,view.row+.5),key:r+'/'+view.s.lock
 }))
 return {n,cells,collisions,beams:view.beams.map(b=>({key:b.key,a:xy(b.a,b.b),z:xy(b.x,b.y)}))}
})
const stockX=(i:number)=>195+i*255
const stockY=(i:number)=>i===1?346:319
const queenMessage=computed(()=>{
 const v=q.value
 if(!v)return ''
 return v.win?'全部点亮，再试一种解？':v.conflict.length?'第 '+v.conflict.map(i=>i+1).join('、')+' 行产生干扰':v.dead?'无处落子，该退到哪一行？':'第 '+(v.row+1)+' 行，放在哪一列？'
})
</script>
<template>
<section class="cq-paper" data-workbench :class="{'cq-board':!!q,'cq-fuel':g&&!g.wholeMode}">
 <header v-if="q" class="cq-copy">
  <h2>月面<br>信标禁区</h2>
  <h3>回溯 · {{q.s.size}} × {{q.s.size}}</h3>
  <p>{{q.s.first===null?'每行放一座信标。同列或斜线上会产生干扰。':'首行已固定。从第二行开始，避开同列与斜线。'}}</p>
 </header>
 <header v-else-if="g" class="cq-copy">
  <h2>最后<br>{{g.s.capacity===10?'十':g.s.capacity}}吨</h2>
  <h3>{{g.wholeMode?'整件装舱':'燃料交易所'}}</h3>
  <p>{{g.wholeMode?'将设备拖入货舱，每件限装一次。':'将燃料拖入货舱，用阀门微调。'}}</p>
 </header>

 <div class="cq-stage">
  <svg class="cq-art" viewBox="0 0 900 470" role="group" :aria-label="q?'月面信标棋盘':g?.wholeMode?'设备装载台':'燃料分装台'">
   <defs>
    <linearGradient :id="prefix+'brass'" x2=".16" y2="1">
     <stop stop-color="#fff6d9"/><stop offset=".12" stop-color="#f3c76e"/><stop offset=".28" stop-color="#af6926"/><stop offset=".48" stop-color="#ffdd88"/><stop offset=".65" stop-color="#bd7627"/><stop offset=".85" stop-color="#ffdc97"/><stop offset="1" stop-color="#8b4e17"/>
    </linearGradient>
    <linearGradient :id="prefix+'rim'">
     <stop stop-color="#9d561b"/><stop offset=".09" stop-color="#ffe4a4"/><stop offset=".26" stop-color="#a95a18"/><stop offset=".46" stop-color="#ffdd99"/><stop offset=".58" stop-color="#cf8233"/><stop offset=".8" stop-color="#ffebbb"/><stop offset="1" stop-color="#804419"/>
    </linearGradient>
    <linearGradient :id="prefix+'blue'" x2=".16" y2="1">
     <stop stop-color="#44638a"/><stop offset=".25" stop-color="#264875"/><stop offset=".76" stop-color="#122e5c"/><stop offset="1" stop-color="#081d41"/>
    </linearGradient>
    <linearGradient :id="prefix+'bone'" x2=".9" y2=".48">
     <stop stop-color="#b79c78"/><stop offset=".19" stop-color="#fff7e1"/><stop offset=".56" stop-color="#fff1d9"/><stop offset=".9" stop-color="#dfc29c"/><stop offset="1" stop-color="#a78863"/>
    </linearGradient>
    <radialGradient :id="prefix+'sky'" cx=".28" cy=".17" r=".83">
     <stop stop-color="#cde3fe"/><stop offset=".32" stop-color="#6592bd"/><stop offset=".56" stop-color="#294e83"/><stop offset=".92" stop-color="#102853"/><stop offset="1" stop-color="#061834"/>
    </radialGradient>
    <radialGradient :id="prefix+'sun'" cx=".33" cy=".24" r=".81">
     <stop stop-color="#fffddd"/><stop offset=".28" stop-color="#f8d991"/><stop offset=".72" stop-color="#be721d"/><stop offset="1" stop-color="#784013"/>
    </radialGradient>
    <radialGradient :id="prefix+'shade'">
     <stop stop-color="#4a2912" stop-opacity=".75"/><stop offset=".82" stop-color="#4a2912" stop-opacity=".51"/><stop offset="1" stop-color="#4a2912" stop-opacity="0"/>
    </radialGradient>
    <g :id="prefix+'star'">
     <path d="M0-34Q3-5 25 0Q3 2 0 34Q-3 4-25 0Q-3-4 0-34Z" :fill="paint('brass')" stroke="#fff3c9"/>
    </g>
    <g :id="prefix+'plinth'">
     <ellipse cy="15" rx="90" ry="35" :fill="paint('shade')"/>
     <path d="M-76-2V11a76 24 0 0 0 152 0V-2Z" :fill="paint('rim')" stroke="#834a16"/>
     <ellipse rx="76" ry="24" :fill="paint('bone')" stroke="#fbd78a" stroke-width="3"/>
     <ellipse rx="67" ry="20" :fill="paint('blue')" stroke="#ab6e31" stroke-width="2"/>
     <ellipse rx="62" ry="18" fill="none" stroke="#ffdc91" stroke-dasharray="1 7" stroke-width="3"/>
    </g>
    <g :id="prefix+'freight'">
     <path d="M-52-60L-37-71H69L52-60Z" fill="#fff1cf" stroke="#835321"/>
     <path d="M52-60L69-71V9L52 22Z" fill="#bd8d5b" stroke="#744417"/>
     <rect x="-52" y="-60" width="104" height="82" rx="5" :fill="paint('bone')" stroke="#684522" stroke-width="2"/>
     <path d="M-43-52L43 13M-43 13L43-52" stroke="#bc955c" stroke-width="6"/>
     <rect x="-43" y="-52" width="86" height="65" rx="4" fill="none" stroke="#91714c" stroke-width="2"/>
     <rect x="-31" y="-48" width="62" height="57" rx="5" :fill="paint('blue')" stroke="#b97728" stroke-width="3"/>
     <path d="M-47-58V20M47-58V20" :stroke="paint('brass')" stroke-width="9"/>
     <path d="M-47-61L-32-72M47-61L62-72" stroke="#d9a254" stroke-width="7"/>
     <circle v-for="n in 4" :key="n" :cx="n%2?-47:47" :cy="n<3?-52:14" r="2.3" fill="#634320"/>
    </g>

    <g :id="prefix+'tower'">
     <ellipse cy="6" rx="60" ry="17" :fill="paint('shade')"/>
     <use :href="href('plinth')" transform="scale(.66 .58)"/>
     <path d="M-34-2L-15-66H15L34-2Q0 10-34-2Z" :fill="paint('rim')" stroke="#79531e" stroke-width="2"/>
     <path d="M-20-3L-10-53H10L20-3Q0 4-20-3Z" :fill="paint('blue')" stroke="#f2ce83" stroke-width="2"/>
     <path d="M-9-5L0-43L9-5" :fill="paint('bone')" stroke="#895927" stroke-width="1.5"/>
     <path d="M-20-54L-28-72H28L20-54Z" :fill="paint('brass')" stroke="#7a4a13" stroke-width="2"/>
     <ellipse cy="-70" rx="28" ry="10" :fill="paint('blue')" stroke="#ffeab1" stroke-width="3"/>
     <path d="M-8-67L-15-87L0-112L15-87L8-67Z" :fill="paint('bone')" stroke="#d59b43" stroke-width="3"/>
     <circle cy="-98" r="22" :fill="paint('sun')" stroke="#fff3c2" stroke-width="3"/>
     <use :href="href('star')" transform="translate(0 -98) scale(.72)"/>
     <path d="M-6-108Q0-115 7-111" fill="none" stroke="#ffffef" stroke-width="3" stroke-linecap="round"/>
    </g>
   </defs>
   <g v-if="q&&board" class="cq-entry">
    <ellipse cx="454" cy="428" rx="449" ry="39" :fill="paint('shade')"/>
    <path d="M45 425L47 452Q450 477 853 452L855 425Z" :fill="paint('rim')" stroke="#9a591c" stroke-width="3"/>
    <path d="M56 430L57 446Q450 468 843 446L844 430Z" :fill="paint('blue')"/>
    <path d="M143 83H757L855 425Q450 448 45 425Z" :fill="paint('bone')" stroke="#885427" stroke-width="5"/>
    <path d="M148 87H752L849 420Q450 441 51 420Z" fill="none" stroke="#ffe8b4" stroke-width="4"/>
    <path d="M169 97H731L823 417H77Z" :fill="paint('brass')" stroke="#a76925" stroke-width="5"/>
    <path v-for="side in [-1,1]" :key="side" :d="'M'+(450+side*294)+' 93L'+(450+side*390)+' 418'" stroke="#795025" stroke-width="8" stroke-dasharray="1.4 7.2" opacity=".68"/>
    <g v-for="n in board.n" :key="n" :transform="'translate('+point(n-.5,0,board.n)[0]+' 91)'">
     <path d="M-20 0L0-14L20 0L0 14Z" :fill="paint('brass')" stroke="#feda8d" stroke-width="2"/>
    </g>
    <g v-for="t in board.cells" :key="t.cell" class="cq-tile" :data-berth="t.active?t.c:undefined" :class="{chosen:t.active,locked:t.locked}"
     :role="t.active?'button':undefined" :tabindex="t.active?0:undefined" :aria-disabled="!t.active" :data-voyage-act="'queen-'+t.cell"
     :aria-label="'第'+(t.r+1)+'行第'+(t.c+1)+'列'+(t.beacon?'已放置':t.blocked?'受干扰':'')"
     @click="t.active&&action('tile',t.c)" @keydown="t.active&&key($event,'tile',t.c)">
     <polygon :points="t.shape" :style="{'--tile-delay':(90+(board.n-1-t.r)*58+Math.abs(t.c-(board.n-1)/2)*78)+'ms'}" :fill="t.locked?'#883b23':t.active&&!t.blocked?paint('brass'):paint((t.r+t.c)%2?'bone':'blue')" stroke="#b68e51" stroke-width="2"/>
     <g :transform="'translate('+t.x+' '+t.y+')'">
      <path v-if="t.blocked||t.locked" d="M-10-10L10 10M-10 10L10-10" :stroke="(t.r+t.c)%2&&!t.locked?'#8b422c':'#ffba88'" stroke-width="5" stroke-linecap="round"/>
      <text v-else-if="t.active" y="11" :font-size="board.n===6?27:35" class="cq-ink">{{t.c+1}}</text>
      <use v-else-if="!t.beacon" :href="href('star')" transform="scale(.3)" opacity=".72"/>
     </g>
    </g>
    <TransitionGroup name="cq-ray" tag="g" class="cq-beams" :class="{'cq-dead':q.dead}">
     <g v-for="beam in (q.s.show?board.beams:[])" :key="beam.key">
      <path :d="'M'+beam.a.join(' ')+'L'+beam.z.join(' ')" pathLength="1" stroke="#a4550e" stroke-width="6"/>
      <path :d="'M'+beam.a.join(' ')+'L'+beam.z.join(' ')" pathLength="1" stroke="#ffed9a" stroke-width="2.8"/>
     </g>
    </TransitionGroup>
    <g class="cq-beams cq-collision">
     <g v-for="beam in board.collisions" :key="beam.key">
      <path :d="'M'+beam.a.join(' ')+'L'+beam.z.join(' ')" stroke="#a83816" stroke-width="8"/>
      <path :d="'M'+beam.a.join(' ')+'L'+beam.z.join(' ')" stroke="#ffedc3" stroke-width="3.8" stroke-dasharray="8 6"/>
      <circle :cx="beam.z[0]" :cy="beam.z[1]" r="21" stroke="#fff3c0" stroke-width="3" fill="none"/>
     </g>
    </g>
    <g v-if="!q.win" class="cq-pickup" transform="translate(832 130) scale(.85)" v-carry="beacon()">
      <rect x="-60" y="-136" width="120" height="154" fill="transparent"/>
      <use :href="href('tower')"/>
    </g>
    <g class="cq-placed">
     <template v-for="t in board.cells" :key="t.cell">
      <Transition name="cq-beacon">
       <g v-if="t.beacon" :transform="'translate('+t.x+' '+(t.y+8)+') scale('+t.scale+')'">
        <use :href="href('tower')" :class="{'cq-conflict':t.cause}"/>
        <circle v-if="q.win" cy="-98" r="36" fill="none" stroke="#ffdf74" stroke-width="6" class="cq-corona" :style="{animationDelay:t.r*.12+'s'}"/>
       </g>
      </Transition>
     </template>
    </g>
    <g v-for="x in [61,839]" :key="x" :transform="'translate('+x+' 419)'">
     <circle r="17" :fill="paint('sun')" stroke="#fcd798" stroke-width="3"/>
     <path d="M-6-1L6 1" stroke="#805125" stroke-width="3"/>
    </g>
   </g>
   <g v-else-if="g" class="cq-entry">
    <g transform="translate(0 87) scale(1 .81)">
     <g class="cq-base">
    <ellipse cx="454" cy="345" rx="441" ry="123" :fill="paint('shade')"/>
    <path d="M39 287V321a411 126 0 0 0 822 0V287Z" :fill="paint('rim')" stroke="#99581c" stroke-width="2"/>
    <path d="M42 297V317a408 121 0 0 0 816 0V297A408 121 0 0 1 42 297Z" :fill="paint('blue')"/>
    <g v-for="i in 24" :key="i" :transform="'translate('+(450-408*Math.cos((i-.5)*Math.PI/24))+' '+(297+121*Math.sin((i-.5)*Math.PI/24))+') scale('+Math.sin((i-.5)*Math.PI/24)+' 1)'">
     <path d="M-27-4L0 21L27-4" fill="none" stroke="#e8bd76" stroke-width="6"/>
    </g>
    <ellipse cx="450" cy="287" rx="411" ry="132" :fill="paint('bone')" stroke="#875321" stroke-width="3"/>
    <ellipse cx="450" cy="287" rx="405" ry="129" fill="none" stroke="#fff3dd" stroke-width="4"/>
    <g transform="translate(450 287) scale(1 .32)" fill="none">
     <circle r="385" stroke="#b7905a" stroke-width="2"/>
     <circle r="368" stroke="#234571" stroke-dasharray="2 11.78" stroke-width="10"/>
     <circle r="352" :fill="paint('blue')" :stroke="paint('brass')" stroke-width="9"/>
     <circle v-for="i in 5" :key="i" :r="i*65" stroke="#e7bf79" opacity=".55"/>
     <g v-for="i in 16" :key="i" :transform="'rotate('+i*22.5+')'">
      <path d="M0-347V0" stroke="#e4c69c" stroke-width="1.5" opacity=".56"/>
      <g :transform="i%2?'scale(.57)':'scale(1)'">
       <path d="M-20 0L0-288V0Z" fill="#edd397"/><path d="M20 0L0-288V0Z" fill="#be833e"/>
      </g>
      <path d="M-6-390L0-379L6-390L0-399Z" fill="#1c4374"/>
     </g>
    </g>
   </g>
    </g>
    <g v-if="g.won" class="cq-liftoff" aria-hidden="true">
      <path d="M512 65Q650 13 829 34Q616 57 513 111Z" fill="#ffb736" opacity=".8"/>
      <path d="M513 82Q640 34 752 42Q606 57 513 103Z" fill="#fff5ca"/>
    </g>
    <g data-berth="hold" class="cq-hold" :class="{'cq-overload':preview?.excess}">
    <rect x="231" width="430" height="201" fill="transparent"/>
    <g :class="{'cq-depart':g.won}" :style="{'--cargo-weight':16*g.used/g.s.capacity+'px'}">
      <image :href="shuttle" x="238" y="-18" width="405" height="270" preserveAspectRatio="xMidYMid meet" class="cq-shuttle"/>
    </g>
    <g v-if="g.won" class="cq-bill" aria-hidden="true">
      <path d="M655 15H847V161L835 154L823 161L811 154L799 161L787 154L775 161L763 154L751 161L739 154L727 161L715 154L703 161L691 154L679 161L667 154L655 161Z" fill="#fff1cf" stroke="#9b632c" stroke-width="3"/>
      <path d="M666 25H836V143H666ZM678 61H824" fill="none" stroke="#a9864a" stroke-width="1.5"/>
      <text x="751" y="52" font-size="24" class="cq-ink">星港运单</text>
      <text x="720" y="93" font-size="22" class="cq-ink">{{pretty(g.used)}} 吨</text>
      <text x="720" y="124" font-size="21" class="cq-ink">价值 {{pretty(g.value)}}</text>
      <g transform="translate(798 105) rotate(-18)">
        <g class="cq-seal">
          <circle r="32" fill="none" stroke="#994726" stroke-width="3.5"/>
          <circle r="28" fill="none" stroke="#994726" stroke-width="1.5"/>
          <text y="7" font-size="20" class="cq-sign">最优</text>
          <path d="M-10 -14H10M-10 14H10" stroke="#994726" stroke-width="2"/>
        </g>
      </g>
    </g>
    <g class="cq-gauge" transform="translate(72 -23) scale(.84 1)">
     <rect x="194" y="131" width="504" height="65" rx="14" :fill="paint('rim')" stroke="#7f501e" stroke-width="2"/>
     <rect x="204" y="140" width="484" height="46" rx="8" :fill="paint('blue')" stroke="#ffeac9" stroke-width="3"/>
     <g v-for="(amt,i) in g.s.amounts" :key="i" v-carry="freight(i,true)" :data-unload="i" :transform="'translate('+(209+g.offsets[i]*474/g.s.capacity)+' 145)'">
      <template v-if="amt&&!preview">
       <rect :width="amt*474/g.s.capacity-1" height="36" :rx="g.wholeMode?2:8" :fill="paint(['bone','brass','bone'][i])" />
       <text :x="amt*237/g.s.capacity" y="27" class="cq-ink" :font-size="amt*474/g.s.capacity<40?13:24">{{g.s.lots[i].name}}{{amt*474/g.s.capacity>100?' '+amt+' 吨':''}}</text>
      </template>
     </g>
     <path v-for="n in g.s.capacity-1" :key="n" :d="'M'+(209+n*474/g.s.capacity)+' 145v7m0 22v7'" stroke="#b19869" stroke-width="1.5"/>
     <rect v-if="preview&&g.used" x="209" y="145" :width="g.used*474/g.s.capacity" height="36" :fill="paint('bone')"/>
     <rect v-if="preview" :x="209+g.used*474/g.s.capacity" y="145" :width="Math.min(g.remaining,preview.weight)*474/g.s.capacity" height="36" :fill="preview.excess?'#c3725f':'#ecc26e'"/>
     <text v-if="preview" x="446" y="173" font-size="24" stroke="#0a274f" stroke-width="6" paint-order="stroke">
       {{preview.excess?'超重 '+pretty(preview.excess)+' 吨':preview.weight?'装入 '+preview.weight+' 吨 · 价值 '+pretty(preview.value):'已满载'}}
     </text>
     <text v-else-if="!g.used" x="446" y="173" font-size="24">空舱　·　可装 {{g.s.capacity}} 吨</text>
    </g>
    </g>
    <g v-for="(lot,i) in g.s.lots" :key="lot.name" class="cq-load" v-carry="freight(i)" :data-berth="'stock'+i" :transform="'translate('+stockX(i)+' '+stockY(i)+')'" role="button" tabindex="0"
     :aria-label="lot.name+' '+lot.weight+' 吨，价值 '+lot.value+'，每吨 '+pretty(density(lot))+'，'+(g.s.amounts[i]?'卸下 '+g.s.amounts[i]+' 吨':g.wholeMode?'装入整件':'尽量装满')" :aria-pressed="!!g.s.amounts[i]" :data-voyage-act="'load-'+i" @click="action('load',i)" @keydown="key($event,'load',i)">
     <use :href="href('plinth')" transform="scale(1.53 1.6)"/>
     <g :transform="'translate(0 '+(g.s.amounts[i]?-10:0)+') scale(.81)'" class="cq-package" :style="{'--shelf':(190+i*96)+'ms'}">
      <g v-if="g.wholeMode">
        <use :href="href('freight')" transform="translate(-12 -55) scale(1.63)"/>
        <text y="-65" font-size="50">{{lot.name}}</text>
        <g v-if="g.s.amounts[i]" class="cq-lift-crate" :style="{'--dx':(450-stockX(i))/.81+'px','--dy':(152-stockY(i))/.81+'px'}">
          <use :href="href('freight')" transform="translate(-12 -55) scale(1.63)"/>
          <text y="-65" font-size="50">{{lot.name}}</text>
        </g>
       </g>
       <g v-else>
        <rect x="-55" y="-163" width="110" height="168" rx="32" :fill="paint('bone')" stroke="#99662a" stroke-width="3"/>
        <rect x="-45" y="-154" width="90" height="148" rx="26" :fill="paint('blue')"/>
        <rect x="-39" :y="-22-113*g.s.amounts[i]/lot.weight" width="78" :height="6+113*g.s.amounts[i]/lot.weight" rx="5" :fill="paint('brass')" opacity=".9"/>
        <path d="M-22-161V-186H22V-161" :fill="paint('rim')" stroke="#7a5026" stroke-width="2"/>
        <path d="M-54-137H54M-54-28H54M-34-187H34" :stroke="paint('rim')" stroke-width="15"/>
        <path v-for="j in 5" :key="j" :d="'M-37 '+(-26-18*j)+'h10'" stroke="#fceabc" stroke-width="2"/>
        <text y="-68" font-size="48" stroke="#1a3353" stroke-width="3" paint-order="stroke">{{lot.name}}</text>
       </g>
       <g v-if="g.s.amounts[i]>0" transform="translate(81 -98)">
        <circle r="23" :fill="paint('brass')" stroke="#fff3cf" stroke-width="3"/>
        <path d="M-12 0L-4 9L12-9" stroke="#112851" stroke-width="5" fill="none"/>
       </g>
      </g>

     <rect x="-114" y="7" width="228" height="75" rx="7" :fill="paint(g.s.amounts[i]?'brass':'blue')" stroke="#ffe6b4" stroke-width="3"/>
     <text y="38" font-size="26" :class="{'cq-ink':g.s.amounts[i]}">{{lot.weight}} 吨 · 价值 {{lot.value}}</text>
     <text y="67" font-size="21" :class="{'cq-ink':g.s.amounts[i]}">每吨 {{pretty(density(lot))}}</text>
    </g>
   </g>
  </svg>
  <div v-if="g&&!g.wholeMode" class="cq-valves">
   <label v-for="(lot,i) in g.s.lots" :key="lot.name" :style="{left:stockX(i)/9+'%',top:(stockY(i)+88)/4.7+'%'}">
    <input type="range" min="0" step=".5" :aria-label="lot.name+' 阀门'" :max="Math.min(lot.weight,g.remaining+g.s.amounts[i])" :value="g.s.amounts[i]" @change="action('valve',i,inputValue($event))">
    <span>{{g.s.amounts[i]}} 吨</span>
   </label>
  </div>
 </div>

 <div v-if="q" class="cq-actions">
  <div aria-live="polite"><h3>{{queenMessage}}</h3>
   <p>{{q.s.path.length?'已布设　'+pathLabel(q.s.path):'将信标放在金色行。'}}</p>
  </div>
  <div class="cq-buttons">
   <button data-voyage-act="branches" :aria-expanded="open" @click="open=!open">分支与棋盘</button>
   <button data-voyage-act="light" @click="action('light')">{{q.s.show?'隐藏光束':'显示光束'}}</button>
   <button v-if="q.win" data-voyage-act="restart" class="cq-primary" @click="action('restart')">另试一条路</button>
   <button data-voyage-act="undo" :class="{'cq-primary':!q.win}" :disabled="q.row<=(q.s.first===null?0:1)" @click="action('undo')">退一行</button>
  </div>
 </div>
 <div v-if="g" class="cq-actions">
  <div aria-live="polite">
   <h3>{{g.s.target===g.s.mode?'':'对照 · '}}价值 {{pretty(g.value)}}　余量 {{g.remaining}} 吨</h3>
   <label>限重 {{g.s.capacity}} 吨　<input type="range" min="7" max="16" aria-label="限重" title="更改限重后重新装载" :value="g.s.capacity" @change="action('capacity',inputValue($event))"></label>
  </div>
  <div class="cq-buttons">
   <button data-voyage-act="empty" @click="action('empty')">清空货舱</button>
   <button :data-voyage-act="g.wholeMode?'fuel':'whole'" @click="action(g.wholeMode?'fuel':'whole')">{{g.wholeMode?'改装燃料':'改装设备'}}</button>
   <button data-voyage-act="analysis" class="cq-primary" :aria-expanded="open" @click="open=!open">{{g.wholeMode?'状态推演':'等重交换'}}</button>
  </div>
 </div>
 <aside v-if="open" class="cq-sheet" @keydown.esc.stop="open=false">
  <button aria-label="关闭实验记录" class="cq-close" @click="open=false">×</button>
  <template v-if="q">
   <section class="cq-log">
        <div class="cq-byline"><span>探索分支</span><span>{{q.s.attempts}} 次落子　{{q.solutions}} 组解</span></div>
        <h3>{{q.win?'换一条路也能到达吗？':q.dead?'要退几步才够？':'让每座信标都能独立工作'}}</h3>
        <p>每行放一座信标。同列或同一条斜线会产生干扰。{{q.s.first===null?'点击受干扰的格子可查明原因。':'本轮第一行固定在第 '+(q.s.first+1)+' 列，请从第二行开始。'}}</p>
        <div class="cq-stat"><span>当前列号</span><b>{{pathLabel(q.s.path)||'等待布设'}}</b></div>
        <svg v-if="q.s.attempts||q.row" class="cq-tree" viewBox="0 0 338 158" role="img" aria-label="最近三个完成或失败的分支与当前路线">
          <path v-for="n in q.tree" :key="'edge'+n.key" :d="n.edge" fill="none" :class="{current:n.active}" />
          <g v-for="n in q.tree" :key="n.key" :transform="`translate(${n.x} ${n.y})`" :class="{current:n.active,failed:n.end==='×'}">
            <circle r="11.5"/><text y="4.5">{{n.number}}</text><text v-if="n.end" y="4.5" x="20">{{n.end}}</text>
          </g>
        </svg>
        <p v-else class="cq-remark">{{challenge?'光束默认隐藏。遇到死路时，记住最后一个有其他选择的岔路口。':'先试第一行第 1 列、第二行第 3 列。第三行还有可用的位置吗？'}}</p>
        <small v-if="q.s.attempts||q.row" class="cq-muted">实线为当前路径，虚线保留近期分支。✓ 完成，× 死路。</small>
        <div class="cq-options" v-if="!seed">
          <span>棋盘</span>
          <button v-for="n in [4,5,6]" :key="n" :class="{chosen:n===q.s.size}" :disabled="n===q.s.size" :data-voyage-act="'size-'+n" @click="action('size',n)">{{n}} × {{n}}</button>
        </div>
        <small v-else class="cq-muted">已固定首行。隐藏光束后，尝试仅凭列号和行差判断冲突。</small>
      <div v-if="!q.win" class="cq-options"><button data-voyage-act="restart" @click="action('restart');open=false">另试一条路</button></div>
   </section>

  </template>
  <template v-else-if="g">
   <section class="cq-log">
        <div class="cq-byline"><span>{{g.wholeMode?'装载推演':'等重交换'}}</span><span>{{g.won?'已达最优':'争取最高价值'}}</span></div>
        <template v-if="g.wholeMode && g.s.fault">
          <h3>同一台设备出现了两次？</h3>
          <p>单件测试 · 限重 4，只有一件重 2、价值 3 的设备。观察容量 4 写入时，读到的容量 2 是哪一轮的值。</p>
          <div class="cq-options">
            <button data-voyage-act="reverse" @click="action('reverse')">{{g.s.reverse?'倒序 → 改为正序':'正序 → 改为倒序'}}</button>
            <button data-voyage-act="fault" @click="action('fault')">返回三件货物</button>
          </div>
          <table class="cq-dp">
            <thead><tr><th>容量</th><th v-for="i in 5" :key="i">{{i-1}}</th></tr></thead>
            <tbody><tr v-for="f in g.fault" :key="f.c"><th>写入 {{f.c}}</th><td v-for="(value,j) in f.after" :key="j" :class="{selected:f.c===j,read:f.c-2===j}">{{value}}</td></tr></tbody>
          </table>
          <p class="cq-remark"><b>设备 01</b>　<b v-if="!g.s.reverse" class="cq-ghost">设备 01</b>　{{g.s.reverse?'倒序读取旧值，只使用一次。':'读取本轮的值，重复计入同一件。'}}</p>
        </template>
        <template v-else>
          <h3>{{g.wholeMode?'先装最值钱的那件吗？':'同样重，能否更值钱？'}}</h3>
          <p>{{g.wholeMode?'每件设备限装一次。试装后点表格任意一格，追踪其价值来源。':'拖动阀门按半吨试装。试着先装满乙、丙，再换入等量的甲。每批燃料总量有限，价值随重量线性变化。'}}</p>
          <div class="cq-stat"><span>整件最高　{{pretty(g.s.record.whole)}}</span><b>切分最高　{{pretty(g.s.record.fuel)}}</b></div>
          <template v-if="g.wholeMode && (!challenge || g.s.proof || g.won)">
            <div class="cq-table-wrap">
              <table class="cq-dp">
                <thead><tr><th>吨</th><th v-for="i in g.s.capacity+1" :key="i">{{i-1}}</th></tr></thead>
                <tbody><tr v-for="(line,i) in g.whole.table" :key="i">
                  <th>{{i?g.s.lots[i-1].name:'空'}}</th>
                  <td v-for="(v,j) in line" :key="j" :class="{selected:i===g.s.row&&j===g.s.column,read:i===g.s.row-1&&(j===g.s.column||j===g.source),trace:g.s.proof&&g.trace.some(p=>p.row===i&&p.column===j)}">
                    <button :disabled="!i" :aria-label="`前 ${i} 件，容量 ${j}，价值 ${v}`" :data-voyage-act="`cell-${i}-${j}`" @click="action('cell',i,j)">{{v}}</button>
                  </td>
                </tr></tbody>
              </table>
            </div>
            <p class="cq-remark">{{g.s.column}} 吨，跳过{{g.lot.name}}得 {{g.skip}}。{{g.add===null?'重量超限。':'装入得 '+(g.add-g.lot.value)+' + '+g.lot.value+' = '+g.add+'。'}}取 {{g.whole.table[g.s.row][g.s.column]}}。</p>
          </template>
          <template v-else-if="!g.wholeMode">
            <div class="cq-options">
              <label>换出 <select aria-label="换出" :value="g.s.from" @change="action('from',inputValue($event))"><option v-for="(lot,i) in g.s.lots" :key="i" :value="i">{{lot.name}}</option></select></label>
              <label>换入 <select aria-label="换入" :value="g.s.to" @change="action('to',inputValue($event))"><option v-for="(lot,i) in g.s.lots" :key="i" :value="i">{{lot.name}}</option></select></label>
              <button data-voyage-act="swap" :disabled="!g.limit" @click="action('swap')">交换 {{g.limit===.5?'0.5':'1'}} 吨</button>
            </div>
            <p class="cq-remark">每换 1 吨，价值变化为 {{pretty(density(g.s.lots[g.s.to]))}} − {{pretty(density(g.s.lots[g.s.from]))}} ≈ {{pretty(g.delta)}}。{{g.limit?'剩余可换 '+g.limit+' 吨。':'请先装入换出批次，并确保换入批次有余量。'}}</p>
          </template>
          <p v-if="g.s.proof" class="cq-remark">整件最优 {{g.whole.optimal}}，可分最优 {{pretty(g.fuel.optimal)}}。{{g.wholeMode?'从末行往上读　'+g.traceLabel:'先装单位价值更高的批次，任何等重交换都无法再提高总价值。'}}</p>
          <div class="cq-options">
            <button data-voyage-act="proof" @click="action('proof')">{{g.s.proof?'收起对照':(g.wholeMode?'回溯最优装载':'对照两种最优值')}}</button>
            <button v-if="g.wholeMode" data-voyage-act="fault" @click="action('fault')">单件重复故障</button>
          </div>
        </template>
      </section>
  </template>
 </aside>
</section>
</template>
<style src="./cargoqueen.css"></style>
<style>
.cq-art .cq-hold.cq-overload.voyage-receiving{filter:drop-shadow(0 0 7px #d05127)!important}
.cq-tile.voyage-receiving polygon{stroke-width:6;stroke:#fff8cd;fill:#c9933d}
.cq-pickup:hover,.cq-load[data-carry]:hover{filter:drop-shadow(0 0 6px #ffe094)}
</style>
