<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue";
import type { AnnotationRecord } from "./types";
import { getLearning, putLearning } from "./learning-store";
import { readStore, saveStore } from "./storage";
import Blackboard from "./Blackboard.vue";

const props = defineProps<{
  sectionId: string;
  sectionTitle: string;
  notes: AnnotationRecord[];
}>();
const emit = defineEmits<{
  close: [];
  jump: [note: AnnotationRecord];
  remove: [note: AnnotationRecord];
  bookmark: [];
}>();

const tab = ref<"write" | "marks" | "board">("write");
const text = ref("");
const saved = ref("");
const area = ref<HTMLTextAreaElement>();
let timer: ReturnType<typeof setTimeout> | undefined;
let loaded = false;

const colorName: Record<string, string> = {
  yellow: "重点",
  green: "懂了",
  blue: "存疑",
  pink: "易错",
  violet: "灵感",
};

const recent = computed(() =>
  [...props.notes]
    .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""))
    .slice(0, 30),
);

async function load() {
  loaded = false;
  text.value = "";
  saved.value = "";
  try {
    const doc = await getLearning<{ text?: string } | undefined>(
      "quicknote:" + props.sectionId,
      undefined,
    );
    text.value = doc?.text || "";
  } catch {
    /* 存储不可用时依旧可以写，只是不落盘 */
  }
  loaded = true;
}
async function persist() {
  if (!loaded) return;
  try {
    await putLearning("quicknote:" + props.sectionId, {
      text: text.value,
      updatedAt: new Date().toISOString(),
    });
    saved.value = "已自动保存";
  } catch {
    saved.value = "保存失败，请检查浏览器存储";
  }
}
function onInput() {
  saved.value = "正在写…";
  clearTimeout(timer);
  timer = setTimeout(persist, 450);
}
async function focusWriter() {
  tab.value = "write";
  await nextTick();
  area.value?.focus();
  area.value?.setSelectionRange(text.value.length, text.value.length);
}
watch(() => props.sectionId, load, { immediate: true });
watch(tab, async (value) => {
  if (value !== "write") {
    clearTimeout(timer);
    await persist();
  }
});
onBeforeUnmount(() => {
  clearTimeout(timer);
  void persist();
});

defineExpose({ focusWriter });

/* ---------- 面板拖动：按住头部拖，双击头部还原 ---------- */
const rootEl = ref<HTMLElement>();
const pos = ref<{ x: number; y: number } | null>(
  readStore<{ x: number; y: number } | null>("quickpad-pos", null),
);
/* ---------- 面板宽高：拖边缘自由调整，记忆上次尺寸 ---------- */
const size = ref<{ w: number; h: number } | null>(
  readStore<{ w: number; h: number } | null>("quickpad-size", null),
);
const padStyle = computed(() => {
  const style: Record<string, string> = {};
  if (pos.value) {
    style.left = `${pos.value.x}px`;
    style.top = `${pos.value.y}px`;
    style.right = "auto";
    style.bottom = "auto";
  }
  if (size.value) {
    style.width = `${size.value.w}px`;
    if (size.value.h) {
      style.height = `${size.value.h}px`;
      /* 停靠状态下调过高度：顶部对齐、向下伸展 */
      if (!pos.value) style.bottom = "auto";
    }
  }
  return style;
});
let dragging = false;
let startPointer = { x: 0, y: 0 };
let startCorner = { x: 0, y: 0 };

function clamp(value: number, low: number, high: number) {
  return Math.min(Math.max(value, low), Math.max(low, high));
}
function onHeadDown(event: PointerEvent) {
  if ((event.target as HTMLElement).closest(".qp-close")) return;
  const head = event.currentTarget as HTMLElement;
  if (!head) return;
  dragging = true;
  const el = rootEl.value!;
  const rect = el.getBoundingClientRect();
  startCorner = { x: rect.left, y: rect.top };
  startPointer = { x: event.clientX, y: event.clientY };
  head.setPointerCapture?.(event.pointerId);
}
function onHeadMove(event: PointerEvent) {
  if (!dragging) return;
  const el = rootEl.value;
  if (!el) return;
  pos.value = {
    x: clamp(
      startCorner.x + event.clientX - startPointer.x,
      8,
      window.innerWidth - el.offsetWidth - 8,
    ),
    y: clamp(
      startCorner.y + event.clientY - startPointer.y,
      8,
      window.innerHeight - Math.min(el.offsetHeight, window.innerHeight - 16) - 8,
    ),
  };
}
function onHeadUp() {
  if (!dragging) return;
  dragging = false;
  if (pos.value) saveStore("quickpad-pos", pos.value);
}
function resetPos() {
  pos.value = null;
  saveStore("quickpad-pos", null);
}

/* ---------- 边缘拖拽调宽高：八个方向的隐形热区 ---------- */
const RZ_DIRS = ["e", "s", "w", "n", "se", "sw", "ne", "nw"] as const;
const MIN_PW = 300;
const MIN_PH = 240;
let rz: { dir: string; x0: number; y0: number; rect: DOMRect } | null = null;
function onRzDown(event: PointerEvent, dir: string) {
  const el = rootEl.value;
  if (!el) return;
  rz = {
    dir,
    x0: event.clientX,
    y0: event.clientY,
    rect: el.getBoundingClientRect(),
  };
  (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
  event.preventDefault();
  event.stopPropagation();
}
function onRzMove(event: PointerEvent) {
  if (!rz) return;
  const dx = event.clientX - rz.x0;
  const dy = event.clientY - rz.y0;
  let width = rz.rect.width;
  let height = rz.rect.height;
  /* 只更新拖拽方向涉及的维度，另一维度保持不变 */
  const touchW = rz.dir.includes("e") || rz.dir.includes("w");
  const touchH = rz.dir.includes("s") || rz.dir.includes("n");
  if (rz.dir.includes("e")) width = rz.rect.width + dx;
  if (rz.dir.includes("w")) width = rz.rect.width - dx;
  if (rz.dir.includes("s")) height = rz.rect.height + dy;
  if (rz.dir.includes("n")) height = rz.rect.height - dy;
  size.value = {
    w: touchW
      ? Math.round(clamp(width, MIN_PW, window.innerWidth - 16))
      : size.value?.w ?? Math.round(rz.rect.width),
    h: touchH
      ? Math.round(clamp(height, MIN_PH, window.innerHeight - 16))
      : size.value?.h ?? Math.round(rz.rect.height),
  };
  /* 从西/北边拖时保持对侧边不动（仅浮动状态） */
  if (pos.value && rz.dir.includes("w"))
    pos.value = { x: Math.max(8, rz.rect.right - size.value.w), y: pos.value.y };
  if (pos.value && rz.dir.includes("n"))
    pos.value = { x: pos.value.x, y: Math.max(8, rz.rect.bottom - size.value.h) };
}
function onRzUp() {
  if (!rz) return;
  rz = null;
  saveStore("quickpad-size", size.value);
  if (pos.value) saveStore("quickpad-pos", pos.value);
}
</script>

<template>
  <aside ref="rootEl" class="quickpad" :style="padStyle" aria-label="随手记与小工具">
    <header
      class="qp-head"
      title="按住拖动面板 · 双击还原到右侧"
      @pointerdown="onHeadDown"
      @pointermove="onHeadMove"
      @pointerup="onHeadUp"
      @pointercancel="onHeadUp"
      @dblclick="resetPos"
    >
      <div>
        <span class="qp-kicker"><i class="qp-grip" aria-hidden="true">⠿</i>随手记 · 可拖动</span>
        <h3>{{ sectionTitle }}</h3>
      </div>
      <button class="qp-close" aria-label="收起" @click="emit('close')">×</button>
    </header>

    <nav class="qp-tabs" role="tablist">
      <button
        role="tab"
        :aria-selected="tab === 'write'"
        :class="{ on: tab === 'write' }"
        @click="tab = 'write'"
      >
        写点想法
      </button>
      <button
        role="tab"
        :aria-selected="tab === 'marks'"
        :class="{ on: tab === 'marks' }"
        @click="tab = 'marks'"
      >
        本页标记 <b v-if="notes.length">{{ notes.length }}</b>
      </button>
      <button
        role="tab"
        :aria-selected="tab === 'board'"
        :class="{ on: tab === 'board' }"
        @click="tab = 'board'"
      >
        小黑板
      </button>
    </nav>

    <div v-if="tab === 'write'" class="qp-body">
      <textarea
        ref="area"
        v-model="text"
        class="qp-text"
        placeholder="这一页让你想到什么？随便写，自动保存。&#10;也可以先选中正文里的一句话，直接上色或写想法。"
        @input="onInput"
      />
      <div class="qp-saved">
        <span>{{ saved }}</span>
        <span class="qp-count">{{ text.length }} 字</span>
      </div>
      <div class="qp-actions">
        <button class="qp-primary" @click="emit('bookmark')">收藏这一页</button>
        <button class="qp-ghost" @click="tab = 'board'">画一画</button>
      </div>
      <p class="qp-hint">
        选中正文 → 气泡里点色块即可标记，五种颜色各有含义：重点 / 懂了 / 存疑 / 易错 / 灵感。写错了 Ctrl+Z 就能撤回。
      </p>
    </div>

    <div v-else-if="tab === 'marks'" class="qp-body">
      <p v-if="!recent.length" class="qp-empty">
        这一页还没有标记。选中一句话，点气泡里的色块，立刻就会出现在这里。
      </p>
      <article v-for="note in recent" :key="note.id" class="qp-mark">
        <span class="qp-dot" :class="'qp-' + (note.color || 'yellow')" aria-hidden="true" />
        <div class="qp-mark-main">
          <p class="qp-mark-text">{{ note.exact.slice(0, 80) }}</p>
          <p v-if="note.note" class="qp-mark-note">{{ note.note }}</p>
          <small>{{ colorName[note.color || "yellow"] }} · {{ note.kind === "underline" ? "划线" : note.kind === "note" ? "批注" : "高亮" }}</small>
        </div>
        <button class="qp-mark-jump" aria-label="回到原文" @click="emit('jump', note)">↩</button>
        <button class="qp-mark-del" aria-label="删除标记" @click="emit('remove', note)">×</button>
      </article>
    </div>

    <div v-else class="qp-body">
      <Blackboard :section-id="sectionId" compact />
    </div>

    <!-- 边缘 / 角落拖拽热区：自由调整面板宽高 -->
    <div
      v-for="d in RZ_DIRS"
      :key="d"
      class="qp-rz"
      :class="'rz-' + d"
      @pointerdown="onRzDown($event, d)"
      @pointermove="onRzMove"
      @pointerup="onRzUp"
      @pointercancel="onRzUp"
    />
  </aside>
</template>
