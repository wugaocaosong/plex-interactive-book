<script setup lang="ts">
import OrbitLoader from "./OrbitLoader.vue";
import {defineAsyncComponent,ref,onMounted,watch} from 'vue';
import {useRoute,useRouter} from 'vitepress';
import './galaxy-library.css';
import EntryTransition from './EntryTransition.vue';
import BookCompanionTools from './BookCompanionTools.vue';
import EbookPet from './EbookPet.vue';
import type {PilotCue} from './pet-path'
import {petHost} from './pet-host';
import {projection} from './paper/projection'
import {flushLearning} from './learning-flush'
import {entryTransition} from './galaxy-transition';
import {getLearning,putLearning,importBackup} from './learning-store'
import {hydrateClassroom} from './classroom/sync'
import {classroomPaused} from './classroom/state'
import {trackOrbit} from './world/progress'
import {loadDesk,lens,close} from './fieldbook/hub'
import {voyageURL} from './voyage/catalog'
const FieldDesk=defineAsyncComponent(()=>import('./fieldbook/FieldDesk.vue'))
const StudentRoom=defineAsyncComponent(()=>import('./classroom/StudentRoom.vue'))
const roomOpen=ref(false), touring=ref(false)
watch(classroomPaused,paused=>{if(paused)close()})
trackOrbit()
const pilot=ref(false)
const Console=defineAsyncComponent(()=>import('./PilotConsole.vue'))
async function demo(){
 const user=JSON.parse(sessionStorage.getItem('plex-account')||'null')
 if(user?.username!=='GeniusPilot'||user.role!=='student')return
 const response=await fetch('/__plex/demo-records',{cache:'no-store',redirect:'error'})
 if(!response.ok||!response.headers.get('Content-Type')?.includes('application/json'))return
 pilot.value=true
 if(await getLearning('pilot-sample',false))return
 await importBackup(await response.json())
 await putLearning('pilot-sample',true)
}
const route=useRoute(),router=useRouter();const ready=ref(false);onMounted(async()=>{await hydrateClassroom().catch(()=>{});await loadDesk().catch(()=>{});await demo().catch(e=>console.warn('演示记录未载入',e));if(route.path.startsWith('/read/unit/monty/start'))await router.go('/read/unit/monty/rules');ready.value=true;});
const book=ref<{present:(id:number)=>Promise<void>;presentPet:()=>Promise<void>;presentTool:(mode:"board"|"journey"|"close")=>Promise<void>}>()
const companion=ref<InstanceType<typeof EbookPet>>()
async function cuePet(cue:PilotCue, url:string, signal:AbortSignal) {
 if (!pilot.value || signal.aborted || classroomPaused.value) return
 const game=cue==='lights'||cue==='relay'
 if (!game) {
   await flushLearning()
   if (signal.aborted) return
   document.querySelector<HTMLButtonElement>('.paper-expanded .paper-zoom')?.click()
   if (book.value) await book.value.presentPet()
   else await router.go(url)
 }
 const until=performance.now()+12000
 while (!signal.aborted) {
   if(classroomPaused.value || !pilot.value)throw Error('请在课堂恢复后再演示。')
   const spread=document.querySelector('.book-host .book-leaf[aria-hidden=false] .bs-sky-left, .study-reader .study-article[data-section="chapter_searching/binary_search"]')
   if (companion.value && petHost.ready && (game ||
       (spread?.getClientRects().length && !petHost.suspended && document.querySelector('.open-book-scene[aria-busy=false]')))) {
     await companion.value.perform(cue,signal)
     return
   }
   if(performance.now()>until || document.querySelector('.reader-error')) throw Error('小 E 或书页尚未就绪，请重试。')
   await new Promise(resolve=>setTimeout(resolve,60))
 }
}
async function cueTools(mode:'board'|'journey'|'close'){
  if(!pilot.value||classroomPaused.value)return
  if(book.value)await book.value.presentTool(mode)
  else if(mode!=='close')throw Error('请先打开正文。')
}
async function present(id:number,url:string){
 if(book.value)await book.value.present(id)
 else {
  await flushLearning()
  await router.go(url)
 }
}
const Reader=defineAsyncComponent({loader:()=>import('./Layout.vue'),loadingComponent:OrbitLoader,delay:100});
const Universe=defineAsyncComponent({loader:()=>import('./PulianUniverse.vue'),loadingComponent:OrbitLoader,delay:100});
const Galaxy=defineAsyncComponent({loader:()=>import('./GalaxyLibrary.vue'),loadingComponent:OrbitLoader,delay:100});
const Solar=defineAsyncComponent({loader:()=>import('./SolarLibrary.vue'),loadingComponent:OrbitLoader,delay:100});
watch(()=>route.path,path=>{if(!path.startsWith('/read/')){petHost.sectionId='library';petHost.sectionTitle=path.includes('/contents')?'星轨编程太阳系目录':path.startsWith('/library/')?'星轨书库':'谱联宇宙';petHost.suspended=false;}else{petHost.sectionId=decodeURIComponent(path.slice(6)).replace(/\.html$/,'').replace(/\/$/,'/index');petHost.sectionTitle='星轨编程';}},{immediate:true});
async function login(){if(!route.path.startsWith('/read/')){petHost.pendingLogin=true;await router.go('/read/unit/monty/rules');}else window.dispatchEvent(new Event('plex-pet-login'));}

</script>
<template><div id="plex-cinema" :class="{reader:projection.chapter>=0}" :hidden="projection.chapter<0"></div><div v-if="!ready" class="reader-boot"><OrbitLoader label="点亮星空"/></div><template v-else><div :inert="!!lens || classroomPaused || projection.chapter>=0 || projection.curtain || entryTransition.phase!=='idle'"><Universe :navigate="url=>router.go(url)" v-if="route.path==='/'||route.path==='/index.html'"/><Galaxy v-else-if="route.path==='/library/'||route.path==='/library/index.html'"/><Solar v-else-if="route.path.startsWith('/library/plex-programming/contents')"/><Reader v-else ref="book"/></div><EbookPet ref="companion" :top-inset="route.path.startsWith('/library/plex-programming/contents')?96:8" :bottom-inset="petHost.bottomInset" :section-id="petHost.sectionId" :section-title="petHost.sectionTitle" :suspended="touring||!!lens||classroomPaused||route.path.includes('/plex-programming/contents')||petHost.suspended||entryTransition.phase!=='idle'" @open="petHost.open=$event" @dictating="petHost.dictating=$event" @login="login"/><BookCompanionTools :path="route.path"/><EntryTransition/><FieldDesk :path="route.path" @jump="(id:number)=>present(id,voyageURL(id))" @room="roomOpen=true"/><StudentRoom :open="roomOpen" @close="roomOpen=false"/><Console v-if="pilot" :cue-pet="cuePet" :cue-tools="cueTools" :present="present" @room="roomOpen=$event" @tour="touring=$event"/></template></template>
<style>.reader-boot{min-height:100dvh;background:radial-gradient(ellipse at 50% 52%,#102952,#050d22 44%,#020613);color:#d4e4ee;display:grid;place-items:center;font:18px sans-serif}[inert]>.orbit-loader:only-child,#app>div>.orbit-loader:only-child{min-height:100dvh;align-content:center;background:#060c18}
body:has(.shelf-orbit) :is(.ebook-pet,.ebook-home-links,.pilot-tab,.fd-exterior),
#app:has(.loading-label.orbit-loader) .ebook-pet {visibility:hidden}
</style>
