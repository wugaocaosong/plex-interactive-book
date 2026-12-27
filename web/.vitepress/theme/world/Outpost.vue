<script setup lang="ts">
defineProps<{kind:string}>()
</script>
<template>
<svg class="ow-outpost" viewBox="0 0 64 44" aria-hidden="true">
 <g fill="#f8d190" stroke="#7e4c10" stroke-width="1.5">
  <path d="M4 41Q26 32 59 41Z"/>
  <g v-if="kind==='泊位'">
    <g v-for="n in 3" :key="n" :transform="'translate('+(17*n-8)+' 0)'"><path d="M0 37V14H13V37ZM0 23H13"/><circle class="ow-blink" :style="{animationDelay:n*.45+'s'}" fill="#fff4cb" cx="6" cy="9" r="4"/></g>
  </g>
  <g v-else-if="kind==='电梯'">
    <path d="M25 39V6H38V39M14 6H49L44 1H19Z"/>
    <g class="ow-elevator"><rect x="21" y="11" width="21" height="14" rx="3" fill="#fff5c8"/><path d="M31 11V25"/></g>
  </g>
  <g v-else-if="kind==='运输舰'||kind==='航线'">
   <g class="ow-carrier">
    <path d="M4 29H41L45 21L59 26L48 37H10Z"/>
    <path d="M9 27V17H38V27ZM18 17V27M28 17V27" fill="#fff5cd"/>
    <path d="M3 31H-5M4 35H-1" stroke="#ffe0a2"/>
   </g>
  </g>
  <g v-else-if="kind==='星门'"><path fill-rule="evenodd" d="M12 40V26A20 20 0 0 1 52 26V40H44V26A12 12 0 0 0 20 26V40Z"/><path d="M9 22H25M39 22H55M32 3L36 12L32 16L28 12Z" fill="#fff4cd"/></g>
  <g v-else-if="kind==='雷达'||kind==='天线'"><path d="M17 39L26 18H32L42 39Z"/><g class="ow-scan"><path d="M9 18Q32 48 51 5Z" fill="#fff1ca"/><path d="M31 24L25 6" stroke="#ffe5a0" stroke-width="3"/><circle cx="25" cy="6" r="4"/></g></g>
  <g v-else-if="kind==='吊臂'||kind==='吊桥'"><path d="M15 40V7H23V40ZM6 9H54L43 4H9Z"/><g class="ow-arm"><path d="M44 7V22" stroke="#ffe0a7" stroke-width="2"/><rect x="38" y="22" width="12" height="12" fill="#fff0c7"/></g></g>
  <g v-else-if="kind==='着陆台'||kind==='天文台'"><path d="M11 40V23A21 21 0 0 1 53 23V40Z"/><path d="M6 24H58M24 40V28A8 8 0 0 1 40 28V40" fill="#213961" stroke-width="3"/><path d="M13 19H52M33 3V19"/></g>
  <g v-else><path d="M21 40L30 8H34L44 40Z"/><path d="M24 30H40M27 23H37M30 16H34"/><circle class="ow-blink" cx="32" cy="8" r="6" fill="#fff1b7"/></g>
 </g>
</svg>
</template>
