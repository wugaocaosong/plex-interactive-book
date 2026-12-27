<script setup lang="ts">
import {ref,onMounted,onBeforeUnmount,watch} from 'vue'
import {piecesOf, type Display} from './hinges'
import {missions} from '../voyage/catalog'
import {localLearningKey} from '../learning-scope'
import {Rotate3D, Home, X, ZoomIn, ZoomOut, Scan} from 'lucide-vue-next'
const props=defineProps<{model:Display}>()
const emit=defineEmits<{close:[]}>()
const rig=piecesOf(props.model)
const dlg=ref<HTMLDialogElement>(),canvas=ref<HTMLCanvasElement>()
const open=ref(100),az=ref(-.24),elev=ref(.63),zoom=ref(1),fallback=ref(false),ready=ref(false)
let device:ReturnType<typeof import('./orrery').instrument>|undefined, resize:ResizeObserver|undefined,frame=0,disposed=false
let start:{x:number;y:number;az:number;el:number}|undefined
function startDrag(e:PointerEvent){
 if(!e.isPrimary)return
 start={x:e.clientX,y:e.clientY,az:az.value,el:elev.value}
 ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}
function drag(e:PointerEvent){
 if(!start||!e.isPrimary)return
 az.value=start.az-(e.clientX-start.x)*.01
 elev.value=Math.min(1.55,Math.max(.12,start.el+(e.clientY-start.y)*.01))
}
function magnify(d:number){zoom.value=Math.min(2.3,Math.max(.58,zoom.value+d))}
function reset(){az.value=-.24;elev.value=.63;open.value=100;zoom.value=1}
function key(e:KeyboardEvent){
 if((e.target as Element).matches('input'))return
 if(e.key==='ArrowLeft')az.value-=.2
 else if(e.key==='ArrowRight')az.value+=.2
 else if(e.key==='ArrowUp')elev.value=Math.min(1.55,elev.value+.1)
 else if(e.key==='ArrowDown')elev.value=Math.max(.12,elev.value-.1)
 else if(e.key==='Home')reset()
 else return
 e.preventDefault()
}
watch([open,az,elev,zoom],()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>device?.view(az.value,elev.value,zoom.value,open.value/100))})
onMounted(async()=>{
 dlg.value?.showModal()
 try{
   if(localStorage.getItem(localLearningKey('light'))==='1')throw Error()
   const {instrument}=await import('./orrery')
   if(disposed||!canvas.value)return
   device=instrument(canvas.value,props.model);resize=new ResizeObserver(device.resize);resize.observe(canvas.value)
   device.resize();ready.value=true
 }catch{fallback.value=true}
})
onBeforeUnmount(()=>{disposed=true;resize?.disconnect();cancelAnimationFrame(frame);device?.close();dlg.value?.close()})
</script>
<template>
<Teleport to="body"><dialog class="plex-model" ref="dlg" @cancel.prevent="emit('close')" @keydown.stop="key" @wheel.stop aria-label="机械立体书观赏">
 <header><div><small>✧　PLEX　 /　{{missions[model.chapter].folio}}</small><h2>{{missions[model.chapter].title}}</h2></div>
 <span>{{rig.note}}</span><button aria-label="关闭观赏" @click="emit('close')"><X/></button></header>
 <section @pointerdown="startDrag" @pointermove="drag" @lostpointercapture="start=undefined" @wheel.prevent="magnify($event.deltaY<0?.11:-.11)" tabindex="0" aria-label="拖动旋转，滚轮缩放，方向键调整视角">
 <canvas v-if="!fallback" ref="canvas" :data-rendered="ready"></canvas>
 <span v-if="!ready&&!fallback" role="status">正在展开机械结构…</span>
 <div class="model-flat" v-if="fallback" :style="{transform:'perspective(1050px) rotateX('+(1.55-elev)*.68+'rad) rotateZ('+az+'rad) scale('+zoom+')',scale:Math.max(.12,open/100)+' 1'}">
 <svg viewBox="0 0 100 100"><path v-for="([i,j],k) in rig.edges" :key="k" :d="'M'+(50+rig.pieces[i].x*10)+','+(50+rig.pieces[i].z*10)+' L'+(50+rig.pieces[j].x*10)+','+(50+rig.pieces[j].z*10)" stroke="#e4ac59" stroke-width=".84"/></svg>
 <b v-for="(p,i) in rig.pieces" :key="i" :class="{lit:p.lit,tile:p.size}" :style="{left:(50+p.x*10)+'%',top:(50+p.z*10)+'%',width:(p.size?p.size*9.8:12)+'%'}">{{p.label}}</b></div>
 </section>
 <footer><p><Rotate3D :size="19"/> {{fallback?'轻量观赏 · ':''}}拖动旋转 · 滚轮缩放</p>
 <label>折页<input type="range" min="0" max="100" v-model.number="open" aria-label="折页展开程度">{{open}}%</label>
 <button @click="az=0;elev=1.55;open=100" title="俯视"><Scan/>俯视</button>
 <button aria-label="缩小" @click="magnify(-.15)"><ZoomOut/></button><button aria-label="放大" @click="magnify(.15)"><ZoomIn/></button>
 <button @click="reset" title="复位"><Home/>复位</button></footer>
</dialog></Teleport>
</template>
<style scoped>
.plex-model{width:min(1270px,96vw);height:min(900px,94dvh);padding:0;color:#fae3b6;border:1px solid #bb9657;border-radius:14px;background:linear-gradient(#0611267c,#0a2446b8),url('./midnight.webp') center/cover #081830;overflow:hidden;font:15px/1.5 system-ui}
.plex-model::backdrop{background:#051226d9}
.plex-model[open]{display:grid;grid-template-rows:auto minmax(0,1fr) auto}
header,footer,button,p,label{display:flex;gap:10px;align-items:center}
header,footer{padding:14px 3%;justify-content:space-between;gap:8px}
header{background:linear-gradient(#041027db,transparent)}header>span{margin-left:auto;margin-right:2%}
h2{font:600 clamp(20px,2.3vw,33px)/1.35 'Noto Serif SC',serif;margin:0}
section{cursor:grab;min-height:0;position:relative;display:grid;place-items:center;touch-action:none;overflow:hidden}
section:active{cursor:grabbing}section>span{position:absolute}
canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
footer{justify-content:center;flex-wrap:wrap;background:#04132dc9;border-top:1px solid #f1c7803d}
button{background:#11284699;border:1px solid #dac08a6b;color:#ffecc9;cursor:pointer;min-height:39px;padding:7px 12px;border-radius:7px}
button:hover,button:focus-visible{background:#f8dfad;color:#102851}button svg{width:19px;height:19px}
label{min-width:215px;font-variant-numeric:tabular-nums;margin:0 2%}input{accent-color:#ddae62}
p{margin:0}.model-flat{position:relative;width:min(88vw,60vh);aspect-ratio:1;border-radius:50%;border:8px double #b78845;background:repeating-radial-gradient(#102745 0 6%,#a88748 6% 6.3%);box-shadow:0 15px 0 #916534}
.model-flat svg{width:100%;height:100%}
.model-flat b{position:absolute;display:grid;place-items:center;aspect-ratio:1;translate:-50% -50%;background:#213e68;border:2px solid #ecbd6b;border-radius:50%;font-size:clamp(10px,1.5vw,18px)}
.model-flat b.lit{background:#ffe7b7;color:#102c54}.model-flat b.tile{border-radius:0;border-width:1px}
@media(max-width:720px){header>span,p{display:none}label{width:100%;justify-content:center}footer{padding:9px}button{padding:6px 9px}}
</style>
