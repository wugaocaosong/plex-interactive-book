<script setup lang="ts">
import {computed,defineAsyncComponent,ref,onMounted,onBeforeUnmount} from 'vue'
import {X,ArrowLeft,ArrowRight,ChevronLeft,ChevronRight,Orbit,Compass,MapPin,Check} from 'lucide-vue-next'
import {missions} from '../voyage/catalog'
import {sound} from '../paper/sound'
import {gear,equipment,orbitSites} from './orbit'
import {useOrbit} from './progress'
import Outpost from './Outpost.vue'
import './world.css'
const Captain=defineAsyncComponent(()=>import('../HandbookRobot.vue'))
const Rescue=defineAsyncComponent(()=>import('./RescueTable.vue'))
const props=defineProps<{initial?:'map'|'rescue'}>()
const emit=defineEmits<{close:[];jump:[chapter:number]}>()
const dialog=ref<HTMLDialogElement>(), view=ref(props.initial??'map'), picked=ref<number>()
const {lit,loaded}=useOrbit()
const rig=computed(()=>equipment(lit.value.length))
const nextGear=computed(()=>gear.find(([min])=>min>lit.value.length))
const next=computed(()=>missions.find(c=>!lit.value.includes(c.id))?.id??16)
const id=computed(()=>picked.value??next.value)
const info=computed(()=>missions[id.value])
const focusGear=ref(false),still=ref(false),celebrate=ref(false)
let timer=0
function wave(){
  clearTimeout(timer);celebrate.value=true;timer=window.setTimeout(()=>celebrate.value=false,1750)
}
function select(i:number){focusGear.value=false;picked.value=(i+17)%17;sound('tick')}
function change(to:'map'|'rescue'){view.value=to;focusGear.value=false;sound('fold');dialog.value?.scrollTo(0,0)}
function exit(){dialog.value?.close();emit('close')}
function jump(){
  dialog.value?.close()
  emit('jump',id.value)
}
function keyboard(e:KeyboardEvent){
  if(e.key==='Escape'){
    e.preventDefault()
    if(focusGear.value)focusGear.value=false
    else exit()
  }
  if(view.value==='map'&&['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();select(id.value+(e.key==='ArrowRight'?1:-1))
  }
}
// Coordinates in percent keep keyboard and pointer hit boxes aligned at every width.
const stars=[[12,56],[18,38],[29,27],[42,31],[50,16],[62,19],[76,24],[87,39],[78,53],[85,70],[70,78],[56,72],[41,82],[30,68],[42,55],[56,42],[63,56]]
const center=[47,47]
const route=(a:number[],b:number[])=>'M'+a[0]*10+' '+a[1]*6.7+' L'+b[0]*10+' '+b[1]*6.7
const litRoutes=computed(()=>lit.value.map((n,i)=>route(i===0?center:stars[lit.value[i-1]],stars[n])))
const flights=computed(()=>lit.value.includes(9)?litRoutes.value:litRoutes.value.slice(-3))
const outcomes:Partial<Record<number,string>>={5:'货箱已按顺序装船，双轨港恢复运转。',6:'索引已复原，失联的飞船找到了泊位。',7:'轨道电梯已开启，云顶塔恢复通讯。',9:'航线已贯通，运输舰开始往返各港。',14:'运输舰满载物资，正在驶向返航湾。',16:'船员已平安抵达，返航湾重新亮起。'}
const arc=(index:number)=>route(stars[index],stars[index+1])
function ray(i:number){return {x1:483+440*Math.cos(i*Math.PI/90),y1:320+287*Math.sin(i*Math.PI/90),x2:483+(i%5?445:458)*Math.cos(i*Math.PI/90),y2:320+(i%5?291:299)*Math.sin(i*Math.PI/90)}}
onMounted(()=>{still.value=matchMedia('(prefers-reduced-motion: reduce)').matches;dialog.value?.showModal()})
onBeforeUnmount(()=>{clearTimeout(timer);dialog.value?.close()})
</script>
<template>
<Teleport to="body">
 <dialog class="ow-dialog" ref="dialog" :data-view="view" aria-labelledby="orbit-title" @cancel.prevent="exit" @keydown.stop="keyboard" @click.stop @wheel.stop @pointerdown.stop>
  <div class="ow-paper" :class="{quiet:still}">
   <header class="ow-mast">
    <button v-if="view==='rescue'" class="ow-brand" @click="change('map')"><ArrowLeft/>失落星轨</button>
    <strong v-else class="ow-brand">✧　PLEX</strong>
    <div class="ow-tools">
     <button v-if="view==='map'" @click="change('rescue')" data-world-rescue><Compass/>救援指挥台</button>
     <button v-if="view==='map'" @click="still=!still" :aria-pressed="still"><Orbit/>{{still?'恢复巡航':'暂停巡航'}}</button>
     <button @click="exit" class="ow-close" aria-label="关闭星轨" autofocus><X/></button>
    </div>
   </header>
   <section v-if="view==='map'" class="ow-voyage">
    <div class="ow-copy">
     <h1 id="orbit-title">失落星轨</h1>
     <div class="ow-counter" role="status"><span>已点亮</span><b>{{loaded?lit.length:'–'}}</b> / 17 <span>{{lit.length===17?'全线通航':'座星港'}}</span></div>
     <p class="ow-prologue">{{lit.length===17?'风暴散去，十七座星港已重新联通。翻回你的研究记录，再走一次不同的航线。':'风暴切断了银河航路。和小 E 一起完成各章实验，让星港重新运转。'}}</p>
     <section class="ow-stop" aria-live="polite">
      <div><span>{{info.folio}}</span><span>{{lit.includes(id)?'已复航':'待修复'}}</span></div>
      <h2>{{orbitSites[id][0]}}</h2>
      <p>{{lit.includes(id)?outcomes[id]||orbitSites[id][0]+'已恢复运转。':orbitSites[id][1]}}</p>
      <button @click="jump" class="ow-go" data-world-jump :title="info.title">{{info.label}}<ArrowRight/></button>
     </section>
     <button class="ow-pilot" @click="focusGear=!focusGear;wave()" :aria-expanded="focusGear">
       <span class="ow-pet" :data-rig="rig[0]">
        <svg class="ow-wings" viewBox="0 0 120 100" aria-hidden="true">
         <g v-for="side in [0,1]" :key="side" :transform="'translate('+(side?120:0)+' 0) scale('+(side?-1:1)+' 1)'">
          <path v-if="rig[0]>=12" fill="#274982" stroke="#b98941" stroke-width="2" d="M56 47 Q10 66 16 95 Q43 85 60 99Z"/>
          <g v-if="rig[0]>=4" fill="#f4e0b6" stroke="#ac711f" stroke-width="1.5"><path d="M45 52 L3 37 Q8 66 45 69Z"/><path d="M10 48 L43 59M16 56L43 64"/></g>
          <g v-if="rig[0]>=8" fill="#f7d679" stroke="#9f6e23" stroke-width="2"><path d="M40 32 L24 16"/><circle cx="24" cy="16" r="4"/></g>
         </g>
        </svg>
        <Captain :state="celebrate?'encourage':rig[0]>=12?'answer':'idle'" :paused="still" :idle="rig[0]===8?'peek':'none'"/>
        <i v-if="rig[0]" aria-hidden="true">{{rig[0]===17?'★':'✧'}}</i>
       </span>
       <span>小 E · {{rig[2]}}<b>{{rig[1]}}</b></span>
     </button>
     <div v-if="focusGear" class="ow-kit">
      <div v-for="[n,title] of gear" :key="n" :class="{earned:lit.length>=n}"><Check v-if="lit.length>=n"/><Orbit v-else/>{{title}}<b>{{n}} 星</b></div>
      <p>{{nextGear?'再点亮 '+(nextGear[0]-lit.length)+' 座星港可获得'+nextGear[1]:'你已集齐全部装备。'}}</p>
      <button @click="focusGear=false">收起</button>
     </div>
    </div>
    <div class="ow-chart" :class="{reborn:lit.includes(16)}">
     <svg viewBox="0 0 1000 670" preserveAspectRatio="none" class="ow-grid" aria-hidden="true">
      <defs>
       <filter id="ow-shine" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="5"/></filter>
      </defs>
      <g fill="none" stroke="#efcf9b">
       <ellipse v-for="i in 8" :key="i" cx="483" cy="320" :rx="55*i" :ry="35.875*i" opacity=".29" :stroke-dasharray="i%2?'2 4':''"/>
       <path v-for="i in 16" :key="i" :d="'M483 320 L'+(483+440*Math.cos(i*Math.PI/8))+' '+(320+287*Math.sin(i*Math.PI/8))" opacity=".21"/>
       <line v-for="i in 180" :key="i" v-bind="ray(i)" opacity=".5" :stroke-width="i%5?1:2"/>
      </g>
      <g stroke="#ffe4a9" fill="none">
       <path v-for="i in 16" :key="i" :d="arc(i-1)" opacity=".48" stroke-dasharray="5 7" stroke-width="2"/>
       <path v-for="d in litRoutes" :key="'shine'+d" :d="d" stroke-width="10" stroke="#ffae39" filter="url(#ow-shine)"/>
       <path v-for="d in litRoutes" :key="d" :d="d" stroke-width="3"/>
      </g>
      <path fill="#fffce6" transform="translate(470 315)" d="M-32 0 L-4 -4 L0 -44 L4 -4 L32 0 L4 4 L0 44 L-4 4Z"/>
      <g v-if="!still">
       <g v-for="(path,i) in flights" :key="path">
         <animateMotion :dur="(5+i*.81)+'s'" :path="path" keyPoints="0;1;0" keyTimes="0;.5;1" calcMode="linear" repeatCount="indefinite" rotate="auto"/>
         <path d="M-29 -2L1 0L-29 2Z" fill="#ffcb61"/>
         <image href="../voyage/shuttle.png" x="-19" y="-16" width="44" height="32" transform="rotate(25)"/>
       </g>
      </g>
     </svg>
     <nav aria-label="十七座星港">
      <button v-for="([x,y],i) in stars" :key="i" class="ow-node" :data-ow-port="i" :style="{left:x+'%',top:y+'%'}" :title="missions[i].folio+' · '+orbitSites[i][0]" :aria-label="missions[i].folio+' '+orbitSites[i][0]+(lit.includes(i)?' 已复航':' 待修复')" :aria-pressed="id===i" :class="{active:lit.includes(i)}" @click="select(i)" @focus="select(i)">
        <Outpost v-if="lit.includes(i)" :kind="orbitSites[i][2]"/>
        <span>{{String(i).padStart(2,'0')}}</span>
      </button>
     </nav>
     <img class="ow-ship" src="../voyage/shuttle.png" alt="" draggable="false"/>
     <div class="ow-sign"><span>✦　{{orbitSites[id][0]}}</span><small>{{info.subject}}</small></div>
    </div>
    <footer class="ow-ledger">
      <span>{{lit.includes(16)?'返航湾已复航':''}}</span>
      <div><button @click="select(id-1)" aria-label="上一座星港"><ChevronLeft/></button><button @click="select(next)"><MapPin/>{{lit.length===17?'重访终章':'下一处待修复'}}</button><button @click="select(id+1)" aria-label="下一座星港"><ChevronRight/></button></div>
    </footer>
   </section>
   <Rescue v-else @back="change('map')" />
  </div>
 </dialog>
</Teleport>
</template>
