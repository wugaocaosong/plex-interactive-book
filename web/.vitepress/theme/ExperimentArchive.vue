<script setup lang="ts">
import { ref, reactive, nextTick, onBeforeUnmount } from 'vue'
import { gsap } from 'gsap'
import { worlds, loadArchive } from './archive'
import ArchiveMission from './ArchiveMission.vue'
import ArchiveGlass from './ArchiveGlass.vue'
import HandbookRobot from './HandbookRobot.vue'
import './archive.css'
const training=ref(false)
const props = defineProps<{ catalog: boolean; classics: { id: string; title: string; number: string }[] }>()
defineEmits<{ paper: [id: string]; related: [index: number, step: number] }>()
const data = reactive(loadArchive())
const selected = ref(-1),
  view = ref<'home' | 'log' | 'catalog' | 'world'>(props.catalog ? 'catalog' : 'home'),
  opening = ref(false),
  returning = ref(false)
const root = ref<HTMLElement>(),
  pose = ref('idle')
let timeline: gsap.core.Timeline | undefined, timeout: number
function guide() {
  clearTimeout(timeout)
  pose.value = 'answer'
  timeout = window.setTimeout(() => (pose.value = 'idle'), 2500)
}
function finish() {
  timeline?.progress(1, true).kill()
  opening.value = false
  returning.value = false
  guide()
}
function home() {
  timeline?.kill()
  view.value = 'home'
  selected.value = -1
  returning.value = false
  opening.value = false
}
function close() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) {
    home()
    return
  }
  returning.value = true
  timeline = gsap
    .timeline({ onComplete: home })
    .to(root.value!.querySelector('.ar-mission'), {
      scale: 0.08,
      opacity: 0,
      rotation: -9,
      duration: 0.6,
      ease: 'power2.in',
    })
}
async function enter(n: number) {
  selected.value = n
  view.value = 'world'
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) {
    guide()
    return
  }
  opening.value = true
  await nextTick()
  if (!root.value || !opening.value) return
  const query = gsap.utils.selector(root.value)
  timeline = gsap
    .timeline({ onComplete: finish, defaults: { ease: 'power2.out' } })
    .from(query('.ar-vial'), { x: (n - 1.5) * innerWidth * 0.22, scale: 0.65, rotation: -12, duration: 0.42 })
    .to(query('.ar-lid'), { y: '-80%', x: '36%', rotation: 42, opacity: 0, duration: 0.58 }, 0.38)
    .from(query('.ar-sparks i'), { scale: 0, x: 0, y: 0, opacity: 0, stagger: 0.009, duration: 0.65 }, 0.44)
    .to(query('.ar-vial'), { x: '-65vw', rotation: -40, opacity: 0, duration: 0.75 }, 0.79)
    .from(
      query('.ar-book article'),
      { rotationY: (j: number) => (j ? 86 : -86), opacity: 0, duration: 0.8 },
      0.8,
    )
    .from(query('.ar-ridge'), { rotationX: 88, scaleY: 0.05, opacity: 0, duration: 0.6 }, 1.18)
    .from(query('.ar-stage'), { scale: 0.06, y: '54%', opacity: 0, rotationX: 58, duration: 0.95 }, 1)
    .from(query('.ar-caption,.ar-mission footer'), { opacity: 0, y: 14, duration: 0.45 }, 1.85)
    .to(query('.ar-intro'), { opacity: 0, duration: 0.46 }, 1.98)
}
onBeforeUnmount(() => {
  timeline?.kill()
  clearTimeout(timeout)
})
</script>
<template>
  <div class="ar-root" ref="root" :style="{ '--accent': worlds[selected]?.color || '#73ffec' }">
    <header class="ar-head">
      <strong v-if="view === 'home'"><em>✧</em> PLEX　实验舱</strong>
      <button v-else @click="home">‹　档案馆</button>
      <nav v-if="view !== 'world'">
        <button v-if="view==='home'" @click="training=!training">{{training?'正文大实验':'拓展挑战'}}</button><button @click="view = 'log'">实验日志</button><button @click="view = 'catalog'">全部实验</button>
      </nav>
      <span v-else>PLEX　/　0{{ selected + 1 }}</span>
    </header>
    <nav v-if="view === 'home'" class="ar-display" aria-label="立体实验">
      <button
        v-for="(w, n) in worlds"
        :key="w.title"
        class="ar-bottle"
        :aria-label="'立体实验 · ' + (training?w.title:classics[n].title)"
        @click="training?enter(n):$emit('paper',classics[n].id)"
        :style="{ '--accent': w.color, '--delay': -n + 's', '--tilt': [-4, 3.7, 5, -4][n] + 'deg' }"
      >
        <span :class="['ar-flask', 'f' + n]"
          ><i class="ar-medal" v-if="training && data[n].achieved === w.tasks.length">✦</i><u></u
          ><i v-if="n === 2" class="ar-fly"></i><i v-if="n === 1" class="ar-wave"></i
        ></span>
        <b>0{{ n + 1 }}　{{ training?w.title:classics[n].title }}</b>
        <small v-if="!training">进入正文大实验 ↗</small><small v-else>{{
          data[n].achieved === w.tasks.length
            ? '✦ 已收录'
            : data[n].step
              ? '继续探索 · ' + data[n].step + ' / ' + w.tasks.length
              : ''
        }}</small>
      </button>
      <ArchiveGlass />
    </nav>
    <div v-else-if="view === 'catalog'" class="ar-catalog"><slot /></div>
    <section v-else-if="view === 'log'" class="ar-log">
      <h2>实验日志</h2>
      <div v-for="(r, j) in data" :key="j">
        <button @click="enter(j)">
          {{ r.achieved === worlds[j].tasks.length ? '✦' : '◇' }} {{ worlds[j].title }}　{{ r.achieved }} /
          {{ worlds[j].tasks.length }} ↗
        </button>
        <span
          >{{ r.updates ? new Date(r.updates).toLocaleString() : '尚未探索' }}
          {{ r.runs ? ' · Python 运行 ' + r.runs + ' 次' : '' }}</span
        >
        <details v-if="r.entries.length">
          <summary>{{ r.entries[0] }}</summary>
          <div v-for="(e, k) in r.entries.slice(1)" :key="k">{{ e }}</div>
        </details>
      </div>
    </section>
    <template v-else>
      <ArchiveMission
        :inert="opening || returning"
        :index="selected"
        :record="data[selected]"
        @paper="$emit('paper', classics[selected].id)"
        @related="$emit('related', selected, data[selected].step)"
        @home="close"
        @guide="guide"
      />
      <div v-if="opening || returning" class="ar-intro">
        <div class="ar-vial">
          <i :class="['ar-flask', 'f' + selected]"></i><i :class="['ar-lid', 'ar-flask', 'f' + selected]"></i>
        </div>
        <div class="ar-sparks">
          <i
            v-for="n in 46"
            :key="n"
            :style="{ transform: 'translate(' + Math.sin(n) * 30 + 'vw,' + Math.cos(n * 4) * 30 + 'vh)' }"
          ></i>
        </div>
        <strong>{{ worlds[selected].title }}</strong>
        <span>{{ returning ? '星章已点亮' : worlds[selected].story }}</span>
        <button @click="returning ? home() : finish()">跳过</button>
      </div>
    </template>
    <div v-if="view === 'home' || view === 'world'" class="ar-guide"><HandbookRobot :state="pose" /></div>
  </div>
</template>
