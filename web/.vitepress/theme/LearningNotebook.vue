<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import type { AnnotationRecord, MarkColor, ReadingLocator } from "./types";
import { SCAFFOLD_FIELDS } from "./types";
import {
  allLearning,
  getLearning,
  putLearning,
  removeLearning,
  exportBackup,
  importBackup,
  validateBackup,
  download,
  type Backup,
} from "./learning-store";
import { notesMarkdown } from "./annotations";
import {localLearningKey} from './learning-scope';
import {flushLearning} from './learning-flush';
const emit = defineEmits<{
  navigate: [place: ReadingLocator];
  changed: [];
  rebind: [note: AnnotationRecord];
}>();
const origin = typeof window === "undefined" ? "" : window.location.origin;
const notes = ref<AnnotationRecord[]>([]),
  query = ref(""),
  kind = ref(""),
  chapter = ref(""),
  tag = ref(""),
  colorFilter = ref<MarkColor | "">(""),
  message = ref(""),
  pending = ref<Backup>(),
  conflicts = ref<{ id: string; value: unknown }[]>([]);

const COLORS: { key: MarkColor; name: string; hint: string }[] = [
  { key: "yellow", name: "重点", hint: "画重点" },
  { key: "green", name: "懂了", hint: "看明白了" },
  { key: "blue", name: "存疑", hint: "还没想通" },
  { key: "pink", name: "易错", hint: "容易踩坑" },
  { key: "violet", name: "灵感", hint: "冒出的想法" },
];
const colorOf = (note: AnnotationRecord) => note.color || "yellow";
const colorCount = computed(() => {
  const counts: Record<string, number> = {};
  for (const note of notes.value) counts[colorOf(note)] = (counts[colorOf(note)] || 0) + 1;
  return counts;
});
const manifest = ref<{ pages: { id: string; title: string; group?: string }[] }>();

/* 章节标题映射：把 sectionId 显示成书里的真实页名 */
function sectionTitle(id: string) {
  const page = manifest.value?.pages.find((p) => p.id === id);
  return page ? `${page.group ? page.group + " · " : ""}${page.title}` : id;
}
function sectionGroup(id: string) {
  return manifest.value?.pages.find((p) => p.id === id)?.group || "";
}

/* 智能标签：根据笔记内容自动归类 */
type NoteTag = "疑问" | "易错" | "重点" | "灵感" | "随记";
function smartTag(note: AnnotationRecord): NoteTag {
  const text = note.note + note.exact;
  if (/[？?]\s*$|[？?]|为什么|怎么|如何|是什么|区别/.test(note.note))
    return "疑问";
  if (/错|坑|陷阱|注意|小心|误|卡|踩/.test(text)) return "易错";
  if (/重点|记住|核心|关键|考点|必|重要/.test(text)) return "重点";
  if (/灵感|想法|试试|可以加|不如|idea/i.test(note.note)) return "灵感";
  return "随记";
}
const kindLabel: Record<string, string> = {
  highlight: "高亮",
  underline: "划线",
  note: "批注",
};
function relativeTime(iso?: string) {
  if (!iso) return "";
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return "";
  const minutes = Math.floor((Date.now() - time) / 60000);
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} 天前`;
  return new Date(iso).toLocaleDateString("zh-CN");
}

/* 统计 */
const stats = computed(() => {
  const chapters = new Set(notes.value.map((n) => sectionGroup(n.sectionId)));
  return {
    total: notes.value.length,
    highlight: notes.value.filter((n) => n.kind === "highlight").length,
    underline: notes.value.filter((n) => n.kind === "underline").length,
    note: notes.value.filter((n) => n.kind === "note").length,
    chapters: chapters.size,
  };
});

/* 标签筛选计数 */
const tagCounts = computed(() => {
  const counts: Record<string, number> = {};
  for (const note of notes.value) {
    const t = smartTag(note);
    counts[t] = (counts[t] || 0) + 1;
  }
  return counts;
});

const sorted = computed(() =>
  [...notes.value].sort((a, b) =>
    (b.updatedAt || "").localeCompare(a.updatedAt || ""),
  ),
);
const filtered = computed(() =>
  sorted.value.filter(
    (n) =>
      (!kind.value || n.kind === kind.value) &&
      (!colorFilter.value || colorOf(n) === colorFilter.value) &&
      (!chapter.value || sectionGroup(n.sectionId) === chapter.value) &&
      (!tag.value || smartTag(n) === tag.value) &&
      (n.exact + n.note).includes(query.value),
  ),
);
async function load() {
  const records = await allLearning();
  notes.value = records
    .filter((r) => r.id.startsWith("annotation:"))
    .map((r) => r.value as AnnotationRecord);
  conflicts.value = records.filter((r) => r.id.startsWith("conflict:"));
}
async function save(note: AnnotationRecord) {
  note.updatedAt = new Date().toISOString();
  await putLearning("annotation:" + note.id, note);
  emit("changed");
}
async function remove(note: AnnotationRecord) {
  await removeLearning("annotation:" + note.id);
  await load();
  emit("changed");
}
async function backup() {
  try {
    await flushLearning();
    download(
      "plex-learning-backup.json",
      JSON.stringify(await exportBackup(), null, 2),
    );
    message.value = "完整备份已导出。";
  } catch (e) {
    message.value = String(e);
  }
}
async function pick(event: Event) {
  try {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) pending.value = validateBackup(JSON.parse(await file.text()));
  } catch (e) {
    message.value = String(e);
  }
}
async function restore() {
  try {
    await importBackup(pending.value);
    pending.value = undefined;
    await load();
    emit("changed");
    message.value = "已合并备份。冲突版本保留在下方；阅读设置将在刷新后应用。";
  } catch (e) {
    message.value = String(e);
  }
}
async function useConflict(record: { id: string; value: unknown }) {
  const id = record.id.slice("conflict:".length, record.id.lastIndexOf(":"));
  const old = await getLearning(id, undefined);
  if (old !== undefined)
    await putLearning("conflict:" + id + ":" + crypto.randomUUID(), old);
  await putLearning(id, record.value);
  if (id.startsWith("h5p:"))
    localStorage.setItem(localLearningKey(id), JSON.stringify(record.value));
  await removeLearning(record.id);
  await load();
  emit("changed");
  message.value = "已采用所选版本，原版本仍保留。设置在刷新后生效。";
}
onMounted(() => {
  load().catch((e) => (message.value = String(e)));
  fetch("/book/manifest.json")
    .then((r) => r.json())
    .then((m) => (manifest.value = m))
    .catch(() => {});
});
</script>
<template>
  <div class="notebook">
    <div class="nb-stats" v-if="stats.total">
      <b>{{ stats.total }}</b> 条笔记 · 高亮 {{ stats.highlight }} · 划线
      {{ stats.underline }} · 批注 {{ stats.note }} · 覆盖
      <b>{{ stats.chapters }}</b> 章
    </div>
    <div class="notebook-tools">
      <input
        v-model="query"
        aria-label="搜索笔记"
        placeholder="搜索引用或笔记"
      /><select v-model="kind" aria-label="笔记类型">
        <option value="">全部类型</option>
        <option value="highlight">高亮</option>
        <option value="underline">划线</option>
        <option value="note">批注</option></select
      ><select v-model="chapter" aria-label="笔记章节">
        <option value="">全部章节</option>
        <option v-for="group in [...new Set(manifest?.pages.filter(p=>notes.some(n=>n.sectionId===p.id)).map(p=>p.group).filter(Boolean))]" :key="group" :value="group">
          {{ group }}
        </option>
      </select>
    </div>
    <div class="nb-colors" role="group" aria-label="按颜色筛选">
      <button
        class="nb-color"
        :class="{ on: colorFilter === '' }"
        @click="colorFilter = ''"
      >
        全部颜色
      </button>
      <button
        v-for="tone in COLORS"
        :key="tone.key"
        class="nb-color"
        :class="{ on: colorFilter === tone.key }"
        :title="tone.hint"
        @click="colorFilter = colorFilter === tone.key ? '' : tone.key"
      >
        <span class="nb-color-dot" :class="'dot-' + tone.key" />
        {{ tone.name }}
        <b v-if="colorCount[tone.key]">{{ colorCount[tone.key] }}</b>
      </button>
    </div>
    <div class="nb-tags" role="group" aria-label="智能标签筛选">
      <button
        class="nb-tag"
        :class="{ active: tag === '' }"
        @click="tag = ''"
      >全部</button>
      <button
        v-for="(count, name) in tagCounts"
        :key="name"
        class="nb-tag"
        :class="['nb-tag-' + name, { active: tag === name }]"
        @click="tag = tag === name ? '' : name"
      >{{ name }} {{ count }}</button>
    </div>
    <div class="execution-actions">
      <button
        @click="
          download(
            '星轨学习笔记.md',
            notesMarkdown(notes, origin),
            'text/markdown',
          )
        "
      >
        导出 Markdown 笔记</button
      ><button @click="backup">导出全部学习备份</button
      ><label
        >导入备份<input
          type="file"
          accept="application/json,.json"
          @change="pick"
      /></label>
    </div>
    <p role="status">{{ message }}</p>
    <div v-if="pending" class="backup-preview">
      即将导入
      {{ pending.records.length }}
      条记录。相同内容合并，冲突版本单独保留。<button @click="restore">
        确认导入</button
      ><button @click="pending = undefined">取消</button>
    </div>
    <p v-if="!filtered.length" class="empty-note">
      选择正文即可高亮、划线或写下批注；笔记会按内容自动归类到「疑问 / 易错 / 重点 / 灵感 / 随记」。
    </p>
    <article v-for="note in filtered" :key="note.id" class="note-card">
      <small class="note-meta">
        <span class="nb-color-dot" :class="'dot-' + colorOf(note)" aria-hidden="true" />
        <span class="note-page">{{ sectionTitle(note.sectionId) }}</span>
        · {{ kindLabel[note.kind] || note.kind }}
        <span class="nb-badge" :class="'nb-badge-' + smartTag(note)">{{ smartTag(note) }}</span>
        <span v-if="relativeTime(note.updatedAt)" class="note-time">{{ relativeTime(note.updatedAt) }}</span>
        <b v-if="note.status === 'orphan'">待重新定位</b>
      </small>
      <blockquote>{{ note.exact }}</blockquote>
      <div v-if="note.scaffold" class="note-scaffold">
        <p
          v-for="field in SCAFFOLD_FIELDS.filter(
            (f) => (note.scaffold?.[f.key] || '').trim(),
          )"
          :key="field.key"
        >
          <b>{{ field.label }}：</b>{{ note.scaffold?.[field.key] }}
        </p>
      </div>
      <textarea
        v-model="note.note"
        aria-label="编辑笔记"
        placeholder="写下你的想法…（含「？」自动归为疑问，含「错/坑」归为易错，含「重点」归为重点）"
        @change="save(note)"
      />
      <div class="execution-actions">
        <button @click="emit('navigate', note.start)">返回原文</button
        ><button @click="emit('rebind', note)">重新关联选区</button
        ><button @click="remove(note)">删除笔记</button>
      </div>
    </article>
    <details v-if="conflicts.length">
      <summary>备份冲突版本（{{ conflicts.length }}）</summary>
      <article v-for="record in conflicts" :key="record.id">
        <button @click="useConflict(record)">采用此版本，保留当前版本</button>
        <small>{{ record.id }}</small>
        <pre>{{ JSON.stringify(record.value, null, 2) }}</pre>
        <button
          @click="download('保留的记录.json', JSON.stringify(record, null, 2))"
        >
          导出此版本
        </button>
      </article>
    </details>
  </div>
</template>
