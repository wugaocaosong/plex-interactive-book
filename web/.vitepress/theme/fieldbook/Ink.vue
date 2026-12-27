<script setup lang="ts">
import {ref} from 'vue'
import {scene,record,notice} from './hub'
import {scratch} from './scratch'
import {updateLearning} from '../learning-store'
import {boardWorkspace,createBoard,MAX_BOARDS,type BlackboardWorkspace,type BlackboardMark} from '../blackboard-model'
const paper=ref<SVGSVGElement>(),lines=ref<BlackboardMark[]>([]),status=ref(''),busy=ref(false)
const temp=scratch('ink')
try{const data=JSON.parse(temp.value||'[]');if(Array.isArray(data))lines.value=data}catch{}
let pen=-1
function saveDraft(){temp.value=lines.value.length?JSON.stringify(lines.value):'';pen=-1}
function begin(e:PointerEvent){
 if(!e.isPrimary||e.button!==0||busy.value||lines.value.length>=150)return
 pen=e.pointerId
 paper.value?.setPointerCapture(pen)
 lines.value.push({id:crypto.randomUUID(),kind:'stroke',color:'#173961',strokeWidth:4,points:[]})
 status.value=''
 move(e)
}
function move(e:PointerEvent){
 if(e.pointerId!==pen||!paper.value)return
 const mat=paper.value.getScreenCTM(),points=lines.value.at(-1)?.points
 if(!mat||!points||points.length>=800)return
 const a=new DOMPoint(e.clientX,e.clientY).matrixTransform(mat.inverse())
 if(a.x<0||a.x>1000||a.y<0||a.y>600)return
 const p=points.at(-1)
 if(!p||Math.hypot(p[0]-a.x,p[1]-a.y)>2)points.push([Math.round(a.x),Math.round(a.y)])
}
async function keep(){
 const section=scene.value.section
 busy.value=true
 try{
  const board=createBoard('手写推理 '+new Date().toLocaleTimeString('zh-CN'))
  board.background='#fff7e8';board.marks=JSON.parse(JSON.stringify(lines.value))
  const data=await updateLearning<BlackboardWorkspace>('blackboard:'+section,boardWorkspace(section),previous=>{
   const next=boardWorkspace(section,previous)
   if(next.boards.length>=MAX_BOARDS)return next
   next.boards.push(board);next.activeId=board.id;next.updatedAt=new Date().toISOString()
   return next
  })
  if(data.activeId!==board.id){status.value='黑板已满。请先整理已有画板，草稿仍保留。';return}
  await record('手写推理',board.name+' 已加入随手黑板')
  status.value='已存入随手黑板和研究档案'
  lines.value=[];saveDraft()
 }catch{notice.value='手写推理未保存，请重试。'}
 finally{busy.value=false}
}
</script>
<template>
<svg ref="paper" viewBox="0 0 1000 600" aria-label="用鼠标或手写笔画出推理过程，也可在右侧输入文字" @pointerdown.prevent="begin" @pointermove="move" @pointerup="saveDraft" @lostpointercapture="saveDraft">
<polyline v-for="m in lines" :key="m.id" :points="m.points?.map(p=>p.join(',')).join(' ')" :stroke="m.color" stroke-linecap="round" stroke-linejoin="round" stroke-width="4" fill="none"/>
</svg>
<div class="fd-row"><button :disabled="busy||!lines.length" @click="lines.pop();saveDraft()">撤回</button><button :disabled="busy||!lines.length" @click="keep">保存手迹</button><small aria-live="polite">{{status||'在方格纸上写下推理过程'}}</small></div>
</template>
<style scoped>
svg{display:block;width:100%;touch-action:none;cursor:crosshair;border:1px solid #af935c;background-color:#fff7e9;background-image:linear-gradient(#3867971f 1px,transparent 1px),linear-gradient(90deg,#3867971f 1px,transparent 1px);background-size:5% 8.3333%;border-radius:4px}
</style>