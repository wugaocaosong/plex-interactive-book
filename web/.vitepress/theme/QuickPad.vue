<script setup lang="ts">
import { computed, nextTick, onMounted, onBeforeUnmount, ref, watch } from "vue";
import { BookmarkPlus, Check, CornerUpLeft, DraftingCompass, GripVertical, Highlighter, NotebookPen, PencilLine, Presentation, Trash2, X } from 'lucide-vue-next';
import { registerLearningFlush } from './learning-flush';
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
const loaded = ref(false);
let revision = 0;
let dirty = false;
let activeSection = "";
const tabs = [
  { id: 'write', label: '想法', icon: PencilLine },
  { id: 'marks', label: '标记', icon: Highlighter },
  { id: 'board', label: '小黑板', icon: Presentation },
] as const;
function switchTab(e: KeyboardEvent, i: number) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
  e.preventDefault();
  e.stopPropagation();
  const to = e.key === 'Home' ? 0 : e.key === 'End' ? 2 : (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
  tab.value = tabs[to].id;
  rootEl.value?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[to]?.focus();
}

const colorName: Record<string, string> = {
  yellow: "重点",
  green: "懂了",
  blue: "存疑",
  pink: "易错",
  violet: "灵感",
};

const recent = computed(() =>
  [...props.notes]
    .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || "")),
);

async function load(section: string) {
  clearTimeout(timer);
  void persist();
  const token = ++revision;
  activeSection = section;
  loaded.value = false;
  text.value = saved.value = "";
  try {
    const doc = await getLearning<{ text?: string } | undefined>("quicknote:" + section, undefined);
    if (token === revision) text.value = doc?.text || "";
  } catch {
    if (token === revision) saved.value = "未能读取本节记录";
  }
  if (token === revision) loaded.value = true;
}
async function persist() {
  if (!dirty || !loaded.value) return;
  dirty = false;
  const token = revision;
  try {
    await putLearning("quicknote:" + activeSection, {
      text: text.value, updatedAt: new Date().toISOString(),
    });
    if (revision === token) saved.value = "已保存";
  } catch {
    if (revision === token) {
      dirty = true;
      saved.value = "保存失败";
    }
  }
}
function onInput() {
  revision++;
  dirty = true;
  saved.value = "保存中…";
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
const unregister = registerLearningFlush(persist);
onBeforeUnmount(() => {
  unregister();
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
  if (event.button !== 0 || (event.target as HTMLElement).closest("button")) return;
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
  size.value = null;
  saveStore("quickpad-size", null);
  saveStore("quickpad-pos", null);
}

/* ---------- 边缘拖拽调宽高：八个方向的隐形热区 ---------- */
const RZ_DIRS = ["e", "s", "w", "n", "se", "sw", "ne", "nw"] as const;
const MIN_PW = 300;
const MIN_PH = 336;
function fit() {
  if (!pos.value || !rootEl.value) return;
  pos.value = {
    x: clamp(pos.value.x, 8, window.innerWidth - rootEl.value.offsetWidth - 8),
    y: clamp(pos.value.y, 8, window.innerHeight - rootEl.value.offsetHeight - 8),
  };
}
onMounted(() => { fit(); window.addEventListener("resize", fit); });
onBeforeUnmount(() => window.removeEventListener("resize", fit));
let rz: { dir: string; x0: number; y0: number; rect: DOMRect } | null = null;
function onRzDown(event: PointerEvent, dir: string) {
  const el = rootEl.value;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  pos.value = { x: rect.left, y: rect.top };
  rz = {
    dir,
    x0: event.clientX,
    y0: event.clientY,
    rect,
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
      ? Math.round(clamp(width, MIN_PW, rz.dir.includes("w") ? rz.rect.right - 8 : window.innerWidth - rz.rect.left - 8))
      : size.value?.w ?? Math.round(rz.rect.width),
    h: touchH
      ? Math.round(clamp(height, MIN_PH, rz.dir.includes("n") ? rz.rect.bottom - 8 : window.innerHeight - rz.rect.top - 8))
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
  <aside ref="rootEl" class="quickpad" :style="padStyle" aria-label="随手记与小工具" @keydown.esc.stop="emit('close')">
    <header
      class="qp-head"
      title="按住拖动面板 · 双击还原到右侧"
      @pointerdown="onHeadDown"
      @pointermove="onHeadMove"
      @pointerup="onHeadUp"
      @pointercancel="onHeadUp"
      @dblclick="resetPos"
    >
      <GripVertical class="qp-grip" :size="18" aria-hidden="true"/>
      <div class="qp-title">
        <strong>随手记</strong>
        <span :title="sectionTitle">{{ sectionTitle }}</span>
      </div>
      <button class="qp-close" aria-label="收起" @click="emit('close')"><X :size="20"/></button>
    </header>

    <nav class="qp-tabs" role="tablist" aria-label="随手记">
      <button v-for="(item,i) in tabs" :key="item.id" role="tab"
        :id="'pad-' + item.id" aria-controls="pad-panel" :aria-selected="tab === item.id"
        :tabindex="tab === item.id ? 0 : -1" @keydown="switchTab($event,i)" @click="tab = item.id">
        <component :is="item.icon" :size="17" aria-hidden="true"/>{{ item.label }}
        <b v-if="item.id === 'marks' && notes.length">{{ notes.length }}</b>
      </button>
    </nav>

    <section id="pad-panel" role="tabpanel" :aria-labelledby="'pad-' + tab" class="qp-body" :class="'qp-' + tab">
      <template v-if="tab === 'write'">
        <div class="qp-paper">
          <textarea ref="area" v-model="text" class="qp-text" :readonly="!loaded"
            aria-label="写点想法" placeholder="这一页让你想到了什么？" @input="onInput"/>
          <div class="qp-saved">
            <span role="status"><Check v-if="saved === '已保存'" :size="15"/>{{ saved }}</span>
            <button v-if="saved === '保存失败'" @click="persist">重试</button>
            <span class="qp-count">{{ text.length }} 字</span>
          </div>
        </div>
        <div class="qp-actions">
          <button class="qp-primary" @click="emit('bookmark')"><BookmarkPlus :size="18"/>收藏本页</button>
          <button @click="tab = 'board'"><DraftingCompass :size="18"/>画一画</button>
        </div>
      </template>
      <template v-else-if="tab === 'marks'">
        <div v-if="!recent.length" class="qp-empty">
          <div><NotebookPen :size="36" :stroke-width="1.5"/></div>
          <strong>本页还没有标记</strong>
          <span>选中正文，为关键句标上颜色</span>
        </div>
        <article v-for="note in recent" :key="note.id" class="qp-mark">
          <header>
            <i class="qp-dot" :data-tone="note.color || 'yellow'"></i>
            {{ colorName[note.color || 'yellow'] }}
            <button aria-label="回到原文" title="回到原文" @click="emit('jump', note)"><CornerUpLeft :size="17"/></button>
            <button class="qp-remove" aria-label="删除标记" title="删除标记" @click="emit('remove', note)"><Trash2 :size="16"/></button>
          </header>
          <p>{{ note.exact }}</p>
          <p v-if="note.note" class="qp-note">{{ note.note }}</p>
        </article>
      </template>
      <Blackboard v-else :key="sectionId" :section-id="sectionId" compact />
    </section>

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
<style src="./quickpad.css"/>
