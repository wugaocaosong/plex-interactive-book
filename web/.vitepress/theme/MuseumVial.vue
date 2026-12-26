<script setup lang="ts">
import {computed} from 'vue'
import BottleWorld from './BottleWorld.vue'
const props=defineProps<{index:number}>()
// The sheet has one row of original dioramas and a second row of the new demonstration set.
const sprites=[0,4,9,12,6,7,13,14]
const cell=computed(()=>sprites.indexOf(props.index))
const frame=computed(()=>Math.max(cell.value,0))
</script>
<template>
  <span class="museum-vial" :class="'exhibit-'+index" aria-hidden="true">
    <span class="museum-sprite" :style="{backgroundPosition:(frame%4*100/3)+'% '+(frame>3?100:0)+'%'}"></span>
    <span v-if="cell<0" class="museum-extra"><BottleWorld :index="index"/></span>
    <svg v-else viewBox="0 0 384 512" class="museum-motion">
      <g v-if="index===0">
        <path v-for="(p,n) in [[99,306],[196,288],[294,310]]" :key="n" :transform="'translate('+p.join(' ')+')'" :style="{'--beat':n*.7+'s'}" class="museum-flash" d="M0 -41 5 -5 29 0 5 5 0 41 -5 5 -29 0 -5 -5Z"/>
      </g>
      <g v-if="index===4">
        <ellipse cx="193" cy="291" rx="125" ry="75" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="7 664" class="museum-run" pathLength="671"/>
        <ellipse cx="193" cy="290" rx="53" ry="24" class="museum-turn" fill="none" stroke="currentColor" stroke-width="4"/>
      </g>
      <g v-if="index===9">
        <path class="museum-tail" d="M144 287 46 311 121 284 67 297 126 273Z"/>
        <path class="museum-run" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="15 660" d="M100 208 Q240 130 302 246 Q304 293 265 322 Q98 383 100 208Z" pathLength="675"/>
      </g>
      <g v-if="index===12">
        <path class="museum-pulse" d="M165 218H222L232 287H151Z" opacity=".65"/>
        <g class="museum-charge"><circle v-for="i in 5" :cx="156+i*12" :cy="298-i*4" r="4" :key="i" /></g>
      </g>
      <g v-if="index===6">
        <ellipse cx="194" cy="364" rx="100" ry="19" stroke="currentColor" stroke-width="5" fill="none" class="museum-beam"/>
        <path class="museum-pulse" d="M185 302H207L215 374H173Z"/>
      </g>
      <g v-if="index===7">
        <ellipse class="museum-turn" cx="196" cy="198" rx="118" ry="41" fill="none" stroke="currentColor" stroke-width="4" stroke-dasharray="50 22"/>
        <circle class="museum-pulse" cx="196" cy="198" r="28"/>
      </g>
      <g v-if="index===13">
        <path class="museum-flash" d="M196 182 201 264 248 269 201 274 196 313 191 274 140 269 191 264Z"/>
        <path class="museum-ray" d="M196 311 300 354 M196 311 84 355 M196 311 196 388" fill="none" stroke="currentColor" stroke-width="6" stroke-dasharray="150"/>
      </g>
      <g v-if="index===14">
        <path class="museum-tail" d="M328 262 370 239 338 260 362 253 321 272Z"/>
        <path class="museum-fall" stroke="currentColor" fill="none" stroke-width="3" d="M133 142 196 132 M167 192 198 184 M261 319 306 307"/>
      </g>
    </svg>
    <span class="museum-glint"></span>
  </span>
</template>
<style>
.museum-vial{display:block;position:relative;height:100%;aspect-ratio:3/4;margin:auto;filter:drop-shadow(0 8px 6px #0b02067f);transition:filter .35s}
.museum-vial:before{content:"";position:absolute;inset:auto -3% 2%;height:13%;background:radial-gradient(ellipse,#100601 27%,transparent 69%)}
.museum-sprite,.museum-motion{position:absolute;inset:0;height:100%;width:100%;display:block}
.museum-sprite{background-image:url(./exhibits.webp);background-size:400% 200%}
.museum-glint{position:absolute;inset:16% 11% 14%;overflow:hidden;border-radius:47% 47% 15% 15% / 31% 31% 11% 11%}
.museum-glint:after{content:"";position:absolute;inset:0;background:linear-gradient(117deg,transparent 35%,#fff9d766 43%,transparent 47%,#fffac94a 49%,transparent 51%);transform:translateX(-110%)}
.museum-extra{position:absolute;inset:21% 14% 15%;background:radial-gradient(circle at 50% 60%,#214279,#061731 70%);border-radius:46% 46% 12% 12%;box-shadow:inset 0 0 18px #c2e2ff99}
.reader .ar-root .ar-bottle .museum-extra .bottle-world{width:69%;left:16%;top:26%;filter:sepia(.85) saturate(2)}
.museum-motion{color:#fff6b5;fill:currentColor;opacity:.15;filter:drop-shadow(0 0 6px #ffbf39) drop-shadow(0 0 2px #ff9001);transition:opacity .35s}
.ar-bottle:is(:hover,:focus-visible,.approaching) .museum-motion{opacity:1}
.ar-bottle:is(:hover,:focus-visible,.approaching) .museum-vial{filter:drop-shadow(0 1px 14px #efae5077)}
@media(prefers-reduced-motion:no-preference){
.ar-bottle:is(:hover,:focus-visible,.approaching) .museum-glint:after{animation:mu-reflect 1s ease-out}
.museum-motion :is(path,ellipse,circle,g){transform-origin:center;transform-box:fill-box}
.museum-motion .museum-pulse{animation:mu-beat 1s infinite alternate}
.museum-motion .museum-flash{animation:mu-beat 1.05s ease-in-out var(--beat,0s) infinite alternate}
.museum-motion .museum-turn{animation:mu-turn 4s linear infinite}
.museum-motion .museum-run{animation:mu-orbit 2.5s linear infinite}
.museum-motion .museum-tail{animation:mu-flare .35s ease-out infinite alternate}
.museum-motion .museum-charge{animation:mu-lift 1.25s infinite}
.museum-motion .museum-fall{animation:mu-drift .8s linear infinite}
.museum-motion .museum-beam{animation:mu-ring 1.45s infinite}
.museum-motion .museum-ray{animation:mu-pulse 1.3s infinite alternate}
.ar-bottle:not(:hover,:focus-visible,.approaching) .museum-motion *{animation-play-state:paused}
}
@keyframes mu-reflect{to{transform:translateX(110%)}}
@keyframes mu-beat{0%{scale:.38;opacity:.16}90%,100%{scale:1.1;opacity:1}}
@keyframes mu-turn{to{rotate:360deg}}
@keyframes mu-orbit{to{stroke-dashoffset:-675}}
@keyframes mu-flare{from{opacity:.2;scale:.67}to{opacity:.91;scale:1.14}}
@keyframes mu-lift{to{translate:0 -48px;opacity:0}}
@keyframes mu-drift{0%{opacity:0;translate:-90px 27px}50%{opacity:1}100%{opacity:0;translate:32px -10px}}
@keyframes mu-ring{from{scale:.1}to{scale:1.27;opacity:0}}
@keyframes mu-pulse{from{stroke-dashoffset:150}to{stroke-dashoffset:0}}
</style>
