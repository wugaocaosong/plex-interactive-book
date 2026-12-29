<script setup lang="ts">
import {onPreview} from './paper/reel-demo'
import StarDust from './StarDust.vue'
import OrbitLoader from './OrbitLoader.vue'
import { ChevronRight, ChevronsUp, ChevronsDown, GripVertical, RotateCcw, Search } from 'lucide-vue-next'
import { useCatalogDrag } from './useCatalogDrag'
import './solar-directory.css';
import './chapter-moons.css'
import {routes} from './voyage/routes'
import {ChevronLeft,ArrowLeft,ArrowUpRight,FlaskConical} from 'lucide-vue-next'
import {ref,computed,onMounted,onBeforeUnmount,watch,inject,defineAsyncComponent,nextTick} from 'vue';
import {useRouter} from 'vitepress'
import {labNavigation} from './voyage/navigation'
import {useOrbit} from './world/progress'
const OrbitWorld=defineAsyncComponent(()=>import('./world/OrbitWorld.vue'))
const {lit}=useOrbit()
const nav=inject(labNavigation,undefined)
const router=useRouter()
const orbitOpen=ref(false)
async function visit(id:number){
  orbitOpen.value=false
  if(nav)await nav.open(id)
  else {
    const {voyageURL}=await import('./voyage/catalog')
    await router.go(voyageURL(id))
  }
}
import type {BookSection} from './types';
import {chapterWorlds} from './space-model';
import type {SolarEngine,SolarLabel} from './solar-engine';
const props=defineProps<{sections:BookSection[];current?:string;recommended?:string;force3d?:boolean}>();
const emit=defineEmits<{navigate:[id:string]}>();
const worlds=computed(()=>chapterWorlds(props.sections));const canvas=ref<HTMLCanvasElement>(),labels=ref<SolarLabel[]>([]),paused=ref(false),simple=ref(false),ready=ref(false),failed=ref(false),hovered=ref(-1),notice=ref('');
const query=ref(''),model=ref<'loading'|'ready'|'failed'>('loading');
const { directory, slot, panel, folded, dragging, offset, begin, follow, finish, reset, onKey } = useCatalogDrag()
const filter = computed(() => query.value.trim().toLowerCase())
const matches = (title: string) => title.toLowerCase().includes(filter.value)
const openingChallenge=computed(()=>props.sections.find(section=>section.id==='unit/monty/rules'));
const matchesChallenge=computed(()=>openingChallenge.value && matches('学习者分析 三门问题 三扇门挑战 游戏规则 豪车'));
watch(simple, () => { folded.value = false })
let motion:MediaQueryList|undefined;
function motionChanged(){paused.value=!!motion?.matches}
let engine:SolarEngine|undefined,disposed=false,generation=0;
const pinned=ref<{index:number;x:number;y:number}>();
// Keep 44px hit targets separate even where projected orbits overlap on phones.
const targets=computed(()=>{
 const w=canvas.value?.clientWidth||340,h=canvas.value?.clientHeight||420;
 const points=labels.value.map(p=>({...p,x:p.x*w/100+(p.x<50?-54:54),y:p.y*h/100+4}));
 const fixed=pinned.value;
 if(fixed&&points[fixed.index])Object.assign(points[fixed.index],{x:fixed.x*w/100,y:fixed.y*h/100});
 for(let pass=0;pass<96;pass++){
  for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
   const a=points[i],b=points[j];if(!a.visible||!b.visible)continue;
   const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),gap=w<700?64:100;if(d>=gap)continue;
   const ux=d?dx/d:1,uy=d?dy/d:0,overlap=gap-d;
   const fa=fixed?.index===i,fb=fixed?.index===j;
   if(!fa){a.x-=ux*overlap*(fb?1:.5);a.y-=uy*overlap*(fb?1:.5);}
   if(!fb){b.x+=ux*overlap*(fa?1:.5);b.y+=uy*overlap*(fa?1:.5);}
  }
  points.forEach((p,i)=>{if(fixed?.index!==i){const edge=w<700?26:68;const dx=p.x-w/2,dy=p.y-h/2;const ex=w<700?65:110,ey=w<700?90:155;if(Math.abs(dx)<ex&&Math.abs(dy)<ey)p.x=w/2+(dx<0?-ex:ex);p.x=Math.max(edge,Math.min(w-edge,p.x));p.y=Math.max(45,Math.min(h-75,p.y));}});
 }
 return points.map(p=>({...p,x:p.x/w*100,y:p.y/h*100}));
});
const style=(i:number)=>({left:(targets.value[i]?.x??(18+(i%4)*21))+'%',top:(targets.value[i]?.y??(20+Math.floor(i/4)*19))+'%',visibility:labels.value[i]?.visible===false?'hidden' as const:'visible' as const});
function focus(i:number){const p=targets.value[i];pinned.value=p?{index:i,x:p.x,y:p.y}:undefined;hovered.value=i;engine?.hover(i);}
let flying=false
const focused=ref(-1)
const leafStart=ref(0)
const featured=computed(()=>worlds.value[focused.value])
const chapterPages=computed(()=>{
 const index=featured.value?.section.id
 if(!index)return []
 const prefix=index.slice(0,-5)
 return props.sections.filter(p=>p.id!==index&&p.id.startsWith(prefix)&&!p.title.startsWith('动手实验：'))
})
const satellites=computed(()=>chapterPages.value.slice(leafStart.value,leafStart.value+3))
const orbitTitle=(title:string)=>title.replace(/\s+/g,' ').replace(/ *\*$/,'')
function browse(n:number){
 const count=Math.ceil(chapterPages.value.length/3)
 leafStart.value=((leafStart.value/3+n+count)%count)*3
}
onPreview('orbit',n=>{
 if(n===1&&!simple.value&&ready.value){
  const i=worlds.value.findIndex(w=>w.number===4)
  if(i>=0)inspect(i)
 }
},()=>{if(featured.value)inspect(-1)})
function inspect(i:number){
 if(flying||!ready.value||!engine)return
 focused.value=i
 leafStart.value=0
 focus(-1)
 engine.inspect(i)
 if(i>=0){
   const row=panel.value?.querySelector<HTMLElement>('[data-chapter="'+worlds.value[i].number+'"]')
   row?.scrollIntoView({block:'nearest',inline:'nearest'})
   if(innerWidth<701)canvas.value?.scrollIntoView({block:'center'})
   nextTick(()=>directory.value?.querySelector<HTMLButtonElement>('.moon-return')?.focus({preventScroll:true}))
 }
}
function allChapters(){
 const old=featured.value?.number
 inspect(-1)
 nextTick(()=>directory.value?.querySelector<HTMLButtonElement>('[data-focus-chapter="'+old+'"]')?.focus({preventScroll:true}))
}
function openPage(id:string){emit('navigate',id)}
function escapeOrbit(event:KeyboardEvent){
 if(event.key!=='Escape'||focused.value<0||orbitOpen.value||document.querySelector('.pilot-room,dialog[open]'))return
 event.preventDefault()
 event.stopImmediatePropagation()
 allChapters()
}

function select(i:number){
 if(flying)return
 const id=worlds.value[i].section.id
 if(focused.value>=0||simple.value||paused.value||!engine||matchMedia('(prefers-reduced-motion:reduce)').matches){emit('navigate',id);return}
 flying=true;engine.flyTo(i)
 window.setTimeout(()=>{flying=false;if(!disposed)emit('navigate',id)},610)
}
async function start(){const own=++generation;engine?.dispose();focused.value=-1;engine=undefined;ready.value=false;model.value='loading';if(simple.value){ready.value=true;return;}try{const {SolarEngine}=await import('./solar-engine');if(disposed||own!==generation)return;engine=new SolarEngine(canvas.value!,worlds.value.length,v=>labels.value=v,inspect,()=>{failed.value=true;simple.value=true;notice.value='三维目录不可用，已显示文字章节。';},state=>model.value=state);engine.pause(paused.value||orbitOpen.value);await engine.ready;if(!disposed&&own===generation)ready.value=true;}catch{if(disposed||own!==generation)return;failed.value=true;simple.value=true;notice.value='已切换为简化目录。';}}
watch([paused,orbitOpen],([p,o])=>engine?.pause(p||o));watch(simple,()=>void start());
watch(()=>props.recommended,()=>{if(!motion?.matches)paused.value=false;});
onMounted(()=>{motion=matchMedia('(prefers-reduced-motion: reduce)');motionChanged();window.addEventListener('keydown',escapeOrbit,true);motion.addEventListener('change',motionChanged);void start();});
onBeforeUnmount(()=>{disposed=true;window.removeEventListener('keydown',escapeOrbit,true);motion?.removeEventListener('change',motionChanged);generation++;engine?.dispose();});
</script>
<template><section ref="directory" class="solar-directory edition-catalog" :data-ready="ready" :data-simple="simple" aria-label="星轨章节目录">
 <header class="solar-heading"><div><h2>章节导航</h2></div><div class="solar-tools"><button data-ow-open @click="orbitOpen=true">✧　失落的轨道　{{lit.length}} / 17</button><button v-if="!simple" :aria-pressed="paused" @click="paused=!paused">{{paused?'继续公转':'暂停公转'}}</button></div></header>
 <OrbitWorld v-if="orbitOpen" @jump="visit" @close="orbitOpen=false"/>
 <div v-if="recommended" class="solar-recommendation" role="status"><strong>建议从这里开始</strong><span>{{worlds.find(w=>w.section.id===recommended)?.section.title.replace(/^\d+\.?\s*/, '')||'已定位章节'}}</span><button type="button" @click="emit('navigate',recommended)">从这里开始 →</button></div>
 <div v-show="!simple" class="solar-stage" :class="{inspecting:!!featured,locating:hovered>=0}"><canvas ref="canvas" aria-label="星轨知识目录：拖动观察，点击知识星球展开小节"/><StarDust v-if="!simple" :paused="paused||orbitOpen" meteors/><svg v-show="!featured" class="solar-leaders" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><template v-for="(p,i) in targets" :key="i"><line v-if="p.visible&&labels[i]&&hovered===i" :x1="labels[i].x" :y1="labels[i].y" :x2="p.x" :y2="p.y"/></template></svg>
  <nav v-show="!featured" class="solar-labels" aria-label="章节星体"><button v-for="(world,i) in worlds" :key="world.section.id" :style="style(i)" :data-focus-chapter="world.number" :class="{'orbit-muted':i%4!==0,'held':hovered===i,'ow-restored':lit.includes(world.number),'is-current':current?.startsWith(world.section.id.replace('/index','')),'is-recommended':recommended===world.section.id}" :aria-label="`${recommended===world.section.id?'你的学习起点：':''}探索${String(world.number).padStart(2,'0')} ${world.section.title.replace(/^\d+\.?\s*/, '')}`" @pointerenter="focus(i)" @pointerleave="focus(-1)" @focus="focus(i)" @blur="focus(-1)" @click="inspect(i)"><b>{{String(world.number).padStart(2,'0')}}</b><span>{{world.section.title.replace(/^\d+\.?\s*/, '')}}</span><em v-if="recommended===world.section.id">你的学习起点</em></button></nav>

  <section v-if="featured" :key="featured.number" class="chapter-moons" :aria-label="featured.section.title">
   <button class="moon-return" @click="allChapters"><ArrowLeft :size="16"/> 全景</button>
   <button class="moon-title" @click="openPage(featured.section.id)">
    <span>{{String(featured.number).padStart(2,'0')}}</span>{{featured.section.title}}<ArrowUpRight :size="18"/>
   </button>
   <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <path v-for="(item,j) in satellites" :key="item.id" :d="['M 32 30 Q 47 11 64 16','M 40 44 Q 55 27 70 36','M 38 54 Q 55 50 68 56'][j]"/>
    <path d="M 36 62 Q 51 77 64 76"/>
   </svg>
   <button v-for="(item,j) in satellites" :key="item.id" class="moon-stop" :class="'moon-'+j"
     :data-moon-page="item.id" @click="openPage(item.id)"><i aria-hidden="true"/><span>{{orbitTitle(item.title)}}</span></button>
   <button class="moon-stop moon-lab" :data-moon-lab="featured.number" @click="visit(featured.number)"><i aria-hidden="true"/>
    <span><FlaskConical :size="15"/>{{featured.number===4?'约瑟夫环':routes[featured.number][1].split(' · ')[0]}}</span>
   </button>
   <nav v-if="chapterPages.length>3" aria-label="更多小节" class="moon-more">
    <button @click="browse(-1)" aria-label="上一组小节"><ChevronLeft :size="18"/></button>
    <span aria-live="polite">{{leafStart/3+1}} / {{Math.ceil(chapterPages.length/3)}}</span>
    <button @click="browse(1)" aria-label="下一组小节"><ChevronRight :size="18"/></button>
   </nav>
  </section>
  <OrbitLoader v-if="!ready" class="solar-loading" label="点亮星图" />
 </div>
 <p v-if="notice" role="status">{{notice}}</p>
 <div ref="slot" class="solar-catalog-slot">
  <aside ref="panel" class="solar-catalog" :class="{ 'is-folded': folded, 'is-dragging': dragging }"
    :style="simple ? undefined : { transform: 'translate3d(' + offset.x + 'px,' + offset.y + 'px,0)' }">
    <div class="solar-catalog-tools">
      <button v-if="!simple" type="button" data-catalog-grip aria-label="拖动章节栏，方向键移动，Home 键归位"
        title="拖动章节栏 · 双击归位" aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight Home"
        @pointerdown="begin" @pointermove="follow" @pointerup="finish" @pointercancel="finish"
        @lostpointercapture="finish" @keydown="onKey" @dblclick="reset" @click="$event.detail === 0 && reset()">
        <GripVertical :size="21" aria-hidden="true" />
      </button>
      <label v-show="!folded" class="solar-filter">
        <Search :size="16" aria-hidden="true" />
        <input v-model="query" type="search" aria-label="查找章节" placeholder="搜索章节" />
      </label>
      <button v-if="!simple" type="button" data-catalog-reset title="章节栏归位" aria-label="章节栏归位" @click="reset">
        <RotateCcw :size="17" aria-hidden="true" />
      </button>
      <button v-if="!simple" type="button" data-catalog-toggle :aria-expanded="!folded" :title="folded?'展开章节栏':'收起章节栏'"
        :aria-label="folded?'展开章节栏':'收起章节栏'" @click="folded=!folded">
        <ChevronsDown v-if="folded" :size="19" aria-hidden="true" />
        <ChevronsUp v-else :size="19" aria-hidden="true" />
      </button>
    </div>
    <nav v-show="!folded" class="solar-chapter-list" aria-label="三扇门挑战与全部章节文字目录">
      <button v-if="openingChallenge" v-show="matchesChallenge" class="solar-opening-challenge"
        :class="{'ow-restored':lit.includes(0),'is-current':current?.startsWith('unit/monty/')}"
        @click="emit('navigate',openingChallenge.id)">
        <span>00</span><span class="solar-opening-copy"><strong>三门问题</strong></span>
        <small aria-hidden="true"><ChevronRight :size="16"/></small>
      </button>
      <button v-for="(world,i) in worlds" :key="world.section.id" v-show="matches(world.section.title)" :data-chapter="world.number" :aria-current="featured?.number===world.number?'true':undefined"
        :class="{'ow-restored':lit.includes(world.number),'is-current':current?.startsWith(world.section.id.replace('/index',''))}"
        @click="select(i)" @focus="focus(i)" @blur="focus(-1)" @pointerenter="focus(i)" @pointerleave="focus(-1)">
        <span>{{String(world.number).padStart(2,'0')}}</span>
        <strong>{{world.section.title.replace(/^\d+\.?\s*/, '')}}</strong>
        <small aria-hidden="true"><ChevronRight :size="16"/></small>
      </button>
      <p v-if="filter&&!matchesChallenge&&!worlds.some(w=>matches(w.section.title))" role="status">没有找到对应章节</p>
    </nav>
  </aside>
 </div>
</section></template>
<style scoped>
.solar-tools [data-ow-open]:hover{filter:brightness(1.18)}
.solar-labels .ow-restored b,.solar-catalog .ow-restored>span:first-child{color:#ffdc99;text-shadow:0 0 7px #ffc34d}
.solar-catalog .ow-restored small:last-child svg{display:none}
.solar-catalog .ow-restored small:last-child:after{content:"✦";color:#ffdc99;font-size:15px}
</style>

<style>
body .edition-catalog .solar-filter input,body .edition-catalog .solar-chapter-list button strong{font:500 16px/1.4 system-ui}
body .edition-catalog .solar-chapter-list button>span:first-child,body .edition-catalog .solar-chapter-list small{font-size:14px}
body .edition-catalog .solar-labels button :is(b,span){font-size:14px}
body .edition-catalog .solar-labels button{max-width:min(152px,16vw);min-height:34px}
@media(max-width:760px){body .solar-directory.edition-catalog .solar-heading{flex-wrap:wrap;gap:8px}
body .solar-directory.edition-catalog .solar-tools button{font-size:15px;padding:7px 13px}
body .edition-catalog .solar-labels button span{display:none}
body .edition-catalog .solar-labels button{padding:4px;max-width:none}
body .edition-catalog .solar-chapter-list button strong{font-size:15px}}
</style>
