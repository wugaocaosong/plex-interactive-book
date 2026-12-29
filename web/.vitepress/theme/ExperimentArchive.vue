<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount } from 'vue'
import {historyFor,type Entry} from './paper/coach'
import {missionKind} from './paper/leaves'
import { worlds, loadArchive } from './archive'
import ArchiveGlass from './ArchiveGlass.vue'
import HandbookRobot from './HandbookRobot.vue'
import './archive.css'
import { missions, classics as mainIds } from './voyage/catalog'
import MuseumVial from './MuseumVial.vue'
import {getLearning} from './learning-store'
import type {Result} from './voyage/timeline'
import './observatory.css'
import { account } from './plex-client'
import { localLearningKey } from './learning-scope'
const pins=ref([...mainIds])
function readPins(){
 if(typeof window==='undefined'||account()?.username!=='GeniusPilot')return
 try{
 const list=JSON.parse(localStorage.getItem(localLearningKey('voyage-pins'))||'null')
 if(Array.isArray(list)&&list.length===4&&new Set(list).size===4&&list.every(i=>Number.isInteger(i)&&missions[i]))pins.value=list
 }catch{}
}
readPins()
if(typeof window!=='undefined')window.addEventListener('plex-voyage-pins',readPins)
const training=ref(false)
const props=defineProps<{ current:number; last?:number; catalog:boolean }>()
const emit=defineEmits<{voyage:[id:number];extended:[id:number]}>()
const data=loadArchive()
const view=ref<'home'|'log'|'catalog'>(props.catalog?'catalog':'home')
const records=ref<{id:number; events:Entry[]}[]>([])
const exhibits=computed(()=>training.value?mainIds:pins.value)
const completed=ref<number[]>([])
const entering=ref<number>()
const room=ref<HTMLDivElement>()
let zoom:Animation|undefined
function glint(event:PointerEvent){
 const el=event.currentTarget as HTMLElement
 if(event.pointerType!=='mouse'||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 if(event.type==='pointerleave'){el.style.removeProperty('--view-x');return}
 const rect=el.getBoundingClientRect()
 const x=(event.clientX-rect.left)/rect.width
 el.style.setProperty('--view-x',((x-.5)*15)+'deg')
 el.style.setProperty('--light-x',x*100+'%')
 el.style.setProperty('--light-y',(event.clientY-rect.top)*100/rect.height+'%')
}
async function enter(index:number,event:MouseEvent){
  if(entering.value!==undefined)return
  const id=exhibits.value[index],extended=training.value
  const target=(event.currentTarget as HTMLElement).querySelector('.museum-vial')
  if(target && room.value && !matchMedia('(prefers-reduced-motion: reduce)').matches && room.value.animate){
    entering.value=index
    const rect=target.getBoundingClientRect(),bounds=room.value.getBoundingClientRect()
    const x=bounds.left+bounds.width/2-rect.left-rect.width/2
    const y=bounds.top+bounds.height/2-rect.top-rect.height*.56
    zoom=room.value.animate([
      {transform:'scale(1)'},
      {transform:'scale(1.7) translate('+x*.55+'px,'+y*.55+'px)',offset:.65},
      {transform:'scale(3.6) translate('+x+'px,'+y+'px)',opacity:.13},
    ],{duration:490,easing:'cubic-bezier(.54,.05,.58,.98)',fill:'forwards'})
    try{await zoom.finished}catch{return}
    zoom.cancel()
    entering.value=undefined
  }
  if(extended)emit('extended',id)
  else emit('voyage',id)
}
async function readRecords(){
  const rows=await Promise.all(missions.map(async m=>{
    const events=(await historyFor(m.section)).filter(e=>e.section===m.section&&(!e.kind||e.kind===missionKind(m.id)))
    return {id:m.id,events:events.reverse()}
  }))
  records.value=rows.sort((a,b)=>(b.events[0]?.at||0)-(a.events[0]?.at||0))
  const results=await getLearning<Result[]>('voyage-results',[])
  completed.value=results.filter(result=>result.done).map(result=>result.chapter)
}
onMounted(readRecords)
function medal(id:number){
  if(!missions[id].classic && completed.value.includes(id))return '已完成'
  const steps=records.value.find(row=>row.id===id)?.events
  if(steps?.some(e=>e.action==='solve'))return '已解题'
  if(steps?.some(e=>e.action==='observe'))return '已观察'
  return steps?.length?'已探索':''
}
function showLog(){view.value='log';void readRecords()}
function home(){view.value='home';training.value=false}
onBeforeUnmount(()=>{zoom?.cancel();window.removeEventListener('plex-voyage-pins',readPins)})
</script>
<template>
  <div ref="room" class="ar-root ar-museum" :class="{'ar-gallery':view==='home','ar-entering':entering!==undefined}" style="--accent:#eed397">
    <header class="ar-head">
      <strong v-if="view === 'home'"><em>✧</em> PLEX　实验舱</strong>
      <button v-else @click="home">‹　收藏馆</button>
      <nav>
        <button v-if="view==='home'" @click="training=!training">{{training?'正文大实验':'拓展挑战'}}</button><button @click="showLog()">实验日志</button><button @click="view = 'catalog'">全部实验</button>
      </nav>
    </header>
    <section v-if="view==='home'" class="ar-inscription">
      <h2>{{training?'远征挑战':'天文收藏馆'}}</h2>
      <span>✦</span>
    </section>
    <nav v-if="view === 'home'" class="ar-display museum-line" aria-label="立体实验">
      <button
        v-for="(id, n) in exhibits"
        :key="id"
        class="ar-bottle"
        :class="{approaching:entering===n}"
        :aria-label="'立体实验 · ' + (training?missions[id].title:missions[id].label)"
        :aria-describedby="'exhibit-'+id"
        @pointermove.passive="glint" @pointerleave="glint" @click="enter(n,$event)"
      >
        <MuseumVial :index="id"/>
        <span class="museum-plate" :class="{earned:!training&&medal(id)}">
          <strong>{{ (training?missions[id].title:missions[id].label).split(' · ')[0] }}</strong>
          <span :id="'exhibit-'+id">{{ training?'进阶练习':medal(id)?'✦ '+medal(id):missions[id].folio }}　{{training?'挑战':'翻到正文'}} ↗</span>
        </span>
      </button>
      <ArchiveGlass />
    </nav>
    <div v-else-if="view === 'catalog'" class="ar-catalog"><slot /></div>
    <section v-else-if="view === 'log'" class="ar-log">
      <h2>实验日志</h2>
      <div v-for="row in records" :key="row.id">
        <button @click="$emit('voyage',row.id)">{{missions[row.id].folio}}　{{missions[row.id].label}} ↗</button>
        <span v-if="!row.events.length">尚无本章实验记录</span>
        <details v-else><summary>{{new Date(row.events[0].at).toLocaleString()}}　{{row.events[0].text}}</summary>
         <p v-for="(e,k) in row.events.slice(1)" :key="k">{{new Date(e.at).toLocaleString()}}　{{e.text}}</p>
        </details>
      </div>
      <details v-if="data.some(r=>r.entries.length)" class="ar-legacy">
        <summary>查看旧版实验记录</summary>
        <template v-for="(r,j) in data" :key="j">
         <details v-if="r.entries.length"><summary>{{worlds[j].title}}</summary>
           <p v-for="(e,k) in r.entries" :key="k">{{e}}</p>
         </details>
        </template>
      </details>
    </section>
    <nav v-if="view==='home'&&!training" class="vx-rail" aria-label="远征快捷入口">
      <button @click="$emit('voyage',current)">✧　{{missions[current].folio}} · {{missions[current].label}}</button>
      <button @click="view='catalog'">全书星图　{{missions.length}} 个实验</button>
      <button v-if="last!=null&&missions[last]" @click="$emit('voyage',last)">继续 · {{missions[last].label}}</button>
      <button @click="$emit('voyage',16)">最后的远征　↗</button>
    </nav>
    <div v-if="view === 'home'" class="ar-guide"><HandbookRobot state="idle" /></div>
  </div>
</template>
