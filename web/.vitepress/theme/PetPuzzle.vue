<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ArrowRight, Lightbulb, RotateCcw, Undo2, X } from 'lucide-vue-next'
import { lightPuzzle, lightState, neighbours, nextSignal, sky } from './pet-puzzle'

const props = defineProps<{ initialRelay?: boolean }>()
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement>()
const relay = ref(false)
const round = ref(1)
const puzzle = ref(lightPuzzle(2))
const moves = ref<number[]>([])
const lights = computed(() => lightState(puzzle.value, moves.value))
const preview = ref(-1)
const hint = ref(false)
const pattern = ref<number[]>([])
const showing = ref(false)
const error = ref(false)
const pulse = ref(-1)
const passed = computed(() => relay.value
  ? !showing.value && moves.value.length === pattern.value.length
  : lights.value.lit.every(Boolean))
const target = computed(() => hint.value ? lights.value.hint : preview.value)
const affected = computed(() => target.value >= 0 ? neighbours(target.value) : [])
const locked = computed(() => passed.value || showing.value || error.value)

const message = computed(() => {
  if (passed.value) return relay.value ? '全对！下一轮我再加一颗星。' : '九星齐亮！你点亮了整片星空。'
  if (relay.value) {
    if (error.value) return '顺序有点不一样，和我再试一次吧。'
    if (showing.value) return pulse.value < 0 ? '看好啦，记住我点亮的顺序。' : sky[pulse.value] + '的星星'
    return '轮到你啦，按刚才的顺序点星星。'
  }
  if (hint.value) return '试试' + sky[lights.value.hint] + '这颗金色的星星。'
  return '点一颗星，它和上下左右的星都会切换明暗。试着全部点亮吧！'
})

let timer: ReturnType<typeof setTimeout>
function showPattern() {
  clearTimeout(timer)
  moves.value = []
  error.value = false
  showing.value = true
  pulse.value = -1
  let index = 0
  function play() {
    if (index === pattern.value.length) {
      showing.value = false
      return
    }
    pulse.value = pattern.value[index++]
    timer = setTimeout(() => {
      pulse.value = -1
      timer = setTimeout(play, 180)
    }, 720)
  }
  timer = setTimeout(play, 650)
}

function start(memory: boolean, level = 1) {
  clearTimeout(timer)
  relay.value = memory
  round.value = level
  moves.value = []
  hint.value = error.value = showing.value = false
  pulse.value = preview.value = -1
  if (memory) {
    if (level === 1) pattern.value = lightPuzzle(3)
    else pattern.value.push(nextSignal(pattern.value.at(-1)))
    showPattern()
  } else {
    puzzle.value = lightPuzzle(Math.min(level + 1, 6))
  }
}

function playStar(index: number) {
  if (locked.value) return
  if (relay.value) {
    clearTimeout(timer)
    pulse.value = index
    if (pattern.value[moves.value.length] !== index) {
      error.value = true
      return
    }
    timer = setTimeout(() => { pulse.value = -1 }, 280)
  }
  moves.value.push(index)
  hint.value = false
}
function undo() {
  moves.value.pop()
  hint.value = false
}
onMounted(() => {
  dialog.value?.showModal()
  if (props.initialRelay) start(true)
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  dialog.value?.close()
})
</script>

<template>
  <Teleport to="body">
    <dialog ref="dialog" class="pet-puzzle" aria-label="和小 E 玩一局"
      @cancel.prevent="emit('close')" @click.self="emit('close')" @keydown.stop @keyup.stop @wheel.stop>
      <div class="puzzle-shell" :class="{ won: passed }">
        <header>
          <div class="games" role="group" aria-label="选择小游戏">
            <button :aria-pressed="!relay" @click="relay && start(false)">点亮星图</button>
            <button :aria-pressed="relay" @click="!relay && start(true)">星光接力</button>
          </div>
          <button class="dismiss" aria-label="关闭小游戏" @click="emit('close')"><X :size="20" /></button>
        </header>

        <div class="brief">
          <img src="/brand/handbook-e/portrait.png" alt="小 E" draggable="false" />
          <p role="status" aria-atomic="true">{{ message }}</p>
        </div>

        <div class="board" role="group" aria-label="九颗星" @pointerleave="preview = -1">
          <svg aria-hidden="true" class="orbit" viewBox="0 0 300 300" fill="none">
            <circle cx="150" cy="150" r="141" stroke="#9cc8ff" stroke-opacity=".23" />
            <circle cx="150" cy="150" r="136" stroke="#9cc8ff" stroke-opacity=".39" stroke-dasharray="1 5" />
            <ellipse cx="150" cy="150" rx="182" ry="71" stroke="#f6d49d" stroke-opacity=".25" transform="rotate(-27 150 150)" />
            <circle cx="296" cy="55" r="5" fill="#ffd99b" />
            <path d="M50 50H250V250H50Z M50 150H250 M150 50V250" stroke="#94c7ff" stroke-dasharray="3 5" stroke-opacity=".5" />
          </svg>
          <button v-for="(label, i) in sky" :key="i" class="star"
            :class="{
              lit: !relay && lights.lit[i],
              marked: !relay && !passed && affected.includes(i),
              'is-hint': hint && lights.hint === i,
              'is-pulse': pulse === i,
              wrong: error && pulse === i
            }"
            :aria-label="label + '的星星' + (relay ? '' : lights.lit[i] ? '，亮' : '，暗')"
            :aria-disabled="locked" @click="playStar(i)"
            @pointerenter="preview = i" @focus="preview = i" @blur="preview = -1">
            <svg aria-hidden="true" viewBox="0 0 48 48">
              <path d="M24 3C27 18 30 21 45 24C30 27 27 30 24 45C21 30 18 27 3 24C18 21 21 18 24 3Z" />
            </svg>
          </button>
        </div>

        <div class="score">
          <span>第 {{ round }} 轮</span>
          <span>{{ relay ? moves.length + ' / ' + pattern.length : moves.length + ' 步' }}</span>
        </div>
        <footer>
          <template v-if="passed">
            <button @click="emit('close')">继续学习</button>
            <button class="primary" @click="start(relay, round + 1)">下一轮 <ArrowRight :size="17" /></button>
          </template>
          <template v-else-if="relay">
            <button @click="start(true)"><RotateCcw :size="16" />重新开局</button>
            <button class="primary" :disabled="showing" @click="showPattern">再看一次</button>
          </template>
          <template v-else>
            <button :disabled="!moves.length" @click="undo"><Undo2 :size="17" />撤回</button>
            <button @click="start(false, round)"><RotateCcw :size="16" />换一题</button>
            <button class="primary" :aria-pressed="hint" @click="hint = !hint"><Lightbulb :size="17" />小 E 提示</button>
          </template>
        </footer>
      </div>
    </dialog>
  </Teleport>
</template>

<style scoped>
.pet-puzzle {
  position: fixed;
  inset: 0;
  width: min(398px, 96vw);
  max-width: none;
  max-height: 96dvh;
  padding: 0;
  margin: auto;
  border: 1px solid #8dc0ff61;
  border-radius: 25px;
  background: #071531;
  color: #f2f8ff;
  font: 500 15px/1.55 "Noto Sans SC", "Microsoft YaHei", sans-serif;
  box-shadow: 0 22px 90px #000b, inset 0 1px 1px #bbeaff40;
  overscroll-behavior: contain;
}
.pet-puzzle::backdrop { background: #01091cbf; backdrop-filter: blur(7px) }
.puzzle-shell {
  padding: 18px;
  overflow: hidden;
  background:
    radial-gradient(ellipse at 36% 45%, #1552b640, transparent 62%),
    radial-gradient(ellipse at 100% 70%, #2669d943, transparent 62%),
    radial-gradient(circle at 21% 30%, #cbddff65 0.8px, transparent 1px) 0 0 / 83px 61px,
    radial-gradient(circle at 86% 62%, #cbddff46 0.7px, transparent 1px) 0 0 / 67px 85px;
}
header, .brief, footer, .score, .games { display: flex; align-items: center; gap: 8px }
header, .score { justify-content: space-between }
button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 42px;
  font: inherit;
  white-space: nowrap;
  touch-action: manipulation;
  background: #28457285;
  color: #e5f3ff;
  border-radius: 13px;
  border: 1px solid #aecbff33;
  padding: 0 10px;
  cursor: pointer;
  transition: background .18s, transform .18s;
}
button:disabled { opacity: .5; cursor: default }
button:focus-visible { outline: 2px solid #ffdd93; outline-offset: 2px }
button:active:not(:disabled) { transform: scale(.95) }
.games { gap: 2px; padding: 3px; background: #030d21a8; border: 1px solid #7dafff44; border-radius: 16px }
.games button { min-height: 36px; color: #aac3e7; background: transparent; border-color: transparent }
.games button[aria-pressed="true"] { color: #fff; background: #1e447c; border-color: #6598e74a }
.dismiss { width: 40px; min-height: 40px; background: transparent; border: none }
.brief { min-height: 78px; margin: 9px 0 }
.brief img { width: 62px; height: 75px; object-fit: contain; filter: drop-shadow(0 0 13px #6195ff60) }
.brief p {
  flex: 1;
  margin: 0;
  background: #162e54;
  border: 1px solid #84b5ff44;
  border-radius: 5px 17px 17px;
  padding: 9px 13px;
  text-wrap: pretty;
}
.board {
  width: min(90%, clamp(190px, 100dvh - 285px, 307px));
  aspect-ratio: 1;
  margin: 0 auto;
  position: relative;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-template-rows: repeat(3, 1fr);
}
.orbit { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible }
.star { position: relative; border: 0; background: none; color: #a7caff; padding: 0 }
.star[aria-disabled="true"] { cursor: default }
.star::before {
  content: '';
  position: absolute;
  width: 67%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: radial-gradient(circle at 50% 0%, #173b6a, #081b36 76%);
  box-shadow: inset 0 1px 3px #78b8ff2e, 0 0 0 1px #89c2ff70, 0 5px 12px #032350;
}
.star svg { width: 35%; fill: transparent; stroke: currentColor; stroke-width: 2; z-index: 1 }
.star.lit::before, .star.is-pulse::before, .won .star::before {
  background: radial-gradient(circle at 50% 0%, #66c1ff, #1357de 65%, #0f2f9d);
  box-shadow: inset 0 0 5px #92e7ff, 0 0 0 1px #74caff, 0 0 25px #2879f590;
}
.star.lit svg, .star.is-pulse svg, .won .star svg {
  color: #fff;
  fill: currentColor;
  transform: scale(1.17);
  filter: drop-shadow(0 0 5px #bcf4ff);
}
.star.marked::after {
  content: '';
  position: absolute;
  width: 78%;
  aspect-ratio: 1;
  border: 1px solid #83cfffa8;
  border-radius: 50%;
}
.star.is-hint::before, .star.is-pulse::before {
  background: radial-gradient(circle at 50% 0%, #fff3b1, #f9af47 64%, #b36413);
  box-shadow: inset 0 0 6px #fff3b8, 0 0 0 2px #ffdf89, 0 0 24px #ffbd4599;
}
.star.is-hint svg { fill: #421f02; color: #421f02; filter: none }
.star.wrong::before { background: #bc4054; box-shadow: 0 0 0 2px #ffbcbe }
.score { color: #b7ceef; margin: 7px 4px 14px; font-variant-numeric: tabular-nums }
footer button { flex: 1; min-height: 45px; padding: 0 4px }
.primary { background: #195edb; border-color: #729eee; color: white; font-weight: 600 }
@media (hover: hover) {
  button:not(.star):not(:disabled):hover { background: #2253a0 }
  .star[aria-disabled="false"]:hover { transform: scale(1.1) }
}
@media (prefers-reduced-motion: no-preference) {
  .pet-puzzle[open] { animation: reveal .24s ease-out }
  .brief img { animation: float 3s ease-in-out infinite }
  .star svg { transition: color .15s, transform .21s, fill .15s }
  .is-hint::after { animation: invite 1.25s infinite }
  .won .star svg { animation: cheer .7s ease-in-out }
}
@keyframes reveal { from { transform: translateY(12px) scale(.97); opacity: 0 } }
@keyframes float { 50% { transform: translateY(-4px) rotate(-4deg) } }
@keyframes invite { to { transform: scale(1.25); opacity: 0 } }
@keyframes cheer { 50% { transform: scale(1.5) rotate(90deg); color: #ffe29d } }
@media (max-width: 374px), (max-height: 560px) {
  .puzzle-shell { padding: 10px; font-size: 14px }
  .brief { margin: 5px 0; min-height: 60px }
  .brief img { width: 48px; height: 58px }
  .brief p { padding: 6px 9px }
  .score { margin: 5px 4px }
  footer { gap: 4px }
}
@media (max-height: 470px) and (min-width: 565px) {
  .pet-puzzle { width: min(96vw, 635px) }
  .puzzle-shell { display: grid; grid-template-columns: 45% 1fr; gap: 4px 12px }
  .board { grid-area: 1 / 1 / 5 / 2; width: min(96%, 76dvh); align-self: center }
}
</style>
