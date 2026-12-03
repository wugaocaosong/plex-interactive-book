<script setup lang="ts">
import { onMounted, ref, computed } from "vue";
import type { ExerciseDefinition } from "./types";
import { labGroups } from "./algorithm-labs";
import AlgorithmLab from "./AlgorithmLab.vue";
import CodePanel from "./CodePanel.vue";
const props = defineProps<{ sectionId: string }>();
const emit = defineEmits<{ monty: [] }>();
const experiments = [
  { number: "01", eyebrow: "实验一", title: "三门问题", available: true },
  { number: "02", eyebrow: "实验二", title: "即将开放", available: false },
  { number: "03", eyebrow: "实验三", title: "即将开放", available: false },
  { number: "04", eyebrow: "实验四", title: "即将开放", available: false },
];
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
<template>
  <div class="learning-hub">
    <section class="learning-experiments" aria-label="实验树">
      <h2>实验之树</h2>
      <div class="learning-tree-scene">
        <img class="learning-tree-image" src="/assets/lab/experiment-tree.png" alt="" />
        <button v-for="experiment in experiments" :key="experiment.number" class="learning-tree-bottle" :class="'bottle-'+experiment.number" :aria-disabled="!experiment.available" :aria-label="experiment.eyebrow+'：'+experiment.title" @click="experiment.available && emit('monty')">
          <img src="/assets/lab/monty-message-bottle.png" alt="" />
          <span class="learning-bottle-tooltip">{{ experiment.eyebrow }} · {{ experiment.title }}</span>
        </button>
      </div>
      <p>将鼠标移到漂流瓶上，发现枝头的实验</p>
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
