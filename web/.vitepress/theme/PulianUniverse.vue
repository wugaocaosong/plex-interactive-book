<script setup lang="ts">
import { defineAsyncComponent, onBeforeUnmount, onMounted, ref } from 'vue'
const props=defineProps<{gate?:boolean;navigate?:(url:string)=>Promise<unknown>}>()
import StarDust from './StarDust.vue'
import PidAccount from './PidAccount.vue'
import { nebula } from './pulian-sky'

import PulianMark from './PulianMark.vue'
import LittleE from './LittleE.vue'
import type {Mood} from './little-e'
const GrowthMap=import.meta.env.MODE==='portal'?undefined:defineAsyncComponent(()=>import('./GrowthMap.vue'))
const identity=ref(''),growth=ref(false),inDialog=ref(false)
const local=ref(false),homeMood=ref<Mood>('wave')
let homeTimer=0
function wave(){
  clearTimeout(homeTimer);homeMood.value='wave'
  homeTimer=window.setTimeout(()=>homeMood.value='idle',1550)
}
function switchMap(value:boolean){
  if(flight.value)return
  if(value&&!logged.value){
    if(props.gate)afterLogin.value='/#growth'
    else history.replaceState(history.state,'','#growth')
    pid.value?.show();return
  }
  growth.value=value
  reset()
  space?.setActive(!value)
  history.replaceState(history.state,'',value?'#growth':location.pathname)
  if(!value)wave()
}
function dialog(open:boolean){
  inDialog.value=open
  if(!open)afterLogin.value=''
  if(!open&&!logged.value&&location.hash==='#growth')history.replaceState(history.state,'',location.pathname)
}
const destinations=[
  {id:'book',title:'星轨书库',caption:'阅读交互教材',href:'/library/'},
  {id:'link',title:'LINK 星系',caption:'演练课堂教学',href:'https://link.wuyeni.cn/'},
  {id:'plex',title:'PLEX 编程星系',caption:'学习 Python 编程',href:''},
  {id:'omnia',title:'Omnia 万象志',caption:'探索生物与化学',href:'https://omnia.wuyeni.cn/'}
] as const
type World=typeof destinations[number]
const bookSession=ref(false)
const afterLogin=ref('')
const pid=ref<InstanceType<typeof PidAccount>>()
const logged=ref(false),bound=ref<string[]>([]),urls=ref<Record<string,string>>({})
function change(user:{pid:string;links:{site:string;account?:string}[]}|null,roots:Record<string,string>){
  logged.value=!!user
  bound.value=user?.links.filter(l=>l.account).map(l=>l.site)||[]
  urls.value=roots
  identity.value=user?.pid||''
  if(user&&location.hash==='#growth')switchMap(true)
}
function address(w:World){
  if(w.id==='book')return w.href
  if(w.id==='link'&&logged.value&&bound.value.includes('link'))return urls.value.link+'/dashboard'
  if(logged.value||w.id==='plex')return urls.value[w.id]||w.href
  return w.href
}
const canvas=ref<HTMLCanvasElement>(),sky=ref<HTMLCanvasElement>(),nav=ref<HTMLElement>()
const live=ref(false),moving=ref(false),adjusted=ref(false),flight=ref<World>()
let space:ReturnType<typeof import('./pulian-space').createSpace>|undefined
let gone=false,timer=0,drag=false,x=0,y=0,pressed:number|undefined
function down(e:PointerEvent){
  if(e.button!==0||!e.isPrimary||flight.value)return
  x=e.clientX;y=e.clientY;drag=false;pressed=e.pointerId
}
function move(e:PointerEvent){
  if(pressed!==e.pointerId||!live.value)return
  if(!drag&&Math.hypot(x-e.clientX,y-e.clientY)<6)return
  nav.value?.setPointerCapture(e.pointerId)
  space?.move(e.clientX-x,e.clientY-y)
  x=e.clientX;y=e.clientY;moving.value=adjusted.value=drag=true
}
function up(){moving.value=false;pressed=undefined}
function wheel(e:WheelEvent){
  if(!live.value||flight.value||e.ctrlKey)return
  e.preventDefault();space?.zoom(e.deltaY);adjusted.value=true
}
function cancel(){
  clearTimeout(timer);flight.value=undefined;space?.fly();drag=false
}
function reset(){cancel();space?.reset();adjusted.value=false}
function key(e:KeyboardEvent){
  if(document.querySelector('dialog[open]'))return
  if(growth.value){if(e.key==='Escape')switchMap(false);return}
  if(e.key==='Escape')reset()
  if(e.key.startsWith('Arrow')&&!flight.value){
    const nodes=Array.from(nav.value!.querySelectorAll<HTMLElement>('.destination'))
    const i=nodes.indexOf(document.activeElement as HTMLElement)
    const delta=e.key==='ArrowLeft'?3:e.key==='ArrowRight'?1:2
    nodes[i<0?0:(i+delta)%4].focus({preventScroll:true})
    e.preventDefault()
  }
}
function arrive(){
  clearTimeout(timer)
  const w=flight.value
  if(!w)return
  if(w.id==='book'&&props.navigate)void props.navigate(w.href).finally(cancel)
  else if(!address(w)){reset();void openPlex()}
  else window.location.assign(address(w))
}
function enter(e:MouseEvent,w:World){
  if(address(w)&&(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey))return
  e.preventDefault();e.stopPropagation()
  if((drag&&e.detail)||flight.value)return
  if(props.gate&&w.id==='book'){afterLogin.value='/library/';pid.value?.show();return}
  if(local.value&&logged.value&&(w.id==='link'||w.id==='omnia')&&!bound.value.includes(w.id)){
    pid.value?.show(w.id);return
  }
  flight.value=w
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){arrive();return}
  space?.fly(w.id)
  timer=window.setTimeout(arrive,1100)
}
function fallback(){live.value=false;space?.dispose();space=undefined}
onMounted(async()=>{
  window.addEventListener('pageshow',reset)
  window.addEventListener('keydown',key)
  local.value=!!(window as Window & {__PID_LOCAL__?:boolean}).__PID_LOCAL__
  bookSession.value=!!(window as Window & {__PLEX_BOOK_SESSION__?:boolean}).__PLEX_BOOK_SESSION__
  if(props.gate&&new URL(location.href).searchParams.get('next')!=='/')pid.value?.show()
  wave()
  nebula(sky.value!)
  try{
    const {createSpace}=await import('./pulian-space')
    if(gone)return
    space=createSpace(canvas.value!,Array.from(nav.value!.querySelectorAll('.destination')),()=>live.value=true,fallback)
    if(growth.value)space.setActive(false)
  }catch{fallback()}
})
onBeforeUnmount(()=>{
  gone=true;clearTimeout(homeTimer);clearTimeout(timer);space?.dispose()
  window.removeEventListener('pageshow',reset);window.removeEventListener('keydown',key)
})
const plex = 'https://106.15.77.40/'
const panel = ref<HTMLDialogElement>()
const status = ref<'checking' | 'ready' | 'offline'>('checking')
let pending: AbortController | undefined

function cancelCheck() {
  pending?.abort()
  pending = undefined
}
onBeforeUnmount(cancelCheck)

// Only contact PLEX after a user gesture. A successful opaque response confirms
// a connection, not login or application health. Never fall back to plain HTTP.
async function openPlex() {
  cancelCheck()
  const request = pending = new AbortController()
  status.value = 'checking'
  panel.value?.showModal()
  const timeout = setTimeout(() => request.abort(), 6000)
  try {
    await fetch(plex, {
      method: 'HEAD', mode: 'no-cors', credentials: 'omit', cache: 'no-store',
      referrerPolicy: 'no-referrer', signal: request.signal
    })
    if (pending === request) status.value = 'ready'
  } catch {
    if (pending === request) status.value = 'offline'
  } finally {
    clearTimeout(timeout)
    if (pending === request) pending = undefined
  }
}
</script>
<template>
  <main class="pulian-universe" :class="{live,moving,flying:flight,personal:growth,signing:inDialog}">
    <canvas ref="sky" class="mist" aria-hidden="true"/>
    <StarDust :paused="inDialog" meteors shelf />
    <svg viewBox="0 0 1600 900" class="route" preserveAspectRatio="none" aria-hidden="true">
      <g transform="rotate(-13 757 394)">
        <ellipse cx="757" cy="394" rx="666" ry="207" stroke="#93bee4" stroke-opacity=".34" fill="none"/>
        <circle v-for="a in [12,74,163,191,273,316]" :key="a" :cx="757+666*Math.cos(a*.017453)" :cy="394+207*Math.sin(a*.017453)" r="3.1" fill="#fff7df"/>
      </g>
    </svg>
    <canvas ref="canvas" class="space" aria-hidden="true"/>
    <header><h1 aria-label="谱联宇宙"><PulianMark/></h1></header>
    <div v-if="local||gate||bookSession" class="modes">
      <button :aria-pressed="!growth" @click="switchMap(false)">宇宙全景</button>
      <button :aria-pressed="growth" @click="switchMap(true)">成长星图</button>
    </div>
    <PidAccount ref="pid" :gate="gate" :after-login="afterLogin" @change="change" @dialog="dialog"/>
    <GrowthMap v-if="growth&&identity" :key="identity+bound.join()" :pid="identity" :bound="bound" :roots="urls" :book-only="bookSession" @plex="openPlex" @account="pid?.show($event)"/>
    <button v-if="!growth&&!inDialog" class="guide-e" aria-label="小 E，挥挥手" @click="wave">
      <LittleE :mood="flight?'fly':homeMood"/>
    </button>
    <nav :inert="growth" class="vp-raw" ref="nav" aria-label="星系导航" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up" @pointerleave="up" @wheel="wheel" @dragstart.prevent>
      <component v-for="w in destinations" :key="w.id" :is="address(w)?'a':'button'"
        :href="address(w)||undefined" :rel="w.id==='book'?undefined:'noopener noreferrer'"
        :class="['destination',w.id,{selected:flight?.id===w.id}]" :data-site="w.id" @click="enter($event,w)">
        <i aria-hidden="true"/>
        <span><strong>{{ w.title }}</strong><small>{{ w.caption }}</small></span>
      </component>
    </nav>
    <footer>

      <button v-if="adjusted" @click="reset">复位星图 ↺</button>
      <span v-else-if="live" class="tips"><svg width="20" height="28" viewBox="0 0 20 28" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="1" y="1" width="18" height="26" rx="9"/><path d="M10 1v10"/></svg>拖动旋转　滚轮缩放</span>
    </footer>
    <div v-if="flight" class="pulian-flight" role="status">正在前往{{ flight.title }}<button @click="arrive">跳过</button></div>
    <dialog ref="panel" aria-labelledby="destination-title" @close="cancelCheck">
      <h2 id="destination-title">PLEX 编程星系</h2>
      <div aria-live="polite">
        <p v-if="status === 'checking'">正在连接 Python 编程平台…</p>
        <p v-else-if="status === 'offline'">暂时无法安全连接到 PLEX，请稍后再试。</p>
        <p v-else>从第一行 Python 代码开始，动手完成编程练习。</p>
      </div>
      <div class="actions">
        <button autofocus @click="panel?.close()">返回星图</button>
        <button v-if="status === 'offline'" class="jump" @click="openPlex">重试</button>
        <a v-if="status === 'ready'" class="jump" :href="plex" target="_blank" rel="noopener noreferrer" @click="panel?.close()">进入 PLEX ↗</a>
      </div>
    </dialog>
  </main>
</template>

<style scoped src="./pulian-universe.css"></style>
