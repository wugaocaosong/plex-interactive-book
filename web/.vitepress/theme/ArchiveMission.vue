<script setup lang="ts">
import {sound} from './reader-sound'
import { computed, ref, onBeforeUnmount } from 'vue'
import {
  worlds,
  initial,
  persist,
  exits,
  labels,
  links,
  traverse,
  cost,
  neighbors,
  coords,
  sample,
  type RecordState,
} from './archive'
import ArchiveTerminal from './ArchiveTerminal.vue'
const props = defineProps<{ index: number; record: RecordState }>()
const emit = defineEmits<{ related: []; paper: []; home: []; guide: [] }>()
const i = props.index,
  s = props.record,
  w = worlds[i],
  message = ref(''),
  hint = ref(false),
  moving = ref(false)
const done = computed(() => s.step === w.tasks.length)
const terminal = computed(() => (i === 0 && s.step === 3) || (i === 2 && s.step === 5))
const pct = computed(() => (s.count ? ((100 * s.wins) / s.count).toFixed(2) : '0'))
let timer: number
onBeforeUnmount(() => clearInterval(timer))
function save() {
  persist(i, s)
}
function report(text: string) {
  s.entries.unshift(new Date().toLocaleTimeString('zh-CN') + '　' + text)
  s.entries.length = Math.min(30, s.entries.length)
  message.value = text
  save()
}
function advance(text: string) {
  hint.value = false
  s.step++
  sound(s.step===w.tasks.length?'badge':'verify')
  s.achieved = Math.max(s.achieved, s.step)
  report(text)
  emit('guide')
}
function restart() {
  const { entries, achieved, draft, runs } = s
  Object.assign(s, initial(), { entries, achieved, draft, runs })
  hint.value = false
  report('已重新布置实验，保留最高进度。')
}
function door(n: number) {
  if (!s.step) {
    s.pick = n
    const options = [0, 1, 2].filter((j) => j !== n && j !== s.prize)
    s.empty = options[Math.floor(Math.random() * options.length)]
    advance('小 E 打开了 ' + (s.empty + 1) + ' 号空门。再点原门坚持，或点另一扇换门。')
  } else if (s.step === 1 && n !== s.empty) {
    s.last = n
    advance(
      (n === s.pick ? '坚持' : '换门') +
        (n === s.prize ? '找到了核心！' : '错过了核心。') +
        '拉动倍率，比较两种策略。',
    )
  }
}
function simulate() {
  s.count = 10 ** s.scale
  s.wins = sample(s.count)
  const result = s.count + ' 次中，换门成功 ' + s.wins + ' 次。'
  if (s.count === 10000 && s.step === 2) advance(result)
  else report(result + '把倍率调到一万次。')
}
function seat(n: number) {
  if (s.step === 1) {
    if (n !== s.seats[s.cursor]) {
      message.value = '从发光的座位继续顺时针报数。'
      return
    }
    s.tally++
    if (s.tally === s.k) {
      s.removed = n
      if (s.prediction === n) s.prediction = s.seats[(s.cursor + 1) % s.seats.length]
      s.seats.splice(s.cursor, 1)
      s.cursor %= s.seats.length
      advance(n + ' 号退出。点击下一位，让前驱跳过空位。')
    } else {
      s.cursor = (s.cursor + 1) % s.seats.length
      message.value = n + ' 号报 ' + s.tally
      save()
    }
  } else if (s.step === 2) {
    if (s.seats[s.cursor] !== n) {
      message.value = '找找空椅顺时针的下一位。'
      return
    }
    advance('已重连，下一轮从 ' + n + ' 号开始。预测最后的席位。')
  } else if (s.step === 3) {
    s.prediction = n
    save()
  }
}
function playRing() {
  const result = exits(s.seats, s.cursor, s.k)
  moving.value = true
  timer = window.setInterval(
    () => {
      const n = result.shift()!
      if (result.length) {
        s.sequence.push(n)
        message.value = n + ' 号离席。'
      } else {
        clearInterval(timer)
        moving.value = false
        advance(
          '预测 ' +
            s.prediction +
            ' 号，实际 ' +
            n +
            ' 号。退出顺序：' +
            [s.removed, ...s.sequence].join(' → '),
        )
      }
    },
    matchMedia('(prefers-reduced-motion: reduce)').matches ? 20 : 510,
  )
}
const drag = ref(-1),
  pointer = ref<number[]>(),
  chart = ref<HTMLElement>()
function move(event: PointerEvent) {
  if (drag.value < 0 || !chart.value) return
  const r = chart.value.getBoundingClientRect()
  pointer.value = [(100 * (event.clientX - r.left)) / r.width, (100 * (event.clientY - r.top)) / r.height]
}
function release(event: PointerEvent) {
  if (drag.value < 0) return
  const target = document
    .elementFromPoint(event.clientX, event.clientY)
    ?.closest<HTMLElement>('[data-planet]')
  if (target && Number(target.dataset.planet) !== drag.value) {
    source.value = drag.value
    planet(Number(target.dataset.planet))
  }
  drag.value = -1
  pointer.value = undefined
}
const source = ref(-1),
  search = computed(() => traverse(s.step === 3))
const points = computed(() => coords.slice(0, s.step < 2 ? 3 : 5))
const edges = computed(() => links.slice(0, s.step === 0 ? 1 : s.step === 1 ? 2 : 6))
const textPath = (path: number[]) => path.map((j) => labels[j]).join(' → ')
function planet(n: number) {
  if (!s.step) {
    if (source.value < 0) {
      source.value = n
      message.value = '再选择另一端。'
      return
    }
    if ([source.value, n].sort().join('') === '12') advance('B 与 C 已连接。把这条双向航线记入矩阵。')
    else message.value = 'A 与 C 之间有风暴，试试连接 B 和 C。'
    source.value = -1
  } else if (s.step === 2 || s.step === 3) {
    const { order } = search.value
    if (n !== order[s.scan.length]) {
      message.value = '检查' + (s.step === 2 ? '队首' : '栈顶') + '，按字母顺序优先访问。'
      return
    }
    s.scan.push(n)
    message.value = '已访问 ' + textPath(s.scan)
    if (s.scan.length === 5) {
      const name = s.step === 2 ? 'bfs' : 'dfs'
      s[name] = s.scan.map((j) => labels[j]).join('')
      s.scan = []
      advance(name.toUpperCase() + ' 探索顺序：' + s[name])
    } else save()
  } else if (s.step === 4) {
    if (n === 0) {
      s.path = [0]
      message.value = '已返回 A。'
      save()
      return
    }
    if (!neighbors(s.path.at(-1)!).includes(n) || s.path.includes(n)) {
      message.value = '请沿亮线前往相邻星球，点 A 重新规划。'
      return
    }
    s.path.push(n)
    if (n === 2 && cost(s.path) === 4) advance('航线 ' + textPath(s.path) + '，能耗 4。用程序复现它。')
    else {
      message.value =
        n === 2 ? '能耗 ' + cost(s.path) + '，点 A 再尝试更省能的航线。' : '当前消耗 ' + cost(s.path)
      save()
    }
  }
}
function program(value: string) {
  if (i === 2) s.flight = [...value].map((c) => labels.indexOf(c))
  advance(
    i === 2 ? '程序返回 ' + value + '，能耗为 4。' : '模拟通过，换门成功 ' + value + ' 次。理论概率为 2/3。',
  )
}
const ship = ref(done.value ? 2 : 0)
function launch() {
  moving.value = true
  let pos = 0
  timer = window.setInterval(
    () => {
      ship.value = s.flight[++pos]
      if (pos === s.flight.length - 1) {
        clearInterval(timer)
        moving.value = false
        advance('补给抵达绿洲。' + textPath(s.flight) + '，总能耗 ' + cost(s.flight) + '。')
      }
    },
    matchMedia('(prefers-reduced-motion: reduce)').matches ? 25 : 850,
  )
}
function split(j: number) {
  const group = s.groups[j]
  if (group.length < 2) return
  const mid = group.length / 2
  s.groups.splice(j, 1, group.slice(0, mid), group.slice(mid))
  s.stack.push('拆分 ' + group.join(','))
  if (!s.step) advance('继续拆分两个子模块。')
  else if (s.groups.length === 4) advance('递归到达单块。比较亮起的两个值，取较小者。')
  else save()
}
function merge(j: number) {
  const a = s.pair,
    b = a + 1
  if (j !== a && j !== b) return
  const v = s.groups[j][0]
  if (v > Math.min(s.groups[a][0] ?? Infinity, s.groups[b][0] ?? Infinity)) {
    message.value = '先拿两组开头较小的能量块。'
    return
  }
  s.merged.push(s.groups[j].shift()!)
  message.value = '已取出 ' + v
  if (!s.groups[a].length && !s.groups[b].length) {
    s.stack.push('返回 ' + s.merged.join(','))
    s.groups.splice(a, 2, s.merged)
    s.merged = []
    s.pair = s.groups.length === 3 ? 1 : 0
    if (s.groups.length === 1) {
      advance('已完成归并，启动核心。')
      return
    }
  }
  save()
}
const prompts = [
  [
    '点击任意舱门，寻找核心。',
    '坚持原门，还是换门？',
    '拖动倍率，再运行对照实验。',
    '用 Python 验证换门胜率。',
  ],
  ['设置报数间隔。', '点击亮起的座位报数。', '点选下一位，重连环形链表。', '点击座位预测，再验证。'],
  [
    '从 B 拖向 C，或依次点击。',
    '补全右页矩阵中的两个 1。',
    '点击星球，从队首逐层访问。',
    '点击星球，从栈顶向深处探索。',
    '从 A 出发，点击星球将能耗降到 4。',
    '广搜比较跳数。本例同跳数时按字母顺序选路。',
    '启动补给船。',
  ],
  ['点击模块，拆成两组。', '将两个子模块都拆开。', '点击较小的发光块，依次归并。', '送回能量，重启星舰。'],
]
</script>
<template>
  <section class="ar-mission" :data-world="i" :class="{ won: done }">
    <div class="ar-caption">
      <small>{{ w.title }}　{{ s.step }} / {{ w.tasks.length }}</small>
      <h2>{{ done ? '任务完成' : w.tasks[s.step] }}</h2>
      <span>{{ done ? message || s.entries[0] : prompts[i][s.step] }}</span>
    </div>
    <div class="ar-stage">
      <ArchiveTerminal
        v-if="terminal"
        :index="i"
        :draft="s.draft"
        @save="
          s.draft = $event;
          save()
        "
        @run="
          s.runs++;
          save()
        "
        @pass="program"
      />
      <div v-else-if="i === 0" class="ar-doors">
        <button
          v-for="n in [0, 1, 2]"
          :key="n"
          class="ar-door"
          :class="{ lit: s.pick === n, opened: n === s.empty || s.step >= 2 }"
          :disabled="s.step >= 2 || n === s.empty"
          @click="door(n)"
        >
          <i class="piece p5"></i><i v-if="s.step >= 2 && n === s.prize" class="piece p7"></i>
          <b
            >0{{ n + 1 }}{{
              n === s.empty ? '空门' : n === s.last ? '最终选择' : n === s.pick ? '初选' : ''
            }}</b
          >
        </button>
      </div>
      <div v-else-if="i === 1" class="ar-ring">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <ellipse
            cx="50"
            cy="50"
            rx="40"
            ry="37"
            fill="none"
            stroke="#ffce70"
            stroke-dasharray="2 1"
            stroke-width=".6"
          />
        </svg>
        <strong>{{
          done ? '幸存者' : s.step === 3 ? '预测 ' + s.prediction : '报到 ' + s.k + ' 退出'
        }}</strong>
        <button
          v-for="n in 7"
          :key="n"
          :style="{
            left: 50 + 40 * Math.sin(((n - 1) * Math.PI * 2) / 7) + '%',
            top: 50 - 37 * Math.cos(((n - 1) * Math.PI * 2) / 7) + '%',
          }"
          :disabled="!s.step || moving || done || s.removed === n"
          :class="{
            lit:
              (s.step === 1 && s.seats[s.cursor] === n) ||
              (s.step === 3 && s.prediction === n) ||
              (done && !s.sequence.includes(n)),
            vacant: n === s.removed || s.sequence.includes(n),
          }"
          @click="seat(n)"
        >
          <i class="piece p4"></i><b>{{ n }}</b>
        </button>
      </div>
      <div
        v-else-if="i === 2"
        :class="{ scanning: s.step === 2 || s.step === 3 }"
        ref="chart"
        class="ar-chart"
        @pointermove="move"
        @pointerup="release"
        @pointercancel="
          drag = -1;
          pointer = undefined
        "
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <line
            v-for="[a, b] in edges"
            :key="a + '-' + b"
            :x1="coords[a][0]"
            :y1="coords[a][1]"
            :x2="coords[b][0]"
            :y2="coords[b][1]"
            :class="{
              active: s.path.some(
                (v, j) => (v === a && s.path[j + 1] === b) || (v === b && s.path[j + 1] === a),
              ),
            }"
          />
          <line
            v-if="pointer && drag >= 0"
            :x1="coords[drag][0]"
            :y1="coords[drag][1]"
            :x2="pointer[0]"
            :y2="pointer[1]"
            class="active"
          />
        </svg>
        <template v-if="s.step >= 4"
          ><b
            v-for="[a, b, v] in links"
            :key="a + '-' + b"
            class="ar-weight"
            :style="{
              left: (coords[a][0] + coords[b][0]) / 2 + '%',
              top: (coords[a][1] + coords[b][1]) / 2 + '%',
            }"
            >{{ v }}</b
          ></template
        >
        <button
          v-for="([x, y], n) in points"
          :key="n"
          :data-planet="n"
          :style="{ left: x + '%', top: y + '%' }"
          :class="{
            lit: s.scan.includes(n) || source === n || (s.step >= 4 && s.path.includes(n)),
            small: n > 2,
          }"
          :disabled="s.step === 1 || s.step >= 6"
          @pointerdown="
            if (!s.step) {
              drag = n
              ;($event.currentTarget as HTMLElement).setPointerCapture($event.pointerId)
            }
          "
          @click="planet(n)"
        >
          <i :class="'piece p' + (n % 3)"></i
          ><span v-if="s.step === 3 && s.scan.at(-1) === n" class="piece p3 ar-drone"></span
          ><b>{{ labels[n] }}</b>
        </button>
        <i class="piece p3 ar-ship" :style="{ left: coords[ship][0] + '%', top: coords[ship][1] + '%' }"></i>
      </div>
      <div v-else class="ar-merge" :class="{ sorting: s.step === 2 }">
        <i class="piece p6"></i><i class="piece p8"></i><i class="piece p6"></i>
        <div class="ar-groups">
          <div v-for="(g, j) in s.groups" :key="j">
            <button v-if="s.step < 2" @click="split(j)" :disabled="g.length === 1">
              <b v-for="n in g" :key="n" class="piece p7">{{ n }}</b>
            </button>
            <template v-else
              ><button
                v-for="(n, k) in g"
                :key="n"
                :disabled="s.step !== 2 || k > 0 || ![s.pair, s.pair + 1].includes(j)"
                @click="merge(j)"
              >
                <b class="piece p7">{{ n }}</b>
              </button></template
            >
          </div>
        </div>
      </div>
    </div>
    <div class="ar-book">
      <svg class="ar-ridge" aria-hidden="true" viewBox="0 0 1000 100" preserveAspectRatio="none">
        <g
          v-for="(x, j) in [82, 156, 208, 747, 815, 870]"
          :key="x"
          :transform="'translate(' + x + ' ' + (j % 2) * 21 + ')'"
        >
          <path d="M-54 82 24 5 92 82Z" fill="#f5e4c6" />
          <path d="M24 5 5 82 92 82Z" fill="#afc3d6" />
          <path d="M24 5 43 82 5 82Z" fill="#879fb6" />
          <path d="M24 5 60 46 28 32 11 41 0 29Z" fill="#fff7e3" />
        </g>
      </svg>
      <article>
        <strong>{{ ['概率观测', '环形链表', '航线图', '递归记录'][i] }}</strong>
        <template v-if="i === 0">
          <div v-if="s.count">
            换门 {{ pct }}%　·　坚持 {{ (100 - (s.wins / s.count) * 100).toFixed(2) }}%
            <div class="ar-bar"><i :style="{ width: pct + '%' }"></i></div>
            共 {{ s.count }} 次，换门成功 {{ s.wins }} 次
          </div>
          <span v-else
            >初选 {{ s.pick < 0 ? '？' : s.pick + 1 }}　已排除 {{ s.empty < 0 ? '？' : s.empty + 1
            }}<br />初选正确才会坚持获胜。</span
          >
        </template>
        <template v-if="i === 1"
          >{{ s.seats.filter((v) => !s.sequence.includes(v)).join(' → ') }} ↻
          <div>
            {{
              s.step === 2
                ? '前驱 → ？'
                : done
                  ? '最后留下 ' + s.seats.find((v) => !s.sequence.includes(v)) + ' 号'
                  : '已报 ' + s.tally + ' / ' + s.k
            }}
          </div>
        </template>
        <template v-if="i === 2">
          <div v-if="s.step < 2">
            A ── B {{ s.step ? '──' : '　　' }} C<br />邻接表　A: B　 B: {{ s.step ? 'A,C' : 'A' }}　 C:
            {{ s.step ? 'B' : '∅' }}
          </div>
          <div v-else-if="s.step < 4">
            {{ s.step === 2 ? '队首' : '栈顶' }} → {{ textPath(search.frames[s.scan.length]) }}<br />访问　{{
              textPath(s.scan) || '等待出发'
            }}
          </div>
          <div v-else>
            BFS　{{ s.bfs }}　 DFS　{{ s.dfs }}<br />{{ textPath(s.path) }}　能耗 {{ cost(s.path) }}
          </div>
        </template>
        <template v-if="i === 3"
          >{{ s.stack.slice(-3).join(' → ') }}
          <div>归并缓冲　{{ s.merged.join('　') || '∅' }}</div></template
        >
      </article>
      <article>
        <div v-if="done" class="ar-finish">
          <strong>✦ 已获得星章</strong
          ><button
            @click="
              restart();
              ship = 0
            "
          >
            再做一次</button
          ><button class="ar-go" @click="emit('home')">收回瓶中</button>
        </div>
        <template v-else>
          <span v-if="i === 2 && s.step === 5 && !hint"
            >BFS 找到最少跳数。这里 ABC 和 ADC 都是两跳，只有 ABC 的能耗为 4。一般带权图不能只靠 BFS
            比较能耗。</span
          ><span v-else-if="!(i === 2 && s.step === 1 && !hint)" role="status">{{
            hint ? w.hints[s.step] : message || w.story
          }}</span>
          <div v-if="!i && s.step === 2">
            <input type="range" aria-label="模拟倍率" min="1" max="4" v-model.number="s.scale" /><button
              class="ar-go"
              @click="simulate"
            >
              模拟 {{ 10 ** s.scale }} 次
            </button>
          </div>
          <template v-if="i === 1">
            <div v-if="!s.step">
              报到
              <select v-model.number="s.k" aria-label="报数间隔">
                <option v-for="n in [2, 3, 4, 5]" :key="n">{{ n }}</option>
              </select>
              退出 <button class="ar-go" @click="advance('从 1 号开始报数。')">开始报数</button>
            </div>
            <button v-if="s.step === 3" class="ar-go" :disabled="moving" @click="playRing">验证预测</button>
          </template>
          <template v-if="i === 2">
            <div class="ar-matrix" v-if="s.step === 1 && !hint">
              <div v-for="(row, j) in ['·ABC', 'A010', 'B10?', 'C0?0']" :key="j">
                <template v-for="(cell, k) in row" :key="k"
                  ><button
                    v-if="(j === 2 && k === 3) || (j === 3 && k === 2)"
                    @click="
                      s.matrix[j - 2] = 1;
                      s.matrix.every(Boolean)
                        ? advance('矩阵已对称。中继站 D、E 上线，从 A 开始搜索。')
                        : save()
                    "
                  >
                    {{ s.matrix[j - 2] || '?' }}</button
                  ><b v-else>{{ cell }}</b></template
                >
              </div>
            </div>
            <button v-if="s.step === 6" class="ar-go" :disabled="moving" @click="launch">启动引擎</button>
          </template>
          <button v-if="i === 3 && s.step === 3" class="ar-go" @click="advance('能量稳定，星舰重新启航。')">
            重启反应堆
          </button>
        </template>
      </article>
    </div>
    <footer>
      <button @click="emit('paper')">教材原实验 ↗</button
      ><button @click="emit('related')">关联小实验 ↗</button
      ><button
        v-if="!done"
        :aria-pressed="hint"
        @click="
          hint = !hint;
          emit('guide')
        "
      >
        {{ hint ? '返回任务' : '小 E 提示 ✦' }}
      </button>
    </footer>
  </section>
</template>
