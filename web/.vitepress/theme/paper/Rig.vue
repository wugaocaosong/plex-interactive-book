<script setup lang="ts">
import {computed} from 'vue'
import {pose} from './hinges'
const props=defineProps<{open:number}>()
const joint=computed(()=>{
 const {run,rise}=pose(props.open).deck
 return [run*121,rise*121]
})
</script>
<template>
<svg aria-hidden="true" class="paper-struts" viewBox="0 0 800 200" preserveAspectRatio="none">
 <g v-for="x in [110,690]" :key="x" :transform="'translate('+x+' 165)'">
  <g v-for="sign in [-1,1]" :key="sign" :transform="'scale('+sign+' 1)'">
   <path v-for="(color,i) in ['#66421a','#e3b25b','#fff1c4','#a16928']" :key="color" :d="'M'+joint[0]+',0 L0,-'+joint[1]+' L'+joint[0]+',-'+(2*joint[1])" :stroke="color" :stroke-width="[9,7,4,1][i]" stroke-linejoin="round" fill="none"/>
   <circle v-for="h in [0,2]" :key="h" :cx="joint[0]" :cy="-joint[1]*h" r="4" fill="#ffe2a4" stroke="#815633" stroke-width="2"/>
  </g>
  <circle :cy="-joint[1]" r="7" fill="#183662" stroke="#edc075" stroke-width="3"/>
 </g>
</svg>
</template>
