<script setup lang="ts">
import {onPreview} from './reel-demo'
import {logStep} from './coach'
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight, LocateFixed, Minus, Plus, RotateCcw, RotateCw } from 'lucide-vue-next'
import { localLearningKey } from '../learning-scope'
import { atStep, chartTransform, hops, lastStep, order, paths, restoreDispatch, routeLights, stations, waves, type Mode } from './dispatch-state'
import { arcs, craters, hatch, mountains, sheets, starDots } from './dispatch-art'
import type { createChart } from './dispatch-3d'

const props = defineProps<{ unfold: number; paused: boolean }>()
const emit = defineEmits<{ sound: [kind: 'tick' | 'move' | 'success'] }>()
const storage = localLearningKey('paper:dispatch:v1')
const state = reactive(restoreDispatch())
let original:typeof state|undefined
onPreview('dispatch',n=>{
  original??={...state}
  stop()
  const kind=n<5?'order':'bfs'
  Object.assign(state,atStep(kind,Math.min(lastStep(kind),n<5?n:n-5)),{turn:0,zoom:0})
  cancelAnimationFrame(frame)
  start=performance.now()
  animate(start)
},()=>{if(original){Object.assign(state,original);settle()}original=undefined})
const playing = ref(false)
const canvas = ref<HTMLCanvasElement>()
const webgl = ref(false)
const modeBFS = computed(() => state.mode === 'bfs')
const last = computed(() => lastStep(state.mode))
const names = (ids: number[]) => ids.map(i => stations[i].name)
const selected = computed(() => stations[state.selected])
const transform = computed(() => chartTransform(state.turn, state.zoom, props.unfold))
const activeEdges = computed(() => routeLights(state))
const targets = computed(() => stations.map(({x, y}, i) => {
  const p = transform.value.project(x, y)
  const active = modeBFS.value ? waves[state.step].includes(i) : state.selected === i
  return {
    style: { left: p.x / 10 + '%', top: p.y / 6.8 + '%' }, active,
    visible: active || (modeBFS.value ? i === 0 : paths[state.selected].includes(i)),
  }
}))
const manifest = computed(() => {
  if (modeBFS.value) return waves[state.step]
  const rank = order.indexOf(state.selected)
  return rank === order.length - 1 ? order.slice(-2) : order.slice(rank, rank + 2)
})
const caption = computed(() => {
  if (modeBFS.value) return `第 ${state.step} 层 · ${names(waves[state.step]).join('、')}`
  if (state.step === 0 && state.selected === order[1]) return '总站 12 份就地处理，首站开阳。'
  return `优先级 ${order.indexOf(state.selected) + 1} / 8 · ${selected.value.name}`
})
const pathCaption = computed(() => {
  if (!state.selected) return '总站出发 · 0 跳'
  return names(paths[state.selected]).join(' → ')
})

let timer = 0, frame = 0, progress = 1, start = 0
let chart: ReturnType<typeof createChart> | undefined
let observer: ResizeObserver | undefined
let mounted = false

function stop() {
  playing.value = false
  clearTimeout(timer)
}
function render() {
  if (!chart || props.unfold <= 0) return
  chart.draw(state, props.unfold, progress)
}
function animate(now: number) {
  progress = Math.min(1, Math.max(0, (now - start) / 940))
  render()
  if (progress < 1) frame = requestAnimationFrame(animate)
}
function settle() {
  stop()
  cancelAnimationFrame(frame)
  progress = 1
  render()
}
function save() {
  if(original)return
  try { localStorage.setItem(storage, JSON.stringify(state)) } catch { /* A private window can still explore. */ }
}
function update(sound: 'tick' | 'move' | 'success', motion = false) {
  if(motion&&!original)logStep('dispatch','observe',caption.value+' · '+pathCaption.value)
  emit('sound', sound)
  save()
  cancelAnimationFrame(frame)
  if (motion && chart && !props.paused && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    start = performance.now()
    animate(start)
  } else {
    progress = 1
    render()
  }
}
function choose(i: number) {
  stop()
  state.selected = i
  state.step = modeBFS.value ? hops[i] : order.indexOf(i)
  update('tick', true)
}
function mode(next: Mode) {
  stop()
  Object.assign(state, atStep(next, 0))
  update('tick', true)
}
function step(delta: number, auto = false) {
  if (!auto) stop()
  const next = Math.max(0, Math.min(last.value, state.step + delta))
  Object.assign(state, atStep(state.mode, next))
  const done = next === last.value
  if (done) stop()
  update(done ? 'success' : 'move', true)
  if (playing.value) timer = window.setTimeout(() => step(1, true), 1920)
}
function play() {
  if (playing.value) { settle(); emit('sound', 'tick'); return }
  if (props.paused) return
  playing.value = true
  step(state.step === last.value ? -state.step : 1, true)
}
function reset() {
  stop()
  Object.assign(state, restoreDispatch({ mode: state.mode }))
  update('tick')
}
function camera(zoom = 0, turn = 0) {
  if (!zoom && !turn) Object.assign(state, {zoom: 0, turn: 0})
  else {
    state.zoom += zoom
    state.turn += turn
  }
  update('tick')
}
function hidden() {
  if (document.hidden) settle()
}
function fallback() {
  observer?.disconnect()
  chart?.dispose()
  chart = undefined
  webgl.value = false
}
watch(() => props.paused, value => { if (value) settle() })
watch(() => props.unfold, render)
onMounted(async () => {
  mounted = true
  try { Object.assign(state, restoreDispatch(JSON.parse(localStorage.getItem(storage) || 'null'))) } catch { /* Ignore invalid data. */ }
  document.addEventListener('visibilitychange', hidden)
  const el = canvas.value!
  try {
    const context = el.getContext('webgl2', { alpha: true, antialias: true })
    if (!context) return
    const { createChart } = await import('./dispatch-3d')
    if (!mounted) return
    chart = createChart(el, context)
    observer = new ResizeObserver(render)
    observer.observe(el)
    render()
    webgl.value = true
  } catch { fallback() }
})
onBeforeUnmount(() => {
  mounted = false
  stop()
  cancelAnimationFrame(frame)
  document.removeEventListener('visibilitychange', hidden)
  fallback()
})
</script>

<template>
  <section class="dispatch-paper" aria-label="星际配送实验" :data-mode="state.mode" :data-step="state.step"
    :data-selected="state.selected" :data-playing="playing">
    <div class="dd-spread">
      <svg class="dd-compass" viewBox="0 0 600 680" preserveAspectRatio="none" aria-hidden="true">
        <path :d="mountains" transform="translate(0 554)" stroke="currentColor" stroke-width=".62" fill="none" />
        <g transform="translate(103 510)" fill="none" stroke="currentColor" stroke-width=".7">
          <circle r="59"/><circle r="77" stroke-dasharray="1 4"/><circle r="69" stroke-dasharray="4 2"/>
          <g v-for="n in 8" :key="n" :transform="'rotate('+ n * 45 +') scale('+(n%2 ? .66 : 1)+')'">
            <path d="M0 -85L8 -8L0 0L-8 -8Z"/><path fill="currentColor" d="M0 -85V0L8 -8Z"/>
            <path d="M0 -94L2 -89L6 -87L2 -86L0 -80L-2 -86L-6 -87L-2 -89Z" fill="currentColor"/>
          </g>
        </g>
      </svg>
      <div class="dd-sky" aria-hidden="true">
        <svg viewBox="0 0 600 680" preserveAspectRatio="xMidYMid slice" fill="none" stroke="#e1f3ff">
          <g transform="rotate(-24 200 375)" opacity=".53" stroke-width=".72">
            <ellipse v-for="n in 10" :key="n" cx="177" cy="317" :rx="n * 66" :ry="n * 51"
              :stroke-dasharray="n%3 ? '2 2' : 'none'"/>
            <path v-for="n in 10" :key="n" :transform="'rotate('+n*18+' 177 317)'" d="M177 -378Q230 317 177 1010" stroke-dasharray="1 3"/>
          </g>
          <path :d="starDots" stroke-width="1.32" stroke-linecap="round" opacity=".88"/>
          <g fill="#fff1dc" stroke="none" class="dd-glint">
            <path v-for="p in [[77,78],[194,590],[434,420],[533,92],[315,501],[511,298]]" :key="p[0]"
              :transform="'translate('+p.join(' ')+')'" d="M0-10L1.5-1.5L10 0L1.5 1.5L0 10L-1.5 1.5L-10 0L-1.5-1.5Z"/>
          </g>
          <g transform="translate(542 832) rotate(-23)" opacity=".78">
            <ellipse rx="346" ry="310" fill="#143462" stroke="#8fbcec"/>
            <path :d="craters" stroke-width=".52" stroke="#95bfec"/>
            <ellipse v-for="i in 14" :key="i" :rx="346-i*1.1" :ry="310-i*.65" stroke-width=".58" stroke="#93b7e4"/>
          </g>
        </svg>
      </div>
      <div class="dispatch-map" :data-renderer="webgl ? 'three' : 'svg'" :style="{opacity:unfold}" aria-label="八站十航线">
        <svg v-if="!webgl" class="dd-plan" viewBox="0 0 1000 680" preserveAspectRatio="none" aria-hidden="true">
          <g :transform="`matrix(${transform.a} ${transform.b} ${transform.c} ${transform.d} ${transform.e} ${transform.f})`">
            <path v-for="(s,i) in sheets" :key="i" :d="s" fill="#397fb3" fill-opacity=".36" stroke="#bdeaff" stroke-width="1.3"/>
            <path :d="hatch" fill="none" stroke="#a6e2ff" opacity=".34"/>
            <path v-for="(d,i) in arcs" :key="i" :d="d" class="dd-edge" :class="{'dd-lit':activeEdges[i]}" fill="none"/>
            <g v-for="({x,y,radius},i) in stations" :key="i" :transform="`translate(${x} ${y}) scale(${radius/70})`">
              <path d="M-39 9L-27 61L-3 23L34 59L49 8" fill="#67748e"/>
              <ellipse cy="4" rx="70" ry="26" fill="#dbc6aa" stroke="#5c6a84" stroke-width="3"/>
              <ellipse rx="68" ry="24" fill="#123165" stroke="#fff2d8" stroke-width="5"/>
              <ellipse rx="56" ry="21" fill="none" stroke="#fcdfa6" stroke-width="5" stroke-dasharray="1 8"/>
              <ellipse rx="43" ry="17" fill="#fff1db"/>
              <path d="M-36-11L-32-38H-22L-18-11M-30-38L-27-72L-24-38" fill="#ffefd9" stroke="#c2b39b"/>
              <path d="M-14-10Q-14-39 10-40Q34-38 34-10Q10 1-14-10" fill="#fff4e0" stroke="#ffdb98" stroke-width="2"/>
              <path d="M-14-10L9-39L34-10M-9-28L10-9L28-26M-11-23H30" fill="none" stroke="#cca778"/>
              <ellipse v-if="targets[i].active" rx="83" ry="32" stroke="#a7f6ff" stroke-width="3" fill="none"/>
            </g>
          </g>
        </svg>
        <canvas ref="canvas" aria-hidden="true" @webglcontextlost="fallback"/>
        <button v-for="(port,i) in stations" :key="port.name" class="dd-port" :data-station="i"
          :aria-label="`${port.name}，${port.parcels} 份，${hops[i]} 跳`" :aria-pressed="i===state.selected"
          :style="targets[i].style" type="button" @click="choose(i)">
          <span :class="{'dd-show':targets[i].visible}">{{port.name}}</span>
        </button>
      </div>
      <div class="dd-copy">
        <h2>星际配送</h2>
        <h3>{{modeBFS ? '几跳能到达？' : '下一站，先送哪儿？'}}</h3>
        <p>{{modeBFS ? '从总站出发，逐层寻找邻站。' : '先比包裹量，同量时少跳优先。'}}</p>
        <div class="dd-list" aria-label="驿站包裹量与跳数">
          <button type="button" v-for="i in manifest" :key="i" @click="choose(i)">
            <span>{{stations[i].name}}</span><span>{{stations[i].parcels}} 份</span><span>{{hops[i]}} 跳</span>
          </button>
        </div>
        <div class="dd-run">
          <button type="button" data-dispatch="play" @click="play">{{playing ? '暂停演示' : state.step === last ? '重新播放' : state.step > 0 ? '继续播放' : modeBFS ? '逐层探索' : '模拟配送'}}</button>
          <button type="button" data-dispatch="reset" aria-label="重置实验" title="重置实验" @click="reset"><RotateCcw/></button>
        </div>
      </div>
      <div class="dd-readout">
        <div class="dd-modes">
          <button type="button" data-dispatch="order" :aria-pressed="!modeBFS" @click="mode('order')">配送顺序</button>
          <button type="button" data-dispatch="bfs" :aria-pressed="modeBFS" @click="mode('bfs')">BFS 波纹</button>
        </div>
        <div class="dd-route" aria-live="polite" aria-atomic="true">
          <strong>{{caption}}</strong>
          <span>{{pathCaption}}</span>
        </div>
        <div class="dd-steps">
          <button type="button" data-dispatch="back" aria-label="上一步" @click="step(-1)" :disabled="!state.step"><ChevronLeft/></button>
          <span v-for="i in last+1" :key="i" :class="{'dd-on':i<=state.step+1}"></span>
          <button type="button" data-dispatch="next" aria-label="下一步" @click="step(1)" :disabled="state.step===last"><ChevronRight/></button>
        </div>
      </div>
      <div class="dd-camera">
        <button type="button" data-dispatch="rotate-left" :disabled="state.turn<=-3" aria-label="向左旋转航图" title="向左旋转航图" @click="camera(0,-1)"><RotateCcw/></button>
        <button type="button" data-dispatch="rotate-right" :disabled="state.turn>=3" aria-label="向右旋转航图" title="向右旋转航图" @click="camera(0,1)"><RotateCw/></button>
        <button type="button" data-dispatch="zoom-out" :disabled="state.zoom<=-3" aria-label="缩小航图" title="缩小航图" @click="camera(-1)"><Minus/></button>
        <button type="button" data-dispatch="zoom-in" :disabled="state.zoom>=3" aria-label="放大航图" title="放大航图" @click="camera(1)"><Plus/></button>
        <button type="button" data-dispatch="home" aria-label="复位视角" title="复位视角" @click="camera()"><LocateFixed/></button>
      </div>
    </div>
  </section>
</template>

<style scoped src="./dispatch.css"></style>
