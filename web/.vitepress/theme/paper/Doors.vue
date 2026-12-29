<script setup lang="ts">
import { vCarry } from '../voyage/carry'
import {onPreview} from './reel-demo'
import {logStep} from './coach'
import { computed, onMounted, ref, nextTick } from 'vue'
import { localLearningKey } from '../learning-scope'
import {
  doors, chooseFirst, revealHost, remainingDoor, newSession, finishRound, nextRound,
  type Door, type MontyHallSession,
} from '../monty-hall'

const props = defineProps<{ unfold: number; paused: boolean }>()
const emit = defineEmits<{ sound: [kind: 'tick' | 'move' | 'success'] }>()
const storageKey = localLearningKey('paper:doors:v1')
const session = ref<MontyHallSession>(newSession())
let beforeShow:MontyHallSession|undefined
onPreview('doors',step=>{
 beforeShow??=session.value
 let demo=newSession(37)
 if(step>=1)demo=chooseFirst(demo,0)
 if(step>=2)demo=revealHost(demo,'先观察')
 if(step>=3)demo=finishRound(demo,true)
 session.value=demo
},()=>{if(beforeShow)session.value=beforeShow;beforeShow=undefined})
const stats = ref(false)
const saved = ref(true)
const stage = ref<HTMLElement>()
const ledger = ref<HTMLElement>()
const recordButton = ref<HTMLButtonElement>()
const alternate = computed(() => session.value.step < 2 ? undefined : remainingDoor(session.value.first!, session.value.opened!))
const history = computed(() => nextRound(session.value).history)
const stayWins = computed(() => history.value.filter(t => t.first === t.prize).length)
const realWins = computed(() => history.value.filter(t => t.won).length)
const trials = computed(() => session.value.round + Number(session.value.step === 3))
const won = computed(() => session.value.final === session.value.prize)
const summary = computed(() => {
  const s = session.value
  switch (s.step) {
    case 1: return '你选了 ' + (s.first! + 1) + ' 号门。小 E 知道车在哪儿。'
    case 2: return '小 E 打开了 ' + (s.opened! + 1) + ' 号门，里面是羊。'
    case 3: return '你' + (s.final === s.first ? '保留了 ' : '换到 ') + (s.final! + 1) + ' 号门，汽车在 ' + (s.prize + 1) + ' 号门。'
    default: return '三扇门后藏着一辆汽车和两只山羊。'
  }
})

// Rebuild the deterministic rounds from choices, including an unfinished last turn.
// Only the paper edition's key is touched. Its history follows MontyTrial's 200-round limit.
onMounted(() => {
  session.value = newSession(Math.floor(Math.random() * 2147483648))
  try {
    const json = localStorage.getItem(storageKey)
    if (!json) return
    const old: MontyHallSession = JSON.parse(json)
    if (old.version !== 2 || !Number.isSafeInteger(old.round) || old.round < 0 ||
      ![0, 1, 2, 3].includes(old.step) || !Array.isArray(old.history) ||
      old.history.length !== Math.min(old.round, 200)) return
    let restored = newSession(old.seed, old.round - old.history.length)
    for (const t of old.history) {
      restored = nextRound(finishRound(revealHost(chooseFirst(restored, t.first), '先观察'), t.first !== t.final))
    }
    if (old.step >= 1) restored = chooseFirst(restored, old.first!)
    if (old.step >= 2) restored = revealHost(restored, '先观察')
    if (old.step === 3) restored = finishRound(restored, old.first !== old.final)
    session.value = restored
  } catch { /* Invalid or inaccessible local storage leaves a fresh experiment. */ }
})

function apply(s: MontyHallSession, kind: 'tick' | 'move' | 'success') {
  if (props.paused || stats.value || s === session.value) return
  if(beforeShow){session.value=s;emit('sound',kind);return}
  if(s.step===3)logStep('doors','observe','初选 '+(s.first!+1)+' 号门，'+(s.first===s.final?'保留':'换到 '+(s.final!+1)+' 号门')+'，得到'+(s.final===s.prize?'汽车':'山羊'))
  session.value = s
  emit('sound', kind)
  try { localStorage.setItem(storageKey, JSON.stringify(s)); saved.value = true }
  catch { saved.value = false }
}
const pulled=ref<number|null>(null),opening=ref(0)
function handle(door:Door){
  const s=session.value
  if(props.paused||stats.value||s.step===1||s.step===3||door===s.opened)return false
  return {
    label:'',
    move:(to:string|null,dx:number)=>{
      pulled.value=to===null?null:Number(to)
      opening.value=Math.min(46,Math.abs(dx)*.75)
    },
    accepts:(to:string)=>Number(to)===door||s.step===2&&Number(to)!==s.opened,
    drop:(to:string)=>pick(Number(to) as Door)
  }
}
function pick(door: Door) {
  const s = session.value
  if (s.step === 0) apply(chooseFirst(s, door), 'tick')
  else if (s.step === 2 && door !== s.opened) {
    const final = finishRound(s, door !== s.first)
    apply(final, final.final === final.prize ? 'success' : 'move')
  }
}
function label(door: Door) {
  const s = session.value
  const id = (door + 1) + ' 号门'
  if (s.step === 3 || door === s.opened) return id + (door === s.prize ? '，汽车' : '，山羊')
  return (s.step === 2 ? (s.first === door ? '保留 ' : '换到 ') : s.step === 0 ? '选择 ' : '') + id
}
function parallax(event: PointerEvent) {
  if (!stage.value || props.paused || event.pointerType !== 'mouse' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const rect = stage.value.getBoundingClientRect()
  stage.value.style.setProperty('--shift', String((event.clientX - rect.left) / rect.width - .5))
}
function rate(n: number) {
  const count = history.value.length
  if (!count) return '—'
  // Round the pair together so complementary outcomes total exactly 100%.
  const tenths = Math.round(1000 * stayWins.value / count)
  return (n === stayWins.value ? tenths : 1000 - tenths) / 10 + '%'
}
async function showStats(open: boolean) {
  stats.value = open
  emit('sound', 'tick')
  await nextTick()
  if (open) ledger.value?.focus({ preventScroll: true })
  else recordButton.value?.focus({ preventScroll: true })
}
</script>

<template>
  <section class="doors-scene" data-workbench :data-step="session.step" :class="{ paused }" :style="{ '--unfold': unfold }"
    aria-label="三门问题" @keydown.esc="stats && showStats(false)">
    <div class="theatre" :inert="stats">
      <div class="stage" ref="stage" @pointermove="parallax" @pointerleave="stage?.style.removeProperty('--shift')">
        <div class="backdrop" aria-hidden="true" />
        <div class="playfield">
          <button v-for="door in doors" :key="door" class="portal" v-carry="handle(door)" :data-berth="door" type="button" :data-door="door + 1"
            :style="pulled===door?{'--swing':opening+'deg'}:undefined"
            :aria-label="label(door)" :disabled="paused || session.step === 1 || session.step === 3 || session.opened === door"
            :class="{ pulling:pulled===door, selected: session.first === door, open: session.opened === door || session.step === 3, winner: session.step === 3 && door === session.prize }"
            @click="pick(door)">
            <span class="shade"></span>
            <span class="card">
              <span class="inside">
                <span class="starfield">✦ ⋆ ˚ ✧　✦</span>
                <span v-if="session.opened === door || session.step === 3" class="token" :class="door === session.prize ? 'car' : 'goat'"></span>
              </span>
              <span class="frame"></span><span class="number">{{ door + 1 }}</span>
              <span class="leaf left"><i></i></span><span class="leaf right"><i></i></span>
              <span v-if="session.final === door || session.first === door" class="tag">{{ session.final === door ? '终选' : '初选' }}</span>
            </span>
          </button>
        </div>
      </div>
      <div class="desk">
        <div class="question">
          <div class="line">
            <strong>三门问题</strong>
            <button ref="recordButton" type="button" class="record" data-doors="stats" :aria-expanded="stats" @click="showStats(true)">
              <svg viewBox="0 0 20 20" width="16" aria-hidden="true"><path d="M3 3v14h15M7 8v6m4-10v10m4-7v7" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>
              第 {{ session.round + 1 }} 轮 · 记录
            </button>
          </div>
          <div class="explain" role="status">{{ summary }}</div>
        </div>
        <div class="controls">
          <strong>{{ ['哪扇门后有汽车？', '先排除一只羊', '你会换门吗？', won ? '你找到了汽车！' : '这次选到了山羊'][session.step] }}</strong>
          <div class="choices">
            <template v-if="session.step === 0">
              <button v-for="door in doors" :key="door" type="button" :disabled="paused" :data-doors="'pick-' + (door + 1)" @click="pick(door)">{{ door + 1 }} 号门</button>
            </template>
            <button v-else-if="session.step === 1" type="button" :disabled="paused" data-doors="host" @click="apply(revealHost(session, '先观察'), 'move')">让小 E 打开一扇羊门</button>
            <template v-else-if="session.step === 2">
              <button type="button" :disabled="paused" data-doors="stay" @click="pick(session.first!)">保留 {{ session.first! + 1 }} 号门</button>
              <button type="button" :disabled="paused" data-doors="switch" @click="pick(alternate!)">换到 {{ alternate! + 1 }} 号门</button>
            </template>
            <template v-else>
              <button type="button" data-doors="odds" @click="showStats(true)">比较胜率</button>
              <button type="button" :disabled="paused" data-doors="next" @click="apply(nextRound(session), 'move')">再试一轮</button>
            </template>
          </div>
        </div>
      </div>
    </div>
    <div v-if="stats" class="scrim" @click.self="showStats(false)">
      <section ref="ledger" class="ledger" role="dialog" aria-label="实验记录" tabindex="-1" aria-modal="true">
        <div class="line"><strong>实验记录</strong><button type="button" data-doors="close" @click="showStats(false)">返回实验 ×</button></div>
        <p v-if="!saved">本机无法保存进度，记录仅在本次打开时可用。</p>
        <p v-if="trials">已完成 {{ trials }} 轮，{{ trials > 200 ? '最近 200 轮中' : '' }}你赢了 {{ realWins }} 轮。</p>
        <p v-else>完成第一轮后，就能比较两种策略的胜率。</p>
        <div class="comparison">
          <div v-for="(n, i) in [stayWins, history.length - stayWins]" :key="i">
            <strong>{{ i ? '每轮都换门' : '每轮都保留' }}</strong><b>{{ rate(n) }}</b>
            <span>{{ n }} 胜 / {{ history.length }} 轮 · 理论 {{ i ? '2/3' : '1/3' }}</span>
          </div>
        </div>
        <p>按同一批藏车位置和初选重算。初选有 1/3 的机会选中车，保留就能赢。其余 2/3 的情况初选是羊，小 E 排除另一只羊后，换门就能赢。</p>
        <table v-if="history.length">
          <caption>最近三轮</caption>
          <thead><tr><th>轮次</th><th>初选</th><th>排除</th><th>决策</th><th>汽车</th><th>结果</th></tr></thead>
          <tbody><tr v-for="(t, i) in history.slice(-3).reverse()" :key="i">
            <td>{{ trials - i }}</td><td>{{ t.first + 1 }}</td><td>{{ t.opened + 1 }}</td><td>{{ t.final === t.first ? '保留' : '换门' }}</td><td>{{ t.prize + 1 }}</td><td>{{ t.won ? '赢' : '输' }}</td>
          </tr></tbody>
        </table>
      </section>
    </div>
  </section>
</template>

<style scoped src="./doors.css"></style>
<style scoped>
.stage .portal.voyage-lifted{opacity:1}
.portal.pulling .card .leaf{transition:none;transform:translateZ(1px) rotateY(calc(-1 * var(--swing)))}
.portal.pulling .card .leaf.right{transform:translateZ(1px) rotateY(var(--swing)) translateX(-100%) scaleX(-1)}
</style>
