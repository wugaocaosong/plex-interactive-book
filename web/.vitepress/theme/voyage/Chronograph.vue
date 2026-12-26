<script setup lang="ts">
import {computed,ref,onMounted,onBeforeUnmount,watch,shallowRef} from 'vue'
import {ChevronLeft,ChevronRight,Play,Pause,SkipBack,Code2,BookmarkPlus,BookmarkCheck,X} from 'lucide-vue-next'
import {variables,type ReplayFrame,type ReplayTrack} from './chronicle'

const props=defineProps<{track:ReplayTrack;previous?:ReplayTrack;autoplay?:boolean}>()
const emit=defineEmits<{seek:[frame:ReplayFrame];close:[]}>()
const index=ref(props.autoplay?0:props.track.cursor)
const latest=computed(()=>props.track.frames.length-1)
const frame=computed(()=>props.track.frames[index.value])
const speed=ref(1),running=ref(false),inspect=ref(false)
const saved=shallowRef<ReplayFrame>()
const prior=ref(false)
const reference=computed(()=>prior.value?props.previous?.frames[Math.min(index.value,props.previous.frames.length-1)]:saved.value)
const baseline=computed(()=>reference.value?variables(prior.value?props.previous!:props.track,reference.value):{})
const values=computed(()=>variables(props.track,frame.value))
const keys=computed(()=>Array.from(new Set([...Object.keys(values.value),...Object.keys(baseline.value)])))
const snippet=computed(()=>frame.value.code.split('\n'))
const clock=ref<HTMLElement>(),playhead=ref<HTMLInputElement>()
let timer=0
function render(value:unknown){
 if(value===undefined)return '—'
 if(typeof value==='string')return value
 return JSON.stringify(value)
}
function pause(){running.value=false;window.clearTimeout(timer)}
function show(n:number){
 index.value=Math.max(0,Math.min(n,latest.value))
 emit('seek',frame.value)
}
function seek(n:number){pause();show(n)}
function schedule(){
 window.clearTimeout(timer)
 if(!running.value||index.value>=latest.value){pause();return}
 timer=window.setTimeout(()=>{show(index.value+1);schedule()},1100/speed.value)
}
function play(){
 if(running.value){pause();return}
 if(index.value===latest.value)show(0)
 running.value=true
 schedule()
}
function mark(){
 pause()
 if(!prior.value&&saved.value===frame.value){saved.value=undefined;return}
 prior.value=false
 saved.value=frame.value
 inspect.value=true
}
function close(){
 pause()
 const trigger=clock.value?.closest('.paper-live')?.querySelector<HTMLButtonElement>('.clock-open')
 emit('close')
 trigger?.focus({preventScroll:true})
}
function keysDown(e:KeyboardEvent){
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return}
 if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return
 if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return
 e.preventDefault();e.stopPropagation()
 seek(index.value+(e.key==='ArrowLeft'?-1:1))
}
watch(speed,schedule)
onMounted(()=>{
 playhead.value?.focus({preventScroll:true})
 if(props.autoplay)play()
})
onBeforeUnmount(pause)
</script>
<template>
 <section class="chronograph" ref="clock" aria-label="算法时间机器" :data-step="index" :data-playing="running" @keydown="keysDown" @pointerdown.stop @wheel.stop>
  <div class="chrono-caption"><b>回放</b><span>{{frame.text}}</span></div>
  <aside v-if="inspect" class="chrono-glass" aria-label="代码透视">
   <header><b>代码透视</b><button v-if="previous&&previous.frames.length>1" @click="prior=!prior" :aria-pressed="prior">{{prior?'收起上轮':'对比上轮'}}</button>
    <button aria-label="收起代码" @click="inspect=false"><X/></button></header>
   <div class="chrono-source" v-if="frame.code">
    <code v-for="(line,i) in snippet" :key="i" :class="{executed:line.includes('›')}">{{line.replace('›',' ')}}</code>
   </div>
   <div v-else class="chrono-start">向前一步，查看运行代码。</div>
   <div v-if="reference" class="chrono-label">{{prior?'上轮 · 题组 '+(previous!.seed+1):'关键帧'}} · 第 {{reference.source}} 步<br>{{reference.text}}</div>
   <div v-if="keys.length" class="chrono-table" :class="{paired:!!reference}">
    <b>变量</b><b v-if="reference">{{prior?'上轮':'关键帧'}}</b><b>当前</b>
    <template v-for="key in keys" :key="key">
     <span>{{key}}</span><span v-if="reference">{{render(baseline[key])}}</span>
     <span :class="{changed:reference&&render(values[key])!==render(baseline[key])}">{{render(values[key])}}</span>
    </template>
   </div>
   <small v-if="track.chapter===13">代码中的行号和列号从 0 开始。<br></small>
   <small v-if="saved&&!prior">拖动时间轴，与标记时刻对照。</small>
  </aside>
  <div class="chrono-rail">
   <button aria-label="回放起点" title="回到起点" :disabled="!index" @click="seek(0)"><SkipBack/></button>
   <button aria-label="回放上一步" title="上一步" :disabled="!index" @click="seek(index-1)"><ChevronLeft/></button>
   <button :aria-label="running?'暂停回放':'自动回放'" :title="running?'暂停回放':'自动回放'" @click="play"><Pause v-if="running" fill="currentColor"/><Play v-else fill="currentColor"/></button>
   <button aria-label="回放下一步" title="下一步" :disabled="index===latest" @click="seek(index+1)"><ChevronRight/></button>
   <input ref="playhead" aria-label="回放进度" type="range" min="0" :max="latest" :value="index" :style="{'--progress':index/Math.max(latest,1)*100+'%'}" @pointerdown="pause" @input="seek(+($event.target as HTMLInputElement).value)">
   <output>{{index}} / {{latest}}</output>
   <button class="chrono-speed" aria-label="回放倍速" title="切换倍速" @click="speed=speed===2?0.5:speed*2">{{speed}}×</button>
   <button :aria-pressed="!!saved&&!prior" aria-label="标记关键帧" title="标记关键帧后拖动对照" @click="mark"><BookmarkCheck v-if="saved&&!prior"/><BookmarkPlus v-else/></button>
   <button :aria-pressed="inspect" aria-label="代码透视" title="代码透视" @click="inspect=!inspect"><Code2/></button>
   <button aria-label="退出回放" title="退出回放，恢复实验现场" @click="close"><X/></button>
  </div>
 </section>
</template>
<style src="./chronograph.css"></style>
