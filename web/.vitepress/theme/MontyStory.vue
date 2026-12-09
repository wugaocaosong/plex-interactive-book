<script setup lang="ts">
import MontyScene from "./MontySceneImmersive.vue";
import { registerLearningFlush } from "./learning-flush";
import {bookEvent,learningPrompt} from './book-activity';
import { ref, computed, onMounted, onBeforeUnmount, watch } from "vue";
import { getLearning, updateLearning } from "./learning-store";
import {
  newSession,
  chooseFirst,
  revealHost,
  finishRound,
  nextRound,
  type MontyHallSession,
  type MontyTrial,
  type Door,
} from "./monty-hall";
const emit = defineEmits<{ blackboard: []; completed: []; navigate: [id: string] }>();
defineProps<{ embedded?: boolean }>();
const session = ref<MontyHallSession>(newSession()),
  view = ref(0),
  loaded = ref(false),
  notice = ref(""),
  revealTimer = ref<ReturnType<typeof setTimeout>>(),
  busy = ref(false),
  resultReady = ref(false);
const steps = ["先选一扇门", "观察小E开门", "决定是否换门"];
const displaySession = ref<MontyHallSession>();
type CompletedRun = { id: string; completedAt: string; history: MontyTrial[] };
type AssessmentRecord = { version: 2; runs: CompletedRun[] };
let runId = "";
let completedAt = "";
function completedRecord(value: unknown): AssessmentRecord {
  const saved = value as {version?:number;runs?:CompletedRun[];session?:MontyHallSession}|undefined;
  if(saved?.version===2 && Array.isArray(saved.runs)) return {version:2,runs:saved.runs};
  const old = saved?.session;
  if(saved?.version===1 && old && Array.isArray(old.history) && old.history.length>=3) {
    return {version:2,runs:[{id:`legacy-${old.seed}-${old.history.length}`,completedAt:new Date().toISOString(),history:old.history.slice(-3)}]};
  }
  return {version:2,runs:[]};
}
const displayExplanation = computed(() => displaySession.value?.first === displaySession.value?.prize
  ? "你初选中了豪车。主持人打开山羊门后，换门会离开豪车。"
  : "你初选了山羊。主持人只能打开另一扇山羊门，剩下的门就是豪车。"
);
async function save() {
  if (!loaded.value || session.value.round<3 || session.value.history.length<3 || !runId) return;
  const run:CompletedRun={id:runId,completedAt:completedAt ||= new Date().toISOString(),history:session.value.history.slice(-3)};
  await updateLearning<AssessmentRecord>("lab:monty-assessment",{version:2,runs:[]},value=>{
    const record=completedRecord(value);
    if(record.runs.some(item=>item.id===run.id)) return record;
    return {...record,runs:[...record.runs,run]};
  }).catch(() => {});
}
onMounted(async () => {
  runId=crypto.randomUUID();
  const saved=await getLearning<{version?:number;session?:MontyHallSession}|undefined>("lab:monty-assessment",undefined);
  if (disposed) return;
  if(saved?.version===1 && saved.session && Array.isArray(saved.session.history) && saved.session.history.length>=3){
    await updateLearning<AssessmentRecord>("lab:monty-assessment",{version:2,runs:[]},completedRecord).catch(()=>{});
  }
  session.value=newSession(Math.floor(Math.random()*2147483647));
  view.value=0;
  loaded.value = true;
});
watch([session,view], () => void save(), { deep: true });
let disposed = false;
const unregisterFlush = registerLearningFlush(save);
onBeforeUnmount(() => {
  void save();
  disposed = true;
  clearTimeout(revealTimer.value);
  unregisterFlush();
});
function pick(door: Door) {
  if(!loaded.value||view.value!==0||busy.value||session.value.round>=3)return;
  bookEvent('start','monty','unit/monty');
  session.value = chooseFirst(session.value, door);
  busy.value=true;
  notice.value=`你选了 ${door+1} 号门。小E正在查看另外两扇门……`;
  revealTimer.value=setTimeout(()=>{
    if(disposed)return;
    session.value=revealHost(session.value,"先观察，再决定","",new Date().toISOString());
    view.value=1;
    busy.value=false;
    notice.value=`小E提前帮你排除了 ${session.value.opened!+1} 号门，门后是一只山羊。现在要更换选择吗？`;
  },650);
}
function finish(change: boolean) {
  if(view.value!==1||busy.value)return;
  session.value = finishRound(session.value, change);
  view.value = 2;
  resultReady.value = false;
  revealResult();
  notice.value="三扇门正在打开，马上揭晓结果……";
  revealTimer.value=setTimeout(()=>{if(!disposed)resultReady.value=true;},1450);
}
function revealResult() {
  if(view.value!==2)return;
  displaySession.value=session.value;
  const result=nextRound(session.value);
  session.value=result;
  bookEvent('complete','monty','unit/monty');learningPrompt('monty-result','主持人一定打开空门，这条规则怎样影响换门的胜率？');
  emit("completed");
  view.value=3;
  notice.value=session.value.round>=3?"第三轮结果已揭晓。查看三轮选择回顾。":`第 ${session.value.round} 轮完成，准备下一轮。`;
}
function next() {
  if(view.value!==3)return;
  resultReady.value=false;
  if(session.value.round>=3){view.value=4;notice.value="三轮体验完成。接下来可以回看选择，再学习开门规则。";return;}
  displaySession.value=undefined;
  view.value = 0;
  notice.value = "凭直觉再选一次，不需要记住上一轮结果。";
}
function restart(){
  clearTimeout(revealTimer.value);
  runId=crypto.randomUUID();completedAt="";
  session.value=newSession(Math.floor(Math.random()*2147483647));
  view.value=0;busy.value=false;resultReady.value=false;notice.value="重新开始三轮体验。";
}
</script>
<template>
  <section class="monty-story" :class="{embedded}">
    <header v-if="!embedded" class="story-heading">
      <div><span class="unit-eyebrow">PLEX / 概率探索 · 学情体验</span><h2>三扇门，豪车藏在哪一扇？</h2></div>
      <strong class="round-count">第 {{ Math.min((view===3&&displaySession?displaySession.round:session.round)+1,3) }} / 3 轮</strong>
    </header>
    <p v-if="!embedded" class="story-intro">选一扇门开始。小E会打开一扇有山羊的门，然后你可以保留选择，也可以换门。</p>
    <ol v-if="!embedded" class="story-steps">
      <li
        v-for="(label, i) in steps"
        :key="label"
        :class="{ active: view === i }"
      >
        {{ i + 1 }} {{ label }}
      </li>
    </ol>
    <div v-if="view<4" class="monty-playfield">
      <p role="status" class="story-status playfield-prompt">{{ notice || (view===0?'请凭第一直觉选择一扇门。':view===1?'小E提前帮你排除了一扇门。现在要更换选择吗？':'') }}</p>
      <MontyScene :step="view===3?3:view" :prize="(displaySession||session).prize" :first="(displaySession||session).first" :opened="(displaySession||session).opened" :final="(displaySession||session).final" :interactive="loaded&&view===0&&!busy" @choose="pick" />
    </div>
    <div v-if="view===1" class="story-actions decision-actions"><button aria-label="不换，保留最初选择" @click="finish(false)">不换</button><button class="primary" aria-label="换到另一扇仍关着的门" @click="finish(true)">换</button></div>
    <div v-if="view===3&&resultReady" class="result-card round-result" role="status"><span>第 {{(displaySession?.round||0)+1}} 轮 · 揭晓</span><h3>{{displaySession?.final===displaySession?.prize?'豪车到手！':'这次遇到了山羊'}}</h3><p>{{displayExplanation}}</p><div class="story-actions"><button class="primary" @click="next">{{session.round>=3?'查看三轮回顾 →':'继续第 '+(session.round+1)+' 轮 →'}}</button></div></div>
    <section v-if="view===4" class="result-card final-summary" aria-label="三轮选择回顾"><div class="summary-heading"><span>小E · 三轮记录</span><small>03 / 03</small></div><h3>看看刚才的选择</h3><ol><li v-for="(t,i) in session.history.slice(-3)" :key="i"><span class="summary-round">0{{i+1}}</span><span>初选 {{t.first+1}} 号门 <span class="summary-arrow">→</span> {{t.final===t.first?'保留':'换门'}}</span><strong :class="{won:t.won}">{{t.won?'豪车':'山羊'}}</strong></li></ol><p>先记下直觉。接下来用代码回看刚才的三轮结果。</p><div class="story-actions"><button @click="restart">再玩三轮</button><button class="primary" @click="emit('navigate','unit/monty/code-start')">进入代码页 →</button></div></section>
    <button class="story-restart" v-if="view>0&&view<4" @click="restart">重新开始三轮</button>
  </section>
</template>
<style scoped>
.monty-story{min-height:100%;padding:clamp(18px,3vw,40px);color:#eff7fc;background:radial-gradient(ellipse at 50% 38%,#183149 0,#0a1422 64%,#07101d 100%);font-family:inherit}.monty-story.embedded{min-height:0;height:100%;padding:clamp(22px,4vh,46px) clamp(18px,5vw,72px);background:transparent;overflow:auto}.story-heading{display:flex;align-items:center;justify-content:space-between;gap:16px;border-bottom:1px solid #35546a;padding-bottom:16px}.story-heading h2{font-size:clamp(22px,3vw,34px);margin:8px 0 0;color:#f4f1e9}.story-heading .unit-eyebrow{letter-spacing:.16em;color:#75d9e9;font-size:11px}.round-count{white-space:nowrap;color:#ffe2a5;border:1px solid #b79b69;border-radius:999px;padding:7px 13px}.story-intro{color:#b4c8d5;margin:16px 0}.story-steps{display:flex;gap:8px;list-style:none;padding:0;margin:12px 0}.story-steps li{flex:1;border:1px solid #28475c;border-radius:5px;padding:8px;text-align:center;color:#8ea7b7;font-size:13px}.story-steps li.active{border-color:#68d6e7;color:#dffcff;background:#123448}.story-status{min-height:24px;color:#a9d9e3;text-align:center}.story-actions{display:flex;justify-content:center;gap:12px;flex-wrap:wrap}.story-actions button,.result-card button,.story-restart{border:1px solid #5d8ca0;border-radius:5px;background:#10283a;color:#eaf8ff;padding:11px 20px;font:inherit;cursor:pointer}.story-actions .primary,.result-card .primary{background:#1d7184;border-color:#75dcea;color:white}.result-card{max-width:700px;margin:16px auto;padding:18px 22px;border:1px solid #45687c;border-left:3px solid #75dcea;background:#102235;color:#dcebf2}.result-card>span{font-size:12px;color:#80ddeb;letter-spacing:.1em}.result-card h3{margin:8px 0;color:#fff1d5}.result-card p{line-height:1.7}.result-card>button{display:block;margin:14px auto 0}.final-summary li{padding:6px 0}.story-restart{display:block;margin:18px auto 0;background:transparent;color:#9bb9c8;font-size:13px;padding:7px 14px}@media(max-width:600px){.monty-story{padding:14px}.monty-story.embedded{padding:56px 14px 22px}.story-heading{align-items:flex-start}.story-steps li{font-size:11px;padding:7px 3px}.result-card{padding:14px}}
.monty-playfield{position:relative}.decision-actions{width:min(100%,420px);margin:12px auto 0;justify-content:center;gap:24px;flex-wrap:nowrap}.decision-actions button{min-width:82px;font-weight:700;box-shadow:0 8px 22px #0009}
.playfield-prompt{position:absolute;z-index:2;top:-58px;left:50%;transform:translateX(-50%);white-space:normal;min-width:min(560px,90vw);margin:0!important}
.round-result{position:fixed;z-index:5;left:50%;bottom:clamp(92px,11vh,130px);transform:translateX(-50%);width:min(480px,calc(100vw - 32px));max-width:none;margin:0;padding:15px 22px 14px;border:1px solid #d9b8739c;border-radius:10px;background:linear-gradient(145deg,#172a38f2,#0c1c2bf5);box-shadow:0 20px 48px #0009,0 0 0 1px #ffffff0b;color:#e8edf0;text-align:center;backdrop-filter:blur(10px)}
.round-result>span{font-size:12px;color:#d9cda9;letter-spacing:.12em}.round-result h3{margin:4px 0 5px;color:#fff1d5;font-family:'Noto Serif SC',serif;font-size:clamp(21px,2.2vw,27px);font-weight:600}.round-result p{margin:0 0 10px;color:#becdd4;font-size:13px;line-height:1.55}.round-result .story-actions .primary{padding:8px 19px;border:1px solid #d9b873;border-radius:999px;background:#d9b873;color:#142333;font-weight:700;box-shadow:none}
.final-summary{position:relative;width:min(740px,100%);max-width:none;margin:clamp(80px,14vh,150px) auto 24px;padding:24px clamp(18px,4vw,36px) 26px;overflow:hidden;border:1px solid #70d7e69c;border-radius:4px;background:linear-gradient(125deg,#123246c9,#071d2dd9 62%,#153244bd);box-shadow:0 0 0 1px #70d7e622,inset 0 0 36px #68d9f016,0 24px 65px #0008;backdrop-filter:blur(12px)}
.final-summary:before{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,transparent 0 6px,#b9f5ff08 7px 8px);opacity:.6}.final-summary:after{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:linear-gradient(90deg,transparent,#8ceaff,#ffe3a5,#8ceaff,transparent);box-shadow:0 0 16px #8ceaff88}
.summary-heading{position:relative;display:flex;align-items:center;justify-content:space-between;gap:12px;color:#91e5f0;font-size:12px;letter-spacing:.14em}.summary-heading small{font:12px 'JetBrains Mono',monospace;color:#91e5f0}.final-summary h3{position:relative;margin:8px 0 19px;font-size:clamp(23px,2.6vw,32px);font-weight:600}.final-summary ol{position:relative;display:grid;gap:8px;list-style:none;margin:0 0 17px;padding:0}.final-summary li{display:grid;grid-template-columns:42px 1fr auto;align-items:center;gap:12px;min-height:49px;padding:8px 13px;border:1px solid #8fe5ed39;background:#0d293a7a;color:#e3f3f5;font-size:14px}.summary-round{font:16px 'JetBrains Mono',monospace;color:#83dfea}.summary-arrow{padding:0 5px;color:#8ddbe6}.final-summary li strong{font-size:13px;color:#dcebf0;font-weight:600}.final-summary li strong.won{color:#ffe2a3}.final-summary p{position:relative;margin:0 0 18px;color:#b7d0da;font-size:13px;line-height:1.6}.final-summary .story-actions{position:relative;justify-content:flex-start;gap:10px}.final-summary .story-actions button{padding:9px 17px;border-color:#7bd4df80;border-radius:3px;background:#1133459c;font-size:13px}.final-summary .story-actions .primary{background:#d7bb7d;border-color:#d7bb7d;color:#172b36}
@media(max-width:600px){.final-summary{margin-top:80px;padding:18px 15px}.final-summary li{grid-template-columns:31px 1fr auto;gap:6px;padding:8px;font-size:12px}.final-summary li strong{font-size:12px}}
@media(max-width:600px){.decision-actions{gap:14px}.decision-actions button{min-width:72px;padding:9px 15px}}
</style>
