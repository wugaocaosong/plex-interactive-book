<script setup lang="ts">
import { nextTick, ref, watch } from "vue";
import type { MarkColor } from "./types";

const props = defineProps<{
  text: string;
  x: number;
  y: number;
  placement: "above" | "below";
  busy?: boolean;
}>();
const emit = defineEmits<{
  color: [color: MarkColor];
  underline: [color: MarkColor];
  note: [text: string];
  copy: [];
  close: [];
}>();

const COLORS: { key: MarkColor; name: string }[] = [
  { key: "yellow", name: "重点 · 黄" },
  { key: "green", name: "懂了 · 绿" },
  { key: "blue", name: "存疑 · 蓝" },
  { key: "pink", name: "易错 · 粉" },
  { key: "violet", name: "灵感 · 紫" },
];

const mode = ref<"tools" | "note" | "underline">("tools");
const draft = ref("");
const input = ref<HTMLTextAreaElement>();

watch(mode, async (value) => {
  if (value !== "note") return;
  await nextTick();
  input.value?.focus();
});

function saveNote() {
  emit("note", draft.value.trim());
  draft.value = "";
  mode.value = "tools";
}
function cancel() {
  draft.value = "";
  mode.value = "tools";
  emit("close");
}
</script>

<template>
  <div
    class="mark-bubble"
    :class="[placement, { editing: mode === 'note' }]"
    :style="{ left: x + 'px', top: y + 'px' }"
    role="toolbar"
    aria-label="标记选中文字"
    @mousedown.stop.prevent
    @click.stop
  >
    <template v-if="mode === 'tools'">
      <span class="mb-quote">{{ text.slice(0, 26) }}{{ text.length > 26 ? "…" : "" }}</span>
      <span class="mb-sep" aria-hidden="true" />
      <button
        v-for="color in COLORS"
        :key="color.key"
        class="mb-dot"
        :class="'mb-' + color.key"
        :title="color.name"
        :aria-label="'用' + color.name + '标记'"
        :disabled="busy"
        @click="emit('color', color.key)"
      />
      <span class="mb-sep" aria-hidden="true" />
      <button
        class="mb-tool"
        title="选颜色划线"
        aria-label="选颜色划线"
        :disabled="busy"
        @click="mode = 'underline'"
      >
        <span class="mb-underline">U</span>
      </button>
      <button class="mb-tool" title="写想法" aria-label="写想法" @click="mode = 'note'">
        <span class="mb-pen">✎</span>
      </button>
      <button class="mb-tool" title="复制" aria-label="复制选中文字" @click="emit('copy')">
        <span class="mb-copy">⧉</span>
      </button>
    </template>
    <template v-else-if="mode === 'underline'">
      <span class="mb-quote">划线颜色</span>
      <span class="mb-sep" aria-hidden="true" />
      <button
        v-for="color in COLORS"
        :key="color.key"
        class="mb-dot"
        :class="'mb-' + color.key"
        :title="color.name"
        :aria-label="'用' + color.name + '划线'"
        :disabled="busy"
        @click="emit('underline', color.key)"
      />
      <span class="mb-sep" aria-hidden="true" />
      <button class="mb-tool" title="返回" aria-label="返回" @click="mode = 'tools'">
        <span>←</span>
      </button>
    </template>
    <template v-else>
      <div class="mb-note-head">
        <span class="mb-note-kicker">写想法</span>
        <span v-if="text" class="mb-note-quote"
          >关于「{{ text.slice(0, 16) }}{{ text.length > 16 ? "…" : "" }}」</span
        >
        <button class="mb-note-close" aria-label="关闭" @click="cancel">×</button>
      </div>
      <textarea
        ref="input"
        v-model="draft"
        class="mb-input"
        rows="4"
        maxlength="600"
        aria-label="想法"
        placeholder="记下此刻的想法：疑问、联想、容易错的地方…"
        @keydown.enter.exact.prevent="saveNote"
        @keydown.esc.prevent="cancel"
      />
      <div class="mb-note-foot">
        <span class="mb-count" :class="{ full: draft.length >= 600 }"
          >{{ draft.length }} / 600</span
        >
        <span class="mb-hint">回车保存 · Shift+回车换行</span>
        <span class="mb-foot-space" />
        <button class="mb-cancel" @click="cancel">取消</button>
        <button class="mb-save" :disabled="!draft.trim()" @click="saveNote">
          保存想法
        </button>
      </div>
    </template>
  </div>
</template>
