<script setup lang="ts">
import Dashboard from './Dashboard.vue'
import PulianUniverse from '../web/.vitepress/theme/PulianUniverse.vue'
import '../web/.vitepress/theme/orbit-cursor.css'
const management=location.pathname==='/manage'
</script>
<template>
  <Dashboard v-if="management"/>
  <PulianUniverse v-else gate/>
</template>
<style>
*{box-sizing:border-box}
body{margin:0;font-family:"PingFang SC","Microsoft YaHei",sans-serif}
body:has(.pulian-universe){background:#050d1b}
.pulian-universe :is(button,input){padding:0}
.pulian-universe button{cursor:pointer}
</style>
