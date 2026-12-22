<script setup lang="ts">
import { ref, onBeforeUnmount } from 'vue'
import { starters, cost, labels } from './archive'
const props = defineProps<{ index: number; draft: string }>()
const emit = defineEmits<{ save: [code: string]; pass: [value: string]; run: [] }>()
const code = ref(props.draft || starters[props.index]),
  status = ref(''),
  busy = ref(false)
let worker: Worker | undefined, timer: number
function stop(reason = '') {
  clearTimeout(timer)
  worker?.terminate()
  worker = undefined
  busy.value = false
  status.value = reason
}
function run() {
  let output = ''
  busy.value = true
  emit('run')
  status.value = '正在加载本机 Python…'
  try {
    const active = (worker = new Worker('/python-worker.js', { type: 'module' }))
    active.onerror = () => stop('环境加载失败，请重试。')
    active.onmessage = ({ data: m }) => {
      if (worker !== active) return
      if (m.type === 'ready') {
        clearTimeout(timer)
        timer = window.setTimeout(() => stop('运行超时，请检查循环。'), 10000)
        status.value = '运行中…'
        active.postMessage({ type: 'run', runId: 1, code: code.value, path: 'archive.py' })
      } else if (m.type === 'stdout' || m.type === 'stderr') output = (output + m.text + '\n').slice(-1600)
      else if (m.type === 'error') stop(String(m.text).slice(-400))
      else if (m.type === 'done') {
        const result = output.trim().split('\n').at(-1) || ''
        const route = [...result].map((c) => labels.indexOf(c))
        const ok =
          props.index === 0
            ? /^\d+$/.test(result) && +result >= 6400 && +result <= 6900
            : result.startsWith('A') && result.endsWith('C') && cost(route) === 4
        stop(
          ok
            ? result
            : output.slice(-180) +
                (props.index === 0
                  ? '最后一行请输出一万次换门成功次数，参考范围 6400–6900。'
                  : '最后一行请输出从 A 到 C、能耗为 4 的连续星球字母。'),
        )
        if (ok) emit('pass', result)
      }
    }
    timer = window.setTimeout(() => stop('初始化超时，请重试。'), 90000)
    active.postMessage({ type: 'init', runId: 1 })
  } catch {
    stop('当前环境无法运行 Python。')
  }
}
onBeforeUnmount(() => stop())
</script>
<template>
  <section class="ar-terminal">
    <div>
      Python　·　{{ index ? '输出最低能耗航线（连续字母）' : '输出一万次换门成功次数' }}
      <button @click="stop('已停止')" v-if="busy">停止</button>
      <button v-else class="ar-go" @click="run">运行程序 ▶</button>
    </div>
    <textarea
      spellcheck="false"
      aria-label="实验程序"
      :readonly="busy"
      v-model="code"
      @input="emit('save', ($event.target as HTMLTextAreaElement).value)"
      @keydown.stop
    />
    <output role="status">{{ status }}</output>
  </section>
</template>
