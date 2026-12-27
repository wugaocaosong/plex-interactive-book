<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import {decorateFormulaCopies} from "./formula-copy";
import renderMath from "katex/contrib/auto-render";
import type {
  BookPage,
  BookSection,
  ReadingLocator,
  AnnotationRecord,
} from "./types";
import { decorateAnnotations } from "./annotations";
import { retainMathText, textSegments } from "./text-coordinates";
import PaperStage from './paper/PaperStage.vue'
import {paperKindsFor} from './paper/leaves'
const props = defineProps<{
  page: BookPage;
  paused?: boolean;
  revision?: number;
  sections: BookSection[];
  getPage: (id: string) => Promise<BookPage>;
  notes: AnnotationRecord[];
  decorate?: (root: HTMLElement) => void;
}>();
const emit = defineEmits<{
  position: [place: ReadingLocator];
  section: [page: BookPage];
  select: [root: HTMLElement, event?: MouseEvent];
  action: [event: MouseEvent];
  zoom: [active:boolean];
}>();
const root = ref<HTMLElement>(),
  items = ref<BookPage[]>([]),
  busy = ref(false),
  error = ref("");
let scrollTimer: ReturnType<typeof setTimeout> | undefined,
  disposed = false;
let navigation = 0;
async function render() {
  await nextTick();
  if (!root.value) return;
  root.value.querySelectorAll<HTMLElement>(".study-article").forEach((el) => {
    if (el.dataset.decorated) return;
    el.dataset.decorated = "true";
    retainMathText(el);
    renderMath(el, {
      throwOnError: false,
      delimiters: [
        { left: "\\(", right: "\\)", display: false },
        { left: "\\[", right: "\\]", display: true },
      ],
    });
    decorateFormulaCopies(el);
    props.decorate?.(el);
    decorateAnnotations(
      el,
      props.notes.filter((n) => n.sectionId === el.dataset.section),
    );
  });
}
async function setPage(page: BookPage) {
  if (items.value.some((p) => p.id === page.id)) return;
  navigation++;
  items.value = [page];
  await render();
  if (root.value) root.value.scrollTop = 0;
}
async function extend(direction: number) {
  if (busy.value || !items.value.length) return;
  const edge = direction < 0 ? items.value[0] : items.value.at(-1)!;
  const entry =
    props.sections[
      props.sections.findIndex((s) => s.id === edge.id) + direction
    ];
  if (!entry || entry.kind === "cover") return;
  busy.value = true;
  // Explicit navigation supersedes any pending prepend/scroll compensation.
  const generation = navigation;
  const oldHeight = root.value?.scrollHeight || 0,
    oldTop = root.value?.scrollTop || 0;
  try {
    const page = await props.getPage(entry.id);
    if (disposed || generation !== navigation) return;
    if (direction < 0) items.value.unshift(page);
    else items.value.push(page);
    await render();
    await Promise.all(
      [...(root.value?.querySelectorAll("img") || [])].map((i) =>
        i.decode().catch(() => {}),
      ),
    );
    if (disposed || generation !== navigation) return;
    if (direction < 0 && root.value)
      root.value.scrollTop = oldTop + root.value.scrollHeight - oldHeight;
    if (items.value.length > 5 && root.value) {
      if (direction > 0) {
        const first = root.value.querySelector<HTMLElement>(".study-article");
        const h = first?.offsetHeight || 0;
        items.value.shift();
        await nextTick();
        root.value.scrollTop -= h;
      } else items.value.pop();
    }
  } catch (e) {
    error.value = String(e);
  } finally {
    busy.value = false;
  }
}
function position() {
  const box = root.value;
  if (!box) return;
  const top = box.getBoundingClientRect().top;
  const blocks = [...box.querySelectorAll<HTMLElement>("[data-block]")];
  const block = blocks.find((b) => b.getBoundingClientRect().bottom > top + 30);
  if (!block) return;
  const id = block.closest<HTMLElement>("[data-section]")!.dataset.section!;
  let offset = 0;
  for (const segment of textSegments(block)) {
    const next = segment.node;
    const range = document.createRange();
    range.selectNodeContents(next);
    if (range.getBoundingClientRect().bottom > top + 30) {
      if (!segment.atomic) {
        let lo = 0,
          hi = next.length;
        while (lo < hi) {
          const mid = Math.floor((lo + hi) / 2);
          range.setStart(next, mid);
          range.setEnd(next, Math.min(next.length, mid + 1));
          if (range.getBoundingClientRect().bottom <= top + 30) lo = mid + 1;
          else hi = mid;
        }
        offset += lo;
      }
      break;
    }
    offset += segment.text.length;
  }
  emit("position", { sectionId: id, blockId: block.dataset.block!, offset });
  const page = items.value.find((p) => p.id === id);
  if (page && props.page.id !== id) emit("section", page);
}
function scroll() {
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(() => {
    position();
    const box = root.value;
    if (!box) return;
    const last = box.querySelector<HTMLElement>(".study-article:last-of-type");
    if (last && last.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom < 500)
      void extend(1);
    if (box.scrollTop < 80) void extend(-1);
  }, 120);
}
function readAfterPaper(id:string) {
  const article=[...(root.value?.querySelectorAll<HTMLElement>(".study-article") || [])].find(a=>a.dataset.section===id)
  const first=article?.querySelector(':scope > .study-body')?.querySelector<HTMLElement>('[data-block]')
  if(first?.dataset.block)void go({sectionId:id, blockId:first.dataset.block,offset:0})
}
async function go(place: ReadingLocator) {
  navigation++;
  clearTimeout(scrollTimer);
  await nextTick();
  await document.fonts.ready;
  await Promise.all(
    [...(root.value?.querySelectorAll("img") || [])].map((img) => {
      img.loading = "eager";
      return img.decode().catch(() => {});
    }),
  );
  const article = [
    ...(root.value?.querySelectorAll<HTMLElement>(".study-article") || []),
  ].find((a) => a.dataset.section === place.sectionId);
  const block = [
    ...(article?.querySelectorAll<HTMLElement>("[data-block],[id]") || []),
  ].find((b) => b.dataset.block === place.blockId || b.id === place.blockId);
  if (!block) return;
  if (root.value)
    root.value.scrollTop +=
      block.getBoundingClientRect().top -
      root.value.getBoundingClientRect().top -
      30;
  if (place.offset) {
    let total = 0;
    for (const segment of textSegments(block)) {
      const node = segment.node,
        length = segment.text.length;
      if (total + length >= place.offset) {
        const range = document.createRange();
        range.setStart(
          node,
          segment.atomic ? 0 : Math.min(node.length, place.offset - total),
        );
        range.setEnd(
          node,
          segment.atomic
            ? node.length
            : Math.min(node.length, place.offset - total + 1),
        );
        const rect = range.getBoundingClientRect();
        if (root.value)
          root.value.scrollTop +=
            rect.top - root.value.getBoundingClientRect().top - 30;
        break;
      }
      total += length;
    }
  }
}
watch(
  () => props.notes,
  async () => {
    for (const article of root.value?.querySelectorAll<HTMLElement>(
      ".study-article",
    ) || []) {
      const page = items.value.find((p) => p.id === article.dataset.section);
      const body=article.querySelector(':scope > .study-body');
      if(page&&body)body.innerHTML=page.html;
      delete article.dataset.decorated;
    }
    await render();
  },
);
watch(() => props.revision, async () => {
  for(const article of root.value?.querySelectorAll<HTMLElement>(".study-article")||[]) {
    const page=items.value.find(p=>p.id===article.dataset.section);
    const body=article.querySelector(':scope > .study-body');
      if(page&&body)body.innerHTML=page.html;
    delete article.dataset.decorated;
  }
  await render();
});
watch(() => props.page, setPage);
onMounted(() => setPage(props.page));
onBeforeUnmount(() => {
  disposed = true;
  clearTimeout(scrollTimer);
});
let turning=false;
async function turnScreen(direction:number){
 if(turning||busy.value||!root.value)return false;
 turning=true;
 try{
  const box=root.value, distance=box.clientHeight*.85;
  if(direction>0&&box.scrollTop+box.clientHeight+distance>box.scrollHeight)await extend(1);
  if(direction<0&&box.scrollTop<distance)await extend(-1);
  const before=box.scrollTop;
  box.scrollTop=Math.max(0,Math.min(box.scrollHeight-box.clientHeight,before+direction*distance));
  position();scroll();return Math.abs(before-box.scrollTop)>1;
 }finally{turning=false;}
}
defineExpose({ go, root, position, turnScreen });
</script>
<template>
  <div
    ref="root"
    class="study-reader"
    tabindex="0"
    aria-label="连续正文"
    @scroll="scroll"
    @click="emit('action', $event)"
    @mouseup="root && emit('select', root, $event)"
    @keyup.shift="root && emit('select', root)"
  >
    <button class="study-load" :disabled="busy" @click="extend(-1)">
      加载上一节
    </button>
    <article
      v-for="item in items"
      :key="item.id"
      class="study-article leaf-content vp-raw"
      :data-section="item.id"
    >
      <header class="study-running-head"><b>✧ PLEX</b> 星际科考手册 <span>{{ item.group }}</span></header>
      <PaperStage v-for="leaf in paperKindsFor(item.id)" :key="leaf" :kind="leaf" study :paused="paused"
        @zoom="emit('zoom',$event)" @read="readAfterPaper(item.id)" />
      <div class="study-body" v-html="item.html" />
    </article>
    <p v-if="error" role="alert">
      {{ error
      }}<button
        @click="
          error = '';
          extend(1);
        "
      >
        重试
      </button>
    </p>
    <button class="study-load" :disabled="busy" @click="extend(1)">
      {{ busy ? "正在加载…" : "继续下一节" }}
    </button>
  </div>
</template>
