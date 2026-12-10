<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import CodeEditor from './CodeEditor.vue';
const code = ref('people = list(range(1, 8))\nindex = 0\nwhile len(people) > 1:\n    index = (index + ____) % len(people)\n    print("离开：", people.pop(index))\nprint("留下：", people[0])');
const output = ref('');
const status = ref('把空格填好，再运行 Python');
const running = ref(false);
let worker: Worker | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
let runId = 0;
function stop(message: string) { clearTimeout(timer); worker?.terminate(); worker = undefined; running.value = false; status.value = message; }
function run() {
  if (running.value) return;
  if (/_{2,}/.test(code.value)) { status.value = '先把下划线填成数字'; return; }
  output.value = ''; running.value = true; status.value = '正在启动 Python…';
  const id = ++runId;
  try {
    worker = new Worker('/python-worker.js', { type: 'module' });
    worker.onerror = () => stop('Python 启动失败，请重试');
    worker.onmessage = ({ data }) => {
      if (data.runId !== id) return;
      if (data.type === 'ready') { status.value = '正在运行…'; worker?.postMessage({ type: 'run', requestId: id, runId: id, path: 'josephus/seven_people.py', code: code.value, stdin: '' }); }
      else if (data.type === 'stdout' || data.type === 'stderr') output.value += data.text + '\n';
      else if (data.type === 'done' || data.type === 'error') { if (data.type === 'error') output.value += data.text || '运行出错'; stop(data.type === 'error' ? '运行出错 · 检查代码' : output.value.includes('留下： 4') ? '运行成功 · 4 号留下' : '运行完成 · 对照实验结果检查'); }
    };
    timer = setTimeout(() => stop('运行超时，请检查代码后重试'), 90000);
    worker.postMessage({ type: 'init', requestId: id, runId: id });
  } catch { stop('无法启动 Python，请重试'); }
}
onBeforeUnmount(() => stop(''));
</script>
<template>
  <section class="monty-code-stage josephus-code-stage" aria-label="约瑟夫环 Python 编程台">
    <div class="code-stage-shell">
      <header class="code-stage-heading"><span>PLEX / LEARNING LAB 02</span><strong>约瑟夫环 · Python</strong><small>01 / 01</small></header>
      <div class="code-stage-content">
        <div class="code-stage-intro"><p class="code-stage-kicker">把刚才的报数写成程序</p><h2>谁会留在圆圈里？</h2><p>7 位探险员从 1 号开始报数，每数到 3 就离开。填入前进的格数，再运行看看结果。</p></div>
        <div class="code-stage-terminal"><div class="terminal-bar"><span class="terminal-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>seven_people.py</span><span>PYTHON</span></div><div class="terminal-editor"><CodeEditor v-model="code" /></div><div class="terminal-footer"><span aria-live="polite">{{ status }}</span><button :disabled="running" @click="run">{{ running ? '运行中…' : '运行代码 ↗' }}</button></div></div>
        <div class="code-stage-output"><div class="output-label">运行结果 <span>OUTPUT / 07 PEOPLE</span></div><pre aria-live="polite">{{ output || '等待你运行代码…' }}</pre></div>
      </div>
    </div>
  </section>
</template>
<style scoped>
@import './josephus-code.css';
</style>
