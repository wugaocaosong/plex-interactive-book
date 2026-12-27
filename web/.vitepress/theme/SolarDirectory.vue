<script setup lang="ts">
import StarDust from './StarDust.vue'
import './solar-directory.css';
import {ref,computed,onMounted,onBeforeUnmount,watch,inject,defineAsyncComponent} from 'vue';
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
const openingChallenge=computed(()=>props.sections.find(section=>section.id==='unit/monty/rules'));
const matchesChallenge=computed(()=>!query.value||'学习者分析 三门问题 三扇门挑战 游戏规则 豪车'.includes(query.value.trim().toLowerCase()));
let motion:MediaQueryList|undefined;
function motionChanged(){/* The learning directory is an interactive map; keep orbital motion active. */}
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
function select(i:number){
 if(flying)return
 const id=worlds.value[i].section.id
 if(simple.value||paused.value||!engine||matchMedia('(prefers-reduced-motion:reduce)').matches){emit('navigate',id);return}
 flying=true;engine.flyTo(i)
 window.setTimeout(()=>{flying=false;if(!disposed)emit('navigate',id)},610)
}
async function start(){const own=++generation;engine?.dispose();engine=undefined;ready.value=false;model.value='loading';if(simple.value){ready.value=true;return;}try{const {SolarEngine}=await import('./solar-engine');if(disposed||own!==generation)return;engine=new SolarEngine(canvas.value!,worlds.value.length,v=>labels.value=v,select,()=>{failed.value=true;simple.value=true;notice.value='三维目录不可用，已显示文字章节。';},state=>model.value=state);engine.pause(paused.value||orbitOpen.value);await engine.ready;if(!disposed&&own===generation)ready.value=true;}catch{if(disposed||own!==generation)return;failed.value=true;simple.value=true;notice.value='已切换为简化目录。';}}
watch([paused,orbitOpen],([p,o])=>engine?.pause(p||o));watch(simple,()=>void start());
watch(()=>props.recommended,()=>{paused.value=false;});
onMounted(()=>{motion=matchMedia('(prefers-reduced-motion: reduce)');if(props.force3d)simple.value=false;else motionChanged();motion.addEventListener('change',motionChanged);void start();});
onBeforeUnmount(()=>{disposed=true;motion?.removeEventListener('change',motionChanged);generation++;engine?.dispose();});
</script>
<template><section class="solar-directory edition-catalog" :data-ready="ready" :data-simple="simple" aria-label="星轨章节目录">
 <header class="solar-heading"><div><h2>章节导航</h2></div><div class="solar-tools"><button data-ow-open @click="orbitOpen=true">✧　失落的轨道　{{lit.length}} / 17</button><button v-if="!simple" :aria-pressed="paused" @click="paused=!paused">{{paused?'继续公转':'暂停公转'}}</button></div></header>
 <OrbitWorld v-if="orbitOpen" @jump="visit" @close="orbitOpen=false"/>
 <div v-if="recommended" class="solar-recommendation" role="status"><strong>建议从这里开始</strong><span>{{worlds.find(w=>w.section.id===recommended)?.section.title.replace(/^\d+\.?\s*/, '')||'已定位章节'}}</span><button type="button" @click="emit('navigate',recommended)">从这里开始 →</button></div>
 <div v-show="!simple" class="solar-stage"><canvas ref="canvas" aria-label="星轨知识目录：拖动观察，点击知识星球进入章节"/><StarDust v-if="!simple" :paused="paused||orbitOpen" meteors/><svg class="solar-leaders" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><template v-for="(p,i) in targets" :key="i"><line v-if="p.visible&&labels[i]&&hovered===i" :x1="labels[i].x" :y1="labels[i].y" :x2="p.x" :y2="p.y"/></template></svg>
  <nav class="solar-labels" aria-label="章节星体"><button v-for="(world,i) in worlds" :key="world.section.id" :style="style(i)" :class="{'ow-restored':lit.includes(world.number),'is-current':current?.startsWith(world.section.id.replace('/index','')),'is-recommended':recommended===world.section.id}" :aria-label="`${recommended===world.section.id?'你的学习起点：':''}进入${String(world.number).padStart(2,'0')} ${world.section.title.replace(/^\d+\.?\s*/, '')}`" @pointerenter="focus(i)" @pointerleave="focus(-1)" @focus="focus(i)" @blur="focus(-1)" @click="select(i)"><b>{{String(world.number).padStart(2,'0')}}</b><span>{{world.section.title.replace(/^\d+\.?\s*/, '')}}</span><em v-if="recommended===world.section.id">你的学习起点</em></button></nav>
  <div v-if="!ready" class="solar-loading" role="status">正在点亮章节星体…</div>
 </div>
 <p v-if="notice" role="status">{{notice}}</p>
 <aside class="solar-catalog"><label class="solar-filter"><input v-model="query" type="search" aria-label="查找章节" placeholder="搜索章节"/></label><nav class="solar-chapter-list" aria-label="三扇门挑战与全部章节文字目录"><button v-if="openingChallenge" v-show="matchesChallenge" class="solar-opening-challenge" :class="{'ow-restored':lit.includes(0),'is-current':current?.startsWith('unit/monty/')}" @click="emit('navigate',openingChallenge.id)"><span>00</span><span class="solar-opening-copy"><strong>三门问题</strong></span><small aria-hidden="true">↗</small></button><button v-for="(world,i) in worlds" :key="world.section.id" v-show="!query||world.section.title.toLowerCase().includes(query.toLowerCase())" :class="{'ow-restored':lit.includes(world.number),'is-current':current?.startsWith(world.section.id.replace('/index',''))}" @click="select(i)" @focus="focus(i)" @blur="focus(-1)"><span>{{String(world.number).padStart(2,'0')}}</span><strong>{{world.section.title.replace(/^\d+\.?\s*/, '')}}</strong><small aria-hidden="true">↗</small></button></nav><p v-if="query&&!matchesChallenge&&!worlds.some(w=>w.section.title.toLowerCase().includes(query.toLowerCase()))" role="status">没有找到对应章节</p></aside>
</section></template>
<style scoped>
.solar-tools [data-ow-open]{color:#ffdb91;border-color:#c4a168;font-size:13px;letter-spacing:.04em;background:linear-gradient(140deg,#233f6e,#0d2540);box-shadow:inset 0 0 0 3px #10263b}
.solar-tools [data-ow-open]:hover{box-shadow:0 0 12px #ffd68a55}
.solar-labels .ow-restored b,.solar-catalog .ow-restored>span:first-child{color:#ffdc99;text-shadow:0 0 7px #ffc34d}
.solar-catalog .ow-restored small:last-child{font-size:0}
.solar-catalog .ow-restored small:last-child:after{content:"✦";color:#ffdc99;font-size:15px}
</style>

<style>
body .solar-directory.edition-catalog .solar-heading h2{display:block;transform:none!important;clip-path:none!important;background:none!important;color:#f5e7ca!important;text-shadow:none!important;box-shadow:none!important;padding:0!important;font:600 clamp(24px,2.5vw,38px)/1.3 "STSong","SimSun",serif!important;letter-spacing:.04em}
body .edition-catalog .solar-heading h2:before,body .edition-catalog .solar-heading h2:after,body .edition-catalog .solar-tools button:before,body .edition-catalog .solar-tools button:after{display:none!important}
body .solar-directory.edition-catalog .solar-tools button{font:500 16px/1.5 system-ui!important;padding:7px 14px!important;color:#f1d899!important;background:#0c2139!important;border:1px solid #b69c6f80!important;border-radius:5px!important;box-shadow:none!important;transform:none!important;clip-path:none!important;letter-spacing:.02em;text-shadow:none}
body .edition-catalog .solar-tools button:hover{background:#233f62!important}
body .solar-directory.edition-catalog .solar-chapter-list button{border:none;box-shadow:none;min-height:46px;border-radius:5px}
body .solar-directory.edition-catalog .solar-chapter-list .solar-opening-challenge{box-shadow:none!important;background:#d3b47313;margin:0;border:0}
body .edition-catalog .solar-filter input,body .edition-catalog .solar-chapter-list button strong{font:500 16px/1.4 system-ui}
body .edition-catalog .solar-chapter-list button>span:first-child,body .edition-catalog .solar-chapter-list small{font-size:14px}
body .edition-catalog .solar-labels button :is(b,span){font-size:14px}
body .edition-catalog .solar-labels button{max-width:min(152px,16vw);min-height:34px}
@media(max-width:760px){body .solar-directory.edition-catalog .solar-heading{flex-wrap:wrap;gap:8px}
body .solar-directory.edition-catalog .solar-tools button{font-size:14px!important;padding:5px 10px!important}
body .edition-catalog .solar-labels button span{display:none}
body .edition-catalog .solar-labels button{padding:4px;max-width:none}
body .edition-catalog .solar-chapter-list button strong{font-size:15px}}
</style>
