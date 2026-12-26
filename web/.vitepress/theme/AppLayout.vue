<script setup lang="ts">
import {defineAsyncComponent,ref,onMounted,watch} from 'vue';
import {useRoute,useRouter} from 'vitepress';
import './galaxy-library.css';
import EntryTransition from './EntryTransition.vue';
import BookCompanionTools from './BookCompanionTools.vue';
import EbookPet from './EbookPet.vue';
import {petHost} from './pet-host';
import {projection} from './paper/projection'
import {flushLearning} from './learning-flush'
import {entryTransition} from './galaxy-transition';
import {getLearning,putLearning,importBackup} from './learning-store'
const pilot=ref(false)
const Console=defineAsyncComponent(()=>import('./PilotConsole.vue'))
async function demo(){
 const user=JSON.parse(sessionStorage.getItem('plex-account')||'null')
 if(user?.username!=='GeniusPilot')return
 const response=await fetch('/__plex/demo-records')
 if(!response.ok||user.role!=='student')return
 pilot.value=true
 if(await getLearning('pilot-sample',false))return
 await importBackup(await response.json())
 await putLearning('pilot-sample',true)
}
const route=useRoute(),router=useRouter();const ready=ref(false);onMounted(async()=>{await demo().catch(e=>console.warn('演示记录未载入',e));if(route.path.startsWith('/read/unit/monty/start'))await router.go('/read/unit/monty/rules');ready.value=true;});
const book=ref<{present:(id:number)=>Promise<void>}>()
async function present(id:number,url:string){
 if(book.value)await book.value.present(id)
 else {
  await flushLearning()
  await router.go(url)
 }
}
const Reader=defineAsyncComponent(()=>import('./Layout.vue'));
const Galaxy=defineAsyncComponent(()=>import('./GalaxyLibrary.vue'));
const Solar=defineAsyncComponent(()=>import('./SolarLibrary.vue'));
watch(()=>route.path,path=>{if(!path.startsWith('/read/')){petHost.sectionId='library';petHost.sectionTitle=path.includes('/contents')?'星轨编程太阳系目录':'银河书库';petHost.suspended=false;}else{petHost.sectionId=decodeURIComponent(path.slice(6)).replace(/\.html$/,'').replace(/\/$/,'/index');petHost.sectionTitle='星轨编程';}},{immediate:true});
async function login(){if(!route.path.startsWith('/read/')){petHost.pendingLogin=true;await router.go('/read/unit/monty/rules');}else window.dispatchEvent(new Event('plex-pet-login'));}

</script>
<template><div id="plex-cinema" :class="{reader:projection.chapter>=0}" :hidden="projection.chapter<0"></div><div v-if="!ready" class="reader-boot" role="status">正在准备星轨书库…</div><template v-else><div :inert="projection.chapter>=0 || projection.curtain || entryTransition.phase!=='idle'"><Galaxy v-if="route.path==='/'||route.path==='/index.html'"/><Solar v-else-if="route.path.startsWith('/library/plex-programming/contents')"/><Reader v-else ref="book"/></div><EbookPet :top-inset="route.path.startsWith('/library/plex-programming/contents')?96:8" :bottom-inset="petHost.bottomInset" :section-id="petHost.sectionId" :section-title="petHost.sectionTitle" :suspended="route.path.includes('/plex-programming/contents')||petHost.suspended||entryTransition.phase!=='idle'" @open="petHost.open=$event" @dictating="petHost.dictating=$event" @login="login"/><BookCompanionTools :path="route.path"/><EntryTransition/><Console v-if="pilot" :present="present"/></template></template>
<style>.reader-boot{min-height:100dvh;background:#060c18;color:#d4e4ee;display:grid;place-items:center;font:18px sans-serif}</style>
