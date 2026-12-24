<script setup lang="ts">
defineProps<{index:number}>()
const paths=[
'M50 7 60 40 93 50 60 60 50 93 40 60 7 50 40 40Z M50 7V93 M7 50H93',
'M16 76 36 55 22 39 65 23 82 9 M64 9H82V28 M56 58 74 77 M74 58 56 77',
'M12 10V85H92 M16 79 83 12 M17 78Q70 78 80 9 M16 62Q32 20 88 19',
'M12 22 50 5 88 22 50 40Z M12 22V67L50 88 88 67V22 M50 40V88 M12 45 50 65 88 45',
'M4 20H96V40H4Z M27 20V40 M50 20V40 M73 20V40 M10 64H29V82H10Z M29 73H70 M60 63 70 73 60 83 M70 64H89V82H70Z',
'M8 12V80H42V12 M9 34H42 M9 58H42 M55 20H90 M55 42H90 M55 64H90 M72 8V83 M63 72 72 83 81 72',
'M9 15 62 72 M10 46 62 15 M10 77 62 43 M62 5H92V25H62Z M62 33H92V53H62Z M62 63H92V83H62Z',
'M50 9 27 43 11 76 M27 43 40 76 M50 9 73 43 58 76 M73 43 90 76',
'M50 8 90 78H10Z M23 54H77 M36 32H64 M50 32V54 M36 54V78 M64 54V78',
'M15 30 48 8 85 29 75 79 25 80Z M15 30 75 79 48 8 25 80 85 29',
'M67 64 91 89 M72 40A32 32 0 1 0 8 40A32 32 0 1 0 72 40 M25 40H55 M40 25V55',
'M10 80V65H23V80Z M33 80V53H46V80Z M56 80V31H69V80Z M79 80V9H92V80Z',
'M9 12 27 45 50 80 73 45 91 12 M41 12 27 45 M59 12 73 45 M40 73 50 80 60 73',
'M8 83V13H89V80H37V36H68V58H56 M46 47 56 58 46 69',
'M6 83H25V64H44V45H63V26H82V7 M8 65Q35 8 70 11 M60 4 70 11 60 20',
'M15 12 31 35 50 61 84 16 M31 35 12 65 M40 82H85 M54 71H85 M69 60H85',
'M50 26Q28 10 7 17V77Q28 70 50 86Q72 70 93 77V17Q72 10 50 26V86 M16 36 39 42 M16 50 39 56 M61 42 84 36 M61 56 84 50'
]
</script>
<template><svg class="bottle-world" viewBox="0 0 100 100" aria-hidden="true" :style="{color:'hsl('+(index*39+180)%360+' 96% 76%)'}">
<circle cx="50" cy="50" r="49" fill="#03122c" opacity=".92"/>
<path :d="paths[index]" stroke="currentColor" stroke-width="4" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
<circle r="5" fill="white"><animateMotion :dur="(4+index%4)+'s'" repeatCount="indefinite" :path="paths[index]"/></circle>
</svg></template>
<style>
.reader .lab-canopy .bottle-world{position:absolute;inset:39% 29% auto;width:42%;filter:drop-shadow(0 0 10px currentColor);transition:scale .4s}
.reader .lab-canopy button:is(:hover,:focus-visible) .bottle-world{scale:1.18}
@media(prefers-reduced-motion:reduce){.bottle-world circle:last-child{display:none}}
</style>