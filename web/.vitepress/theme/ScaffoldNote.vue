<script setup lang="ts">
import { nextTick, ref, watch } from "vue";
import { SCAFFOLD_FIELDS, type NoteScaffold } from "./types";

/** 结构化学习笔记脚手架：固定栏目引导记录，替代裸的单行输入框。 */
const props = defineProps<{
  title: string;
  draft: NoteScaffold;
  busy?: boolean;
}>();
const emit = defineEmits<{ save: []; cancel: [] }>();

const areas = ref<HTMLTextAreaElement[]>([]);
function grow(el: HTMLTextAreaElement) {
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight}px`;
}
watch(
  () => props.draft,
  async () => {
    await nextTick();
    areas.value.forEach(grow);
  },
  { immediate: true, deep: true },
);
function onKeydown(event: KeyboardEvent, index: number) {
  if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    emit("save");
    return;
  }
  if (event.key === "Enter") {
    // 栏目内回车 = 换行；Tab 由浏览器处理。不做额外拦截。
    event.stopPropagation();
  }
  if (event.key === "Escape") {
    event.preventDefault();
    emit("cancel");
  }
  if (event.key === "Tab" && !event.shiftKey && index < areas.value.length - 1) {
    event.preventDefault();
    areas.value[index + 1]?.focus();
  }
}
</script>

<template>
  <section class="scaffold-note" role="region" aria-label="本页学习笔记">
    <header class="sn-head">
      <span class="sn-kicker">本页学习笔记</span>
      <h3>{{ title }}</h3>
      <button class="sn-close" aria-label="关闭" @click="emit('cancel')">×</button>
    </header>
    <p class="sn-lead">跟着下面的栏目想一想、写一写，比抄一句原文更有用。</p>
    <label v-for="(field, index) in SCAFFOLD_FIELDS" :key="field.key" class="sn-field">
      <span class="sn-label">
        <i class="sn-box" :class="{ filled: !!draft[field.key]?.trim() }" aria-hidden="true" />
        {{ field.label }}：
      </span>
      <textarea
        :ref="(el) => { if (el) areas[index] = el as HTMLTextAreaElement; }"
        v-model="draft[field.key]"
        rows="2"
        :placeholder="field.hint"
        :aria-label="field.label"
        @input="grow($event.target as HTMLTextAreaElement)"
        @keydown="onKeydown($event, index)"
      />
    </label>
    <footer class="sn-actions">
      <button class="sn-save" :disabled="busy" @click="emit('save')">保存</button>
      <button class="sn-cancel" @click="emit('cancel')">取消</button>
      <span class="sn-tip">Ctrl + 回车 保存 · Esc 取消</span>
    </footer>
  </section>
</template>
