<script setup lang="ts">
import OrbitLoader from "./OrbitLoader.vue";
import {ref,computed,watch,onMounted,onBeforeUnmount,defineAsyncComponent,onErrorCaptured,nextTick} from 'vue';
import StarDust from './StarDust.vue';
import {useRouter} from 'vitepress';
import {readStore} from './storage';
import {togglePet,petHost} from './pet-host';
import {library} from './library';
import {getLearning} from './learning-store';
import {revealReader} from './galaxy-transition';
import type {ReadingLocator,BookManifest} from './types';
import type {GalaxyPhase,SceneLabel} from './galaxy-engine';
const Scene=defineAsyncComponent(()=>import('./GalaxyScene.vue')),router=useRouter();
const arrival=ref(false),highlight=ref('')
let arrivalTimer:ReturnType<typeof setTimeout>|undefined
function arrived(){
 sceneReady.value=true
 if(reduced.value||phase.value!=='galaxy')return
 arrival.value=true
 arrivalTimer=setTimeout(finishArrival,2100)
}
function finishArrival(){
 if(!arrival.value)return
 arrival.value=false
 clearTimeout(arrivalTimer)
 scene.value?.settle()
}
const scene=ref<{settle:()=>void;reset:()=>void;hover:(id:string)=>void;pulse:(id:string)=>void}>(),initializing=ref(true),phase=ref<GalaxyPhase>('galaxy'),simple=ref(true),active=ref(true),failed=ref(false),sceneReady=ref(false),resume=ref(''),reduced=ref(false),labels=ref<SceneLabel[]>([]),notice=ref('');
const fallback=computed(()=>simple.value||failed.value),book=library.books[0];let timer:ReturnType<typeof setTimeout>|undefined,disposed=false,query:MediaQueryList|undefined,motionOverride=false;
const loadingScene=computed(()=>initializing.value || (!fallback.value && !sceneReady.value));
watch(reduced,v=>{if(v)finishArrival()})
function background(){active.value=!document.hidden;}
function preference(){reduced.value=!!query?.matches&&!motionOverride;}
function labelStyle(id:string,i:number){const p=labels.value.find(l=>l.id===id);const defaults=[[71,51],[25,70],[40,31],[64,25],[86,35],[88,73],[48,81]];const x=p?.x??defaults[i][0],y=p?.y??defaults[i][1];return {left:`${Math.max(i===0?28:8,Math.min(i===0?81:92,x))}%`,top:`${Math.max(12,Math.min(82,y))}%`,visibility:!fallback.value&&p&&!p.visible?'hidden' as const:'visible' as const};}
async function showBook(){clearTimeout(timer);phase.value='book';await nextTick();document.querySelector<HTMLButtonElement>('.enter-book')?.focus({preventScroll:true});}
watch(phase,value=>{petHost.bottomInset=value==='book'?160:0;});
onBeforeUnmount(()=>{petHost.bottomInset=0;});
function hover(id:string){scene.value?.hover(id);}
function choose(id='plex-programming'){finishArrival();if(phase.value!=='galaxy')return;if(id!=='plex-programming'){scene.value?.pulse(id);notice.value=(library.books.find(b=>b.id===id)?.title||'') + ' · 筹备中';return;}notice.value='';if(reduced.value||fallback.value){void showBook();return;}phase.value='approaching';timer=setTimeout(()=>void showBook(),1500);}
function enter(){if(phase.value!=='book'||(!fallback.value&&!sceneReady.value))return;phase.value='opening';timer=setTimeout(()=>void revealReader(()=>router.go(`${book.entry!}?view=3d`),reduced.value),reduced.value?0:700);}
function skip(){clearTimeout(timer);if(phase.value==='opening')void revealReader(()=>router.go(`${book.entry!}?view=3d`),true);else void showBook();}
function back(){clearTimeout(timer);phase.value='galaxy';notice.value='';nextTick(()=>document.querySelector<HTMLButtonElement>('.planet-0')?.focus({preventScroll:true}));}
function onFail(){failed.value=true;notice.value='已切换为静态封面。';}
function key(event:KeyboardEvent){if(arrival.value&&['Escape','Enter',' '].includes(event.key))finishArrival();if(event.key==='Escape'&&phase.value==='book'){event.preventDefault();back();}}
onErrorCaptured(()=>{onFail();return false;});
onMounted(async()=>{
 query=matchMedia('(prefers-reduced-motion: reduce)');preference();query.addEventListener('change',preference);
 try{const savedSimple=await getLearning<boolean|null>('galaxy:simple',null);simple.value=savedSimple??reduced.value;if(savedSimple===false){motionOverride=true;preference();}const place=await getLearning<ReadingLocator|null>('reading',readStore<ReadingLocator|null>('reading',null));if(place){const response=await fetch('/book/manifest.json');if(response.ok){const manifest:BookManifest=await response.json(),section=manifest.pages.find(p=>p.id===place.sectionId);if(section)resume.value=section.route+'#'+place.blockId+'@'+place.offset;}}}catch{notice.value='未能读取上次位置，仍可从扉页开始。';}
 if(disposed)return;initializing.value=false;document.addEventListener('visibilitychange',background);window.addEventListener('keydown',key);
});
onBeforeUnmount(()=>{disposed=true;clearTimeout(arrivalTimer);clearTimeout(timer);query?.removeEventListener('change',preference);document.removeEventListener('visibilitychange',background);window.removeEventListener('keydown',key);});
</script>
<template><main class="galaxy-library manga-library" :aria-busy="loadingScene" :class="{ 'is-book':phase==='book'||phase==='opening','is-simple':fallback }" :data-phase="phase" :data-arrival="arrival" :data-highlight="highlight || undefined" @wheel.capture="finishArrival" @pointerdown.capture="(event)=>{if(!(event.target as Element).closest('.arrival-skip'))finishArrival()}">
 <Scene v-if="!initializing&&!fallback" ref="scene" :phase="phase" :active="active" :reduced="reduced" @failed="onFail" @ready="arrived" @highlight="highlight=$event" @select="choose" @open="enter" @labels="labels=$event"/>
 <div v-else class="galaxy-static" aria-hidden="true"><div class="static-arm"/><div v-if="phase==='galaxy'" class="static-worlds"><i v-for="(entry,i) in library.books" :key="entry.id" :style="{...labelStyle(entry.id,i),'--world':entry.color,'--surface':`url(/space/surfaces/2k_${['earth_daymap','saturn','neptune','sun','mars','neptune','moon'][i]}.jpg)`}" :class="{'static-main':i===0}"/></div></div>
 <StarDust v-if="!initializing && phase==='galaxy' && !reduced" :paused="!active" meteors shelf />
 <div class="galaxy-vignette" aria-hidden="true"/>
 <header class="galaxy-header"><div class="galaxy-brand"><a v-if="phase==='galaxy'" class="plex-sticker universe-return" href="/">← 谱联宇宙</a><span v-else class="plex-sticker">PLEX Genius</span><h1 aria-label="星轨书库"><span v-for="letter in '星轨书库'" :key="letter" aria-hidden="true">{{letter}}</span></h1></div></header>
 <template v-if="phase==='galaxy'||phase==='approaching'">
  <nav class="planet-labels" data-shelf="genius" aria-label="书籍星域"><template v-for="(entry,i) in library.books" :key="entry.id"><button v-if="i===0" class="planet-0 planet-title edition-cover" @pointerenter="hover(entry.id)" @pointerleave="hover('')" @focus="hover(entry.id)" @blur="hover('')" :class="{'is-orbit-target':highlight===entry.id}" :style="labelStyle(entry.id,i)" :disabled="initializing||phase==='approaching'" @click="choose(entry.id)"><strong>{{entry.title}}</strong><small>{{entry.subtitle}}</small><span class="planet-pointer" aria-hidden="true"/></button><button v-else class="distant-label" @focus="hover(entry.id)" @blur="hover('')" @pointerenter="hover(entry.id)" @pointerleave="hover('')" :class="{'is-orbit-target':highlight===entry.id}" :style="labelStyle(entry.id,i)" :aria-label="`${entry.title} · ${entry.subtitle}，未开放`" @click="choose(entry.id)"><i :style="{'--ink-star':entry.color}">✦</i>{{entry.title}}<small>{{entry.subtitle}}</small></button></template></nav>
  <div v-if="phase==='approaching'" class="approach-flare" aria-hidden="true"><i v-for="n in 28" :key="n" :style="{'--ray':n}" /></div>
 </template>
 <template v-else>
  <button class="comic-button library-action return-galaxy" :disabled="phase==='opening'" @click="back"><span aria-hidden="true">←</span> 返回银河</button>
  <section v-if="fallback" class="static-book-stage" aria-label="中央实体书简化预览"><button class="static-book" :disabled="phase==='opening'" aria-label="点击封面进入星轨编程" @click="enter"><img :src="book.cover" alt="PLEX 星轨编程封面"/></button></section>

  <div class="book-actions"><button class="comic-button library-action primary enter-book" :disabled="phase==='opening'||(!fallback&&!sceneReady)" aria-label="翻开星轨编程" @click="enter">{{phase==='opening'?'正在翻开…':!fallback&&!sceneReady?'准备封面…':'开始探索'}} <span aria-hidden="true">↗</span></button><button v-if="!fallback" class="comic-button library-action reset-book" :disabled="phase==='opening'" @click="scene?.reset()">↻ 回正</button></div>
 </template>
 <section v-if="phase==='galaxy'" class="blue-library-panel" aria-label="书库探索">
  <p v-if="notice" class="library-message" role="status">{{notice}}</p>
  <div class="panel-controls">
   <button class="panel-target library-action" :aria-pressed="petHost.visible" :disabled="!petHost.ready" @click="togglePet()"><span class="action-text">{{petHost.visible?'隐藏小E':'显示小E'}}</span></button>
   <a v-if="resume" class="panel-target library-action edition-enter" :href="resume"><span class="action-text">继续阅读 →</span></a>
   <button v-else class="panel-target library-action edition-enter" @click="choose()"><span class="action-text">开始探索 →</span></button>
   <details class="library-index panel-index edition-index"><summary class="panel-target library-action edition-option"><span class="action-text">系列书目 ＋</span></summary><ul><li v-for="(entry,i) in library.books" :key="entry.id"><button :disabled="entry.status==='coming'" @click="choose(entry.id)"><b :style="{color:entry.color}">0{{i+1}}</b><span>{{entry.title}}<small>{{entry.subtitle}}</small></span><span>{{i?'未开放':'进入 ↗'}}</span></button></li></ul></details>
  </div>
 </section>
 <button v-if="arrival" class="arrival-skip" @click="finishArrival">跳过开场 →</button>
 <footer class="galaxy-footer"><div v-if="phase!=='galaxy'" class="footer-actions"><button v-if="phase==='approaching'||phase==='opening'" class="comic-button library-action utility" @click="skip">跳过动画</button></div></footer>
 <p v-if="notice && phase!=='galaxy'" class="galaxy-notice" role="status">{{notice}}</p><OrbitLoader v-if="loadingScene" class="shelf-orbit" label="点亮星空" />
</main></template>
<style src="./galaxy-library.css"/>
<style src="./edition/shelf.css"/>
<style src="./edition/arrival.css"/>

<style scoped>
.galaxy-brand .universe-return{display:inline-flex;align-items:center;min-height:36px;text-decoration:none;letter-spacing:.06em}
.universe-return:is(:focus-visible,:hover){color:white;text-decoration:underline}
.shelf-orbit{position:absolute;inset:0;z-index:100;pointer-events:auto;cursor:progress;align-content:center;background:radial-gradient(ellipse at 50% 52%,#102952,#050d22 44%,#020613)}
</style>
