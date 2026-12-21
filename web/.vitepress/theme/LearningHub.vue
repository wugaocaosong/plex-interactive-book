<script setup lang="ts">
import { onMounted, ref, computed, defineAsyncComponent } from "vue";
import type { ExerciseDefinition } from "./types";
import { labGroups } from "./algorithm-labs";
import AlgorithmLab from "./AlgorithmLab.vue";
import CodePanel from "./CodePanel.vue";
import { chapters, names, expeditions } from './paper/leaves'
const props = defineProps<{ sectionId: string; initialJosephus?: boolean }>();
const emit = defineEmits<{ monty: []; paper: [id:string] }>();
const JosephusScene = defineAsyncComponent(() => import('./JosephusScene.vue'));
const josephusOpen = ref(!!props.initialJosephus);
const journal=ref(false)
const bottles = {doors:'01',ring:'02',dispatch:'03',merge:'04'}
const experiments = Object.entries(chapters).map(([id,kind])=>({
  id, number:bottles[kind], title:names[kind],
})).sort((a,b)=>a.number.localeCompare(b.number))
const mode = ref<"labs" | "exercises">("labs"),
  exercises = ref<ExerciseDefinition[]>([]),
  selected = ref<ExerciseDefinition>(),
  error = ref("");
const group = computed(() =>
  props.sectionId.includes("array_and_linkedlist")
    ? 0
    : props.sectionId.includes("stack_and_queue")
      ? 1
      : props.sectionId.includes("searching")
        ? 2
        : props.sectionId.includes("sorting")
          ? 3
          : /chapter_(tree|graph)/.test(props.sectionId)
            ? 4
            : props.sectionId.includes("complexity")
              ? 5
              : 2,
);
onMounted(async () => {
  try {
    const response = await fetch("/learning/exercises.json");
    if (!response.ok) throw Error("练习资源加载失败");
    exercises.value = await response.json();
  } catch (e) {
    error.value = String(e);
  }
});
</script>
<style>
.reader .learning-tree-overlay .learning-experiments .learning-tree-scene{width:min(94vw,calc(95dvh - 182px),860px)}
.reader .tree-classic.field-switch{margin:6px 0}
.reader .field-switch button{background:#102c52;color:#ffe1a4;border-color:#c6a877}
.reader .field-index{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(214px,100%),1fr));gap:0 28px;width:min(94%,920px);margin:3vh auto 0;max-height:69dvh;overflow:auto;padding:2%;background:#fff6e7;border:4px double #ad8447;box-shadow:0 18px 50px #00163599}
.reader .field-index button{background:transparent;color:#112b59;font:600 18px/1.6 'Noto Serif SC',serif;text-align:left;padding:14px 6px;border:0;border-bottom:1px solid #173c6640;cursor:pointer}
.reader .field-index button span{font:italic 21px Georgia;color:#87632c;margin-right:13px}
.reader .field-index button:hover,.reader .field-index button:focus-visible{background:#efddbd}
</style>
<template>
  <div class="learning-hub">
    <section class="learning-experiments" aria-label="实验树">
      <h2>{{journal?'全书互动':'实验之树'}}</h2>
      <div class="tree-classic field-switch"><button @click="journal=!journal">{{journal?'← 实验之树':'全书互动 · 17 章 →'}}</button></div>
      <nav v-if="journal" class="field-index" aria-label="全书互动">
        <button v-for="([id,kind],i) in Object.entries(expeditions)" :key="id" @click="emit('paper',id)">
          <span>{{String(i).padStart(2,'0')}}</span>{{names[kind]}}
        </button>
      </nav>
      <template v-else>
      <div class="learning-tree-scene">
        <img class="learning-tree-image" src="/assets/lab/experiment-tree.png" alt="" />
        <button v-for="experiment in experiments" :key="experiment.id" class="learning-tree-bottle" :class="'bottle-'+experiment.number" :aria-label="'立体实验 · '+experiment.title" @click="emit('paper',experiment.id)">
          <img src="/assets/lab/monty-message-bottle-no-branch.png" alt="" />
          <span class="tree-title">{{ experiment.title }}</span>
          <span class="learning-bottle-number">{{ experiment.number }}</span>
        </button>
      </div>
      <nav class="tree-classic" aria-label="经典实验">
        <span>经典实验</span>
        <button @click="emit('monty')">三门故事</button>
        <button @click="josephusOpen=true">约瑟夫环演示</button>
      </nav>
      </template>
    </section>
    <section v-if="josephusOpen" class="josephus-overlay" aria-label="约瑟夫环实验预览">
      <div class="josephus-panel">
        <header><span>实验二 · 约瑟夫环</span><button class="josephus-back" aria-label="返回实验树" @click="josephusOpen = false">← 返回实验树</button></header>
        <JosephusScene />
        <p>先看 7 位探险员的环形站位。按住甲板拖动视角。</p>
      </div>
    </section>
    <div class="view-tabs">
      <button :class="{ active: mode === 'labs' }" @click="mode = 'labs'">
        算法实验</button
      ><button
        :class="{ active: mode === 'exercises' }"
        @click="mode = 'exercises'"
      >
        编程练习 · 24 题
      </button>
    </div>
    <p v-if="error" role="alert">{{ error }}</p>
    <AlgorithmLab v-if="mode === 'labs'" :initial-group="group" /><template
      v-else
      ><template v-if="selected"
        ><button class="back-exercises" @click="selected = undefined">
          ← 返回练习目录</button
        ><CodePanel :key="selected.id" :exercise="selected"
      /></template>
      <div v-else class="exercise-catalog">
        <section v-for="label in labGroups" :key="label">
          <h3>{{ label }}</h3>
          <button
            v-for="exercise in exercises.filter((e) => e.group === label)"
            :key="exercise.id"
            @click="selected = exercise"
          >
            <small>{{ exercise.kind }}</small
            >{{ exercise.title }}<span>→</span>
          </button>
        </section>
      </div></template
    >
  </div>
</template>
