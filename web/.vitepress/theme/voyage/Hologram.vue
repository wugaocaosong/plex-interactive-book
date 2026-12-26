<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { hashAction, hashLayout, initial, queenAction, queenMetrics, type HashState, type QueenState } from './discovery'
import { createHologram } from './hologram'
import type { StageProps, StageStep } from './contract'

const props=defineProps<StageProps>()
const emit=defineEmits<{step:[step:StageStep]}>()
const s=computed<HashState|QueenState>(()=> props.state ?? initial(props.chapter,props.seed,props.challenge))
const h=computed(()=>s.value.kind==='hash'?hashLayout(s.value):null)
const q=computed(()=>s.value.kind==='queen'?queenMetrics(s.value):null)
const canvas=ref<HTMLCanvasElement>(), overlay=ref<HTMLDivElement>()
const unavailable=ref(false)
let viewer: ReturnType<typeof createHologram>|undefined
function choose(i:number){
  const v=s.value
  emit('step',v.kind==='queen'?queenAction(v,'tile',i):hashAction(v,'slot',i))
}
function fallback(){
  unavailable.value=true
  viewer?.dispose()
  viewer=undefined
}
function key(e:KeyboardEvent){
  if(e.key==='ArrowLeft')viewer?.rotate(-.24,0)
  else if(e.key==='ArrowRight')viewer?.rotate(.24,0)
  else if(e.key==='ArrowUp')viewer?.rotate(0,.13)
  else if(e.key==='ArrowDown')viewer?.rotate(0,-.13)
  else if(e.key==='Home')viewer?.rotate(0,0)
  else return
  e.preventDefault()
  e.stopPropagation()
}
function update(){
  if(!viewer||!overlay.value)return
  const old=overlay.value.contains(document.activeElement)
  const k=old?(document.activeElement as HTMLElement).dataset.voyageAct:null
  viewer.refresh(s.value)
  if(old){
    const next=Array.from(overlay.value.querySelectorAll('button')).find(b=>b.dataset.voyageAct===k)
    ;(next??canvas.value)?.focus({preventScroll:true})
  }
}
onMounted(()=>{
  try{
    if(!canvas.value||!overlay.value)return
    viewer=createHologram({canvas:canvas.value,overlay:overlay.value,choose,fallback})
    update()
  }catch{fallback()}
})
watch(s,update,{flush:'post'})
onBeforeUnmount(()=>viewer?.dispose())
</script>
<template>
  <section class="v-hologram">
    <div v-if="!unavailable" class="vh-sky">
      <canvas ref="canvas" tabindex="0" :aria-label="(h?'三维泊位环':'三维信标阵列')+'。拖动或用方向键转动视角，Home 复位。'" @keydown="key"/>
      <div class="vh-index" ref="overlay"></div>
    </div>
    <p v-else role="status">当前设备未启用三维显示。可在主实验或下方继续操作。</p>
    <div v-if="!unavailable" class="vh-tools">
      <button aria-label="左转视角" @click="viewer?.rotate(-.62,0)">↶</button>
      <button @click="viewer?.rotate(0,0)">视角复位</button>
      <button aria-label="右转视角" @click="viewer?.rotate(.62,0)">↷</button>
      <button @click="viewer?.rotate(0,1)">俯视</button>
    </div>
    <template v-if="s.kind==='hash' && h">
      <p aria-live="polite">{{s.filled<3?'点选泊位，停入 '+h.keys[s.filled]+' 号船。':s.deletion==='none'?'先删除 '+h.keys[1]+' 号船。数字标签显示泊位号与当前内容。':h.hit?'找到 '+h.target+' 号。经过 '+s.path.join(' → '):h.miss?'提前返航。经过 '+s.path.join(' → '):'点击泊位，依次探查 '+h.target+' 号船。'}}</p>
      <div class="vh-tools">
        <button :disabled="s.filled<3" @click="emit('step',hashAction(s,'clear'))">直接清空</button>
        <button :disabled="s.filled<3" @click="emit('step',hashAction(s,'mark'))">留下标记</button>
      </div>
      <div v-if="unavailable" class="vh-tools">
        <button v-for="(v,i) in h.slots" :key="i" @click="choose(i)">{{i}} · {{v??'空'}}</button>
      </div>
    </template>
    <template v-else-if="s.kind==='queen'&&q">
      <p aria-live="polite">{{q.win?'全部信标已点亮。':q.dead?'下一行已封锁，试着退一行。':q.conflict.length?'冲突来自第 '+q.conflict.map(i=>i+1).join('、')+' 行。':'第 '+(q.row+1)+' 行，点击列号布设。'}}{{!unavailable?'拖动模型可环视。':''}}</p>
      <div class="vh-tools">
        <button :disabled="q.row<=(s.first===null?0:1)" @click="emit('step',queenAction(s,'undo'))">退一行</button>
        <button @click="emit('step',queenAction(s,'light'))">{{s.show?'隐藏光束':'显示光束'}}</button>
      </div>
      <div v-if="unavailable && !q.win" class="vh-tools">
        <button v-for="n in s.size" :key="n" @click="choose(n-1)">第 {{n}} 列</button>
      </div>
    </template>
  </section>
</template>

<style>
.v-hologram{display:flex;flex-direction:column;gap:12px;width:100%;font-size:14px;color:#122f55}
.v-hologram .vh-sky{position:relative;width:100%;aspect-ratio:1/1;max-height:55vh;overflow:hidden;border-radius:9px;background:url('../paper/ring-sky.webp') 75% top/cover}
.v-hologram canvas,.v-hologram .vh-index{display:block;position:absolute;width:100%;height:100%;inset:0}
.v-hologram canvas{touch-action:none;cursor:grab}
.v-hologram canvas:active{cursor:grabbing}
.v-hologram .vh-index{pointer-events:none}
.v-hologram .vh-index button{position:absolute;transform:translate(-50%,-50%);pointer-events:auto;background:#03162aed;color:#e9f5ff;white-space:nowrap;line-height:1.35;padding:3px 5px;min-width:23px;width:auto;min-height:23px;font:600 12px/1.4 "Microsoft YaHei",sans-serif;border-radius:5px;border:1px solid #85ccef99}
.v-hologram .vh-tools{display:flex;align-items:center;gap:7px;flex-wrap:wrap;justify-content:center}
.v-hologram .vh-tools button{padding:5px 10px;color:#e5f6ff;border-radius:5px;border:1px solid #669bc4aa;background:#102944;font-size:13px;cursor:pointer}
.v-hologram .vh-index button:hover,.v-hologram .vh-tools button:hover:enabled{cursor:pointer;background:#294b79;color:#ffdaa2;border-color:#ffda8c}
.v-hologram .vh-tools button:disabled{opacity:.45}
.v-hologram p{font-size:14px;line-height:1.6;margin:0;text-align:center;color:#122f55}
.v-hologram :is(button,canvas):focus-visible{outline:2px solid #ffce7c;outline-offset:-2px}
</style>