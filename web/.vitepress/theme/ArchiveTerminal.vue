<script setup lang="ts">
import { ref, onBeforeUnmount } from 'vue'
import { starters, terminalCases } from './archive'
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
const previous=ref<string>()
function example(){
 if(previous.value===undefined){previous.value=code.value;code.value=starters[props.index]}
 else {code.value=previous.value;previous.value=undefined}
 status.value=''
 emit('save',code.value)
}
function run() {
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
        active.postMessage({ type: 'check', tests:terminalCases(props.index), runId: 1, code: code.value, path: 'archive.py' })
      } else if (m.type === 'error') stop(String(m.text).slice(-400))
      else if (m.type === 'result') {
        const rows=m.results
        const bad=rows.findIndex((r:{passed:boolean})=>!r.passed)
        const ok=rows.length===4&&bad===-1
        const result=String(rows.at(-1)?.actual)
        const r=rows[bad]
        stop(ok?'4 / 4 通过':!r?'运行结果不完整':('用例 '+(bad+1)+' · '+(bad===3?'主任务':JSON.stringify(r.input))+' · '+(r.error||'预期 '+JSON.stringify(r.expected)+'，返回 '+JSON.stringify(r.actual))).slice(0,200))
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
      Python　·　{{ index ? 'solve 返回最低能耗路线（不可达返回空串）' : 'solve 返回换门成功次数' }}
      <button v-if="!busy" @click="example">{{previous===undefined?'加载示例':'恢复草稿'}}</button>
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
