<script setup lang="ts">
import MontyScene from "./MontySceneImmersive.vue";
import { registerLearningFlush } from "./learning-flush";
import { ref, computed, onMounted, onBeforeUnmount, watch } from "vue";
import { getLearning, putLearning } from "./learning-store";
import {
  doors,
  newSession,
  chooseFirst,
  revealHost,
  finishRound,
  nextRound,
  upgradeSession,
  type MontyHallSession,
  type Door,
} from "./monty-hall";
const emit = defineEmits<{ blackboard: []; completed: []; navigate: [id: string] }>();
defineProps<{ embedded?: boolean }>();
const session = ref<MontyHallSession>(newSession()),
  view = ref(0),
  loaded = ref(false),
  notice = ref(""),
  revealTimer = ref<ReturnType<typeof setTimeout>>(),
  busy = ref(false);
const steps = ["先选一扇门", "观察小E开门", "决定是否换门"];
const displaySession = ref<MontyHallSession>();
const displayExplanation = computed(() => displaySession.value?.first === displaySession.value?.prize
  ? "你初选中了豪车。主持人打开山羊门后，换门会离开豪车。"
  : "你初选了山羊。主持人只能打开另一扇山羊门，剩下的门就是豪车。"
);
async function save() {
  if (loaded.value)
    await putLearning("lab:monty-assessment", { version: 1, session: session.value, view: view.value }).catch(() => {});
}
onMounted(async () => {
  const saved = await getLearning<{version:number;session:MontyHallSession;view:number}|undefined>(
    "lab:monty-assessment",
    undefined,
  );
  if (disposed) return;
  if(saved?.version===1 && doors.includes(saved.session?.prize)){
    session.value=upgradeSession(saved.session);
    view.value=Math.min(saved.view,4);
  } else {
    const seed=Math.floor(Math.random()*2147483647);
    session.value=newSession(seed);
    view.value=0;
  }
  loaded.value = true;
});
watch([session,view], () => void save(), { deep: true });
let disposed = false;
const unregisterFlush = registerLearningFlush(save);
onBeforeUnmount(() => {
  disposed = true;
  clearTimeout(revealTimer.value);
  unregisterFlush();
});
onBeforeUnmount(() => void save());
function pick(door: Door) {
  if(view.value!==0||busy.value||session.value.round>=3)return;
  session.value = chooseFirst(session.value, door);
  busy.value=true;
  notice.value=`你选了 ${door+1} 号门。小E正在查看另外两扇门……`;
  revealTimer.value=setTimeout(()=>{
    if(disposed)return;
    session.value=revealHost(session.value,"先观察，再决定","",new Date().toISOString());
    view.value=1;
    busy.value=false;
    notice.value=`小E打开了 ${session.value.opened!+1} 号门，里面是一只山羊。`;
  },650);
}
function finish(change: boolean) {
  if(view.value!==1||busy.value)return;
  session.value = finishRound(session.value, change);
  view.value = 2;
  notice.value=change?"你决定换到另一扇仍关闭的门。":"你决定保留最初的选择。";
}
function revealResult() {
  if(view.value!==2)return;
  displaySession.value=session.value;
  const result=nextRound(session.value);
  session.value=result;
  emit("completed");
  view.value=3;
  notice.value=session.value.round>=3?"第三轮结果已揭晓。查看三轮选择回顾。":`第 ${session.value.round} 轮完成，准备下一轮。`;
}
function next() {
  if(view.value!==3)return;
  if(session.value.round>=3){view.value=4;notice.value="三轮体验完成。接下来可以回看选择，再学习开门规则。";return;}
  displaySession.value=undefined;
  view.value = 0;
  notice.value = "凭直觉再选一次，不需要记住上一轮结果。";
}
function restart(){
  session.value=newSession(Math.floor(Math.random()*2147483647));
  view.value=0;busy.value=false;notice.value="重新开始三轮体验。";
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
    <MontyScene v-if="view<4" :step="view===3?3:view" :prize="(displaySession||session).prize" :first="(displaySession||session).first" :opened="(displaySession||session).opened" :final="(displaySession||session).final" :interactive="view===0&&!busy" @choose="pick" />
    <p role="status" class="story-status">{{ notice || (view===0?'请凭第一直觉选择一扇门。':view===1?'小E已打开山羊门。你要保留还是换门？':'') }}</p>
    <div v-if="view===1" class="story-actions"><button @click="finish(false)">保留这扇门</button><button class="primary" @click="finish(true)">换到另一扇门</button></div>
    <div v-if="view===2" class="result-card"><span>选择已锁定</span><h3>准备揭晓门后的结果？</h3><p>确认后会同时揭晓三扇门，看看这一轮的最终选择。</p><button class="primary" @click="revealResult">揭晓结果 →</button></div>
    <div v-if="view===3" class="result-card"><span>第 {{(displaySession?.round||0)+1}} 轮结果</span><h3>{{displaySession?.final===displaySession?.prize?'恭喜，选中豪车！':'这次选到山羊。'}}</h3><p>{{displayExplanation}}</p><div class="story-actions"><button class="primary" @click="next">{{session.round>=3?'查看三轮回顾 →':'开始第 '+(session.round+1)+' 轮 →'}}</button></div></div>
    <section v-if="view===4" class="result-card final-summary"><span>学情体验完成 · 共三轮</span><h3>回看你的选择</h3><ol><li v-for="(t,i) in session.history.slice(-3)" :key="i">第 {{i+1}} 轮：初选 {{t.first+1}} 号门，{{t.won?'最后选中豪车':'最后选到山羊'}}（{{t.final===t.first?'保留':'换门'}}）</li></ol><p>这三轮用于观察初始直觉，不按输赢给能力打分。后续会通过代码练习观察你的算法思路。</p><div class="story-actions"><button @click="restart">再玩三轮</button><button class="primary" @click="emit('navigate','unit/monty/rules')">进入规则讲解 →</button></div></section>
    <button class="story-restart" v-if="view>0&&view<4" @click="restart">重新开始三轮</button>
  </section>
</template>
<style scoped>
.monty-story{min-height:100%;padding:clamp(18px,3vw,40px);color:#eff7fc;background:radial-gradient(ellipse at 50% 38%,#183149 0,#0a1422 64%,#07101d 100%);font-family:inherit}.monty-story.embedded{min-height:0;height:100%;padding:clamp(22px,4vh,46px) clamp(18px,5vw,72px);background:transparent;overflow:auto}.story-heading{display:flex;align-items:center;justify-content:space-between;gap:16px;border-bottom:1px solid #35546a;padding-bottom:16px}.story-heading h2{font-size:clamp(22px,3vw,34px);margin:8px 0 0;color:#f4f1e9}.story-heading .unit-eyebrow{letter-spacing:.16em;color:#75d9e9;font-size:11px}.round-count{white-space:nowrap;color:#ffe2a5;border:1px solid #b79b69;border-radius:999px;padding:7px 13px}.story-intro{color:#b4c8d5;margin:16px 0}.story-steps{display:flex;gap:8px;list-style:none;padding:0;margin:12px 0}.story-steps li{flex:1;border:1px solid #28475c;border-radius:5px;padding:8px;text-align:center;color:#8ea7b7;font-size:13px}.story-steps li.active{border-color:#68d6e7;color:#dffcff;background:#123448}.story-status{min-height:24px;color:#a9d9e3;text-align:center}.story-actions{display:flex;justify-content:center;gap:12px;flex-wrap:wrap}.story-actions button,.result-card button,.story-restart{border:1px solid #5d8ca0;border-radius:5px;background:#10283a;color:#eaf8ff;padding:11px 20px;font:inherit;cursor:pointer}.story-actions .primary,.result-card .primary{background:#1d7184;border-color:#75dcea;color:white}.result-card{max-width:700px;margin:16px auto;padding:18px 22px;border:1px solid #45687c;border-left:3px solid #75dcea;background:#102235;color:#dcebf2}.result-card>span{font-size:12px;color:#80ddeb;letter-spacing:.1em}.result-card h3{margin:8px 0;color:#fff1d5}.result-card p{line-height:1.7}.result-card>button{display:block;margin:14px auto 0}.final-summary li{padding:6px 0}.story-restart{display:block;margin:18px auto 0;background:transparent;color:#9bb9c8;font-size:13px;padding:7px 14px}@media(max-width:600px){.monty-story{padding:14px}.monty-story.embedded{padding:56px 14px 22px}.story-heading{align-items:flex-start}.story-steps li{font-size:11px;padding:7px 3px}.result-card{padding:14px}}
</style>
