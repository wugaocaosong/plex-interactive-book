<script setup lang="ts">
import { computed, useId } from 'vue'
import { lastStep, type cargoAt } from './merge-state'

const props = defineProps<{
  unfold: number
  step: number
  cargo: ReturnType<typeof cargoAt>
  wrong?: number
  paused: boolean
}>()
const emit = defineEmits<{pick:[index:number]}>()
const id = 'mg'+useId().replace(/[^a-zA-Z0-9_]/g, '')
const refTo = (item: string) => 'url(#'+id+item+')'
const position = (index: number) => {
  const {left, right, output} = props.cargo
  const slot = output.indexOf(index)
  if (slot >= 0) return [174 + slot*96, 421, .86]
  const lane = right.includes(index) ? 1 : 0
  const order = (lane ? right : left).indexOf(index)
  if (props.step === 0) return [245 + index * 91, 233, .88]
  const separate = props.step === 2 || (props.step === 3 && lane === 1)
  return [225 + lane*168 + order*(separate ? 78 : 61), 288 - order*(separate ? 105 : 87), 1]
}
const items = computed(() => [...props.cargo.values.keys()].map(i => {
  const [x,y,s] = position(i)
  return { i, x, y, s, selectable:props.cargo.options.includes(i) }
}).sort((a,b) => a.y-b.y))
</script>

<template>
  <svg class="mg-craft" :class="{stowed: paused, ready:step>0}" viewBox="0 0 870 535" xmlns="http://www.w3.org/2000/svg"
    :style="{ '--open': Math.max(0, Math.min(1, unfold)) }" role="group"
    aria-label="星舰货舱。左侧与右侧的货箱依次送入下方补给线。">
    <defs>
      <linearGradient :id="id+'paper'" x2=".33" y2="1">
        <stop stop-color="#fffdf5"/><stop offset=".44" stop-color="#f6e7d6"/>
        <stop offset=".78" stop-color="#d4bca0"/><stop offset="1" stop-color="#baa086"/>
      </linearGradient>
      <linearGradient :id="id+'white'" x2="1" y2=".7">
        <stop stop-color="#fffaf0"/><stop offset=".35" stop-color="#fff"/><stop offset=".55" stop-color="#eee6da"/><stop offset="1" stop-color="#ffeacd"/>
      </linearGradient>
      <linearGradient :id="id+'side'" x2=".1" y2="1">
        <stop stop-color="#7e6859"/><stop offset=".3" stop-color="#c5a17f"/>
        <stop offset=".7" stop-color="#87715d"/><stop offset="1" stop-color="#3e3340"/>
      </linearGradient>
      <linearGradient :id="id+'hold'" x2="0" y2="1">
        <stop stop-color="#202c45"/><stop offset=".65" stop-color="#7c634b"/><stop offset="1" stop-color="#ebdbbe"/>
      </linearGradient>
      <linearGradient :id="id+'blue'" x2=".5" y2="1">
        <stop stop-color="#4068bb"/><stop offset=".35" stop-color="#23488f"/>
        <stop offset="1" stop-color="#0e2851"/>
      </linearGradient>
      <linearGradient :id="id+'brass'" x2=".58" y2="1">
        <stop stop-color="#a76228"/><stop offset=".5" stop-color="#ffe0a0"/><stop offset="1" stop-color="#7f4117"/>
      </linearGradient>
      <linearGradient :id="id+'radiator'" x2="1" y2=".2">
        <stop stop-color="#122558"/><stop offset=".35" stop-color="#27447e"/>
        <stop offset=".5" stop-color="#47669d"/><stop offset="1" stop-color="#162e66"/>
      </linearGradient>
      <radialGradient :id="id+'ion'">
        <stop stop-color="#061832"/><stop offset=".45" stop-color="#0076ff"/>
        <stop offset=".59" stop-color="#6be8ff"/><stop offset=".65" stop-color="#0343c1"/>
        <stop offset=".85" stop-color="#071e4d"/><stop offset="1" stop-color="#0c1629"/>
      </radialGradient>
      <pattern :id="id+'mesh'" width="10" height="15" patternUnits="userSpaceOnUse">
        <path stroke="#aac0f1" fill="none" stroke-width=".9" d="M0 15V0H10"/>
        <path stroke="#f6e2ba" stroke-width=".3" d="M3 0V15M7 0V15"/>
      </pattern>
      <pattern :id="id+'hatch'" width="5" height="5" patternUnits="userSpaceOnUse">
        <path stroke="#624d3c" opacity=".44" stroke-width=".7" d="M0 5L5 0"/>
      </pattern>
      <g :id="id+'sun'">
        <path d="M-15-5H270V5H-15Z" :fill="refTo('brass')"/>
        <g v-for="i in 3" :key="i" :transform="'translate('+((i-1)*92)+' 0)'">
          <rect x="0" y="-47" width="88" height="94" rx="2" fill="#8a531b" stroke="#704321"/>
          <rect x="0" y="-50" width="88" height="94" rx="1" fill="#fde7b0" stroke="#a97842"/>
          <rect x="4" y="-48" width="80" height="90" :fill="refTo('radiator')"/>
          <rect x="4" y="-48" width="80" height="90" :fill="refTo('mesh')"/>
          <path fill="none" stroke="#e5cb9b" stroke-width="1.7" d="M44-49V43M4-18H84M4 12H84"/>
          <g v-for="y in [-45,-6,34]" :key="y" :transform="'translate(85 '+y+')'">
            <rect width="10" height="9" :fill="refTo('brass')" stroke="#754525" stroke-width=".8"/>
            <circle cx="5" cy="4" r="1.5" fill="#54432f"/>
          </g>
        </g>
      </g>
      <g :id="id+'booster'">
        <path d="M-5-43L71-65L98 3L9 42Z" :fill="refTo('side')" stroke="#645555"/>
        <path d="M-2-42L67-62L91-48L6-19Z" :fill="refTo('white')"/>
        <g fill="none" stroke="#403835" stroke-width="1.4">
          <path v-for="i in 6" :key="i" :transform="'translate('+(i*12)+' '+(-i*4)+')'" d="M0-42Q43-37 28 26L11 38"/>
        </g>
        <ellipse cx="0" cy="0" rx="35" ry="43" :fill="refTo('side')" stroke="#f8e3c3" stroke-width="3"/>
        <g fill="#37373c" stroke="#b9a286" stroke-width="1.4">
          <ellipse rx="29" ry="36"/>
          <g transform="scale(.82 1)">
            <path v-for="i in 14" :key="i" :transform="'rotate('+(i*360/14)+')'" d="M0-24L-7-35H2L4-24Z"/>
          </g>
        </g>
        <ellipse rx="23" ry="30" cx="4" cy="-1" :fill="refTo('ion')"/>
        <ellipse rx="14" ry="20" cx="6" cy="-1" stroke="#95fbff" fill="none" stroke-width="2"/>
        <ellipse rx="10" ry="15" cx="7" cy="-2" stroke="white" fill="none"/>
        <path d="M-35-11Q-27-45 2-43L7-33Q-21-34-24-11Z" :fill="refTo('paper')"/>
      </g>
      <g :id="id+'rail'">
        <path d="M4 365L135 190L256 186L121 365L121 381H2Z" :fill="refTo('side')"/>
        <path d="M5 364L139 182H253L119 364Z" :fill="refTo('paper')" stroke="#6b5549" stroke-width="2"/>
        <g transform="translate(15 356) skewX(-36)">
          <rect x="0" y="-169" width="100" height="169" :fill="refTo('white')"/>
          <path v-for="i in 15" :key="i" :transform="'translate(0 '+(-i*11)+')'" d="M0 0H100" stroke="#b69b83" stroke-width="1.3"/>
          <path stroke="#907658" stroke-width="4" d="M6 0V-169M96 0V-169"/>
        </g>
        <g v-for="x in [0,114]" :key="x" :transform="'translate('+x+' 0)'">
          <path d="M3 371V344L138 170V194Z" :fill="refTo('side')" stroke="#584736"/>
          <path d="M3 371V344L138 170L147 171L10 349V371Z" :fill="refTo('white')" stroke="#a9885e"/>
          <path d="M10 349L147 171L146 185L9 364Z" :fill="refTo('paper')" stroke="#ad8857"/>
          <path v-for="i in 6" :key="i" :transform="'translate('+(i*20)+' '+(-i*26)+')'" d="M3 345V336L10 327L18 328V346L10 357V344Z"
            :fill="i%2?refTo('white'):refTo('brass')" stroke="#ab8556" stroke-width="1"/>
        </g>
        <path d="M1 367L120 368V377L1 376Z" :fill="refTo('white')"/>
        <path v-for="i in 8" :key="i" :transform="'translate('+(i*12)+' 0)'" d="M0 376L8 369H14L6 376Z" fill="#325192"/>
      </g>
      <g :id="id+'screw'">
        <circle r="4.5" :fill="refTo('brass')" stroke="#7a5735"/><circle r="1.5" fill="#423327"/>
      </g>
      <g :id="id+'crate'">
        <path d="M-35-29L-16-45H51L35-29Z" fill="#5276b4" stroke="#1d3264"/>
        <path d="M35-29L51-45V11L35 29Z" fill="#152d5b" stroke="#091f37"/>
        <path d="M36-23L49-36V10L36 23Z" fill="#244472" stroke="#7188ac"/>
        <rect x="-35" y="-29" height="58" width="70" rx="4" :fill="refTo('blue')" stroke="#081f54" stroke-width="1.8"/>
        <rect x="-30" y="-24" height="48" width="60" rx="5" fill="none" stroke="#6d8dc2"/>
        <path d="M-30-29L-12-44H-6L-23-29ZM23-29L41-44H47L30-29Z" :fill="refTo('white')"/>
        <g v-for="x in [-34,25]" :key="x">
          <g v-for="y in [-29,20]" :key="y" :transform="'translate('+x+' '+y+')'">
            <rect height="9" width="9" rx="1" :fill="refTo('paper')" stroke="#815e3f"/>
            <circle r="1.3" cx="4.5" cy="4.5" fill="#745336"/>
          </g>
        </g>
      </g>
    </defs>
    <!-- Ground shadow, ink registration marks and a small plan view -->
    <g fill="none" stroke="#295592" stroke-width="1.2" opacity=".57">
      <path d="M610 508H860V354M707 372V502M617 449H851" stroke-dasharray="6 4"/>
      <circle cx="737" cy="437" r="60" stroke-dasharray="4 4"/>
      <path d="M635 439L718 424L772 384L797 383L773 424L819 429V445L773 450L797 491L772 490L718 450Z"/>
      <path d="M650 438L734 431H809V444H734L650 438M705 426V447M717 425V450M732 420V454M760 392V480M774 424V450M795 430V445"/>
      <path v-for="i in 12" :key="i" :transform="'translate('+(634+i*17)+' 0)'" d="M0 508V499"/>
    </g>
    <g class="mg-lift">
      <path class="mg-cast" d="M65 469L176 350L106 241L280 198L127 59L177 31L415 149L837 35L663 259L841 352L759 381L584 308L473 455Z"/>
      <!-- Solar panels have independent hinges and copper connecting bars. -->
      <g transform="matrix(-1 -.41 .52 -.46 407 143)"><use :href="'#'+id+'sun'" class="mg-solar"/></g>
      <g transform="matrix(.84 .59 -.96 .39 604 196)"><use :href="'#'+id+'sun'" class="mg-solar"/></g>
      <path d="M270 164L91 142L189 232L418 188Z" :fill="refTo('paper')" stroke="#766151" stroke-width="3"/>
      <path d="M357 156L120 144L168 177L318 192Z" :fill="refTo('white')" stroke="#213967" stroke-width="2"/>
      <path d="M276 145L157 140L163 147L312 157ZM313 125L234 128L190 153L281 151Z" :fill="refTo('blue')"/>
      <!-- Tapered bridge and cockpit. -->
      <g transform="translate(539 145) rotate(-20)">
        <path d="M0-73Q139-76 223-42Q317-19 346 0Q318 21 231 44Q140 76 0 76Z" :fill="refTo('side')" stroke="#142442" stroke-width="3"/>
        <path d="M0-71Q132-74 224-41Q318-21 345-1L249 12L163 17L50 21L0 13Z" :fill="refTo('white')"/>
        <path d="M76 20L201 14L301 8L262 27L157 52L80 51Z" :fill="refTo('paper')" stroke="#5f5548"/>
        <path d="M54-44L99-66L160-59L125-43Z" :fill="refTo('blue')"/>
        <path d="M138-40L181-54L248-34L295-10L216-7Z" fill="#081d3a" stroke="#144785" stroke-width="3"/>
        <path d="M153-40L224-31L263-16L216-16Z" fill="#2563aa"/>
        <path d="M173-50L206-9M220-42L243-8M250-32L274-10" fill="none" stroke="#f0dfc8" stroke-width="4"/>
        <path d="M94-18L146-23L165-11L107-2ZM161 28L252 15L229 28L163 40ZM312-12L346 0L313 10Z" :fill="refTo('blue')"/>
        <path d="M0-18L34-36L91-34L111 15L67 26L0 24Z" :fill="refTo('paper')" stroke="#514c49"/>
        <path d="M0-19L77-30L103 4L0 9Z" :fill="refTo('white')"/>
        <g stroke="#7c6c66" stroke-width="1.2" fill="none">
          <path d="M53-71L84-51L130-49L139-11L132 33L145 61M177-56L155-37L194-6L184 16M258-30L293-10L300 10M230-37L237-29M267 13L259 30M77 52L125 50L130 40M35-19L46-3L91-3"/>
          <path v-for="n in 6" :key="n" :transform="'translate('+(172+n*12)+' 0)'" d="M0 20V25"/>
        </g>
        <path d="M42-62Q123-29 83 55L45 71L29 45Z" :fill="refTo('brass')" stroke="#8e6432" stroke-width="2"/>
        <ellipse cx="18" rx="60" ry="74" :fill="refTo('side')" stroke="#122643" stroke-width="2"/>
        <ellipse cx="12" rx="57" ry="68" fill="#06234d" stroke="#b6b1a7" stroke-width="3"/>
        <ellipse cx="14" rx="50" ry="60" fill="none" stroke="#048aff" stroke-width="9"/>
        <ellipse cx="14" rx="50" ry="60" fill="none" stroke="#b3f7ff" stroke-width="5" stroke-dasharray="8 2"/>
        <ellipse cx="7" rx="40" ry="52" :fill="refTo('hold')" stroke="#dcbe87" stroke-width="4"/>
      </g>
      <!-- A layered cutaway with doubled hull edges, ribs, locks and bay doors -->
      <path d="M390 93L478 68L547 85L574 128L577 187L547 261L507 342L161 358L111 303L119 203L236 130Z" :fill="refTo('hold')" stroke="#735538" stroke-width="4"/>
      <path d="M474 82L542 95L562 136L563 194M463 95L524 101L548 138L547 185M408 105L459 111L468 171" fill="none" stroke="#b48b56" stroke-width="4"/>
      <path d="M464 101L431 113L404 131L474 122L531 132L513 109Z" :fill="refTo('side')" stroke="#bea174"/>
      <path d="M509 96L523 113L545 105L530 89Z" fill="#fbf0d6"/>
      <path d="M494 112L508 135M470 117L488 136M451 121L463 138" fill="none" stroke="#3f72ab" stroke-width="6"/>
      <path d="M548 148L560 183L494 314L159 328L172 258L198 245L237 262L476 187Z" :fill="refTo('hatch')"/>
      <path d="M167 330L469 325L553 205L519 273L461 340L162 348Z" :fill="refTo('white')" stroke="#937150" stroke-width="2"/>
      <g v-for="i in 2" :key="i" :transform="'translate('+(i*165-2)+' 280)'">
        <path d="M9 66H116L131 17L36 18Z" :fill="refTo('side')"/>
        <path d="M4 44H111L142 6L31 7Z" fill="#e5d5bb" stroke="#89684a"/>
        <path d="M10 39H105L128 10H32Z" fill="#345587"/>
        <path d="M11 27H112M40 10L20 37M112 10L94 37M67 10L49 38M88 10L69 38" fill="none" stroke="#b6c3cd"/>
        <path d="M6 44H114L112 49H8Z" fill="#c4b395"/>
        <path v-for="n in 9" :key="n" :transform="'translate('+(n*10)+' 0)'" d="M0 57H6" stroke="#dfb368" stroke-width="5"/>
      </g>
      <path d="M139 194L253 122L466 66L530 69L569 85L429 110L224 177Z" :fill="refTo('white')" stroke="#4b4752" stroke-width="2"/>
      <path d="M187 188L233 155L401 115L511 84L473 116L261 163Z" :fill="refTo('blue')"/>
      <path v-for="x in [235,283,331,379,427]" :key="x" :transform="'translate('+x+' '+(113-(x-235)*.25)+')'"
        d="M0 80L30 56L54 48L53 54L29 66L12 83L12 162L1 169Z" :fill="refTo('paper')" stroke="#927354" stroke-width="1"/>
      <g class="mg-door-left">
        <path d="M194 174L305 86L543 9L520 80Z" :fill="refTo('side')" stroke="#5f4d38" stroke-width="2"/>
        <path d="M194 165L297 80L549 4L523 68L385 110Z" :fill="refTo('white')" stroke="#655242" stroke-width="2"/>
        <path d="M218 151L310 83L498 26L479 44L307 96L240 148Z" :fill="refTo('blue')"/>
        <path d="M341 74L296 133M402 53L376 114M455 38L440 94M495 28L481 84" fill="none" stroke="#9e815e" stroke-width="1"/>
        <path d="M285 114L371 89L382 61L318 80ZM431 50L539 19L520 60L413 89Z" fill="#d5c4af" stroke="#806752"/>
        <path d="M320 83L379 65L369 87L297 110Z" :fill="refTo('hatch')"/>
        <use v-for="i in 5" :key="i" :href="'#'+id+'screw'" :x="247+i*49" :y="144-i*15"/>
      </g>
      <path d="M134 227L163 178L279 146L238 208L131 261Z" :fill="refTo('paper')" stroke="#504336" stroke-width="2"/>
      <path d="M116 314L3 492L53 472L203 342Z" :fill="refTo('white')" stroke="#292f3d" stroke-width="2"/>
      <path d="M8 489L63 446L124 355L70 420Z" :fill="refTo('blue')"/>
      <path d="M35 472L91 395L114 389L70 445ZM57 461L102 404L133 387" fill="none" stroke="#a78966"/>
      <use :href="'#'+id+'booster'" x="70" y="218"/>
      <use :href="'#'+id+'booster'" x="69" y="309"/>
      <path d="M88 172L167 119L274 118L238 151L155 163L104 215L77 208Z" :fill="refTo('white')" stroke="#966f52"/>
      <path d="M97 167L158 129L178 131L125 166Z" :fill="refTo('blue')"/>
      <path d="M106 205L140 172L164 173L133 224L125 343H101Z" :fill="refTo('paper')" stroke="#65533e"/>
      <path d="M110 218L123 203L114 330H105Z" fill="#163874"/>
      <g v-for="i in 7" :key="i" :transform="'translate(122 '+(181+i*20)+')'">
        <path d="M0 0L63-9L37 24L13 20Z" :fill="refTo('side')" stroke="#584b3f"/>
        <path d="M0 0L64-11L80-5L24 11Z" :fill="refTo('white')" stroke="#b59570"/>
      </g>
      <path d="M507 360L601 216L629 198L540 454L519 426Z" :fill="refTo('white')" stroke="#896a4c"/>
      <path d="M521 394L530 431L542 393L541 350Z" fill="#15376d"/>
      <g class="mg-door-right">
        <path d="M539 279L588 152L682 184L575 332Z" :fill="refTo('side')" stroke="#523e2f" stroke-width="2"/>
        <path d="M535 280L590 128L690 169L659 243L586 326Z" :fill="refTo('white')" stroke="#715846" stroke-width="2"/>
        <path d="M548 275L592 138L630 155L605 248L559 289ZM610 249L636 155L679 174L658 222L593 304L571 290Z"
          fill="#ecdfcc" stroke="#87766e"/>
        <path d="M552 274L579 208L600 201L575 268L563 288ZM650 166L674 176L667 193L645 188Z" :fill="refTo('blue')"/>
        <use v-for="i in 4" :key="i" :href="'#'+id+'screw'" :x="589+i*18" :y="310-i*23"/>
      </g>
      <g v-for="x in [166,334]" :key="x" :transform="'translate('+x+' 0)'">
        <path d="M58 284L58 173L90 140H191L211 165V221L195 233V172L188 166H96L76 180V271Z" :fill="refTo('side')" stroke="#45382f" stroke-width="2"/>
        <path d="M55 276L55 173L89 135H195L211 162V218L201 221V166L188 148H94L66 177V268Z" :fill="refTo('white')" stroke="#967253" stroke-width="2"/>
        <path d="M89 155L71 179V218M192 157L198 173V223M138 151V215" fill="none" stroke="#997750" stroke-width="3"/>
        <g :class="{'mg-lane':true,'mg-away':step===0}">
          <path d="M-10 412L105 366M-8 364L101 412" stroke="#88643e" stroke-width="13"/>
          <path d="M-10 409L105 363M-8 361L101 409" stroke="#efdbc2" stroke-width="9"/>
          <use :href="'#'+id+'screw'" x="47" y="386"/>
          <use :href="'#'+id+'rail'"/>
        </g>
      </g>
      <g class="mg-loader" :class="{deployed:step===0}">
        <g v-for="i in [0,1]" :key="i" :transform="'translate('+(212+i*193)+' 0)'">
          <path d="M8 357L117 272M8 272L117 357" stroke="#836246" stroke-width="16"/>
          <path d="M8 354L117 269M8 269L117 354" stroke="#fff2d8" stroke-width="10"/>
          <circle cx="61" cy="313" r="11" :fill="refTo('brass')" stroke="#70503a"/>
          <use :href="'#'+id+'screw'" x="61" y="313"/>
        </g>
        <path d="M175 270H591L631 211H225Z" :fill="refTo('white')" stroke="#704d3a" stroke-width="2"/>
        <path d="M175 270H591V283H175Z" :fill="refTo('paper')" stroke="#704d3a"/>
        <path d="M188 274H576" stroke="#254481" stroke-width="4" stroke-dasharray="9 4"/>
      </g>
    </g>

    <g class="mg-tray">
      <path d="M78 488H533L596 439L544 411H145L65 475Z" fill="#5b473f" opacity=".25"/>
      <path d="M82 475L150 394H555L512 473Z" :fill="refTo('paper')" stroke="#7a573c" stroke-width="2"/>
      <path d="M110 460L154 405H531L505 460Z" :fill="refTo('white')" stroke="#b29169" stroke-width="2"/>
      <path v-for="i in 4" :key="i" :transform="'translate('+(i*96)+' 0)'" d="M25 453L58 414H132L106 453Z"
        fill="none" stroke="#577197" stroke-width="1.7" stroke-dasharray="5 3"/>
      <path d="M81 470H514V483H81Z" :fill="refTo('side')" stroke="#70583c"/>
      <path d="M93 470H498V479H93Z" :fill="refTo('white')"/>
      <path v-for="i in 22" :key="i" :transform="'translate('+(95+i*17)+' 0)'" d="M0 478L7 471H16L9 478Z" fill="#345087"/>
      <g v-for="x in [82,497]" :key="x" :transform="'translate('+x+' 0)'">
        <path d="M0 480V436L50 379H66V408L13 480Z" :fill="refTo('side')" stroke="#886546"/>
        <path d="M0 480V432L46 376H60L16 435V480Z" :fill="refTo('white')" stroke="#ac8155"/>
        <path d="M2 440H12V476H2Z" fill="#254777"/>
        <use :href="'#'+id+'screw'" x="7" y="449"/>
      </g>
      <g v-if="step>=4 && step<8">
        <path v-for="(x,i) in [219,390]" :key="x" :transform="'translate('+x+' 0)'"
          :opacity="i ? (cargo.right.length ? 1 : 0) : (cargo.left.length ? 1 : 0)"
          :d="i?'M8 380L-7 405L-9 395L-19 397Z':'M-8 380L7 405L9 395L19 397Z'" fill="#184496"/>
      </g>
      <text x="309" y="514" text-anchor="middle" fill="#193c71" font-size="21" font-weight="600">{{ step===lastStep ? '补给线就绪' : '归并输出' }}</text>
    </g>
    <g class="mg-lift">
      <g v-for="box in items" :key="box.i" class="mg-box" :class="{choice:box.selectable,mistake:wrong===box.i}"
        :style="{transform:'translate('+box.x+'px,'+box.y+'px) scale('+box.s+')'}"
        :role="box.selectable?'button':undefined" :tabindex="box.selectable ? 0 : undefined"
        :aria-label="(box.selectable ? '移出货箱 ' : '货箱 ')+cargo.values[box.i]"
        @click="box.selectable && emit('pick',box.i)"
        @keydown.enter.prevent="box.selectable && emit('pick',box.i)"
        @keydown.space.prevent="box.selectable && emit('pick',box.i)">
        <g class="mg-inner">
          <ellipse cx="2" cy="30" rx="44" ry="10" fill="#34200b" opacity=".34"/>
          <use :href="'#'+id+'crate'"/>
          <rect v-if="box.selectable" class="mg-highlight" x="-35" y="-29" height="58" width="70" rx="4"/>
          <text y="15" x="0" fill="#fffdf2" text-anchor="middle" font-size="46" font-weight="bold" font-family="Georgia, serif">{{cargo.values[box.i]}}</text>
        </g>
      </g>
    </g>
  </svg>
</template>

<style scoped>
.mg-craft { width:100%; height:100%; overflow:visible; pointer-events:none; }
.mg-cast { fill:#58351d; opacity:.28; transform:translate(-6px,16px); filter:blur(10px); }
.mg-lift {
  transform-origin:340px 421px;
  transform:perspective(1050px) rotateX(calc((1 - var(--open))*-73deg)) translateY(calc((1 - var(--open))*40px));
  opacity:var(--open)
}
.mg-solar {transform:perspective(760px) rotateY(calc((1 - var(--open))*78deg)) scaleX(calc(.1 + .9*var(--open)))}
.mg-craft {--door:.68}
.mg-craft.ready {--door:1}
.mg-door-left,.mg-door-right {transition:transform .55s cubic-bezier(.3,.68,.24,1)}
.mg-door-left {transform-origin:375px 95px;transform:perspective(880px) rotateX(calc((var(--open)*var(--door) - 1)*110deg))}
.mg-door-right {transform-origin:565px 230px;transform:perspective(880px) rotateY(calc((1 - var(--open)*var(--door))*105deg))}
.mg-lane,.mg-loader,.mg-box {transition:transform .55s cubic-bezier(.3,.68,.24,1),opacity .45s}
.mg-away {transform:translate(76px,-102px);opacity:.06}
.mg-loader {opacity:0;transform:translate(39px,-58px)}
.mg-loader.deployed {opacity:1;transform:translate(0)}
.mg-tray {opacity:var(--open)}
.mg-inner {transition:transform .18s}
.mg-box.choice {pointer-events:auto;cursor:pointer;outline:none}
.mg-box.choice:is(:hover,:focus-visible) .mg-inner {transform:translateY(-8px)}
.mg-highlight {fill:#0973f35f;stroke:#77eaff;stroke-width:3px}
.mg-box.mistake .mg-highlight {fill:#80370066;stroke:#ffc977}
.mg-box:focus-visible .mg-highlight {stroke:#ffd27f;stroke-width:6px}
.mg-craft.stowed :is(.mg-door-left,.mg-door-right) {transition:none}
@media(prefers-reduced-motion:reduce) {
  .mg-lane,.mg-loader,.mg-box,.mg-inner,.mg-door-left,.mg-door-right {transition:none}
}
</style>
