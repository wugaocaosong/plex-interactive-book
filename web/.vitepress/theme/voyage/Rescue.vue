<script setup lang="ts">
import {computed,ref,useId,watch} from 'vue'
import type {StageProps,StageStep} from './contract'
import {tasks,rescueGoals,rescueMove,initRescue,supply,routeEdges,routeNames} from './rescue'

const props=defineProps<StageProps>()
const emit=defineEmits<{step:[s:StageStep]}>()
const s=computed<ReturnType<typeof initRescue>>(()=>props.state??initRescue(props.seed))
const phase=computed(()=>s.value.phase)
const picks=computed(()=>phase.value===4?s.value.load:s.value.fuel)
const stock=computed(()=>supply(picks.value,s.value.value))
const priority=computed(()=>phase.value===1?s.value.selected:s.value.order)
const short=[
 '按 8 位补码解读温度，调节接收仪。','只保留最强的三条信号。再点一次可撤选。','点亮信号塔，按强度从高到低排队。','从母港出发，逐站点击相连的星体。',
 '整件装入设备，让总价值最高。','设备换成燃料。装不下的部分自动截取。','织女直航关闭。保留货单，重算路线。','两列已经有序。依次取走较小的队首。','船员平安抵达母港。'
]
const names=['求救电报','深空频道','搜救次序','星际导航','整件装舱','分装燃料','直航中断','双坞合流','星舰返航']
const prompt=['电报里的温度是多少？','保留哪三条信号？','谁最先获得救援？','哪条航线跳数最少？','十吨能装下什么？','燃料怎样分装？','原路不通，怎么走？','先从哪边出坞？','八项决策，全部完成']
const xy=[[119,236],[334,112],[328,321],[574,277],[769,148]]
const lanes=computed(()=>[s.value.left,s.value.right])
const status=computed(()=>{
 const t=s.value
 return [
  '拖动刻度，或按左右方向键微调。',
  '已接收 '+t.selected.length+' / 3',
  t.order.join(' → ')||'请依次点亮三座天线。',
  t.path.map(i=>routeNames[i]).join(' → '),
  '余量 '+stock.value.room+' 吨　价值 '+stock.value.value,
  '余量 '+stock.value.room+' 吨　价值 '+stock.value.value,
  t.path.map(i=>routeNames[i]).join(' → '),
  t.merged.length?'已合流　'+t.merged.join(' · '):'先比较左右队首的编号。',
  '本次救援的每一步均已记入日志。'
 ][phase.value]
})
const journal=ref(false)
watch(phase,()=>journal.value=false)
const prefix='end-'+useId().replace(/[^a-zA-Z0-9_-]/g,'')
const href=(part:string)=>'#'+prefix+part
const paint=(part:string)=>'url('+href(part)+')'
const linked=(a:number,b:number)=>s.value.path.includes(a)&&s.value.path.includes(b)&&Math.abs(s.value.path.indexOf(a)-s.value.path.indexOf(b))===1
const towerX=(i:number)=>phase.value===1?136+i*126:240+i*210
const towerY=(i:number)=>phase.value===1?[288,317,334,334,317,288][i]:i===1?339:316
function act(k:number|string){emit('step',rescueMove(s.value,String(k)))}
function key(e:KeyboardEvent,k:number|string){
 if(e.key==='Enter'||e.key===' '){ e.preventDefault(); act(k) }
}
function amount(i:number){
 const n=picks.value.indexOf(i)
 if(n<0)return 0
 return Math.min(i?5:6,supply(picks.value.slice(0,n),s.value.value).room)
}
</script>
<template>
<section class="vx-end">
 <header class="rescue-copy">
  <h2>最后的<br>远征</h2>
  <h3>{{names[phase]}}</h3>
  <p>{{short[phase]}}</p>
 </header>

 <div class="rescue-world">
  <svg viewBox="0 0 900 470" class="rescue-plate" :aria-label="names[phase]" role="group">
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
    <g :id="prefix+'ship'">
     <g v-for="i in [-1,1]" :key="i" :transform="'scale('+i+' 1)'">
      <path d="M18-15L97 63L96 81L15 62Z" :fill="paint('bone')" stroke="#a87f45" stroke-width="2"/>
      <path d="M22 2L83 65L26 51Z" fill="#1d3f70" stroke="#cc8e37" stroke-width="3"/>
      <rect x="29" y="30" width="21" height="61" rx="10" :fill="paint('bone')" stroke="#ad7a42" stroke-width="2"/>
      <path d="M28 77H51V94H28Z" :fill="paint('rim')"/>
     </g>
     <path d="M0-115C32-85 43-9 24 76H-24C-43-9-32-85 0-115Z" :fill="paint('bone')" stroke="#95672c" stroke-width="3"/>
     <path d="M-20-33Q0-98 20-33L15-2Q0 4-15-2Z" :fill="paint('sky')" stroke="#cd903a" stroke-width="4"/>
     <rect x="-28" y="67" width="56" height="17" rx="4" :fill="paint('rim')"/>
     <use :href="href('star')" transform="translate(0 34) scale(.68)"/>
    </g>
   </defs>
   <!-- A folded, brass-edged turntable. All machinery stands on the same ellipse. -->
   <g class="rescue-base">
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
   <g :key="phase" class="rescue-mechanism">
    <g v-if="phase===0">
     <!-- A hinged brass receiver, with eight letterpress number wheels. -->
     <ellipse cx="449" cy="314" rx="337" ry="65" :fill="paint('shade')"/>
     <g transform="translate(450 194)">
      <circle r="153" :fill="paint('brass')" stroke="#8d5420" stroke-width="3"/>
      <circle r="142" fill="#fff3d7" stroke="#77441e" stroke-width="2"/>
      <circle r="131" fill="none" stroke="#17325f" stroke-width="11" stroke-dasharray="2.4 6.17"/>
      <g v-for="j in 9" :key="j" :transform="'rotate('+((j-5)*16)+')'">
       <path d="M0-137V-117" stroke="#1b365c" stroke-width="3"/>
       <text :transform="'translate(0 -104) rotate('+((5-j)*16)+')'" class="rescue-ink" font-size="16">{{4*j-36}}</text>
      </g>
      <path d="M-8 0L0-93L8 0Z" :transform="'rotate('+(4*s.temp+64)+')'" fill="#97381e" stroke="#cb7131" stroke-width="2"/>
      <circle r="22" :fill="paint('sun')" stroke="#915b21"/>
     </g>
     <g v-for="x in [161,739]" :key="x" :transform="'translate('+x+' 0)'">
      <path d="M0 206V90" :stroke="paint('rim')" stroke-width="11"/>
      <path d="M-12 203V142H12V203" :fill="paint('rim')" stroke="#ba9054" stroke-width="3"/>
      <circle cy="86" r="17" :fill="paint('sun')" stroke="#ffe0ac" stroke-width="2"/>
      <g fill="none" stroke="#fff1ae" stroke-width="4" stroke-linecap="round">
       <path d="M-31 70Q-21 49 0 49T31 70"/>
       <path d="M-46 63Q-31 32 0 32T46 63"/>
      </g>
     </g>
     <path d="M130 307H770L800 337Q815 354 792 354H108Q85 354 100 337Z" :fill="paint('rim')" stroke="#74472a" stroke-width="3"/>
     <rect x="117" y="179" width="666" height="154" rx="22" :fill="paint('brass')" stroke="#7a4516" stroke-width="3"/>
     <rect x="126" y="187" width="648" height="139" rx="16" :fill="paint('blue')" stroke="#f8dda2" stroke-width="3"/>
     <path d="M145 203H755M145 309H755" stroke="#b8854b" stroke-width="2"/>
     <g v-for="(bit,i) in s.byte.toString(2)" :key="i" :transform="'translate('+(184+i*76)+' 256)'">
      <rect x="-33" y="-47" width="66" height="94" rx="7" :fill="paint('bone')" stroke="#0a172d" stroke-width="4"/>
      <rect x="-31" y="-45" width="62" height="90" rx="6" :fill="paint('bone')"/>
      <text y="20" font-size="64" :class="i?'rescue-ink':'rescue-sign'">{{bit}}</text>
      <path d="M-31 0H31" stroke="#9e7854" stroke-width="1.4"/>
      <path d="M-32 0H-26M26 0H32" stroke="#725328" stroke-width="7"/>
     </g>
     <g v-for="x in [138,762]" :key="x"><circle :cx="x" cy="204" r="7" :fill="paint('sun')"/><circle :cx="x" cy="308" r="7" :fill="paint('sun')"/></g>
     <rect x="351" y="330" width="198" height="64" rx="11" :fill="paint('blue')" :stroke="paint('brass')" stroke-width="5"/>
     <text x="450" y="376" font-size="46">{{s.temp}} °C</text>
    </g>
    <g v-else-if="phase===1||phase===2">
     <g v-for="(value,i) in phase===1?s.power:s.selected" :key="value" :transform="'translate('+towerX(i)+' '+towerY(i)+')'">
      <use :href="href('plinth')" transform="scale(.78 .9)"/>
      <g :transform="'translate(0 '+(-56-value*4.6)+')'">
       <path :d="'M-10 0L-25 '+(47+value*4.6)+'H25L10 0Z'" :fill="paint('rim')" stroke="#70471a" stroke-width="3"/>
       <path :d="'M-5 0L-17 '+(37+value*4.6)+'H17L5 0Z'" :fill="paint('blue')"/>
       <path v-for="j in Math.floor(value/4)+1" :key="j" :d="'M'+(-8-j)+' '+(j*18)+'h'+(16+j*2)" :stroke="priority.includes(value)?'#ffe5a0':'#82a6ca'" stroke-width="8"/>
       <path d="M-51-16Q0 73 51-16Z" :fill="paint('bone')" stroke="#a77839" stroke-width="2"/>
       <ellipse cy="-16" rx="52" ry="15" :fill="paint('blue')" :stroke="paint('brass')" stroke-width="5"/>
       <path d="M-29-6L0-52L29-6" fill="none" stroke="#eac882" stroke-width="5"/>
       <circle cy="-52" r="14" :fill="paint(priority.includes(value)?'sun':'sky')" stroke="#ffecbf" stroke-width="3"/>
       <g v-if="priority.includes(value)" fill="none" stroke="#ffe48c" stroke-width="4" stroke-linecap="round" transform="translate(0 -52)">
        <path d="M-29-12Q0-46 29-12"/><path d="M-43-22Q0-65 43-22"/>
       </g>
       <g v-if="phase===2&&priority.includes(value)">
        <circle cy="-109" r="24" :fill="paint('rim')" stroke="#fff1cc" stroke-width="3"/>
        <text y="-100" class="rescue-ink" font-size="30">{{priority.indexOf(value)+1}}</text>
       </g>
      </g>
     </g>
    </g>
    <g v-else-if="phase===3||phase===6" class="rescue-routes">

     <g v-for="([a,b],i) in routeEdges" :key="i">
      <line :x1="xy[a][0]" :x2="xy[b][0]" :y1="xy[a][1]" :y2="xy[b][1]" stroke="#0b2347" stroke-width="12"/>
      <line :x1="xy[a][0]" :x2="xy[b][0]" :y1="xy[a][1]" :y2="xy[b][1]" :stroke="i===3&&phase===6?'#f98665':linked(a,b)?'#ffd057':'#fff3da'" :stroke-dasharray="i===3&&phase===6?'9 13':''" :stroke-width="linked(a,b)?8:4"/>
     </g>
     <g v-if="phase===6" transform="translate(556 130)"><circle r="26" fill="#87351d" stroke="#fff0cc" stroke-width="3"/><path d="M-11-11L11 11M-11 11L11-11" stroke="#fff8e2" stroke-width="5"/></g>
     <g v-for="([x,y],i) in xy" :key="i" role="button" tabindex="0" :aria-label="routeNames[i]" :aria-pressed="s.path.includes(i)" :data-voyage-act="'star-'+i" :transform="'translate('+x+' '+y+')'" @click="act(i)" @keydown="key($event,i)">
      <use :href="href('plinth')" transform="translate(0 33) scale(.89 .87)"/>
      <circle r="45" :fill="paint(s.path.includes(i)?'sun':'sky')" stroke="#efd192" stroke-width="3"/>
      <ellipse rx="65" ry="14" :transform="'rotate('+(i%2?-21:22)+')'" fill="none" stroke="#ffe3a0" stroke-width="4"/>
      <path d="M-22-31Q-31-24-33-15" fill="none" stroke="#fff7d2" stroke-width="5" opacity=".75" stroke-linecap="round"/>
      <rect x="-61" y="44" width="122" height="43" rx="8" :fill="paint(s.path.includes(i)?'brass':'blue')" stroke="#ffe9be" stroke-width="3"/>
      <text y="76" font-size="28" :class="{'rescue-ink':s.path.includes(i)}">{{routeNames[i]}}</text>
     </g>
    </g>
    <g v-else-if="phase===4||phase===5">
     <g v-for="(v,i) in s.value" :key="i" :transform="'translate('+(218+i*232)+' '+(i===1?317:265)+')'" role="button" tabindex="0" :aria-label="'甲乙丙'[i]+' '+(i?5:6)+' 吨，价值 '+v" :aria-pressed="picks.includes(i)" :data-voyage-act="'supply-'+i" @click="act(i)" @keydown="key($event,i)">
      <use :href="href('plinth')" transform="scale(1.46 1.56)"/>
      <g :transform="'translate(0 '+(picks.includes(i)?-23:0)+')'">
       <g v-if="phase===4">
        <use :href="href('freight')" transform="translate(-12 -55) scale(1.63)"/>
        <text y="-65" font-size="50">{{'甲乙丙'[i]}}</text>
       </g>
       <g v-else>
        <rect x="-55" y="-163" width="110" height="168" rx="32" :fill="paint('bone')" stroke="#99662a" stroke-width="3"/>
        <rect x="-45" y="-154" width="90" height="148" rx="26" :fill="paint('blue')"/>
        <rect x="-39" :y="-22-113*amount(i)/(i?5:6)" width="78" :height="6+113*amount(i)/(i?5:6)" rx="5" :fill="paint('brass')" opacity=".9"/>
        <path d="M-22-161V-186H22V-161" :fill="paint('rim')" stroke="#7a5026" stroke-width="2"/>
        <path d="M-54-137H54M-54-28H54M-34-187H34" :stroke="paint('rim')" stroke-width="15"/>
        <path v-for="j in 5" :key="j" :d="'M-37 '+(-26-18*j)+'h10'" stroke="#fceabc" stroke-width="2"/>
        <text y="-68" font-size="48" stroke="#1a3353" stroke-width="3" paint-order="stroke">{{'甲乙丙'[i]}}</text>
       </g>
       <g v-if="picks.includes(i)" transform="translate(81 -98)">
        <circle r="23" :fill="paint('brass')" stroke="#fff3cf" stroke-width="3"/>
        <path d="M-12 0L-4 9L12-9" stroke="#112851" stroke-width="5" fill="none"/>
       </g>
      </g>
      <rect x="-107" y="11" width="214" height="54" rx="7" :fill="paint(picks.includes(i)?'brass':'blue')" stroke="#fff1c4" stroke-width="3"/>
      <text y="47" font-size="23" :class="{'rescue-ink':picks.includes(i)}">{{picks.includes(i)?'装 '+amount(i)+' 吨':(i?5:6)+' 吨'}} · 值 {{picks.includes(i)?+(amount(i)*v/(i?5:6)).toFixed(1):v}}</text>
     </g>
    </g>
    <g v-else-if="phase===7">
     <g v-for="(lane,i) in lanes" :key="i" :transform="'translate('+(i?645:255)+' 252)'" role="button" :aria-disabled="!lane.length" :tabindex="lane.length?0:-1" :aria-label="(i?'右坞':'左坞')+(lane.length?'队首 '+lane[0]:'已清空')" :data-voyage-act="'dock-'+i" @click="lane.length&&act(lane[0])" @keydown="lane.length&&key($event,lane[0])">
      <path d="M-62-197L-124 25H124L62-197Z" :fill="paint('blue')" :stroke="paint('brass')" stroke-width="12"/>
      <path v-for="j in 10" :key="j" :d="'M'+(-60-j*5.2)+' '+(-185+j*20)+'h'+(120+j*10.4)" stroke="#c5a977" stroke-width="3"/>
      <g v-for="(value,j) in lane.slice().reverse()" :key="value" :transform="'translate(0 '+([0,-87,-166][lane.length-j-1])+') scale('+(1.08-0.11*(lane.length-j-1))+')'">
       <use :href="href('freight')"/>
       <text y="-10" font-size="40">{{value}}</text>
      </g>
      <rect x="-109" y="22" width="218" height="51" rx="7" :fill="paint(lane.length?'blue':'bone')" stroke="#e7c28b" stroke-width="3"/>
      <text y="57" font-size="26" :class="{'rescue-ink':!lane.length}">{{i?'右坞':'左坞'}} · {{lane.length?'取出 '+lane[0]:'已清空'}}</text>
     </g>
     <g v-for="n in 6" :key="n" :transform="'translate('+(222+(n-1)*91)+' 376)'">
      <rect x="-39" y="-32" width="78" height="69" rx="7" :fill="paint(s.merged[n-1]?'brass':'blue')" stroke="#ebcb8f" stroke-width="4"/>
      <text v-if="s.merged[n-1]" class="rescue-ink" y="16" font-size="42">{{s.merged[n-1]}}</text>
      <use v-else :href="href('star')" transform="scale(.52)" opacity=".45"/>
     </g>
    </g>
    <g v-else transform="translate(450 222)">
     <circle r="178" :fill="paint('rim')" stroke="#794816" stroke-width="4"/>
     <circle r="166" :fill="paint('blue')" stroke="#fff2d4" stroke-width="4"/>
     <circle r="155" fill="none" stroke="#ffdaa1" stroke-dasharray="1.8 5" stroke-width="9"/>
     <circle r="128" fill="none" stroke="#e8bc7a" stroke-width="2"/>
     <g v-for="i in 8" :key="i" :transform="'rotate('+45*i+')'">
      <use :href="href('star')" transform="translate(0 -137) scale(.48)"/>
     </g>
     <g class="rescue-lift">
      <use :href="href('ship')" transform="rotate(28) scale(1.06)"/>
     </g>
     <path d="M-212 104L-160 170Q0 208 160 170L212 104Q0 161-212 104Z" :fill="paint('brass')" stroke="#ffe7b8" stroke-width="3"/>
     <text class="rescue-ink" y="172" font-size="34">远征完成</text>
    </g>
   </g>
  </svg>

  <div v-if="phase===1||phase===2" class="signals">
   <button v-for="(v,i) in phase===1?s.power:s.selected" :key="v"
    :style="{left:towerX(i)/9+'%',top:(towerY(i)+15)/4.7+'%','--hit':(122+v*4.6)/4.7+'%'}"
    :aria-pressed="priority.includes(v)" :data-voyage-act="'signal-'+v"
    :aria-label="'信号 '+v" @click="act(v)"><span>{{v}}</span></button>
  </div>
  <div v-if="!phase" class="rescue-slider">
   <small>−32</small><input type="range" min="-32" max="0" :value="s.temp" @input="act(($event.target as HTMLInputElement).value)" aria-label="解码温度"><small>0</small>
  </div>
 </div>
 <div class="rescue-action">
  <div aria-live="polite">
   <h3>{{prompt[phase]}}</h3>
   <p>{{status}}</p>
  </div>
  <div class="rescue-buttons">
   <button class="rescue-history" :aria-expanded="journal" @click="journal=!journal" :class="{'rescue-ok':phase===8}">{{phase===8?'查看返航记录':'日志　'+phase+' / 8'}}</button>
   <button v-if="phase<7" data-voyage-act="rescue-check" class="rescue-ok" @click="act('check')">确认{{tasks[phase]}}　→</button>
   <template v-else-if="phase===7">
    <button v-for="(lane,i) in lanes" :key="i" :disabled="!lane.length" class="rescue-ok" @click="act(lane[0])">{{i?'右':'左'}}坞 {{lane[0]??'空'}}</button>
   </template>
  </div>
 </div>
 <aside v-if="journal" class="rescue-journal" @keydown.esc.stop="journal=false">
  <button aria-label="关闭返航日志" @click="journal=false">×</button>
  <h3>返航日志　{{phase}} / 8</h3>
  <p v-if="phase<8">{{rescueGoals[phase]}}</p>
  <ol>
   <li v-for="(task,i) in tasks" :key="task"><strong>{{task}}</strong> {{s.log[i]||(i===phase?'正在进行':'等待执行')}}</li>
  </ol>
  <p v-if="phase===6">原路线　{{s.route.map(i=>routeNames[i]).join(' → ')}}<br>红色虚线表示停航。点击已到站点可以回退。</p>
 </aside>
</section>
</template>
<style scoped>
.vx-end{
 --ink:#102e5c;
 --font:var(--paper-serif,"Noto Serif SC","Songti SC",SimSun,serif);
 width:100%;height:100%;position:relative;isolation:isolate;
 color:var(--ink);font-family:var(--font);text-align:left;overflow:hidden;
}
.vx-end :is(h2,h3,p,ol){padding:0;margin:0;letter-spacing:normal;border:0;color:inherit;font-family:inherit}
.vx-end button{font-family:inherit;color:inherit;background:none;padding:0;border:none;cursor:pointer;letter-spacing:normal}
.vx-end .rescue-buttons button:disabled{opacity:.58;cursor:default}
.vx-end button:focus-visible,.vx-end input:focus-visible{outline:3px solid #d08e2f;outline-offset:4px}
.rescue-copy{position:absolute;left:4%;width:21%;top:3.3%;z-index:1;pointer-events:none}
.rescue-copy h2{font-weight:700;font-size:min(5.5cqw,10.6cqh);line-height:1.14;letter-spacing:.04em}
.rescue-copy h3{margin-top:1.6cqh;font-weight:600;font-size:min(3cqw,5.3cqh);line-height:1.4}
.rescue-copy p{margin-top:1.6cqh;max-width:11em;font-weight:500;font-size:clamp(14px,min(1.65cqw,3.4cqh),30px);line-height:1.65;text-shadow:0 0 8px #fff1d7,0 0 5px #fff3df,1px 1px #fff3df,-1px -1px #fff3df}
.rescue-world{position:absolute;left:60%;bottom:21%;width:min(76cqw,149cqh);aspect-ratio:900 / 470;transform:translateX(-50%);font-size:min(1cqw,1.96cqh)}
.rescue-plate{display:block;width:100%;height:100%;overflow:visible}
.rescue-plate text{text-anchor:middle;fill:#fff5de;font-family:Georgia,var(--font);font-weight:600;pointer-events:none}
.rescue-plate .rescue-ink{fill:var(--ink)}
.rescue-plate .rescue-sign{fill:#9b4614}
.rescue-plate [role=button]{cursor:pointer;outline:none;transition:filter .15s ease}
.rescue-plate [role=button]:is(:hover,:focus-visible){filter:drop-shadow(0 0 7px #ffdc83) brightness(1.1)}
.rescue-plate [role=button][aria-disabled=true]{pointer-events:none;cursor:default}
.rescue-plate [role=button]:focus-visible rect{stroke:#ffb53d;stroke-width:5}
.rescue-plate [role=button] text{pointer-events:auto}
.rescue-mechanism{filter:drop-shadow(2px 6px 4px #361b0844);transform-origin:50% 80%;animation:rescueRise .56s ease-out}
.rescue-lift{animation:rescueArrive 1.1s cubic-bezier(.2,.74,.15,1)}
@keyframes rescueRise{from{opacity:0;transform:translateY(12px) scaleY(.9)}}
@keyframes rescueArrive{from{opacity:0;transform:translate(-100px,140px) scale(.45) rotate(7deg)}}
.rescue-slider{
 display:flex;align-items:center;justify-content:center;gap:.75em;position:absolute;bottom:-2%;left:22%;width:56%;
 font:600 1.85em/1.25 Georgia,var(--font);padding:.28em 1em;
 background:linear-gradient(#fff6e4,#f2dfbc);border:1px solid #a36e2e;border-radius:10em;
 box-shadow:inset 0 2px 0 #fff7e7,0 .14em 0 #c68c48,0 .2em .35em #32220f44;
}
.rescue-slider input{appearance:auto;cursor:pointer;flex:1;min-width:0;margin:0;accent-color:#15396d;height:1.12em;touch-action:none}
.signals{position:absolute;inset:0;pointer-events:none}
.signals button{
 position:absolute;width:11%;height:var(--hit);transform:translate(-50%,calc(-100% + .73em));
 display:flex;align-items:flex-end;justify-content:center;
 font:600 2.55em/1 Georgia,serif;pointer-events:auto;outline-offset:0;
}
.signals button span{
 padding:.21em 0;width:100%;color:#ffefd1;background:linear-gradient(#254b78,#102958);
 border:.1em solid #ffe2aa;border-radius:.2em;box-shadow:0 .09em .17em #40200b88;
 transition:transform .18s;
}
.signals button[aria-pressed=true] span{background:linear-gradient(#f5cc81,#dca75c);color:#102957}
.signals button:is(:hover,:focus-visible) span{transform:translateY(-.15em);box-shadow:0 .15em .26em #40200b88}
.rescue-action{
 position:absolute;inset:auto 3.7% 0;height:18.8%;display:flex;align-items:center;
 justify-content:space-between;gap:2cqw;border-top:1px solid #1637687a;
}
.rescue-action h3{font-weight:600;font-size:min(2.79cqw,5.75cqh);line-height:1.28}
.rescue-action p{font-size:clamp(13px,min(1.57cqw,3.15cqh),26px);font-weight:500;line-height:1.45;margin-top:.6cqh}
.rescue-buttons{display:flex;gap:1.25cqw;align-items:center;justify-content:flex-end;flex-shrink:0}
.rescue-buttons button{
 display:block;padding:.48em .95em;font-size:clamp(15px,min(1.98cqw,4cqh),35px);font-weight:600;
 line-height:1.3;white-space:nowrap;border:.085em solid var(--ink);border-radius:.22em;
 background:#fff5e1;box-shadow:0 .08em 0 #a68b6780;
 transition:transform .15s,box-shadow .15s;
}
.rescue-buttons .rescue-ok{background:linear-gradient(#1b3e79,#102c5e);color:#fff1d5;box-shadow:0 .11em .25em #31271255}
.rescue-buttons button:enabled:hover{transform:translateY(-2px);box-shadow:0 .16em .24em #40200c45}
.rescue-buttons button:active{transform:translateY(1px)}
.rescue-journal{
 position:absolute;z-index:3;bottom:17%;right:5%;width:42%;max-height:79%;
 padding:1.5em 2em;overflow:auto;background:linear-gradient(123deg,#fff9eb,#f9edd7);
 border:1px solid #997442;border-radius:3px;box-shadow:0 2px 0 #e7d2ad,0 4px 0 #bf9871,0 12px 29px #39200866;
 font:500 clamp(14px,1.4cqw,24px)/1.8 var(--font);
}
.rescue-journal h3{font-size:1.4em;margin-bottom:.4em}
.rescue-journal button{float:right;font-size:1.9em;line-height:1}
.rescue-journal ol{list-style:none}
.rescue-journal li{border-top:1px solid #a17a4e59;padding:.23em 0}
.rescue-journal strong{margin-right:1em}
.rescue-journal p{margin-top:.5em}
@container (max-width:740px) or (max-aspect-ratio:5/4){
 .vx-end{display:flex;flex-direction:column;justify-content:space-between;min-height:100%;height:auto;gap:12px;background:linear-gradient(#fff4df 0,#fff4dfed 12%,transparent 28%,transparent 66%,#fff4dfed 82%,#fff4df 100%)}
 .rescue-copy{position:relative;top:auto;left:auto;width:auto;margin:3.5cqw 4cqw 0;display:flex;gap:2cqw;flex-wrap:wrap;align-items:baseline}
 .rescue-copy h2{font-size:clamp(22px,6cqw,38px)}
 .rescue-copy h2 br{display:none}
 .rescue-copy h3{font-size:clamp(18px,4.6cqw,25px);margin:0}
 .rescue-copy p{width:100%;max-width:none;font-size:clamp(14px,3.5cqw,19px);line-height:1.5;margin:0}
 .rescue-copy :is(h2,h3,p){text-shadow:0 0 4px #fff0d8,0 0 7px #fff0d8,1px 1px 0 #fff0d8}
 .rescue-world{position:relative;left:0;bottom:auto;width:100%;transform:none;font-size:1.32cqw;flex:none;margin:0 auto 14px}
 .rescue-slider{width:71%;left:14.5%;font-size:clamp(14px,3.4cqw,22px);bottom:-10px}
 .rescue-action{position:relative;inset:auto;flex-direction:column;align-items:flex-start;height:auto;padding:12px 0;margin:0 4%;gap:10px}
 .rescue-action h3{font-size:clamp(18px,4.8cqw,30px)}
 .rescue-action p{font-size:clamp(13px,3.25cqw,20px)}
 .rescue-buttons{width:100%;justify-content:flex-start;gap:10px}
 .rescue-buttons button{padding:.55em .7em;font-size:clamp(14px,3.9cqw,20px)}
 .rescue-journal{width:92%;bottom:4%;right:4%;max-height:92%;padding:1em;line-height:1.65}
 .signals button{font-size:3.9cqw}
}
@media(prefers-reduced-motion:reduce){.rescue-mechanism,.rescue-lift{animation:none}.vx-end *{transition:none}}
</style>
