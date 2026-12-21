<script setup lang="ts">
import {logStep} from './coach'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ChevronLeft, Pause, Play, RotateCcw, Shuffle } from 'lucide-vue-next'
import { localLearningKey } from '../learning-scope'
import { cargoAt, lastStep, missions, readMission } from './merge-state'
import MergeShip from './merge-ship.vue'

const props = defineProps<{ unfold: number; paused: boolean }>()
const emit = defineEmits<{sound:[kind:'tick'|'move'|'success']}>()
const key = localLearningKey('paper:merge:v1')
const mission = ref(0)
const step = ref(0)
const playing = ref(false)
const wrong = ref<number>()
const cargo = computed(() => cargoAt(mission.value, step.value))
const choices = computed(() => cargo.value.options.map(i => cargo.value.values[i]))
const sequence = computed(() => cargo.value.output.map(i => cargo.value.values[i]).join('、'))
const numberAt = (idx: number) => cargo.value.values[idx]
const task = computed(() => {
  if (step.value === lastStep) return '归并完成'
  if (step.value < 2) return '拆分货舱'
  if (step.value < 4) return '组内排序'
  return '合并补给线'
})
const question = computed(() => {
  const [a, b] = choices.value
  if (step.value === 0) return '四箱货物，怎样排成升序？'
  if (step.value === 1) return '两组各有两箱，还能再拆吗？'
  if (step.value === lastStep) return '补给线就绪！'
  if (choices.value.length === 1) return '只剩一侧，接下来运哪箱？'
  return step.value < 4 ? (step.value === 2 ? '左' : '右') + '舱里，哪箱排在前面？' :
    '下一箱，选 ' + a + ' 还是 ' + b + '？'
})
const status = computed(() => {
  if (wrong.value !== undefined) return '选了 ' + numberAt(wrong.value) + '。先取较小的数，再比较剩余的货箱。'
  if (step.value === 0) return '先从中间拆成两组，每组单独处理。'
  if (step.value === 1) return '继续拆开，直到每组只有一箱。'
  if (step.value === 2) return '每个单箱都是有序的。比较左舱的两个编号。'
  if (step.value === 3) return '左舱已排好。用同样的方法处理右舱。'
  if (step.value === lastStep) return '出舱顺序为 ' + sequence.value + '。两个有序组已合成一列。'
  if (choices.value.length === 1) return '另一组已空，按原有顺序接上剩余货箱。'
  return step.value === 4 ? '两舱都已排好。只需比较各自最前面的货箱。' :
    '已运出 ' + sequence.value + '。继续比较两个队首。'
})
const nextLabel = computed(() => step.value === lastStep ? '再来一次' :
  step.value < 2 ? '单步拆分' : '单步合并')

function save() {
  try { localStorage.setItem(key, JSON.stringify({mission: mission.value, step: step.value})) }
  catch { /* This run still works in private mode. */ }
}
onMounted(() => {
  try {
    const data = readMission(localStorage.getItem(key))
    mission.value = data.mission
    step.value = data.step
  } catch { /* Keep the initial state without storage. */ }
})

let timer: ReturnType<typeof setTimeout> | undefined
function stop() {
  clearTimeout(timer)
  playing.value = false
}
function advance() {
  wrong.value = undefined
  step.value++
  if(step.value===lastStep)logStep('merge','observe','归并完成 · '+sequence.value)
  if (step.value >= lastStep) stop()
  emit('sound', step.value === lastStep ? 'success' : 'move')
  save()
}
function tick() {
  clearTimeout(timer)
  if (!playing.value || props.paused || props.unfold < .96) return
  timer = setTimeout(() => {
    if (!playing.value || props.paused || props.unfold < .96) return
    advance()
    tick()
  }, 1500)
}
watch(() => [props.paused, props.unfold >= .96], tick)
onBeforeUnmount(stop)
function auto() {
  if (playing.value) return stop()
  if (step.value === lastStep) reset()
  playing.value = true
  advance()
  tick()
}
function pick(index: number) {
  if (!cargo.value.options.includes(index)) return
  stop()
  logStep('merge',index===cargo.value.expected?'solve':'retry',task.value+' · 从 '+choices.value.join('、')+' 中选了 '+numberAt(index))
  if (index !== cargo.value.expected) {
    wrong.value = index
    emit('sound', 'tick')
    return
  }
  advance()
}
function reset(change = false) {
  stop()
  wrong.value = undefined
  step.value = 0
  if (change) mission.value = (mission.value + 1) % missions.length
  emit('sound', 'tick')
  save()
}
function back() {
  stop()
  if (step.value <= 0) return
  wrong.value = undefined
  step.value--
  emit('sound', 'tick')
  save()
}
function next() {
  stop()
  if (step.value === lastStep) reset()
  else advance()
}
</script>

<template>
  <div class="merge-paper" :data-step="step" :data-mission="mission">
    <div class="mg-layout">
      <div class="mg-stage">
        <div class="mg-brief">
          <div class="mg-topic">
            <h2>星舰分治</h2>
            <h3>能源补给线</h3>
            <p>先拆成小组，再有序合并。</p>
          </div>
          <div class="mg-schematic">
            <svg viewBox="0 0 300 155" aria-label="将四个编号拆为两组，再拆为四个单独的货箱" role="img">
              <g class="mg-route" :class="{lit:step >= 1}">
                <path d="M145 34C145 57 65 37 65 59m-5-6 5 6 5-6M155 34C155 57 235 37 235 59m-5-6 5 6 5-6"/>
                <g :class="{lit:step >= 2}" class="mg-route">
                  <path v-for="x in [65,235]" :key="x" :transform="'translate('+x+' 0)'"
                    d="M-2 94Q-4 103-31 113m1-5-1 5 7 1M2 94Q4 103 31 113m1-5 1 5-7 1"/>
                </g>
              </g>
              <g v-for="(num,i) of cargo.values" :key="i">
                <g v-for="(x,j) in [70+i*40, 25+(i%2)*40+Math.floor(i/2)*170, 14+(i%2)*62+Math.floor(i/2)*170]"
                    :key="j" :transform="'translate('+x+' '+[3,63,118][j]+')'"
                    class="mg-token" :class="{ lit:j===step || (step>2 && j===2 && cargo.options.includes(i)), faded:j>step }">
                  <rect width="39" height="30" rx="2"/>
                  <text x="19" y="22">{{num}}</text>
                </g>
              </g>
            </svg>
          </div>
          <div class="mg-progress">
            <span>{{task}}</span>
            <span class="mg-meter" aria-hidden="true"><i v-for="n in lastStep" :key="n" :class="{filled:n<=step}"/></span>
            <span>{{step}} / {{lastStep}}</span>
          </div>
        </div>
        <div class="mg-ship">
          <MergeShip :unfold="unfold" :cargo="cargo" :step="step" :wrong="wrong" :paused="paused" @pick="pick"/>
        </div>
      </div>
      <footer class="mg-control">
        <div class="mg-prompt">
          <p class="merge-question">{{question}}</p>
          <p class="merge-status" :class="{miss:wrong !== undefined}" role="status">{{status}}</p>
        </div>
        <div class="mg-controls">
          <div class="mg-primary">
            <button v-for="index of cargo.options" :key="index" data-merge="pick" :data-value="numberAt(index)"
              :class="{miss:wrong===index}" :aria-label="'选择货箱 '+numberAt(index)" @click="pick(index)">{{numberAt(index)}}</button>
            <button data-merge="next" @click="next">{{nextLabel}}</button>
          </div>
          <div class="mg-secondary">
            <button data-merge="back" :disabled="!step" @click="back"><ChevronLeft/>上一步</button>
            <button data-merge="auto" :aria-pressed="playing" @click="auto"><Pause v-if="playing"/><Play v-else/>{{playing?'暂停':'演示'}}</button>
            <button data-merge="reset" @click="reset()"><RotateCcw/>重置</button>
            <button data-merge="change" @click="reset(true)"><Shuffle/>换一组</button>
          </div>
        </div>
      </footer>
    </div>
  </div>
</template>
<style scoped src="./merge.css"></style>
