<script setup lang="ts">
import { computed, useId } from 'vue'
const props=defineProps<{from?:number;to:number}>()
const id='cut-'+useId().replace(/[^a-zA-Z0-9_-]/g,'')
const paint=(name:string)=>'url(#'+id+name+')'
const source=computed(()=>props.from??0)

// Each of the 16 inlays keeps its identity between two emblems. Extra
// inlays dock inside a visible pin, so a direct jump also has a continuous path.
function station(chapter:number,i:number){
 const row=Math.floor(i/4),col=i%4
 const pin=(x:number,y:number,scale:number,visible=true,angle=0,tilt=1)=>({
   transform:'translate('+x+'px,'+y+'px) rotate('+angle+'deg) scale('+scale+','+scale*tilt+')',
   alpha:visible?1:0
 })
 if(chapter===7){
   const [x,y]=[[0,-23],[-24,10],[24,10]][i%3]
   return pin(x,y,1.24,i<3)
 }
 if(chapter===13)return pin((col-1.5)*14,(row-1.5)*14,1)
 if(chapter===14)return pin((col-row)*8,(col+row-3)*8-14,.8,true,45,1)
 if(chapter===4||chapter===6){
   const count=chapter===6?5:7
   const angle=2*Math.PI*(i%count)/count
   return pin(32*Math.sin(angle),-Math.cos(angle)*(chapter===6?29:24)+(chapter===6?0:6),chapter===6?1:.86,i<count)
 }
 return pin(0,0,.05,false)
}
const inlays=computed(()=>Array.from({length:16},(_,i)=>{
 const a=station(source.value,i),b=station(props.to,i)
 return {'--origin':a.transform,'--destination':b.transform,'--start':a.alpha,'--end':b.alpha,'--stagger':(i%4*13)+'ms'}
}))
</script>

<template>
 <div :key="source+'→'+to" class="brass-cut" aria-hidden="true">
  <svg viewBox="-60 -55 120 120">
   <defs>
    <linearGradient :id="id+'rim'" x2="1" y2=".7">
     <stop stop-color="#96511c"/><stop offset=".25" stop-color="#f6c574"/><stop offset=".43" stop-color="#fff6cd"/><stop offset=".61" stop-color="#c6843d"/><stop offset=".89" stop-color="#ffeeaa"/><stop offset="1" stop-color="#894018"/>
    </linearGradient>
    <radialGradient :id="id+'rivet'" cx=".34" cy=".22" r=".83">
     <stop stop-color="#fff9da"/><stop offset=".36" stop-color="#ffdf88"/><stop offset=".75" stop-color="#c48737"/><stop offset="1" stop-color="#763710"/>
    </radialGradient>
    <radialGradient :id="id+'enamel'"><stop stop-color="#214979"/><stop offset=".88" stop-color="#081f3d"/><stop offset="1" stop-color="#0f1727"/></radialGradient>
   </defs>
   <circle r="49" cy="2" fill="#020818" opacity=".61"/>
   <circle r="48" :fill="paint('enamel')" :stroke="paint('rim')" stroke-width="3"/>
   <circle class="tooth" r="44" pathLength="68" fill="none" stroke="#f7cc82" stroke-dasharray=".28 .72" stroke-width="2.6"/>
   <circle r="41" fill="none" stroke="#d6a557" stroke-width=".6"/>
   <g v-for="(ch,index) in [source,to]" :key="index" :class="index?'new-glyph':'old-glyph'" fill="none" :stroke="paint('rim')" stroke-width="1.7">
    <g v-if="ch===6||ch===4">
     <ellipse rx="32" :ry="ch===6?29:24" :cy="ch===6?0:6"/>
     <ellipse rx="25" :ry="ch===6?22:17" :cy="ch===6?0:6" stroke-width=".7"/>
     <path v-if="ch===6" d="M0 -20L4 -4L19 0L4 4L0 20L-4 4L-19 0L-4 -4Z" :fill="paint('rim')" stroke-width=".4"/>
     <circle v-else cy="5" r="10" stroke-dasharray="2 2"/>
    </g>
    <g v-else-if="ch===7">
     <path d="M-24 10L0 -23L24 10M0 -23V23M-19 26H19" stroke-width="5"/>
     <path d="M-24 10L0 -23L24 10M0 -23V23" stroke="#fff4ce" stroke-width="1"/>
     <ellipse rx="21" ry="5" cy="25" :fill="paint('rim')"/>
    </g>
    <g v-else-if="ch===13">
     <circle r="38" :fill="paint('rivet')"/>
     <path d="M-16 -34Q-34 0 -18 33C-31 24 -37 12 -37 0Q-37 -22 -16 -34" fill="#b77833" stroke="none"/>
     <path d="M-32 -13L-28 -15M-34 3L-28 4M24 -23L30 -17M28 15L23 22" stroke="#9a5f29" stroke-width="4" stroke-linecap="round"/>
     <rect x="-28" y="-28" width="56" height="56" :fill="paint('enamel')"/>
    </g>
    <g v-else-if="ch===14" stroke="#ffdf93">
     <path d="M0 -30L32 -14L0 2L-32 -14Z" :fill="paint('rim')"/>
     <path d="M-32 -14L0 2V34L-32 18Z" fill="#214975"/>
     <path d="M32 -14L0 2V34L32 18Z" fill="#112d4e"/>
     <path d="M-29 -9L-3 28M-3 5L-29 15M29 -9L3 28M3 5L29 15" :stroke="paint('rim')" stroke-width="3"/>
    </g>
    <path v-else d="M0 0Q-17 -10 -34 -7V14Q-12 12 0 21Q12 12 34 14V-7Q17 -10 0 0V21" :fill="paint('enamel')"/>
   </g>
   <g :class="{'to-box':to===14,'from-box':source===14}">
    <g v-for="(vars,i) in inlays" :key="i" :style="vars" class="inlay">
     <rect x="-6.5" y="-6.5" width="13" height="13" :class="{'square':to===14||to===13,'round':source===4||source===7||source===6,'from-square':source===13||source===14}"
       :fill="(to===13||to===14)&&(i+Math.floor(i/4))%2?paint('enamel'):paint('rivet')" stroke="#fbdc9a" stroke-width=".78"/>
     <path v-if="to!==13&&to!==14" d="M0 -4L1 -1L4 0L1 1L0 4L-1 1L-4 0L-1 -1Z" fill="#4d321d"/>
    </g>
   </g>
   <g v-if="to===4" class="lander" :stroke="paint('rim')" stroke-width=".95">
    <path d="M-4 -7Q-13 -4 -14 9L-3 4M4 -7Q13 -4 14 9L3 4" fill="#d1832c"/>
    <path d="M-5 6Q-10 -13 0 -22Q10 -13 5 6Z" fill="#fff3cf"/>
    <circle cy="-8" r="3.7" fill="#163764" stroke="#97511c" stroke-width="1.5"/>
    <path d="M-3 7L0 16L3 7Z" fill="#ffcc51"/>
   </g>
   <path class="spark" d="M0 -21L3 -3L20 0L3 3L0 21L-3 3L-20 0L-3 -3Z" fill="#fff8c1"/>
  </svg>
 </div>
</template>
<style scoped>
.brass-cut{position:absolute;left:37%;top:18%;width:26%;aspect-ratio:1;pointer-events:none;filter:drop-shadow(0 3px 5px #02091380)}
.brass-cut svg{display:block;width:100%;height:100%}
.tooth{animation:cut-dial .55s ease-out backwards}
.old-glyph{animation:cut-hide .18s .1s ease-in both}
.new-glyph{animation:cut-reveal .26s .23s ease-out both}
.inlay{animation:cut-meet .42s calc(.07s + var(--stagger)) cubic-bezier(.35,.1,.13,1) both}
.inlay rect{rx:6.5px}
.inlay rect.square{rx:0}
.inlay rect.from-square:not(.square){animation:cut-round .4s .1s backwards}
.inlay rect.round.square{animation:cut-round .4s .1s reverse backwards}
.to-box:not(.from-box){animation:cut-fold .43s .09s both}
.from-box:not(.to-box){animation:cut-fold .43s .09s reverse both}
.to-box.from-box{transform:scaleY(.5) translateY(-14px)}
.lander{animation:cut-touch .46s .07s cubic-bezier(.2,.7,.36,1.13) backwards}
.spark{animation:cut-flash .24s .16s both;filter:drop-shadow(0 0 5px #ffbc55)}
@keyframes cut-round{from{rx:0}to{rx:6.5px}}
@keyframes cut-fold{from{transform:scaleY(1) translateY(0)}to{transform:scaleY(.5) translateY(-14px)}}
@keyframes cut-touch{from{transform:translate(25px,-44px) rotate(48deg) scale(.35);opacity:0}50%{opacity:1}}
@keyframes cut-flash{0%,100%{opacity:0;scale:.2}50%{opacity:.96;scale:1.18}}
@keyframes cut-dial{from{transform:rotate(-95deg)}}
@keyframes cut-hide{to{opacity:0;transform:rotate(-18deg) scale(.59)}}
@keyframes cut-reveal{from{opacity:0;transform:rotate(14deg) scale(.65)}}
@keyframes cut-meet{from{opacity:var(--start);transform:var(--origin)}to{opacity:var(--end);transform:var(--destination)}}
@media(prefers-reduced-motion:reduce){.brass-cut *{animation-duration:.001ms!important;animation-delay:0s!important}}
</style>
