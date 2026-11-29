<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import CodeEditor from './CodeEditor.vue';
import { getLearning, updateLearning } from './learning-store';
import type { MontyTrial } from './monty-hall';

const starter = 'for i in range(____):\n    print("第", i + 1, "轮：", results[i])';
const code = ref(starter);
const results = ref<string[]>([]);
const output = ref('');
const status = ref('正在读取三轮记录…');
const running = ref(false);
let worker: Worker | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
let runId = 0;

onMounted(async () => {
  const saved = await getLearning<{ runs?: { history: MontyTrial[] }[] } | undefined>('lab:monty-assessment', undefined);
  const history = saved?.runs?.at(-1)?.history?.slice(-3) || [];
  results.value = history.map(trial => trial.won ? '豪车' : '山羊');
  status.value = results.value.length === 3 ? '三轮记录已接入 · 填好循环次数后运行' : '还没有完整的三轮记录，请先完成三门体验';
});

function stop(message: string) {
  clearTimeout(timer);
  worker?.terminate();
  worker = undefined;
  running.value = false;
  status.value = message;
}

function run() {
  if (running.value) return;
  if (results.value.length !== 3) { status.value = '请先完成三轮选门'; return; }
  if (/_{2,}/.test(code.value)) { status.value = '请先把下划线填成循环次数'; return; }
  running.value = true;
  output.value = '';
  status.value = '正在启动 Python…';
  const id = ++runId;
  const source = `results = ${JSON.stringify(results.value)}\n${code.value}\n`;
  try {
    worker = new Worker('/python-worker.js', { type: 'module' });
    worker.onerror = () => stop('Python 启动失败，请再试一次');
    worker.onmessage = ({ data }) => {
      if (data.runId !== id) return;
      if (data.type === 'ready') {
        status.value = '正在运行…';
        worker?.postMessage({ type: 'run', requestId: id, runId: id, path: 'monty/three_rounds.py', code: source, stdin: '' });
      } else if (data.type === 'stdout') {
        output.value += data.text + '\n';
      } else if (data.type === 'stderr') {
        output.value += data.text + '\n';
      } else if (data.type === 'done' || data.type === 'error') {
        if (data.type === 'error') output.value += data.text || '运行出错';
        const lines = output.value.trim().split('\n');
        const passed = data.type === 'done' && lines.length === 3 && results.value.every((result, index) => lines[index].includes(`第 ${index + 1} 轮：`) && lines[index].includes(result));
        void updateLearning('lab:monty-code-start', { code: '', passed: false, completedAt: '' }, () => ({ code: code.value, passed, completedAt: new Date().toISOString() })).catch(() => {});
        stop(data.type === 'error' ? '运行出错 · 查看下方提示' : passed ? '运行成功 · 已显示三轮结果' : '运行完成 · 检查是否显示三轮结果');
      }
    };
    timer = setTimeout(() => stop('运行超时，请检查循环次数后重试'), 90000);
    worker.postMessage({ type: 'init', requestId: id, runId: id });
  } catch { stop('无法启动 Python，请重试'); }
}
onBeforeUnmount(() => stop(''));
</script>

<template>
  <section class="monty-code-stage" aria-label="三轮结果 Python 编程台">
    <div class="code-stage-stars" aria-hidden="true"></div>
    <div class="code-stage-shell">
      <header class="code-stage-heading"><span>PLEX / LEARNING LAB 01</span><strong>三轮记录 · Python</strong><small>01 / 01</small></header>
      <div class="code-stage-content">
        <div class="code-stage-intro"><p class="code-stage-kicker">把刚才的经历写成程序</p><h2>让代码说出三轮结果</h2><p>小E已经把你的三轮结果存进 <code>results</code>。只需填入循环次数，运行后看看程序会打印什么。</p></div>
        <div class="code-stage-terminal"><div class="terminal-bar"><span class="terminal-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>three_rounds.py</span><span>PYTHON</span></div><div class="terminal-editor"><CodeEditor v-model="code" /></div><div class="terminal-footer"><span aria-live="polite">{{ status }}</span><button :disabled="running || results.length !== 3" @click="run">{{ running ? '运行中…' : '运行代码 ↗' }}</button></div></div>
        <div class="code-stage-output"><div class="output-label">运行结果 <span>OUTPUT / 03 ROUNDS</span></div><pre aria-live="polite">{{ output || '等待你运行代码…' }}</pre></div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.monty-code-stage{position:fixed;inset:0;z-index:9998;overflow:auto;background:radial-gradient(ellipse at 50% 38%,#15334c 0,#071c2c 48%,#030d1b 100%);color:#eaf8fb;font-family:'Noto Sans SC',sans-serif}.code-stage-stars{position:fixed;inset:0;pointer-events:none;background-image:radial-gradient(#a7edff 1px,transparent 1.5px),radial-gradient(#d9bb81 1px,transparent 1.5px);background-size:111px 113px,173px 181px;background-position:0 0,40px 61px;opacity:.35}.code-stage-shell{position:relative;width:min(960px,calc(100% - 32px));min-height:100%;margin:auto;padding:clamp(64px,9vh,100px) 0 70px}.code-stage-heading{display:flex;align-items:center;gap:16px;border-bottom:1px solid #7ee7f755;padding:0 0 18px;color:#91dfee;font-size:12px;letter-spacing:.16em}.code-stage-heading strong{margin:auto;color:#eef9fb;font-size:15px;letter-spacing:.05em}.code-stage-heading small{color:#dabd83}.code-stage-content{margin:28px auto 0}.code-stage-kicker{margin:0;color:#78dbe9;font:12px 'JetBrains Mono',monospace;letter-spacing:.14em}.code-stage-intro h2{margin:8px 0;font:600 clamp(26px,3vw,39px) 'Noto Serif SC',serif;color:#fff4dc}.code-stage-intro>p:last-child{margin:8px 0 22px;color:#b7d5e0;line-height:1.7}.code-stage-intro code{color:#f3d497}.code-stage-terminal{overflow:hidden;border:1px solid #71d7e99c;border-radius:12px;background:#071827;box-shadow:0 26px 75px #0008,0 0 45px #39d7f01b,inset 0 0 0 1px #d3faff11}.terminal-bar{height:44px;display:flex;align-items:center;justify-content:space-between;padding:0 20px;border-bottom:1px solid #75d8e544;background:#102c3f;color:#c6ecf1;font:12px 'JetBrains Mono',monospace}.terminal-dots{color:#e0a586;letter-spacing:3px}.terminal-bar span:last-child{color:#86dce8}.terminal-editor{min-height:225px;padding:20px;font:16px 'JetBrains Mono',monospace}.terminal-editor :deep(.cm-editor){min-height:185px;background:transparent;color:#f0fbff}.terminal-editor :deep(.cm-gutters){background:transparent;color:#658da2;border-right:1px solid #365568}.terminal-editor :deep(.cm-activeLine){background:#17647d52}.terminal-editor :deep(.cm-cursor){border-left-color:#8af6ff}.terminal-footer{display:flex;align-items:center;justify-content:space-between;gap:15px;min-height:68px;padding:12px 20px;border-top:1px solid #75d8e544;color:#96cbd6;font-size:13px}.terminal-footer button{border:1px solid #ffe2a4;border-radius:5px;background:#d8b976;color:#0b2030;padding:10px 20px;font-family:inherit;font-size:14px;font-weight:700;cursor:pointer}.terminal-footer button:disabled{opacity:.5;cursor:wait}.code-stage-output{margin-top:18px;border:1px solid #61bbcc6b;border-radius:8px;background:#061726cf;box-shadow:inset 0 0 24px #36afca14}.output-label{display:flex;justify-content:space-between;padding:12px 18px;border-bottom:1px solid #61bbcc43;color:#a7ebf3;font-size:13px}.output-label span{font:11px 'JetBrains Mono',monospace;color:#709bad}.code-stage-output pre{min-height:104px;margin:0;padding:17px 20px;white-space:pre-wrap;color:#e5f3e8;font:15px/1.8 'JetBrains Mono',monospace}@media(max-width:600px){.code-stage-heading{gap:8px}.code-stage-heading span{display:none}.terminal-editor{padding:10px}.terminal-footer{align-items:stretch;flex-direction:column}}
</style>
