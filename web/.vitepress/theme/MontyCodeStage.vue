<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { getLearning, updateLearning } from './learning-store';
import type { MontyTrial } from './monty-hall';

type BlankKey = 'count' | 'compare' | 'increment';
type Answers = Record<BlankKey, string>;

type Diagnostic = { version: 2; answers: Answers; score: number; missed: BlankKey[]; results: string[]; checkedAt: string };

const emit = defineEmits<{ navigate: [id: string] }>();
const answers = reactive<Answers>({ count: '', compare: '', increment: '' });
const results = ref<string[]>([]);
const checked = ref(false);
const score = ref(0);
const missed = ref<BlankKey[]>([]);
const status = ref('正在读取你的三轮记录…');
const checking = ref(false);
const topics: Record<BlankKey, string> = {
  increment: '数组遍历与累计', compare: '相等比较', count: '循环遍历',
};
const recommendation = computed(() => {
  const starts = new Map<string, { id: string; title: string; reason: string }>();
  if (!missed.value.length) {
    starts.set('chapter_introduction/index', {
      id: 'chapter_introduction/index', title: '初识算法', reason: '三个代码知识点都已掌握，沿星轨从第一章开始学习。',
    });
  } else {
    if (missed.value.includes('count') || missed.value.includes('increment')) starts.set('chapter_array_and_linkedlist/index', {
      id: 'chapter_array_and_linkedlist/index', title: '数组与链表', reason: '数组章节包含 range 遍历、计数累加示例，适合复习循环范围与累计变量。',
    });
    if (missed.value.includes('compare')) starts.set('chapter_searching/index', {
      id: 'chapter_searching/index', title: '搜索', reason: '搜索章节包含逐项比较与相等判断示例，适合复习 == 的使用。',
    });
  }
  return [...starts.values()];
});
const blankFeedback = computed(() => ({
  count: missed.value.includes('count') ? '循环范围待巩固' : '循环范围已掌握',
  compare: missed.value.includes('compare') ? '比较判断待巩固' : '比较判断已掌握',
  increment: missed.value.includes('increment') ? '计数累加待巩固' : '计数累加已掌握',
}));

function clean(value: string) { return value.trim().replace(/\s+/g, '').replace(/_/g, ''); }
function answerKey(value: unknown): value is BlankKey { return value === 'count' || value === 'compare' || value === 'increment'; }

onMounted(async () => {
  const saved = await getLearning<{ runs?: { history: MontyTrial[] }[] } | undefined>('lab:monty-assessment', undefined);
  const history = saved?.runs?.at(-1)?.history?.slice(-3) || [];
  results.value = history.map(trial => trial.won ? '豪车' : '山羊');
  if (results.value.length !== 3) {
    status.value = '请先完成三轮三门体验，再进行代码填空。';
    return;
  }
  const previous = await getLearning<Partial<Diagnostic> | undefined>('lab:monty-code-start', undefined);
  if (previous?.version === 2 && previous.answers) {
    for (const key of ['count', 'compare', 'increment'] as const) answers[key] = String(previous.answers[key] || '');
    if (previous.checkedAt && Array.isArray(previous.missed)) {
      checked.value = true;
      score.value = Number(previous.score) || 0;
      missed.value = previous.missed.filter(answerKey);
    }
  }
  status.value = `已接入你的三轮记录：${results.value.filter(result => result === '豪车').length} 次豪车、${results.value.filter(result => result === '山羊').length} 次山羊。`;
});

async function verify() {
  if (checking.value || results.value.length !== 3) return;
  checking.value = true;
  const errors: BlankKey[] = [];
  if (!['len(results)', '3'].includes(clean(answers.count))) errors.push('count');
  if (clean(answers.compare) !== '==') errors.push('compare');
  if (clean(answers.increment) !== '1') errors.push('increment');
  missed.value = errors;
  score.value = 3 - errors.length;
  checked.value = true;
  const diagnostic: Diagnostic = {
    version: 2,
    answers: { ...answers },
    score: score.value,
    missed: [...errors],
    results: [...results.value],
    checkedAt: new Date().toISOString(),
  };
  await updateLearning<Diagnostic>('lab:monty-code-start', diagnostic, () => diagnostic).catch(() => {});
  status.value = '核验完成 · 已根据本次作答生成星轨学习起点。';
  checking.value = false;
}

onBeforeUnmount(() => { checking.value = false; });
</script>

<template>
  <section class="monty-code-stage" aria-label="三门问题 Python 学习起点核验">
    <div class="code-stage-stars" aria-hidden="true"></div>
    <div class="code-stage-shell">
      <header class="code-stage-heading"><span>PLEX / LEARNING PATH</span><strong>学习者分析 · Python 基础核验</strong><small>三轮之后</small></header>
      <div class="code-stage-content">
        <div class="code-stage-intro"><p class="code-stage-kicker">把刚才的经历写成程序</p><h2>补全代码，找到你的星轨起点</h2><p>根据刚才三轮结果，补全循环统计程序。一次提交后，PLEX 会结合作答情况推荐适合的学习起点。</p></div>

        <section class="code-stage-terminal" aria-label="Python 程序填空">
          <div class="terminal-bar"><span class="terminal-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>three_rounds.py</span><span>PYTHON · 填空题</span></div>
          <p class="code-question">程序要统计三轮记录中“豪车”出现的次数。请补全循环范围、相等判断和累计量。</p>
          <div class="terminal-editor">
            <div class="code-line"><span class="line-no">01</span><code>results = {{ JSON.stringify(results) }}</code></div>
            <div class="code-line"><span class="line-no">02</span><code>wins = 0</code></div>
            <div class="code-line"><span class="line-no">03</span><code>for i in range(<input v-model="answers.count" aria-label="填空一：循环范围" placeholder="①" autocomplete="off" spellcheck="false" />):</code></div>
            <div class="code-line"><span class="line-no">04</span><code>    if results[i] <input v-model="answers.compare" aria-label="填空二：比较运算符" placeholder="②" autocomplete="off" spellcheck="false" /> "豪车":</code></div>
            <div class="code-line"><span class="line-no">05</span><code>        wins += <input v-model="answers.increment" aria-label="填空三：累计增量" placeholder="③" autocomplete="off" spellcheck="false" /></code></div>
            <div class="code-line"><span class="line-no">06</span><code>rate = wins / len(results)</code></div>
            <div class="code-line"><span class="line-no">07</span><code>print("三轮中获得豪车：", wins, "次")</code></div>
            <div class="code-line"><span class="line-no">08</span><code>print("观察频率：", rate)</code></div>
          </div>
          <div class="blank-guidance"><span>① 遍历全部记录</span><span>② 判断是否相等</span><span>③ 每找到一次加几</span></div>
          <div class="terminal-footer"><span aria-live="polite">{{ status }}</span><button :disabled="checking || results.length !== 3" @click="verify">{{ checking ? '核验中…' : checked ? '再次核验并更新建议' : '核验并生成学习起点' }}</button></div>
        </section>

        <section v-if="checked" class="diagnostic-result" aria-live="polite">
          <div class="diagnostic-score"><span>本次完成情况</span><strong>{{ score }}<small> / 3</small></strong></div>
          <ul class="blank-results"><li v-for="key in (['count','compare','increment'] as const)" :key="key" :class="{missed: missed.includes(key)}"><span>{{ key === 'count' ? '循环范围' : key === 'compare' ? '条件比较' : '计数累加' }}</span><strong>{{ blankFeedback[key] }}</strong></li></ul>
          <div class="recommended-path"><p class="recommend-kicker">PLEX · 星轨起点建议</p><p class="recommend-intro">选择起点后直接进入对应章节。</p><div v-for="(start,index) in recommendation" :key="start.id" class="recommend-start"><div><h3><span>{{ String(index + 1).padStart(2,'0') }}</span>{{ start.title }}</h3><p>{{ start.reason }}</p></div><button class="path-button" @click="emit('navigate', start.id)">{{ recommendation.length > 1 ? '从这里开始 →' : '开始学习 →' }}</button></div></div>
        </section>
      </div>
    </div>
  </section>
</template>

<style scoped>
.monty-code-stage{position:fixed;inset:0;z-index:9998;overflow:auto;background:radial-gradient(ellipse at 50% 38%,#15334c 0,#071c2c 48%,#030d1b 100%);color:#eaf8fb;font-family:'Noto Sans SC',sans-serif}.code-stage-stars{position:fixed;inset:0;pointer-events:none;background-image:radial-gradient(#a7edff 1px,transparent 1.5px),radial-gradient(#d9bb81 1px,transparent 1.5px);background-size:111px 113px,173px 181px;background-position:0 0,40px 61px;opacity:.35}.code-stage-shell{position:relative;width:min(1000px,calc(100% - 32px));min-height:100%;margin:auto;padding:clamp(42px,7vh,76px) 0 50px}.code-stage-heading{display:flex;align-items:center;gap:16px;border-bottom:1px solid #7ee7f755;padding:0 0 16px;color:#91dfee;font-size:12px;letter-spacing:.13em}.code-stage-heading strong{margin:auto;color:#eef9fb;font-size:14px;letter-spacing:.04em}.code-stage-heading small{color:#dabd83;white-space:nowrap}.code-stage-content{margin:24px auto 0}.code-stage-kicker{margin:0;color:#78dbe9;font:12px 'JetBrains Mono',monospace;letter-spacing:.14em}.code-stage-intro h2{margin:7px 0;font:600 clamp(25px,3vw,36px) 'Noto Serif SC',serif;color:#fff4dc}.code-stage-intro>p:last-child{margin:8px 0 18px;color:#b7d5e0;line-height:1.7}.code-stage-terminal{overflow:hidden;border:1px solid #71d7e99c;border-radius:10px;background:#071827eF;box-shadow:0 22px 65px #0007,inset 0 0 0 1px #d3faff11}.terminal-bar{height:42px;display:flex;align-items:center;justify-content:space-between;padding:0 18px;border-bottom:1px solid #75d8e544;background:#102c3f;color:#c6ecf1;font:12px 'JetBrains Mono',monospace}.terminal-dots{display:flex;gap:7px}.terminal-dots i{width:9px;height:9px;border-radius:50%;background:#df9277}.terminal-dots i:nth-child(2){background:#d9b873}.terminal-dots i:nth-child(3){background:#72c89a}.terminal-bar span:last-child{color:#86dce8}.code-question{margin:0;padding:14px 19px 2px;color:#bfd7df;font-size:13px}.terminal-editor{padding:12px 18px 15px;font:15px/2 'JetBrains Mono',monospace;overflow-x:auto}.code-line{display:grid;grid-template-columns:38px max-content;min-width:max-content;align-items:center;color:#edf6fb}.line-no{color:#668da2;font-size:12px;user-select:none}.code-line code{font:inherit;white-space:pre}.code-line input{display:inline-block;box-sizing:border-box;width:clamp(72px,10vw,112px);height:29px;margin:0 3px;padding:2px 8px;border:1px solid #65cadb;border-radius:4px;outline:none;background:#102e40;color:#fff1d5;text-align:center;font:600 14px 'JetBrains Mono',monospace;box-shadow:0 0 0 2px #42c4dc12}.code-line input:focus{border-color:#a5f0f6;box-shadow:0 0 0 3px #42c4dc35}.code-line input::placeholder{color:#70dce8}.blank-guidance{display:flex;gap:9px;flex-wrap:wrap;padding:0 18px 14px;color:#a8c7d1;font-size:11px}.blank-guidance span{padding:4px 8px;border:1px solid #3b72804a;border-radius:999px;background:#0d293799}.terminal-footer{display:flex;align-items:center;justify-content:space-between;gap:14px;min-height:62px;padding:10px 18px;border-top:1px solid #75d8e544;color:#96cbd6;font-size:12px}.terminal-footer button,.path-button{border:1px solid #ffe2a4;border-radius:5px;background:#d8b976;color:#0b2030;padding:10px 17px;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer}.terminal-footer button:disabled{opacity:.5;cursor:wait}.diagnostic-result{display:grid;grid-template-columns:160px 1fr;gap:12px;margin-top:14px}.diagnostic-score,.blank-results,.recommended-path{border:1px solid #61bbcc6b;background:#071a29e8;box-shadow:inset 0 0 24px #36afca10}.diagnostic-score{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:108px;color:#9bc9d3;font-size:12px}.diagnostic-score strong{margin-top:4px;color:#fff0d0;font:600 38px 'JetBrains Mono',monospace}.diagnostic-score small{color:#789bad;font-size:14px}.blank-results{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;align-content:center;margin:0;padding:12px;list-style:none}.blank-results li{display:flex;flex-direction:column;gap:9px;padding:10px;border:1px solid #60c6d637;background:#0d2c3c;color:#b8d6df;font-size:11px}.blank-results li strong{color:#83deb5;font-size:12px}.blank-results li.missed{border-color:#db9a686b}.blank-results li.missed strong{color:#efb38d}.recommended-path{grid-column:1/-1;padding:17px 20px}.recommend-kicker{margin:0;color:#75dbea;font:11px 'JetBrains Mono',monospace;letter-spacing:.12em}.recommended-path h3{margin:5px 0;color:#fff0d0;font:600 22px 'Noto Serif SC',serif}.recommended-path>p:not(.recommend-kicker){margin:0;color:#bad0d8;font-size:13px;line-height:1.65}.path-sequence{display:flex;gap:8px;flex-wrap:wrap;margin:13px 0}.path-sequence span{display:flex;align-items:center;gap:7px;padding:6px 9px;border:1px solid #60c6d64d;background:#0d293a;color:#d8eaf0;font-size:11px}.path-sequence b{color:#75dbea;font:11px 'JetBrains Mono',monospace}.path-button{border-color:#75dcea;background:#1d7184;color:#f0fcff}.monty-experience-close{z-index:10000}@media(max-width:650px){.code-stage-shell{width:calc(100% - 24px);padding:30px 0 34px}.code-stage-heading{gap:8px}.code-stage-heading span{display:none}.code-stage-heading strong{margin:0 auto 0 0;font-size:12px}.code-stage-content{margin-top:18px}.terminal-editor{padding:10px 8px;font-size:12px}.code-line{grid-template-columns:27px max-content}.code-line input{height:26px;width:72px;font-size:12px}.terminal-footer{align-items:stretch;flex-direction:column}.terminal-footer button{width:100%}.diagnostic-result{grid-template-columns:1fr 1fr}.diagnostic-score{min-height:94px}.blank-results{grid-column:1/-1;grid-row:2;grid-template-columns:1fr}.recommended-path{grid-row:3;padding:15px}.recommended-path h3{font-size:19px}}
.recommend-intro{margin:0 0 10px;color:#a9c9d3;font-size:12px}.recommend-start{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:12px 0;border-top:1px solid #60c6d632}.recommend-start h3{display:flex;align-items:center;gap:9px}.recommend-start h3 span{color:#75dbea;font:12px 'JetBrains Mono',monospace}.recommend-start>div>p{margin:0;color:#bad0d8;font-size:12px;line-height:1.6}.recommend-start .path-button{flex:none}@media(max-width:650px){.recommend-start{align-items:stretch;flex-direction:column}.recommend-start .path-button{width:100%}}
</style>
