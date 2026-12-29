<script setup lang="ts">
import OrbitLoader from "./OrbitLoader.vue";
import "./paper/leaf-motion.css";
import {useToolbars} from './edition/focus'
import {launch as openDesk} from './fieldbook/hub'
import {decoratePlate} from './fieldbook/plates'
import {composeHandbook,handlePaperFold} from './handbook-layout';
import {composeAtlas, setAtlasFolio, chainSection} from './atlas';
import {handleAtlasChain} from './atlas-chain';
import { fromSection, missions, validId } from './voyage/catalog'
import type { Pin } from './voyage/timeline'
import {provide} from 'vue'
import {projection} from './paper/projection'
import {missionKind} from './paper/leaves'
import {labNavigation} from './voyage/navigation'
const VoyageShelf = defineAsyncComponent(()=>import('./voyage/Shelf.vue'))
const initialMission=typeof window==='undefined'?null:new URLSearchParams(window.location.search).get('voyage')
const chapterMission=computed(()=>fromSection(sectionId.value))
const requested=shallowRef<{id:number;pin?:Pin;advanced?:boolean}>()
async function openVoyage(id:number,pin?:Pin,advanced=false){
 if(!validId(id))return
 await flushLearning()
 closeOverlay()
 await nextTick()
 requested.value={id,pin,advanced}
 const sectionId=missions[id].section
 await navigate(sectionId,{sectionId,blockId:'paper-'+missionKind(id),offset:0})
}
provide(labNavigation,{requested,open:openVoyage})
// Pilot shortcuts land on the exact same leaf as the archive and the chapter action.
async function present(id:number) {
  if(!validId(id))return
  if(loading.value)await currentLoadTask
  if(loading.value||!sections.value.length)throw Error('书页还在加载，请稍后重试。')
  await openVoyage(id)
  boardOpen.value=false
  frameActive.value=false
  searchOpen.value=false
  await currentLoadTask
  if(navigationFailure.value||error.value)throw Error('未能打开这一页，请重试。')
}
async function presentPet() {
  if (loading.value) await currentLoadTask
  if (!sections.value.length || loading.value) throw Error('书页还在准备，请稍后重试。')
  closeOverlay()
  boardOpen.value = padOpen.value = searchOpen.value = frameActive.value = false
  requested.value = undefined
  const id = 'chapter_searching/binary_search'
  await nextTick()
  await navigate(id, {sectionId:id,blockId:'bs-sky-left',offset:0})
  await currentLoadTask
  if (navigationFailure.value || error.value) throw Error('二分查找书页未能打开，请重试。')
}
async function presentTool(mode:'board'|'journey'|'close'){
  await currentLoadTask
  if(loading.value||error.value)throw Error('请等正文加载完成。')
  await flushLearning()
  closeOverlay()
  padOpen.value=frameActive.value=searchOpen.value=false
  boardOpen.value=false
  if(mode==='board')await openBoard()
  if(mode==='journey')await openMenu('journey')
}
defineExpose({present, presentPet, presentTool})
import StarDust from './StarDust.vue'
import {sound} from './reader-sound'
import {predict} from './forecast'
import {handleFieldLesson,withFieldLessons} from './field-lessons';
import {handleBinarySpread, withBinarySpreads} from './binary-spreads';
import {decorateArrayRoute, handleArraySpreads, withArraySpreads} from './array-spreads';
import Coach from './paper/Coach.vue'
import {openCoach} from './paper/coach'
import PaperStage from './paper/PaperStage.vue'
import { paperFor, withPaper } from './paper/leaves'
import { useTurn } from './paper/turn'
import {decorateAtlasCode} from './atlas-code';
import { cleanReaderContent, handleTutorCopy } from './reader-cleanup';
import { restoreInlineExamples } from './inline-examples';
import {
  computed,
  toRef,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
  defineAsyncComponent,
} from "vue";

import { useData, useRouter } from "vitepress";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  List,
  Search,
  X,
  Expand,
  Settings,
  RotateCcw,
  Orbit,
  NotebookPen,
  FlaskConical,
  MessageCircle,
  ChartNoAxesCombined,
} from "lucide-vue-next";
import type {SceneId} from "./teaching-models";
const TeachingScene=defineAsyncComponent(()=>import("./TeachingScene.vue"));
const teachingScene=ref<SceneId>("merge");
const ConceptPlayground=defineAsyncComponent(()=>import('./ConceptPlayground.vue'));
import {injectConceptActivities,conceptTitles,type ConceptId} from './concept-activities';
const conceptId=ref<ConceptId>('graph');
import BookmarkLibrary from "./BookmarkLibrary.vue";
import MontyBookLanding from "./MontyBookLanding.vue";
const MontyCodeStage = defineAsyncComponent(() => import('./MontyCodeStage.vue'));
import {organizeBookmarks} from "./bookmark-model";
import {decorateFormulaCopies,handleFormulaCopy} from "./formula-copy";
import renderMathInElement from "katex/contrib/auto-render";
import type { PageFlip } from "page-flip";
import type {
  BookManifest,
  BookPage,
  ReadingLocator,
  SavedBookmark,
  SearchEntry,
  AnnotationRecord,
  MarkColor,
  NoteScaffold,
  BookmarkTag,
  ReaderPreferences,
} from "./types";
import { BLANK_SCAFFOLD, BOOKMARK_TAGS, SCAFFOLD_FIELDS } from "./types";
import { paginate, locateLeaf, type Leaf } from "./pagination";
import { readStore, saveStore } from "./storage";
import { bindPageDrag } from "./page-drag";
import { flushLearning } from "./learning-flush";
const StarMap=defineAsyncComponent(()=>import("./SolarDirectory.vue"));
import ProductLinks from './products/ProductLinks.vue';
import StudyReader from "./StudyReader.vue";
import { decorateLabLevel, isLabLevel } from "./lab-level";
import { injectExplorers } from "./explorers";
import { readLabResults, labResultText, type LabRunResult } from "./route-lab";
import ReaderControls from './ReaderControls.vue';
import FloatingToolWindow from './FloatingToolWindow.vue';
import {library} from './library';
import {petHost,openPet} from './pet-host';
import {frameActive,readingMaterial} from './reading-context';
const FrameReading=defineAsyncComponent(()=>import('./FrameReading.vue'));
function openFrame(){if(overlayOpen.value)closeOverlay();readingMaterial.value=null;frameActive.value=true;}
function openQaEvent(event:Event){const id=(event as CustomEvent).detail?.section;if(typeof id==='string'&&id.startsWith('chapter_divide_and_conquer/'))void chapterActivity(id,'qa');}
onMounted(()=>{window.addEventListener('plex-frame-reading',openFrame);window.addEventListener('plex-open-qa',openQaEvent);});
onBeforeUnmount(()=>{frameActive.value=false;readingMaterial.value=null;window.removeEventListener('plex-frame-reading',openFrame);window.removeEventListener('plex-open-qa',openQaEvent);});
const Blackboard=defineAsyncComponent(()=>import('./Blackboard.vue'));
const boardOpen=ref(false),boardSection=ref(''),petOpen=toRef(petHost,'open'),dictating=toRef(petHost,'dictating');
function petLogin(){openUnit('profile');}
async function openBoard(id=sectionId.value){await flushLearning();closeOverlay();boardSection.value=id;boardOpen.value=true;}
async function closeBoard(){try{await flushLearning();boardOpen.value=false;}catch(error){storageMessage.value='板书保存失败，窗口保持打开：'+String(error);}}
import {CommandGate,type PageTurnCommand} from './reader-controls';
const turnGate=new CommandGate();
const controlNotice=ref('');let noticeTimer:ReturnType<typeof setTimeout>|undefined;
function turnNotice(text:string){controlNotice.value=text;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>controlNotice.value='',2200);}
const coachActive=ref(false)
const paperExpanded = ref(false)
function notifyControl(source:PageTurnCommand['source'],direction:PageTurnCommand['direction']){
 window.dispatchEvent(new CustomEvent('plex-control-turn',{detail:{source,direction}}))
}
async function controlTurn(command:PageTurnCommand){
 if(projection.chapter>=0||projection.curtain||paperExpanded.value||coachActive.value)return
 const editing=(document.activeElement as HTMLElement)?.closest('input,textarea,select,[contenteditable=true],.cm-editor');
 const blocked=!!(frameActive.value||menu.value||searchOpen.value||panel.value||boardOpen.value||petOpen.value||selection.value||(loading.value&&!finishingFlip)||editing||!document.hasFocus()||document.hidden||!getSelection()?.isCollapsed||(flip&&flip.getState()!=='read'&&flip.getState()!=='flipping'));
 if(!turnGate.accept(command,performance.now(),blocked))return;
 if(preferences.value.mode==='study'&&!cover.value&&study.value){
  const moved=await turnStudy(command.direction==='next'?1:-1);if(moved)notifyControl(command.source,command.direction);turnNotice(moved?'已滚动一屏':'已到阅读边界');return;
 }
 if (queueDuringTurn(command.direction, command.source)) return;
 turnFromControl(command.direction,command.source);
}
function turnFromControl(direction: PageTurnCommand['direction'],source:PageTurnCommand['source']) {
 const previousDirection=direction==='previous';
 const available=previousDirection?(pageIndex.value>0||sectionIndex.value>0):(pageIndex.value+(desktop.value?2:1)<leaves.value.length||sectionIndex.value<sections.value.length-1);
 if(!available){turnNotice(previousDirection?'已到封面':'已到封底');return;}
 if(previousDirection)previous();else next();
 notifyControl(source,direction)
 turnNotice(previousDirection?'上一页':'下一页');
}
import ChapterTermNote from "./ChapterTermNote.vue";
import ChapterAnnotation from "./ChapterAnnotation.vue";
const Chapter12Panel = defineAsyncComponent(() => import("./Chapter12Panel.vue"));
const QaBoard = defineAsyncComponent(() => import("./QaBoard.vue"));
const chapter12Mode = ref("route");
const annotationPoint = ref({x:16,y:120});
function positionAnnotation(rect?: DOMRect) {
  annotationPoint.value={x:Math.max(12,Math.min(rect?.left||16,window.innerWidth-372)),y:Math.max(16,Math.min((rect?.bottom||100)+10,window.innerHeight-320))};
}
let termOrigin:HTMLElement|undefined
async function annotateTerm(){
  const el=termOrigin
  closeOverlay()
  await nextTick()
  if(el?.isConnected)await chapterTermNote(el)
}
async function chapterTermNote(element: HTMLElement) {
  const range=document.createRange();range.selectNodeContents(element);
  const selected=getSelection();selected?.removeAllRanges();selected?.addRange(range);
  positionAnnotation(element.getBoundingClientRect());
  const root=element.closest<HTMLElement>('[data-section]');if(root)await selectText(root);
}
async function chapterActivity(id:string, mode:string) {
  if(mode==='lab-merge')return openVoyage(12)
  await flushLearning();
  if(id!==sectionId.value)await navigate(id);
  chapter12Mode.value=mode;panelSource.value=current.value;openPanel("chapter12");
}
import LearningNotebook from "./LearningNotebook.vue";
import MarkBubble from "./MarkBubble.vue";
import QuickPad from "./QuickPad.vue";
import ScaffoldNote from "./ScaffoldNote.vue";
import BookmarkPicker from "./BookmarkPicker.vue";
const UnitPanel = defineAsyncComponent(() => import("./UnitPanel.vue"));
import {blankProgress,upgradeProgress} from "./lesson-state";
import type {LearningUnitDefinition} from "./unit-types";
const unitDefinition=ref<LearningUnitDefinition>();
const lesson=computed(()=>unitDefinition.value?.pages.find(p=>p.id===sectionId.value));
const unitMode = ref("profile");
const unitSection = ref("unit/monty/rules");
const montyCodeTransition = ref(false);
const montyCodeReady = ref(false);
const josephusCodeTransition = ref(false);
const josephusCodeReady = ref(false);
const JosephusCodeStage = defineAsyncComponent(() => import('./JosephusCodeStage.vue'));
const CodePanel = defineAsyncComponent(() => import("./CodePanel.vue"));
const H5PPanel = defineAsyncComponent(() => import("./H5PPanel.vue"));
const LearningHub = defineAsyncComponent(() => import("./LearningHub.vue"));
import { decorateGlossary, type GlossaryEntry } from "./glossary";
import { injectChapterQuiz, chapterLearning } from './chapter-learning';
import { hydrateLabEditors, labEditorAction } from './lab-inline';
const ChapterQuiz = defineAsyncComponent(() => import('./ChapterQuiz.vue'));
const quizChapter = ref('');
import { retainMathText, canonicalText } from "./text-coordinates";
import {
  defaultPreferences,
  sanitizePreferences,
  getLearning,
  putLearning,
  updateLearning,
  allLearning,
  removeLearning,
  migrateLegacy,
  migrateLessonData,
} from "./learning-store";
import {
  captureSelection,
  decorateAnnotations,
  reanchor,
  searchText,
  markRange,
  sourceBlocks,
} from "./annotations";

const { frontmatter } = useData();
const router = useRouter();
const manifest = ref<BookManifest>();
import Journey from './Journey.vue'
import {prepareDiagrams,clickDiagram,stopDiagram} from './diagram-player'
import {core,visits,recordVisit,readVisits} from './reader-journey'
const current = ref<BookPage>();
watch(()=>current.value?.id,id=>{if(id)recordVisit(id)})
const ready = ref(false);
const loading = ref(true);
const error = ref("");
const sectionId = computed(() => String(frontmatter.value.bookId || "cover"));
const sections = computed(() => manifest.value?.pages || []);
const sectionIndex = computed(() =>
  sections.value.findIndex((p) => p.id === sectionId.value),
);
const cover = computed(() => current.value?.kind === "cover");
const backCover = computed(() => current.value?.kind === "back-cover");
const menu = ref<
  "journey" | "contents" | "bookmarks" | "settings" | "notes" | "more" | "controls" | "qa" | "products" | null
>(null);
const mapView = ref(true);
const recommendedSectionId = ref<string>();
const query = ref("");
const index = ref<SearchEntry[]>([]);
const searchMode = ref<"exact" | "ai">("exact");
const searchOpen = ref(false);
const searchIndexError = ref("");
const aiSearchProgress = ref("");
const aiSearchError = ref("");
const aiSearching = ref(false);
let searchIndexRequest: Promise<SearchEntry[]> | undefined;
let semanticSearchModule: typeof import("./smart-search") | undefined;
let semanticDatabase: Awaited<ReturnType<(typeof import("./smart-search"))["prepareSemanticIndex"]>> | undefined;
let semanticSearchTimer: ReturnType<typeof setTimeout> | undefined;
let semanticSearchGeneration = 0;
const semanticSectionHits = ref<{ sectionId: string; score: number }[]>([]);
const preferences = ref<ReaderPreferences>({ ...defaultPreferences }),
  study = ref<InstanceType<typeof StudyReader>>(),
  studyPlace = ref<ReadingLocator>(),
  notes = ref<AnnotationRecord[]>([]),
  /** 最近删掉的标记，Ctrl+Z 可逐条恢复 */
  removedNotes = ref<AnnotationRecord[]>([]),
  selection = ref<AnnotationRecord>(),
  noteText = ref(""),
  rebindNote = ref<AnnotationRecord>(),
  storageMessage = ref("");

/* ===== 从旧版移植：笔记气泡 / 脚手架 / 随手记抽屉 / 书签分类 ===== */
const {fixedTools, showTools, toggleTools} = useToolbars()
const markBubble = ref<{ x: number; y: number; placement: "above" | "below" }>();
const padOpen = ref(false);

/* 随手记悬浮球：可拖到顺手的位置，位置记住 */
const fabEl = ref<HTMLElement>();
const fabPos = ref<{ x: number; y: number } | null>(
  readStore<{ x: number; y: number } | null>("padfab-pos", null),
);
const fabStyle = computed(() =>
  fabPos.value
    ? { left: `${fabPos.value.x}px`, top: `${fabPos.value.y}px`, right: "auto", bottom: "auto" }
    : undefined,
);
let fabDrag: { moved: boolean; sx: number; sy: number; ox: number; oy: number } | undefined;
let suppressFabClick = false;
function fabDown(event: PointerEvent) {
  if (window.matchMedia('(max-width: 1119px), (max-height: 711px)').matches) return;
  const el = fabEl.value;
  if (!el) return;
  el.setPointerCapture?.(event.pointerId);
  const rect = el.getBoundingClientRect();
  fabDrag = { moved: false, sx: event.clientX, sy: event.clientY, ox: rect.left, oy: rect.top };
}
function fabMove(event: PointerEvent) {
  if (!fabDrag) return;
  const el = fabEl.value;
  if (!el) return;
  const dx = event.clientX - fabDrag.sx;
  const dy = event.clientY - fabDrag.sy;
  if (Math.abs(dx) > 5 || Math.abs(dy) > 5) fabDrag.moved = true;
  if (!fabDrag.moved) return;
  fabPos.value = {
    x: Math.min(Math.max(8, fabDrag.ox + dx), window.innerWidth - el.offsetWidth - 8),
    y: Math.min(Math.max(8, fabDrag.oy + dy), window.innerHeight - el.offsetHeight - 8),
  };
}
function fabUp() {
  if (!fabDrag) return;
  if (fabDrag.moved && fabPos.value) {
    saveStore("padfab-pos", fabPos.value);
    suppressFabClick = true;
  }
  fabDrag = undefined;
}
function togglePad() {
  if (suppressFabClick) { suppressFabClick = false; return; }
  padOpen.value = !padOpen.value;
  if (padOpen.value) nextTick(() => pad?.value?.focusWriter());
}

/** 页面笔记脚手架草稿 */
const scaffoldDraft = ref<NoteScaffold>({ ...BLANK_SCAFFOLD });
const bookmarkPicker = ref(false);
const bookmarkDraft = ref<{ tag: BookmarkTag; note: string }>({ tag: "mastered", note: "" });
const bookmarkFilter = ref<BookmarkTag | "">("");
const bookmarkOpenId = ref("");
function tagOf(mark: SavedBookmark): BookmarkTag { return mark.tag || "mastered"; }
function tagInfo(tag: BookmarkTag) { return BOOKMARK_TAGS.find((i) => i.key === tag) || BOOKMARK_TAGS[0]; }
const pageMark = computed<SavedBookmark | undefined>(() =>
  bookmarks.value.filter((b) => b.sectionId === sectionId.value)
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))[0],
);
const pageTag = computed<BookmarkTag | undefined>(() => pageMark.value ? tagOf(pageMark.value) : undefined);
const tagMenu = ref<{ x: number; y: number } | null>(null);
const tagNote = ref("");
const tagMenuStyle = computed(() => {
  if (!tagMenu.value) return {};
  const width = 240, height = 250;
  return {
    left: Math.max(8, Math.min(tagMenu.value.x - width, window.innerWidth - width - 10)) + "px",
    top: Math.min(tagMenu.value.y, Math.max(8, window.innerHeight - height - 10)) + "px",
  };
});
function openTagMenu(anchor: HTMLElement) {
  const rect = anchor.getBoundingClientRect();
  tagNote.value = pageMark.value?.note || "";
  tagMenu.value = { x: rect.right, y: rect.bottom + 8 };
}
function toggleTagMenu(event: MouseEvent) {
  if (tagMenu.value) { tagMenu.value = null; return; }
  const el = event.currentTarget as HTMLElement | null;
  if (el) openTagMenu(el);
}
function pickPageTag(tag: BookmarkTag) {
  if (!current.value) return;
  const note = tagNote.value.trim() || undefined;
  const existing = pageMark.value;
  if (existing) {
    existing.tag = tag; existing.note = note;
    saveStore("bookmarks", bookmarks.value);
    flash("书签分类已更新");
  } else {
    const place = locator();
    const blockEl =
      stage.value?.querySelector(`[data-block="${CSS.escape(place.blockId)}"]`) ||
      host.value?.querySelector(`[data-block="${CSS.escape(place.blockId)}"]`) ||
      study.value?.root?.querySelector(`[data-block="${CSS.escape(place.blockId)}"]`);
    const excerpt = (blockEl?.textContent || "").replace(/\s+/g, " ").trim().slice(0, 80);
    bookmarks.value.push({
      ...place, title: current.value.title || "书签",
      excerpt: excerpt || undefined, createdAt: new Date().toISOString(), tag, note,
    });
    saveStore("bookmarks", bookmarks.value);
    flash("已收进书签");
  }
  tagMenu.value = null;
}
function removePageBookmark() {
  const rest = bookmarks.value.filter((b) => b.sectionId !== sectionId.value);
  if (rest.length !== bookmarks.value.length) {
    bookmarks.value = rest;
    saveStore("bookmarks", bookmarks.value);
    flash("已取消本页书签");
  }
  tagMenu.value = null;
}
function scaffoldSummary(scaffold?: NoteScaffold) {
  if (!scaffold) return "";
  return SCAFFOLD_FIELDS.filter((field) => (scaffold[field.key] || "").trim())
    .map((field) => `${field.label}：${scaffold[field.key].trim()}`).join("\n");
}
const pad = ref<InstanceType<typeof QuickPad>>();
const toast = ref("");
let toastTimer: ReturnType<typeof setTimeout> | undefined;
function flash(message: string) {
  toast.value = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toast.value = ""), 1800);
}
const pageNotes = computed(() => notes.value.filter((note) => note.sectionId === sectionId.value));
function closeBubble() {
  markBubble.value = undefined;
  selection.value = undefined;
  noteText.value = "";
}
function dismissBubble(event: Event) {
  if (tagMenu.value) {
    if (event.type === "mousedown") {
      const target = event.target as HTMLElement | null;
      if (target?.closest(".block-tag-menu") || target?.closest(".bookmark-page")) return;
    }
    tagMenu.value = null;
  }
  if (!markBubble.value) return;
  if (event.type === "mousedown") {
    const target = event.target as HTMLElement | null;
    if (target?.closest(".mark-bubble")) return;
  }
  markBubble.value = undefined;
}
function selectionRect(): DOMRect | undefined {
  const selection = getSelection();
  if (!selection?.rangeCount) return;
  const range = selection.getRangeAt(0);
  const node = range.startContainer.nodeType === 3
    ? range.startContainer.parentElement
    : (range.startContainer as HTMLElement);
  const block = (node?.closest("[data-block]") ?? node) as HTMLElement | null;
  return block?.getBoundingClientRect() ?? undefined;
}
function placeBubble(at?: { x: number; y: number }) {
  let x: number, y: number, above = true;
  if (at && (at.x > 0 || at.y > 0)) {
    x = at.x; y = at.y; above = y > 130;
  } else {
    const box = selectionRect();
    if (box && box.top > 0 && box.top < window.innerHeight - 60) {
      x = box.left + box.width / 2; y = box.top; above = y > 130;
    } else {
      x = window.innerWidth / 2; y = window.innerHeight * 0.35;
    }
  }
  markBubble.value = {
    x: Math.min(Math.max(x, 170), window.innerWidth - 170),
    y: above ? y - 12 : y + 12,
    placement: above ? "above" : "below",
  };
}
const systemDark = ref(false),
  dark = computed(
    () =>
      preferences.value.theme === "dark" ||
      (preferences.value.theme === "system" && systemDark.value),
  );
const termCard=ref<HTMLElement>()
const glossary = ref<GlossaryEntry[]>([]),
  term = ref<GlossaryEntry>(),
  termHover = ref<{ entry: GlossaryEntry; x: number; y: number; below?: boolean }>();
let termHoverTimer: ReturnType<typeof setTimeout> | undefined,
  termHoverTarget: Element | undefined;
function hideTermHover() {
  clearTimeout(termHoverTimer);
  termHoverTimer = undefined;
  termHoverTarget = undefined;
  termHover.value = undefined;
}
function onBookMouseOver(event: MouseEvent) {
  const termEl = (event.target as HTMLElement).closest?.(".glossary-term");
  if (!termEl || termEl === termHoverTarget) return;
  const entry = glossary.value.find(
    (e) => e.term === (termEl as HTMLElement).dataset.term,
  );
  if (!entry) return;
  termHoverTarget = termEl;
  clearTimeout(termHoverTimer);
  termHoverTimer = setTimeout(() => {
    const rect = termEl.getBoundingClientRect();
    if (!rect.width) return;
    const below = rect.top < 235 && innerHeight - rect.bottom > rect.top;
    termHover.value = {
      entry,
      below,
      x: Math.min(
        Math.max(rect.left + rect.width / 2, Math.min(173,innerWidth/2)),
        window.innerWidth - Math.min(173,innerWidth/2),
      ),
      y: below ? rect.bottom : rect.top,
    };
    void nextTick(()=>{
      const card=termCard.value, pos=termHover.value
      if(!card || !pos || termEl!==termHoverTarget)return
      const h=card.offsetHeight
      const fitsAbove=rect.top>=h+24, fitsBelow=rect.bottom+h+28<=innerHeight
      if(fitsAbove||fitsBelow)pos.below=!fitsAbove
      pos.y=pos.below?Math.min(rect.bottom,innerHeight-h-28):Math.max(rect.top,h+24)
    })
  }, 130);
}
function onBookMouseOut(event: MouseEvent) {
  const termEl = (event.target as HTMLElement).closest?.(".glossary-term");
  if (termEl && termEl === termHoverTarget) hideTermHover();
}
const lineOptions = [
    { value: 1.5, label: "紧凑" },
    { value: 1.8, label: "标准" },
    { value: 2.1, label: "宽松" },
  ] as const,
  widthOptions = [
    { value: "narrow", label: "窄" },
    { value: "standard", label: "标准" },
    { value: "wide", label: "宽" },
  ] as const;
const readerFontFamily = computed(() =>
  preferences.value.font === "serif"
    ? "'Noto Serif SC', serif"
    : "'Noto Sans SC', sans-serif",
);

const labResults=ref<Record<string,LabRunResult|undefined>>({});
const labRevision=ref(0);
function refreshLabLabels(root:ParentNode=document) {
  root.querySelectorAll<HTMLElement>("[data-lab-result]").forEach(el=>el.textContent=labResultText(labResults.value[el.dataset.labResult!]));
}
function labOutcome(result:LabRunResult){labResults.value[result.key]=result;prepared.clear();refreshLabLabels();}
async function changeLabLevel(level:string) {
  if(!isLabLevel(level)||level===preferences.value.labLevel)return;
  const place=locator();
  preferences.value.labLevel=level;
  saveStore("preferences",preferences.value);
  prepared.clear();labRevision.value++;
  await nextTick();
  if(place){const source=document.createElement("div");source.innerHTML=current.value?.html||"";const block=[...source.querySelectorAll<HTMLElement>("[data-block]")].find(e=>e.dataset.block===place.blockId);if(block?.dataset.level&&block.dataset.level!==level){place.blockId=source.querySelector<HTMLElement>("h1")?.dataset.block||"b0";place.offset=0;}}
  await layout(place);
}
function decorateTerms(root: HTMLElement) {
  for (const img of root.querySelectorAll<HTMLImageElement>('figure img[data-action="image"]')) {
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', '放大图解 · ' + (img.alt || '查看原图'));
  }
  injectExplorers(root);
  injectConceptActivities(root);
  injectChapterQuiz(root);
  const entry = sections.value.find(s => s.id === root.dataset.section);
  if (entry) composeHandbook(root, entry, sections.value);
  if (entry) composeAtlas(root, entry);
  if (entry) decoratePlate(root,entry.id,entry.title);
  if(entry)prepareDiagrams(root,entry.id)
  decorateArrayRoute(root);
  decorateAtlasCode(root);
  if (root.dataset.section) {
    for (const note of notes.value.filter(
      (n) => n.sectionId === root.dataset.section,
    )) {
      const resolved = reanchor(note, root);
      if (JSON.stringify(resolved) !== JSON.stringify(note)) {
        Object.assign(note, resolved);
        void putLearning("annotation:" + note.id, note).catch(() => {});
      }
    }
  }
  decorateLabLevel(root,preferences.value.labLevel);
  refreshLabLabels(root);
  decorateGlossary(root, glossary.value);
  hydrateLabEditors(root);
}
let studyRouting = false;
let studyNavigation: string | undefined;
let darkMedia: MediaQueryList | undefined;
function updateSystemTheme() {
  systemDark.value = !!darkMedia?.matches;
}
async function recordUnitVisit(id: string) {
  if(id.startsWith("chapter_divide_and_conquer/")) {
    await updateLearning("chapter12:progress",{version:1,visited:[] as string[],completed:{} as Record<string,string>},p=>({...p,visited:[...new Set([...p.visited,id])]})).catch(()=>{});
  }
  if (!id.startsWith("unit/monty/")) return;
  await updateLearning<any>(
    "unit:monty-hall",
    blankProgress(),
    (p) => ({
      ...upgradeProgress(p),
      visited: [...new Set([...p.visited, id])],
      updatedAt: new Date().toISOString(),
    }),
  ).catch(() => {});
}
watch(sectionId, recordUnitVisit);

async function loadNotes() {
  notes.value = (await allLearning())
    .filter((r) => r.id.startsWith("annotation:"))
    .map((r) => r.value as AnnotationRecord);
}
async function annotate(kind: AnnotationRecord["kind"], color?: MarkColor) {
  if (!selection.value) return;
  const scaffoldMode = !!(selection.value.blockNote || rebindNote.value);
  const scaffold = scaffoldMode ? { ...scaffoldDraft.value } : undefined;
  const hasScaffold = !!scaffold && SCAFFOLD_FIELDS.some((field) => (scaffold[field.key] || "").trim());
  const record: AnnotationRecord = {
    ...selection.value,
    kind,
    note: scaffoldMode ? scaffoldSummary(scaffold) : noteText.value,
  };
  if (hasScaffold) record.scaffold = scaffold;
  if (color) record.color = color;
  else if (selection.value.color) record.color = selection.value.color;
  if (rebindNote.value) {
    record.id = rebindNote.value.id;
    record.kind = rebindNote.value.kind;
    record.color = rebindNote.value.color;
    record.createdAt = rebindNote.value.createdAt;
    if (!hasScaffold) {
      record.note = rebindNote.value.note;
      record.scaffold = rebindNote.value.scaffold;
    }
    record.updatedAt = new Date().toISOString();
    rebindNote.value = undefined;
  }
  try { await putLearning("annotation:" + record.id, {...record,updatedAt:new Date().toISOString()}); }
  catch {storageMessage.value="批注保存失败，文字仍保留，请重试或复制备份。";return;}
  storageMessage.value="";
  markBubble.value = undefined;
  selection.value = undefined;
  noteText.value = "";
  scaffoldDraft.value = { ...BLANK_SCAFFOLD };
  getSelection()?.removeAllRanges();
  await loadNotes();
  await layout(locator());
  flash(kind === "underline" ? "已划线" : kind === "note" ? "学习笔记已保存" : color ? "已标记" : "已保存");
}
async function copySelection() {
  const text = selection.value?.exact || "";
  try { await navigator.clipboard.writeText(text); flash("已复制"); }
  catch { flash("复制失败，请手动选择"); }
  markBubble.value = undefined;
}
async function removeNote(note: AnnotationRecord) {
  removedNotes.value.push(note);
  if (removedNotes.value.length > 10) removedNotes.value.shift();
  await removeLearning("annotation:" + note.id);
  await loadNotes();
  await layout(locator());
  flash("已删除这条标记，按 Ctrl+Z 可恢复");
}
async function restoreRemovedNote(note: AnnotationRecord) {
  await putLearning("annotation:" + note.id, note);
  await loadNotes();
  await layout(locator());
  flash("已恢复刚删除的标记");
}
function startRebind(note: AnnotationRecord) {
  rebindNote.value = note;
  scaffoldDraft.value = note.scaffold ? { ...note.scaffold } : { ...BLANK_SCAFFOLD };
  closeOverlay();
  flash("请重新选中原文位置，再点「保存」完成关联");
}
async function selectText(root: HTMLElement, anchorEvent?: MouseEvent) {
  const anchor = anchorEvent ? { x: anchorEvent.clientX, y: anchorEvent.clientY } : undefined;
  const selected = getSelection()?.anchorNode;
  const id =
    (selected?.nodeType === 3
      ? selected.parentElement
      : (selected as HTMLElement)
    )?.closest<HTMLElement>("[data-section]")?.dataset.section ||
    sectionId.value;
  const captured = captureSelection(root, id, current.value?.contentVersion);
  if (!captured) return;
  const page = await getPage(id);
  const source = document.createElement("div");
  source.innerHTML = page.html;
  const blocks = sourceBlocks(source),
    from = blocks.findIndex((b) => b.dataset.block === captured.start.blockId),
    to = blocks.findIndex((b) => b.dataset.block === captured.end.blockId);
  if (from < 0 || to < from) return;
  const first = canonicalText(blocks[from]),
    last = canonicalText(blocks[to]);
  captured.exact =
    from === to
      ? first.slice(captured.start.offset, captured.end.offset)
      : first.slice(captured.start.offset) +
        blocks
          .slice(from + 1, to)
          .map(canonicalText)
          .join("") +
        last.slice(0, captured.end.offset);
  captured.prefix = first.slice(
    Math.max(0, captured.start.offset - 32),
    captured.start.offset,
  );
  captured.suffix = last.slice(captured.end.offset, captured.end.offset + 32);
  noteText.value="";
  selection.value = captured;
  placeBubble(anchor);
  if(id.startsWith('chapter_divide_and_conquer/'))getSelection()?.removeAllRanges();
}
async function blockNote(place: ReadingLocator = locator()) {
  const page = await getPage(place.sectionId);
  if (overlayOpen.value) closeOverlay();
  const source = document.createElement("div");
  source.innerHTML = page.html;
  const block = source.querySelector<HTMLElement>(
    `[data-block="${CSS.escape(place.blockId)}"]`,
  );
  const now = new Date().toISOString();
  scaffoldDraft.value = { ...BLANK_SCAFFOLD };
  markBubble.value = undefined;
  selection.value = {
    id: crypto.randomUUID(),
    sectionId: place.sectionId,
    kind: "note",
    start: place,
    end: place,
    exact: block?.textContent?.slice(0, 300) || current.value?.title || "",
    prefix: "",
    suffix: "",
    note: "",
    status: "located",
    blockNote: true,
    createdAt: now,
    updatedAt: now,
  };
  nextTick(() => document.querySelector<HTMLTextAreaElement>('.scaffold-note textarea')?.focus());
}
async function updatePreferences() {
  const place = locator();
  saveStore("preferences", preferences.value);
  await nextTick();
  if (!cover.value) await layout(place);
}
async function setMode(mode: ReaderPreferences["mode"]) {
  if (preferences.value.mode === mode) return;
  studyPlace.value = locator();
  preferences.value.mode = mode;
  await updatePreferences();
}
/** 设置面板「恢复默认」：回到出厂阅读偏好 */
async function resetPreferences() {
  preferences.value = { ...defaultPreferences };
  await updatePreferences();
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    storageMessage.value = "当前浏览器不支持全屏，可使用浏览器的全屏菜单。";
  }
}
function studyPosition(place: ReadingLocator) {
  if (studyNavigation) return;
  studyPlace.value = place;
  saveStore("reading", place);
  resume.value = place;
  history.replaceState(
    history.state || {},
    "",
    `/read/${place.sectionId}#${place.blockId}@${place.offset}`,
  );
}
async function studySection(page: BookPage) {
  if (studyNavigation) return;
  studyRouting = true;
  current.value = page;
  await router.go(page.route);
  studyRouting = false;
}
async function refreshNotes() {
  const place = locator();
  await loadNotes();
  prepared.clear();
  await layout(place);
}
function storageNotice(event: Event) {
  storageMessage.value = (event as CustomEvent).detail;
}
const bookmarks = ref<SavedBookmark[]>([]);
const resume = ref<ReadingLocator>();
const currentBookmarked = computed(() => {
  const place = locator();
  return bookmarks.value.some((mark) =>
    mark.sectionId === place.sectionId && mark.blockId === place.blockId,
  );
});
const host = ref<HTMLElement>();
const stage = ref<HTMLElement>();
const measure = ref<HTMLElement>();
const pageIndex = ref(0);
const leaves = ref<Leaf[]>([]);
const paperTurn = useTurn()
const paperSlot = shallowRef<HTMLElement>()
const livePaper = computed(() => preferences.value.mode === 'flip' && !loading.value && !cover.value
  ? leaves.value[pageIndex.value]?.paper : undefined)
// A spread can end a lab on the left and start a Python exercise on the right.
const visiblePaperSection = computed(()=>{
  if(preferences.value.mode!=='flip' || livePaper.value || loading.value) return
  return leafSections.value.slice(pageIndex.value,pageIndex.value+(desktop.value?2:1)).find(id=>paperFor(id))
})
function readAfterExperiment(){
  const index=pageIndex.value,step=desktop.value?2:1
  if(!leaves.value[index+step]?.paper)return next()
  const body=leaves.value.findIndex((p,i)=>i>index&&!p.paper)
  if(body>index)flip?.turnToPage(body)
  else next()
}
function returnToPaper(id:string){
  const kind=paperFor(id)
  if(kind) void navigate(id,{sectionId:id, blockId:'paper-'+kind,offset:0})
}
const panel = ref<
  | "code"
  | "activity"
  | "image"
  | "expanded"
  | "learning"
  | "teaching"
  | "graph-experiment"
  | "term"
  | "unit"
  | "chapter12"
  | "chapter-quiz"
  | null
>(null);
const overlayOpen = computed(() => !!(menu.value || panel.value || montyCodeTransition.value || montyCodeReady.value || josephusCodeTransition.value || josephusCodeReady.value));
const windowExpanded = ref(false);
watch(() => [sectionId.value, pageIndex.value, menu.value, panel.value], hideTermHover);
let previousBodyOverflow = "";
watch(overlayOpen, (open) => {
  if (typeof document === "undefined") return;
  windowExpanded.value = false;
  if (open) {
    previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  } else document.body.style.overflow = previousBodyOverflow;
});
const codeIndex = ref(0);
const imageUrl = ref("");
const imageAlt = ref("");
const imageZoom = ref(100);
const expandedSection = ref("");
const expandedHtml = ref("");
const widthViewport = ref(typeof window === 'undefined' ? 1440 : window.innerWidth);
const flipWidths = { narrow: 860, standard: 1080, wide: 1140 };
const actualReaderWidth = computed(() => Math.min(widthViewport.value-48, preferences.value.customWidth?.[preferences.value.mode] ?? (preferences.value.mode==='flip'?flipWidths:{narrow:680,standard:840,wide:980})[preferences.value.width]));
const pageWidth = ref(510);
const pageHeight = ref(670);
const desktop = ref(true);
const panelSource = ref<BookPage>();
const navigationFailure = ref<{
  id: string;
  place?: ReadingLocator;
  message: string;
}>();
const panelBlock = ref<ReadingLocator>();
const panelLabel = computed(
  () =>
    ({
      code: "代码实验室",
      activity: "星轨试炼",
      image: "查看图解",
      expanded: "展开阅读",
      learning: "实验舱",
      teaching: "算法教学演示",
      "graph-experiment": "星航配送实验舱 · 建图",
      term: "术语解释",
      unit: "小E · 三门学习单元",
      chapter12: "分治 · 探险工作台",
      'chapter-quiz': '章末即时测试',
    })[panel.value || "expanded"],
);
const menuLabel = computed(
  () =>
    ({
      contents: "星域目录",
      journey: "学习进度", bookmarks: "我的书签",
      settings: "阅读设置",
      qa: "QA 留言板",
      controls: "翻页设置",
      notes: "我的笔记",
      more: "设置",
      products: "谱联产品",
    })[menu.value || "contents"],
);
const coverElement = ref<HTMLElement>();
let disposeDrag: (() => void) | undefined;
const searchResults = computed(() => {
  const term = query.value.trim();
  return term
    ? index.value
        .flatMap((entry) =>
          entry.blocks.flatMap((block) => {
            const match = searchText(block.text, term);
            return match
              ? [
                  {
                    ...entry,
                    blockId: block.blockId,
                    offset: match.offset,
                    end: match.end,
                    before: block.text.slice(
                      Math.max(0, match.offset - 35),
                      match.offset,
                    ),
                    hit: block.text.slice(match.offset, match.end),
                    after: block.text.slice(match.end, match.end + 90),
                  },
                ]
              : [];
          }),
        )
    : [];
});
const previewSearchStart = computed(() => {
  const visibleCount = 6;
  const lastStart = Math.max(0, searchResults.value.length - visibleCount);
  return Math.min(Math.max(0, activeSearchResultIndex.value - 2), lastStart);
});
const previewSearchResults = computed(() =>
  searchResults.value.slice(previewSearchStart.value, previewSearchStart.value + 6),
);
type ConceptSearchResult = {
  concept: string;
  related: string[];
  sectionIds: string[];
  explanation: string;
  preferredTerms?: string[];
};
const conceptRelations: (ConceptSearchResult & {
  aliases: string[];
})[] = [
  {
    aliases: ["先进先出", "先入先出", "fifo", "first in first out"],
    concept: "队列",
    related: ["先进先出", "队首", "队尾", "入队", "出队", "广度优先搜索", "层序遍历"],
    sectionIds: ["chapter_stack_and_queue/queue", "chapter_tree/binary_tree_traversal", "chapter_graph/graph_traversal"],
    explanation: "先进先出是队列的核心规则。除了队列本身，还能在树的层序遍历和图的广度优先搜索中看到它的实际用法。",
    preferredTerms: ["先入先出"],
  },
  {
    aliases: ["后进先出", "后入先出", "lifo"],
    concept: "栈",
    related: ["后进先出", "栈顶", "入栈", "出栈"],
    sectionIds: ["chapter_stack_and_queue/stack"],
    explanation: "后进先出对应栈：最后放入栈顶的数据，会最先被取出。",
  },
  {
    aliases: ["层序遍历", "按层遍历", "广度优先", "bfs"],
    concept: "广度优先搜索与层序遍历",
    related: ["广度优先搜索", "层序遍历", "队列"],
    sectionIds: ["chapter_tree/binary_tree_traversal", "chapter_graph/graph_traversal"],
    explanation: "这类遍历会先访问近处节点，再逐层向外扩展，通常借助队列保存待访问节点。",
  },
  {
    aliases: ["最近最少使用", "最久未使用", "lru"],
    concept: "缓存与 LRU",
    related: ["缓存", "最近最少使用", "链表"],
    sectionIds: ["chapter_array_and_linkedlist/ram_and_cache"],
    explanation: "LRU 会优先淘汰最长时间没有被使用的数据，常结合哈希表和链表实现。",
  },
  {
    aliases: ["分而治之", "分治"],
    concept: "分治策略",
    related: ["分治", "递归", "子问题"],
    sectionIds: ["chapter_divide_and_conquer/divide_and_conquer"],
    explanation: "分治把大问题拆成若干同类小问题，分别解决后再合并结果。",
  },
];
const matchedConcept = computed<ConceptSearchResult | undefined>(() => {
  const term = query.value.trim().replace(/\s+/g, "").toLocaleLowerCase();
  if (!term) return undefined;
  const relation = conceptRelations.find((item) =>
    item.aliases.some((alias) => term.includes(alias.replace(/\s+/g, "").toLocaleLowerCase())),
  );
  if (relation) return relation;
  const glossaryMatch = glossary.value
    .map((item) => {
      const name = item.term.toLocaleLowerCase();
      const english = item.english.toLocaleLowerCase().replace(/\s+/g, "");
      const definition = item.definition.toLocaleLowerCase().replace(/\s+/g, "");
      const score = name === term ? 6 : english === term ? 5 : name.includes(term) ? 4 : definition.includes(term) ? 3 : english.includes(term) ? 2 : 0;
      return { item, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)[0]?.item;
  if (!glossaryMatch) return undefined;
  return {
    concept: glossaryMatch.term,
    related: [glossaryMatch.term, glossaryMatch.english],
    sectionIds: [glossaryMatch.sectionId],
    explanation: glossaryMatch.definition,
  };
});
const relatedSearchResults = computed(() => {
  const relation = matchedConcept.value;
  if (!relation || !index.value.length) return [];
  return relation.sectionIds.flatMap((sectionId) => {
    const root = index.value.find((item) => item.id === sectionId);
    const prefix = sectionId.endsWith("/index") ? sectionId.slice(0, -"index".length) : "";
    const siblings = prefix
      ? index.value.filter((item) => item.id.startsWith(prefix) && item.id !== sectionId)
      : [];
    const targets = siblings.length
      ? siblings.map((entry) => {
          const titleScore = relation.related.some((word) => entry.title.toLocaleLowerCase().includes(word.toLocaleLowerCase())) ? 8 : 0;
          const bodyScore = relation.related.reduce((total, word) => total + (entry.text.includes(word) ? 1 : 0), 0);
          return { entry, score: titleScore + bodyScore };
        }).filter((item) => item.score > 0).sort((a, b) => b.score - a.score).slice(0, 2).map((item) => item.entry)
      : [];
    const entries = targets.length ? targets : root ? [root] : [];
    return entries.flatMap((entry) => {
      const candidates = entry.blocks
        .map((block) => ({
          block,
          score: relation.related.reduce(
            (score, word) => score + (block.text.includes(word) ? 1 : 0),
            0,
          ),
        }))
        .sort((a, b) => b.score - a.score);
      const preferred = relation.preferredTerms?.find((word) =>
        entry.blocks.some((item) => item.text.includes(word)),
      );
      const block = (preferred
        ? entry.blocks.find((item) => item.text.includes(preferred))
        : undefined) || candidates[0]?.block || entry.blocks[0];
      if (!block) return [];
      const matchedTerm = preferred || relation.related.find((word) => block.text.includes(word));
      const match = matchedTerm ? searchText(block.text, matchedTerm) : null;
      const offset = match?.offset || 0;
      const end = match?.end || 0;
      return [{
        ...entry,
        blockId: block.blockId,
        offset,
        end,
        before: match ? block.text.slice(Math.max(0, offset - 35), offset) : "",
        hit: match ? block.text.slice(offset, end) : "",
        after: match ? block.text.slice(end, end + 90) : block.text.slice(0, 125),
        relation: relation.concept,
      }];
    });
  });
});
const aiSearchResults = computed(() => {
  const relationResults = relatedSearchResults.value;
  const relatedIds = new Set(relationResults.map((item) => item.id));
  const semanticResults = semanticSectionHits.value.flatMap(({ sectionId }) => {
    if (relatedIds.has(sectionId)) return [];
    const entry = index.value.find((item) => item.id === sectionId);
    if (!entry) return [];
    const block = [...entry.blocks]
      .filter((item) => item.text.trim().length > 35)
      .sort((a, b) => b.text.length - a.text.length)[0] || entry.blocks[0];
    if (!block) return [];
    const exactMatch = searchText(block.text, query.value.trim());
    const offset = exactMatch?.offset || 0;
    const end = exactMatch?.end || 0;
    return [{
      ...entry,
      blockId: block.blockId,
      offset,
      end,
      before: exactMatch ? block.text.slice(Math.max(0, offset - 35), offset) : "",
      hit: exactMatch ? block.text.slice(offset, end) : "",
      after: exactMatch ? block.text.slice(end, end + 90) : block.text.slice(0, 125),
      relation: "语义匹配",
    }];
  });
  return [...relationResults, ...semanticResults].slice(0, 20);
});
const activeSearchResults = computed(() =>
  searchMode.value === "exact" ? searchResults.value : aiSearchResults.value,
);
const activeSearchResultIndex = ref(0);
async function ensureSearchIndex() {
  if (index.value.length) return;
  searchIndexRequest ??= fetch("/book/search.json").then(async (response) => {
    if (!response.ok) throw Error("全书搜索索引加载失败");
    const entries = await response.json();
    if (!Array.isArray(entries)) throw Error("全书搜索索引格式不正确");
    index.value = entries;
    return entries as SearchEntry[];
  });
  try {
    searchIndexError.value = "";
    await searchIndexRequest;
  } catch (error) {
    searchIndexError.value = String(error);
    throw error;
  } finally {
    searchIndexRequest = undefined;
  }
}
watch(query, (rawTerm) => {
  const term = rawTerm.trim();
  activeSearchResultIndex.value = 0;
  searchOpen.value = !!term && !menu.value;
  if (term) void ensureSearchIndex().catch(() => {});
  if (searchMode.value === "ai") queueSemanticSearch();
});
function queueSemanticSearch() {
  if (semanticSearchTimer) clearTimeout(semanticSearchTimer);
  const term = query.value.trim();
  const generation = ++semanticSearchGeneration;
  semanticSectionHits.value = [];
  aiSearchError.value = "";
  if (!term || searchMode.value !== "ai") {
    aiSearching.value = false;
    aiSearchProgress.value = "";
    return;
  }
  aiSearching.value = true;
  aiSearchProgress.value = "准备本地语义搜索…";
  semanticSearchTimer = setTimeout(async () => {
    try {
      await ensureSearchIndex();
      semanticSearchModule ??= await import("./smart-search");
      semanticDatabase ??= await semanticSearchModule.prepareSemanticIndex(
        index.value,
        (message) => {
          if (generation === semanticSearchGeneration) aiSearchProgress.value = message;
        },
      );
      if (generation !== semanticSearchGeneration) return;
      aiSearchProgress.value = "正在理解你的问题…";
      const hits = await semanticSearchModule.searchSemanticIndex(semanticDatabase, term);
      if (generation === semanticSearchGeneration) semanticSectionHits.value = hits;
    } catch (error) {
      if (generation === semanticSearchGeneration) {
        aiSearchError.value = "本地语义搜索暂时不可用，请检查网络后重试。";
        console.error("Local semantic search failed", error);
      }
    } finally {
      if (generation === semanticSearchGeneration) {
        aiSearching.value = false;
        aiSearchProgress.value = "";
      }
    }
  }, 320);
}
function selectSearchMode(mode: "exact" | "ai") {
  searchMode.value = mode;
  activeSearchResultIndex.value = 0;
  searchOpen.value = true;
  if (mode === "ai") queueSemanticSearch();
  else {
    semanticSearchGeneration++;
    aiSearching.value = false;
  }
}
function stepSearchResult(direction: -1 | 1) {
  const results = activeSearchResults.value;
  if (!results.length) return;
  activeSearchResultIndex.value =
    (activeSearchResultIndex.value + direction + results.length) % results.length;
  void goSearch(results[activeSearchResultIndex.value]);
}
function openSearchResult(entry: (typeof activeSearchResults.value)[number], index: number) {
  activeSearchResultIndex.value = index;
  void goSearch(entry);
}
function submitSmartSearch() {
  const entry = activeSearchResults.value[0];
  if (entry) void goSearch(entry);
}
function dismissSearch(event: PointerEvent) {
  if (!(event.target as HTMLElement).closest(".smart-search-anchor"))
    searchOpen.value = false;
}
const groups = computed(() => {
  const map = new Map<string, typeof sections.value>();
  for (const item of sections.value) {
    if (item.kind === "cover" || item.kind === "back-cover") continue;
    const label = item.group || "卷首";
    map.set(label, [...(map.get(label) || []), item]);
  }
  return [...map];
});
const progress = computed(() =>
  Math.round(100*core.filter(s=>visits.value[s.id]).length/core.length),
);
let flip: PageFlip | undefined;
let resizeTimer: ReturnType<typeof setTimeout> | undefined;
let animationTimer: ReturnType<typeof setInterval> | undefined;
let serial = 0;
let rendering = false;
let pendingLocator: ReadingLocator | undefined;
let currentLoadTask: Promise<void> | undefined;
let lastFocus: HTMLElement | null = null;
let mounted = false;
const cache = new Map<string, Promise<BookPage>>();
const leafSections = ref<string[]>([]),
  windowPages = new Map<string, BookPage>(),
  prepared = new Map<string, Leaf[]>();
let finishingFlip = false;
// Hold just the latest intentional input while a curl settles, including
// the replacement of the adjacent chapter window. Never interrupt a drag.
let queuedTurn: {direction: PageTurnCommand['direction']; notify?: PageTurnCommand['source']} | undefined;
function queueDuringTurn(direction: PageTurnCommand['direction'], notify?: PageTurnCommand['source']) {
  if (finishingFlip || flip?.getState() === 'flipping') {
    queuedTurn = {direction, notify};
    return true;
  }
  return !!flip && flip.getState() !== 'read';
}
function flushQueuedTurn() {
  const turn = queuedTurn;
  queuedTurn = undefined;
  if (!turn || !mounted || loading.value || !flip || overlayOpen.value || boardOpen.value ||
    coachActive.value || paperExpanded.value || petOpen.value || frameActive.value || selection.value || document.hidden || !document.hasFocus() ||
    document.activeElement?.closest('input,textarea,select,[contenteditable=true],.cm-editor')) return;
  if (turn.notify) turnFromControl(turn.direction,turn.notify);
  else if (turn.direction === 'next') next();
  else previous();
}
let openingLeaf: number | undefined;
function preparedKey(id: string) {
  return JSON.stringify([
    id,
    pageWidth.value,
    pageHeight.value,
    desktop.value,
    preferences.value.fontSize,
    preferences.value.lineHeight,
    preferences.value.font,
    preferences.value.labLevel,
    notes.value.map((n) => n.updatedAt),
  ]);
}
function contentsLeaf(): Leaf[] {
  return [
    {
      html: '<div class="contents-leaf"><h1>星域目录</h1><p>每一颗行星，都是一段新的旅程。</p><img src="/upstream/assets/hero/astronaut.png" alt="正在探索的宇航员"/><button data-action="star-map">打开星域目录</button></div>',
      blockId: "b0",
      offset: 0,
    },
  ];
}
async function prepareAdjacent(page: BookPage) {
  const key = preparedKey(page.id);
  if (prepared.has(key)) return prepared.get(key)!;
  if (page.kind === "contents") return contentsLeaf();
  const area = document.createElement("div");
  area.className = "measurement-area";
  const source = document.createElement("div"),
    test = document.createElement("div");
  source.className = "leaf-content source-neighbor";
  source.dataset.section = page.id;
  test.className = "leaf-content page-measure";
  test.dataset.section = page.id;
  source.innerHTML = page.html;
  area.append(source, test);
  document.querySelector(".reader")!.append(area);
  try {
    decorateTerms(source);
    decorateAnnotations(
      source,
      notes.value.filter((n) => n.sectionId === page.id),
    );
    retainMathText(source);
    source.querySelectorAll("details").forEach((d) => (d.open = true));
    renderMathInElement(source, {
      throwOnError: false,
      delimiters: [
        { left: "\\(", right: "\\)", display: false },
        { left: "\\[", right: "\\]", display: true },
      ],
    });
    decorateFormulaCopies(source);
    await Promise.all(
      [...source.querySelectorAll("img")].map((image) => {
        image.loading = "eager";
        return image.decode().catch(() => {});
      }),
    );
    source
      .querySelectorAll<HTMLImageElement>(".step-player img")
      .forEach(
        (img) => (img.style.height = img.getBoundingClientRect().height + "px"),
      );
    const pages = withPaper(page.id,paginate(
      source,
      test,
      pageHeight.value - (desktop.value ? 112 : 92),
      desktop.value,
    ),desktop.value);
    prepared.set(key, pages);
    while (prepared.size > 9) prepared.delete(prepared.keys().next().value!);
    return pages;
  } finally {
    area.remove();
  }
}
function updateLeafAccessibility() {
  const start = pageIndex.value;
  host.value?.querySelectorAll<HTMLElement>(".book-leaf").forEach((leaf, i) => {
    const visible = i >= start && i < start + (desktop.value ? 2 : 1);
    if (leaf.inert === visible) leaf.inert = !visible;
    if (leaf.getAttribute("aria-hidden") !== String(!visible))
      leaf.setAttribute("aria-hidden", String(!visible));
  });
}
function activeLeafIndex() {
  const left = Math.max(0, Math.min(pageIndex.value, leaves.value.length - 1));
  const right = left + 1;
  // Direct navigation keeps the requested page active anywhere on its opening spread.
  if (openingLeaf === left || (desktop.value && openingLeaf === right)) return openingLeaf;
  // The first text after a pop-up is the requested lesson. Its right-hand
  // neighbour can be a stand-alone programming section with its own layout.
  if (desktop.value && leaves.value[left - 1]?.paper &&
      leafSections.value[left] === leafSections.value[left - 1]) return left;
  // At a chapter boundary, the next chapter starts on the right-hand leaf.
  // Treat it as the active reading location so the route and progress follow
  // the page the reader has just turned to, without inserting a blank verso.
  return desktop.value && right < leaves.value.length &&
    leafSections.value[left] !== leafSections.value[right]
    ? right
    : left;
}
async function finishFlip() {
  if (rendering || finishingFlip || !flip || flip.getState() !== "read") return;
  updateLeafAccessibility();
  const activeIndex = activeLeafIndex();
  const id = leafSections.value[activeIndex];
  if (!id || id === current.value?.id) {
    remember();
    flushQueuedTurn();
    return;
  }
  const page = windowPages.get(id);
  if (!page) return;
  finishingFlip = true;
  const place = {
    sectionId: id,
    blockId: leaves.value[activeIndex].blockId,
    offset: leaves.value[activeIndex].offset,
  };
  current.value = page;
  studyRouting = true;
  try {
    await router.go(page.route + `#${place.blockId}@${place.offset}`);
    studyRouting = false;
    await layout(place);
  } finally {
    studyRouting = false;
    finishingFlip = false;
  }
  flushQueuedTurn();
}
function getPage(id: string) {
  if (!cache.has(id))
    cache.set(
      id,
      fetch(`/book/pages/${id}.json`)
        .then((r) => {
          if (!r.ok) throw Error("这一节暂时无法加载。");
          return r.json();
        })
        .then((page: BookPage) => ({ ...page, html: cleanReaderContent(page.html) }))
        .then(restoreInlineExamples)
        .then(withBinarySpreads)
        .then(withArraySpreads).then(withFieldLessons)
        .catch((e) => {
          cache.delete(id);
          throw e;
        }),
    );
  while (cache.size > 9) cache.delete(cache.keys().next().value!);
  return cache.get(id)!;
}
function locator(): ReadingLocator {
  if (preferences.value.mode === "study" && studyPlace.value)
    return {...studyPlace.value,bookId:"plex-programming"};
  const index = activeLeafIndex();
  const leaf = leaves.value[index];
  return {
    bookId: "plex-programming",
    sectionId: leafSections.value[index] || sectionId.value,
    blockId: leaf?.blockId || "b0",
    offset: leaf?.offset || 0,
    contentVersion: current.value?.contentVersion,
  };
}
function alignLabLocator(place?:ReadingLocator) {
  if(!place || !current.value?.id.startsWith('unit/lab/') || current.value.id!==place.sectionId)return false;
  const source=document.createElement('div');source.innerHTML=current.value.html;
  const block=[...source.querySelectorAll<HTMLElement>('[data-block]')].find(el=>el.dataset.block===place.blockId);
  const level=block?.closest<HTMLElement>('[data-level]')?.dataset.level;
  if(!level || !isLabLevel(level) || level===preferences.value.labLevel)return false;
  preferences.value.labLevel=level;saveStore('preferences',preferences.value);prepared.clear();labRevision.value++;return true;
}
function resolvePlace(place?: ReadingLocator) {
  if (place && current.value?.blockAliases?.[place.blockId])
    return { ...place, blockId: current.value.blockAliases[place.blockId] };
  return place;
}
function parseHash(): ReadingLocator | undefined {
  if (!location.hash) return;
  const [block, offset] = decodeURIComponent(location.hash.slice(1)).split("@");
  return {
    sectionId: sectionId.value,
    blockId: block,
    offset: Number(offset || 0),
  };
}
function remember() {
  if (rendering || !current.value) return;
  const place = locator();
  saveStore("reading", place);
  if (!cover.value) {
    resume.value = place;
    history.replaceState(
      history.state || {},
      "",
      `${location.pathname}#${place.blockId}@${place.offset}`,
    );
  }
}
async function navigate(id: string, place?: ReadingLocator) {
  menu.value = null;
  if(panel.value!=="unit")panel.value = null;
  pendingLocator = place;
  stopAnimation();
  const route =
    id === "cover" ? "/read/cover" : sections.value.find((p) => p.id === id)?.route;
  if (!route) return;
  if (id === sectionId.value) {
    if (place) {
      place = resolvePlace(place)!;
      if(alignLabLocator(place)){await nextTick();await layout(place);return;}
      if (preferences.value.mode === "study") await study.value?.go(place);
      else
        flip?.turnToPage(locateLeaf(leaves.value, place.blockId, place.offset));
    }
    return;
  }
  if (preferences.value.mode === "study") studyNavigation = id;
  try {
    await getPage(id);
    navigationFailure.value = undefined;
  } catch (error) {
    if (studyNavigation === id) studyNavigation = undefined;
    pendingLocator = undefined;
    navigationFailure.value = { id, place, message: String(error) };
    return;
  }
  await router.go(route + (place ? `#${place.blockId}@${place.offset}` : ""));
}
async function turnStudy(direction:number){
 const moved=await study.value?.turnScreen(direction);
 if(!moved&&direction<0&&sectionIndex.value===1&&sections.value[0]?.kind==='cover'){
  await navigate(sections.value[0].id);return true;
 }
 return !!moved;
}
let lastFold = -Infinity
function paceFlip() {
  if (!flip) return
  const now=performance.now()
  const settings=flip.getSettings()
  if(settings)settings.flippingTime=matchMedia('(prefers-reduced-motion: reduce)').matches?1:
    (now-lastFold<840 ? 360 : desktop.value ? 650 : 560)
  lastFold=now
}
function previous() {
  if (queueDuringTurn('previous')) return;
  if (preferences.value.mode === "study" && !cover.value && study.value) {
    void turnStudy(-1); return;
  }
  stopAnimation();
  if (pageIndex.value > 0) {
    paceFlip();flip?.flipPrev();
    return;
  }
  const entry = sections.value[sectionIndex.value - 1];
  if (entry)
    navigate(entry.id, { sectionId: entry.id, blockId: "__last", offset: 0 });
}
function next() {
  if (queueDuringTurn('next')) return;
  if (preferences.value.mode === "study" && !cover.value && study.value) {
    void turnStudy(1); return;
  }
  stopAnimation();
  const step = desktop.value ? 2 : 1;
  if (!cover.value && pageIndex.value + step < leaves.value.length) {
    paceFlip();flip?.flipNext();
    return;
  }
  const entry = sections.value[sectionIndex.value + 1];
  if (entry) navigate(entry.id);
}
const pendingBookmark = ref<SavedBookmark>();
const pagePreview=ref<{key:string;name:string;line:string;context:string}>();
let previewTimer:ReturnType<typeof setTimeout>|undefined;
let previewRequest=0;
function leavePreview(){
  clearTimeout(previewTimer);
  ++previewRequest;
  pagePreview.value=undefined;
}
watch(menu,leavePreview);
onBeforeUnmount(leavePreview);
function previewMark(mark:SavedBookmark){
  if(pagePreview.value?.key===bookmarkKey(mark))return;
  leavePreview();
  if(!sections.value.some(s=>s.id===mark.sectionId))return;
  const token=previewRequest;
  previewTimer=setTimeout(async()=>{
    try{
      const page=await getPage(mark.sectionId);
      if(previewRequest!==token)return;
      const source=document.createElement("template");
      source.innerHTML=page.html;
      const block=source.content.querySelector<HTMLElement>('[data-block="'+CSS.escape(page.blockAliases?.[mark.blockId]||mark.blockId)+'"]');
      if(!block)return;
      const plain=(node:Element|null)=>(node?.textContent||"").replace(/\s+/g," ").trim();
      const excerpt=plain(block).slice(Math.max(0,mark.offset),Math.max(0,mark.offset)+130);
      const line=excerpt||mark.excerpt||"";
      if(!line)return;
      const context=plain(block.nextElementSibling).slice(0,72);
      pagePreview.value={key:bookmarkKey(mark),name:page.title,line,context};
    }catch{/* Keep the saved excerpt available when the chapter cannot load. */}
  },240);
}
let jumpToken = 0;
async function returnToRecord(place:ReadingLocator, annotation?:string) {
  const token=++jumpToken;
  closeOverlay();
  await navigate(place.sectionId,place);
  await nextTick();
  await currentLoadTask;
  if (token!==jumpToken || sectionId.value!==place.sectionId || error.value) return;
  const resolved=resolvePlace(place)!;
  const anchor='[data-block="'+CSS.escape(resolved.blockId)+'"]';
  const note=annotation?'mark[data-annotation="'+CSS.escape(annotation)+'"]':'';
  const context=':is(.book-host .book-leaf[aria-hidden=false] .leaf-content, .study-reader .study-article)[data-section="'+CSS.escape(place.sectionId)+'"] ';
  const deadline=performance.now()+1400;
  function locate(){
    if(token!==jumpToken||sectionId.value!==place.sectionId)return;
    const node=(note && document.querySelector<HTMLElement>(context+note))||document.querySelector<HTMLElement>(context+anchor);
    if(!node?.getClientRects().length){
      if(performance.now()<deadline)requestAnimationFrame(locate);
      return;
    }
    // Keep the stored annotation and the book's offset calculations intact.
    const text=node.matches('p,li,h1,h2,h3,h4,mark,blockquote')?node:node.querySelector('h1,h2,h3,h4,p')||node;
    text.setAttribute('data-return-pulse',String(token));
    setTimeout(()=>{if(text.getAttribute('data-return-pulse')===String(token))text.removeAttribute('data-return-pulse')},2000);
  }
  requestAnimationFrame(locate);
}
function bookmarkKey(mark: SavedBookmark) {
  return `${mark.sectionId}|${mark.blockId}|${mark.offset}`;
}
function addBookmark() {
  const place = locator();
  const existing = bookmarks.value.findIndex((b) => bookmarkKey(b) === bookmarkKey({ ...place, title: "" } as SavedBookmark));
  if (existing >= 0) {
    bookmarks.value.splice(existing, 1);
    saveStore("bookmarks", bookmarks.value);
    flash("已取消书签");
    return;
  }
  const blockEl =
    stage.value?.querySelector(`[data-block="${CSS.escape(place.blockId)}"]`) ||
    host.value?.querySelector(`[data-block="${CSS.escape(place.blockId)}"]`) ||
    study.value?.root?.querySelector(`[data-block="${CSS.escape(place.blockId)}"]`);
  const excerpt = (blockEl?.textContent || "").replace(/\s+/g, " ").trim().slice(0, 80);
  bookmarkDraft.value = { tag: "mastered", note: "" };
  pendingBookmark.value = {
    ...place,
    title: current.value?.title || "书签",
    excerpt: excerpt || undefined,
    createdAt: new Date().toISOString(),
  };
  bookmarkPicker.value = true;
}
function confirmBookmark(pick: { tag: BookmarkTag; note: string }) {
  if (!pendingBookmark.value) return;
  bookmarks.value.push({
    ...pendingBookmark.value,
    id: crypto.randomUUID(),
    bookId: "plex-programming",
    groupId: "",
    tags: [],
    importance: "normal",
    tag: pick.tag,
    note: pick.note.trim() || undefined,
  });
  saveStore("bookmarks", bookmarks.value);
  pendingBookmark.value = undefined;
  bookmarkPicker.value = false;
  flash("已收进书签");
}
const bookmarkGroup = ref("");
const bookmarkQuery = ref("");
const bookmarkSort = ref<"recent" | "chapter">("recent");
function confirmClear() {
  if (!window.confirm("确定清空全部书签？此操作不可恢复。")) return;
  bookmarkGroup.value = "";
  bookmarks.value = [];
  saveStore("bookmarks", bookmarks.value);
  flash("已清空书签");
}
function sectionGroup(id: string) {
  return sections.value.find((s) => s.id === id)?.group || id;
}
function relativeTime(iso?: string) {
  if (!iso) return "旧书签";
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "刚刚";
  if (min < 60) return `${min} 分钟前`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} 小时前`;
  return `${Math.floor(h / 24)} 天前`;
}
const sortedBookmarks = computed(() => {
  let rows = bookmarks.value.filter(b=>!bookmarkGroup.value||sectionGroup(b.sectionId)===bookmarkGroup.value);
  if (bookmarkQuery.value) {
    const q = bookmarkQuery.value.toLowerCase();
    rows = rows.filter((b) => (b.title + (b.excerpt || "") + (b.note || "")).toLowerCase().includes(q));
  }
  const list = [...rows];
  if (bookmarkSort.value === "chapter") {
    list.sort((a, b) => sectionGroup(a.sectionId).localeCompare(sectionGroup(b.sectionId),'zh-CN',{numeric:true}) || (b.createdAt || "").localeCompare(a.createdAt || ""));
  } else {
    list.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  }
  return list;
});
const filteredBookmarks = computed(() =>
  bookmarkFilter.value ? sortedBookmarks.value.filter((b) => tagOf(b) === bookmarkFilter.value) : sortedBookmarks.value,
);
const groupedBookmarks = computed(() => {
  const groups = new Map<string, SavedBookmark[]>();
  for (const b of filteredBookmarks.value) {
    const g = sectionGroup(b.sectionId);
    groups.set(g, [...(groups.get(g) || []), b]);
  }
  return [...groups.entries()];
});
function sectionNotes(sectionId: string) {
  return notes.value.filter((n) => n.sectionId === sectionId && (n.note || n.scaffold || n.exact)).slice(0, 3);
}
function removeBookmark(mark: SavedBookmark) {
  bookmarks.value = bookmarks.value.filter((b) => bookmarkKey(b) !== bookmarkKey(mark));
  saveStore("bookmarks", bookmarks.value);
  flash("已删除书签");
}
async function openMenu(type: typeof menu.value) {
  if (type === "contents" && !window.matchMedia("(max-width:1119px),(max-height:711px)").matches) {
    try {
      await flushLearning();
    } catch (e) {
      storageMessage.value = String(e);
    }
    panel.value = null;
    menu.value = null;
    await router.go("/library/plex-programming/contents");
    return;
  }
  try {
    await flushLearning();
  } catch (e) {
    storageMessage.value = String(e);
  }
  panel.value = null;
  rememberFocus();
  menu.value = type;
  await nextTick();
  (document.querySelector<HTMLInputElement>(".search-input") || document.querySelector<HTMLButtonElement>(".dialog-close"))?.focus();
}
async function openRecommendedChapter(id: string) {
  recommendedSectionId.value = id;
  closeOverlay();
  await navigate(id);
}
async function focusSmartSearch() {
  menu.value = null;
  panel.value = null;
  searchOpen.value = !!query.value.trim();
  await nextTick();
  document.querySelector<HTMLInputElement>(".cir-search__field")?.focus({preventScroll:true});
}
async function goSearch(entry: (typeof searchResults.value)[number]) {
  searchOpen.value = false;
  await navigate(entry.id, {
    sectionId: entry.id,
    blockId: entry.blockId,
    offset: entry.offset,
  });
  await nextTick();
  await currentLoadTask;
  if (sectionId.value !== entry.id || error.value) return;
  document
    .querySelectorAll<HTMLElement>(
      ".book-host [data-block],.study-reader [data-block]",
    )
    .forEach((block) => {
      if (block.dataset.block === entry.blockId)
        markRange(block, entry.offset, entry.end, "search", "search");
    });
}
async function openLesson(id:string){
  await flushLearning();
  const page=unitDefinition.value?.pages.find(p=>p.id===id);
  panel.value=null;
  await nextTick();
  await navigate(id);
  openUnit(page?.mode||'profile',id);
}
async function openExperiment(id:string,kind:string,key:string){
  await flushLearning()
  closeOverlay()
  if(kind==='分治'){
    await chapterActivity(id,key)
  }else if(kind==='交互' && key in conceptTitles){
    conceptId.value=key as ConceptId
    openPanel('graph-experiment')
  }else if(kind==='示例'){
    panelSource.value=await getPage(id)
    codeIndex.value=Number(key)
    panelBlock.value=undefined
    openPanel('code')
  }else if(kind==='演示'){
    teachingScene.value=key as SceneId
    openPanel('teaching')
  }else await navigate(id,key?{sectionId:id,blockId:key,offset:0}:undefined)
}
async function openPaperFromLab(id:string,kind?:string){
  await flushLearning()
  closeOverlay()
  await nextTick()
  if(kind)await navigate(id,{sectionId:id,blockId:'paper-'+kind,offset:0})
  else returnToPaper(id)
}
async function openUnit(mode?:string, id = sectionId.value) {
  searchOpen.value = false;
  if(mode==='blackboard'){await openBoard(id);return;}
  await flushLearning();
  if(!mode&&!unitDefinition.value){try{unitDefinition.value=await fetch('/learning/monty-unit.json').then(r=>r.json());}catch{}}
  mode=mode||unitDefinition.value?.pages.find(p=>p.id===id)?.mode||'profile';
  if(mode==='story')return openVoyage(0)
  menu.value = null;
  unitMode.value = mode;
  unitSection.value = id;
  panelSource.value = current.value;
  openPanel("unit");
}
function closeOverlay() {
  josephusCodeTransition.value = false;
  josephusCodeReady.value = false;
  montyCodeTransition.value = false;
  montyCodeReady.value = false;
  menu.value = null;
  panel.value = null;
  nextTick(() => {
    if (lastFocus?.isConnected && !lastFocus.closest('[inert]')) lastFocus.focus({preventScroll:true});
    else document.getElementById('reading-content')?.focus({preventScroll:true});
  });
}
function openMontyCode() {
  menu.value = null;
  panel.value = null;
  montyCodeReady.value = false;
  montyCodeTransition.value = true;
}
function leaveMontyStageForNavigation(event: MouseEvent) {
  if ((montyCodeReady.value) && (event.target as Element).closest("button")) closeOverlay();
}
function rememberFocus() {
  const active = document.activeElement as HTMLElement | null;
  if (active && !active.closest('[role="dialog"]')) lastFocus = active;
}
function openPanel(type: typeof panel.value) {
  rememberFocus();
  stopAnimation();
  panelSource.value ??= current.value;
  panel.value = type;
  nextTick(() =>
    document.querySelector<HTMLButtonElement>(".dialog-close")?.focus(),
  );
}
function stopAnimation() {
  stopDiagram()
  clearInterval(animationTimer);
  animationTimer = undefined;
  host.value
    ?.querySelectorAll('[data-action="step-play"]')
    .forEach((b) => (b.textContent = "播放"));
  study.value?.root
    ?.querySelectorAll('[data-action="step-play"]')
    .forEach((b) => (b.textContent = "播放"));
}
async function stepFigure(figure: HTMLElement, delta: number) {
  const n = Number(figure.dataset.animation);
  const page = await getPage(
    figure.closest<HTMLElement>("[data-section]")?.dataset.section ||
      sectionId.value,
  );
  const frames = page.animations[n];
  if (!figure.isConnected) return;
  if (!frames?.length) return;
  const next =
    (((Number(figure.dataset.frame || 0) + delta) % frames.length) +
      frames.length) %
    frames.length;
  figure.dataset.frame = String(next);
  const img = figure.querySelector("img")!;
  img.src = frames[next].src;
  img.alt = frames[next].alt;
  const caption = figure.querySelector<HTMLElement>("[data-frame-caption]");
  if (caption) caption.textContent = frames[next].caption || frames[next].alt;
  figure.querySelector("[data-step-label]")!.textContent =
    `${next + 1} / ${frames.length}`;
}
async function clickBook(event: MouseEvent) {
  if(predict(event.target as HTMLElement))return
  if(clickDiagram(event.target as HTMLElement))return
  const hit=(event.target as HTMLElement).closest<HTMLElement>('[data-cargo],[data-chain-action],[data-action="paper-binary-next"],[data-field-key],[data-ai-action],[data-bs],[data-action="step-next"],[data-action="step-play"]')
  if(hit&&!/reset|original/.test(hit.dataset.fieldKey||hit.dataset.cargo||hit.dataset.chainAction||hit.dataset.aiAction||hit.dataset.bs||''))recordVisit(hit.closest<HTMLElement>('[data-field-page]')?.dataset.fieldPage||hit.closest<HTMLElement>('[data-section]')?.dataset.section||sectionId.value,true)
  if (handleFieldLesson(event.target as HTMLElement)) return;
  if (handleArraySpreads(event.target as HTMLElement)) return;
  if (handleBinarySpread(event.target as HTMLElement)) return;
  if (handleAtlasChain(event.target as HTMLElement)) return;
  if (handleTutorCopy(event)) return;
  if(await handleFormulaCopy(event))return;
  const target = event.target as HTMLElement;
  const contentBlock = target.closest<HTMLElement>("[data-block]");
  if (contentBlock)
    panelBlock.value = {
      sectionId:
        target.closest<HTMLElement>("[data-section]")?.dataset.section ||
        sectionId.value,
      blockId: contentBlock.dataset.block!,
      offset: 0,
    };
  const noteMark=target.closest<HTMLElement>('[data-annotation]');
  if(noteMark && (panelBlock.value?.sectionId||sectionId.value).startsWith('chapter_divide_and_conquer/')) {
    const existing=notes.value.find(n=>n.id===noteMark.dataset.annotation);
    if(existing){event.preventDefault();positionAnnotation(noteMark.getBoundingClientRect());selection.value={...existing};noteText.value=existing.note;return;}
  }
  const action = target.closest<HTMLElement>("[data-action]");
  const anchor = target.closest<HTMLAnchorElement>("a[href]");
  if (action?.dataset.action === "code") {
    const id =
      target.closest<HTMLElement>("[data-section]")?.dataset.section ||
      sectionId.value;
    panelSource.value = await getPage(id);
  }
  if (!action && target.closest(".katex")) {
    expandedSection.value = target.closest<HTMLElement>('[data-section]')?.dataset.section || sectionId.value;
    expandedHtml.value =
      target.closest(".arithmatex")?.outerHTML ||
      target.closest(".katex")!.outerHTML;
    openPanel("expanded");
    return;
  }
  if (action) {
    event.preventDefault();
    event.stopPropagation();
    const value = action.dataset.action;
    if (handlePaperFold(action) || labEditorAction(action)) return;
    if (value === 'chapter-quiz') {
      const chapter = chapterLearning.find(c => c.id === action.dataset.chapter);
      if (chapter) { quizChapter.value = chapter.id; openPanel('chapter-quiz'); }
      return;
    }
    if(value==='josephus-lab'){await openVoyage(4);return}
    if (value === 'josephus-code') {
      menu.value = null; panel.value = null;
      josephusCodeReady.value = false;
      josephusCodeTransition.value = true;
      return;
    }
    if(value==="lab-level"){await changeLabLevel(action.dataset.labLevel||"");return;}
    if(value==="explorer"&&action.dataset.target){await navigate(action.dataset.target);return;}
    if(value==='concept'&&action.dataset.concept&&action.dataset.concept in conceptTitles){
      conceptId.value=action.dataset.concept as ConceptId;
      lastFocus = action;
      openPanel('graph-experiment');
      return;
    }
    if(value === "teaching-scene"){teachingScene.value=action.dataset.scene as SceneId;openPanel("teaching");return;}
    if (value === "chapter12") {
      await chapterActivity(panelBlock.value?.sectionId || sectionId.value,action.dataset.mode || "route");
      return;
    }
    if (value === "term") {
      termOrigin = action;
      term.value = glossary.value.find((e) => e.term === action.dataset.term);
      openPanel("term");
    }
    if (value === "code") {
      codeIndex.value = Number(action.dataset.code);
      openPanel("code");
    }
    if (value === "monty-code") { openMontyCode(); return; }
    if (value === "activity") openPanel("activity");
    if(value==="next-lesson" && action.dataset.next)void openLesson(action.dataset.next);
    if (value === "unit" || value === "blackboard")
      openUnit(
        value === "blackboard"
          ? "blackboard"
          : action.dataset.unitMode || "profile",
        panelBlock.value?.sectionId || sectionId.value,
      );
    if (value === "image") {
      imageZoom.value = 100;
      imageUrl.value = action.dataset.src || (action as HTMLImageElement).src;
      imageAlt.value = action.dataset.alt || (action as HTMLImageElement).alt;
      openPanel("image");
    }
    if (value === "expand") {
      // The opposite leaf can belong to a different section from the measuring stage.
      const section = action.closest<HTMLElement>('[data-section]')?.dataset.section || sectionId.value;
      const selector = `[data-block="${CSS.escape(action.dataset.block || '')}"]`;
      let original = stage.value?.dataset.section === section ? stage.value.querySelector(selector) : null;
      if (!original) {
        const page = windowPages.get(section) || await getPage(section);
        const source = document.createElement('div');
        source.dataset.section = section;
        source.innerHTML = page.html;
        decorateTerms(source);
        renderMathInElement(source, {throwOnError:false});
        decorateFormulaCopies(source);
        original = source.querySelector(selector);
      }
      if (!original) { flash('请重新打开本节后再试'); return; }
      expandedSection.value = section;
      expandedHtml.value = original.outerHTML;
      openPanel("expanded");
    }
    if (value?.startsWith("step-")) {
      const figure = action.closest<HTMLElement>(".step-player")!;
      if (value === "step-next") stepFigure(figure, 1);
      if (value === "step-prev") stepFigure(figure, -1);
      if (value === "step-play") {
        if (animationTimer) {
          stopAnimation();
        } else {
          action.textContent = "暂停";
          animationTimer = setInterval(() => stepFigure(figure, 1), 1000);
        }
      }
    }
    return;
  }
  if (anchor && anchor.getAttribute("href")?.startsWith("/read/")) {
    event.preventDefault();
    const url = new URL(anchor.href);
    const id = url.pathname.replace("/read/", "").replace(/\.html$/, "");
    navigate(
      id,
      url.hash
        ? {
            sectionId: id,
            blockId: decodeURIComponent(url.hash.slice(1)),
            offset: 0,
          }
        : undefined,
    );
  } else if (anchor?.getAttribute("href")?.startsWith("#")) {
    event.preventDefault();
    const id = decodeURIComponent(anchor.hash.slice(1));
    if (preferences.value.mode === "study")
      void study.value?.go({
        sectionId:
          anchor.closest<HTMLElement>("[data-section]")?.dataset.section ||
          sectionId.value,
        blockId: id,
        offset: 0,
      });
    else flip?.turnToPage(locateLeaf(leaves.value, id));
  }
}
async function layout(place?: ReadingLocator) {
  if (!current.value || !measure.value || !stage.value) return;
  paperTurn.reset()
  if (!finishingFlip || preferences.value.mode === 'study') queuedTurn = undefined;
  place = resolvePlace(place);
  if(alignLabLocator(place))await nextTick();
  if (preferences.value.mode === "study") {
    disposeDrag?.();
    flip?.destroy();
    flip = undefined;
    loading.value = false;
    rendering = false;
    stage.value.innerHTML = current.value.html;
  stage.value.dataset.section=current.value.id;
    await nextTick();
    if (place) await study.value?.go(place);
    return;
  }
  if (!host.value) return;
  const own = ++serial;
  rendering = true;
  loading.value = true;
  stopAnimation();
  const sideSpace = !preferences.value.immersion && window.innerWidth >= 1000 ? (window.innerWidth > 1100 ? 320 : 240) : 48;
  const available = Math.max(280, window.innerWidth - sideSpace);
  const wanted = preferences.value.customWidth?.flip ?? flipWidths[preferences.value.width];
  const total = Math.min(available, wanted);
  desktop.value = window.innerWidth >= 1024 && total >= 800;
  // Match the slimmer reading bars in atlas.css. Leave room for the small-screen dock.
  const controls = window.matchMedia('(min-width:1120px) and (min-height:712px)').matches ? 212 : 240;
  pageHeight.value = Math.max(300, Math.min(window.innerHeight - controls, 850));
  pageWidth.value = desktop.value ? Math.floor(total/2) : total;
  await nextTick();
  stage.value.innerHTML = current.value.html;
  stage.value.dataset.section=current.value.id;
  const pageNotes = notes.value.filter(
    (n) => n.sectionId === current.value!.id,
  );
  for (const note of pageNotes) {
    const resolved = reanchor(note, stage.value);
    if (JSON.stringify(resolved) !== JSON.stringify(note)) {
      Object.assign(note, resolved);
      void putLearning("annotation:" + note.id, note).catch(() => {});
    }
  }
  decorateAnnotations(stage.value, pageNotes);
  decorateTerms(stage.value);
  retainMathText(stage.value);
  stage.value.querySelectorAll("details").forEach((el) => (el.open = true));
  renderMathInElement(stage.value, {
    throwOnError: false,
    delimiters: [
      { left: "\\(", right: "\\)", display: false },
      { left: "\\[", right: "\\]", display: true },
    ],
  });
  decorateFormulaCopies(stage.value);
  stage.value
    .querySelectorAll<HTMLImageElement>("img")
    .forEach((img) => (img.loading = "eager"));
  await Promise.all([
    document.fonts.ready,
    ...Array.from(stage.value.querySelectorAll<HTMLImageElement>("img")).map(
      (img) => img.decode().catch(() => undefined),
    ),
  ]);
  if (own !== serial) return;
  stage.value
    .querySelectorAll<HTMLImageElement>(".step-player img")
    .forEach(
      (img) => (img.style.height = img.getBoundingClientRect().height + "px"),
    );
  const primary = current.value;
  measure.value.dataset.section = primary.id;
  const primaryLeaves =
      primary.kind === "contents"
        ? contentsLeaf()
        : withPaper(primary.id,paginate(
            stage.value,
            measure.value,
            pageHeight.value - (desktop.value ? 112 : 92),
            desktop.value,
          ),desktop.value);
  prepared.set(preparedKey(primary.id), primaryLeaves);
  const locationIndex = sections.value.findIndex((s) => s.id === primary.id),
    pageStart = primary.id === "unit/monty/code-start" || primaryLeaves.some(leaf => leaf.spreadStart) || primary.id === chainSection || primary.id.endsWith('/index') || (!place && primary.id.startsWith('chapter_'))
      ? locationIndex
      : Math.max(0, locationIndex - 1),
    entries = sections.value
      .slice(pageStart, locationIndex + 2)
      .filter((s) => s.kind !== "cover");
  const readyPages = await Promise.all(
    entries.map(async (entry) => {
      try {
        const page =
          entry.id === primary.id ? primary : await getPage(entry.id);
        return {
          page,
          pages:
            entry.id === primary.id
              ? primaryLeaves
              : await prepareAdjacent(page),
        };
      } catch {
        return undefined;
      }
    }),
  );
  if (own !== serial) return;
  leaves.value = [];
  leafSections.value = [];
  windowPages.clear();
  let sectionStart = 0,
    sectionEnd = 0;
  for (const item of readyPages) {
    if (!item) continue;
    if (desktop.value && item.page.id !== primary.id && leaves.value.length % 2 &&
        item.pages.some(leaf => leaf.spreadStart)) break;
    windowPages.set(item.page.id, item.page);
    if (item.page.id === primary.id) sectionStart = leaves.value.length;
    for (const leaf of item.pages) {
      leaves.value.push(leaf);
      leafSections.value.push(item.page.id);
    }
    if (item.page.id === primary.id) sectionEnd = leaves.value.length - 1;
  }
  // PageFlip owns these nodes; stateful panels stay outside the three-section window.
  disposeDrag?.();
  disposeDrag = undefined;
  if (flip) {
    flip.destroy();
    flip = undefined;
  }
  const node = document.createElement("div");
  host.value.classList.remove("is-page-turning");
  host.value.replaceChildren(node);
  const elements = leaves.value.map((leaf, i) => {
    const page = windowPages.get(leafSections.value[i])!;
    const el = document.createElement("div");
    el.className = leaf.paper ? "book-leaf fold-leaf" : "book-leaf";
    el.dataset.section = page.id;
    if(page.id.endsWith('/index') && (i===0 || leafSections.value[i-1]!==page.id))el.dataset.opener='true';
    if(['cover','back-cover'].includes(page.kind)) el.dataset.density='hard';
    const head = document.createElement("div");
    head.className = "leaf-header";
    const content = document.createElement("div");
    content.className = "leaf-content";
    content.dataset.section = page.id;
    content.innerHTML = leaf.html;
    hydrateLabEditors(content);
    const foot = document.createElement("div");
    foot.className = "leaf-footer";
    setAtlasFolio(head, foot, page, i + 1, content);
    el.append(head, content, foot);
    node.append(el);
    return el;
  });
  const { PageFlip } = await import("./generated/plex-flip.js");
  if (own !== serial) return;
  const target =
    place?.blockId === "__last"
      ? sectionEnd
      : place
        ? sectionStart + locateLeaf(primaryLeaves, place.blockId, place.offset)
        : sectionStart;
  openingLeaf = target;
  flip = new PageFlip(node, {
    width: pageWidth.value,
    height: pageHeight.value,
    size: "fixed",
    usePortrait: !desktop.value,
    autoSize: true,
    showCover: false,
    startPage: target,
    drawShadow: true,
    maxShadowOpacity: 0.25,
    flippingTime: matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 1
      : (desktop.value ? 650 : 560),
    useMouseEvents: false,
    mobileScrollSupport: false,
    // bindPageDrag owns pointer input. StPageFlip's click filter would also
    // reject flipPrev() in portrait, where the left page is off-screen.
    disableFlipByClick: false,
  });
  flip.on("flip", (event) => {
    if(own===serial&&!loading.value&&Number(event.data)!==pageIndex.value){
      sound('paper')
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        host.value?.closest('.book-holder')?.animate([
          {translate:'0 0'},{translate:'0 1.2px',offset:.26},{translate:'0 -.4px',offset:.72},{translate:'0 0'}
        ],{duration:210,easing:'ease-out'})
      }
      window.dispatchEvent(new CustomEvent('plex-leaf-turn',{detail:{direction:Number(event.data)>pageIndex.value?1:-1}}))
    }
    pageIndex.value = Math.min(Number(event.data), leaves.value.length - 1);
    // The library dispatches "flip" before it resets the current animation.
    queueMicrotask(() => { if (own === serial) void finishFlip(); });
  });
  flip.on("changeState", (event) => {
    if(own !== serial || !flip) return
    paperTurn.motion(flip,String(event.data))
    host.value?.classList.toggle("is-page-turning", event.data !== "read");
  });
  flip.loadFromHTML(elements);
  paperSlot.value = flip.getUI().getDistElement()
  pageIndex.value = Math.min(
    flip.getCurrentPageIndex(),
    leaves.value.length - 1,
  );
  disposeDrag = bindPageDrag(host.value, {
    onBoundaryFold:(value,moving)=>{paperTurn.amount.value=value;paperTurn.moving.value=moving},
    flip,
    canTurn: (direction) =>
      !loading.value &&
      !menu.value &&
      !panel.value &&
      (direction === "previous"
        ? pageIndex.value > 0 || sectionIndex.value > 0
        : pageIndex.value + (desktop.value ? 2 : 1) < leaves.value.length ||
          sectionIndex.value < sections.value.length - 1),
    atBoundary: (direction) =>
      direction === "previous"
        ? pageIndex.value === 0
        : pageIndex.value + (desktop.value ? 2 : 1) >= leaves.value.length,
    turn: (direction) => (direction === "previous" ? previous() : next()),
    onStart: stopAnimation,
  });
  rendering = false;
  loading.value = false;
  updateLeafAccessibility();
  remember();
}
async function loadCurrent() {
  if (!mounted) return;
  queuedTurn = undefined;
  const id = sectionId.value;
  if (preferences.value.mode === "study") studyNavigation = id;
  error.value = "";
  loading.value = true;
  disposeDrag?.();
  disposeDrag = undefined;
  try {
    const data = await getPage(id);
    if (id !== sectionId.value) return;
    current.value = data;
    await nextTick();
    const place = resolvePlace(pendingLocator || parseHash());
    pendingLocator = undefined;
    studyPlace.value = place || {
      sectionId: id,
      blockId: paperFor(id) ? 'paper-'+paperFor(id) : data.blockAliases?.b0 || "b0",
      offset: 0,
    };
    if (cover.value) {
      paperTurn.reset()
      ++serial;
      flip?.destroy();
      flip = undefined;
      leaves.value = [];
      pageIndex.value = 0;
      loading.value = false;
      rendering = false;
      if (coverElement.value)
        disposeDrag = bindPageDrag(coverElement.value, {
          cover: true,
          canTurn: () => !menu.value,
          atBoundary: () => true,
          turn: next,
          onStart: stopAnimation,
        });
    } else await layout(preferences.value.mode === "study" ? studyPlace.value : place);
    for (const adjacent of [
      sections.value[sectionIndex.value - 1],
      sections.value[sectionIndex.value + 1],
    ])
      if (adjacent) getPage(adjacent.id).catch(() => {});
  } catch (e) {
    error.value = String(e);
    loading.value = false;
  } finally {
    if (studyNavigation === id) studyNavigation = undefined;
  }
}
function resize() {
  hideTermHover()
  widthViewport.value=window.innerWidth;
  desktop.value = window.innerWidth >= 1024 && actualReaderWidth.value >= 800;
  if (cover.value) return;
  const place = locator();
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => layout(place), 200);
}
function keydown(event: KeyboardEvent) {
  if(projection.chapter>=0||projection.curtain)return
  if(paperExpanded.value||coachActive.value)return
  if(frameActive.value)return;
  const editing=(event.target as HTMLElement).closest('input,textarea,select,[contenteditable=true],.cm-editor');
  if((event.ctrlKey||event.metaKey)&&event.altKey&&event.key.toLowerCase()==='m'&&!editing){
    const native=getSelection();const node=native?.anchorNode;
    const root=(node?.nodeType===3?node.parentElement:node as HTMLElement)?.closest<HTMLElement>('[data-section]');
    if(root?.dataset.section?.startsWith('chapter_divide_and_conquer/')&&!native?.isCollapsed){event.preventDefault();void selectText(root);return;}
  }
  // Ctrl+Z：恢复最近一条被删掉的标记（放在 ch12 早退之前）
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'&&!event.shiftKey&&!editing){
    const canvas=document.querySelector<HTMLElement>('.blackboard-canvas');
    if(canvas&&canvas.offsetParent!==null)return;
    const note=removedNotes.value.pop();
    if(note){event.preventDefault();void restoreRemovedNote(note);}
    return;
  }
  if(event.key==='Escape'&&selection.value?.sectionId.startsWith('chapter_divide_and_conquer/')){selection.value=undefined;event.preventDefault();return;}
  if(selection.value?.sectionId.startsWith('chapter_divide_and_conquer/'))return;
  if (
    (event.key === "Enter" || event.key === " ") &&
    (event.target as HTMLElement).matches('.glossary-term,img[data-action="image"][role="button"]')
  ) {
    event.preventDefault();
    (event.target as HTMLElement).click();
    return;
  }
  if (event.key === "Escape") {
    queuedTurn = undefined;
    if (tagMenu.value || markBubble.value || bookmarkPicker.value) {
      tagMenu.value = null;
      markBubble.value = undefined;
      bookmarkPicker.value = false;
      selection.value = undefined;
      return;
    }
    searchOpen.value = false;
    closeOverlay();
    return;
  }
  if (panel.value && panel.value !== "graph-experiment" && !menu.value) return;
  if (menu.value || panel.value === "graph-experiment") {
    if (event.key === "Tab") {
      const box = document.querySelector<HTMLElement>('[role="dialog"]');
      const focusable = [
        ...(box?.querySelectorAll<HTMLElement>(
          'button:not([disabled]),input,textarea,select,a[href],iframe,[tabindex="0"],[contenteditable=true]',
      ) || []),
      ].filter((e) => e.getClientRects().length > 0);
      const first = focusable[0],
        last = focusable.at(-1);
      if (!box?.contains(document.activeElement)) {
        event.preventDefault();first?.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
    return;
  }
  if (
    (event.target as HTMLElement).closest(
      "input,textarea,select,[contenteditable=true]",
    ) ||
    preferences.value.mode === "study"
  )
    return;

}
async function hashchange() {
  const place = resolvePlace(parseHash());
  if (place) {
    if(alignLabLocator(place)){await nextTick();await layout(place);return;}
    if (preferences.value.mode === "study") void study.value?.go(place);
    else
      flip?.turnToPage(locateLeaf(leaves.value, place.blockId, place.offset));
  }
}
watch(sectionId, () => {
  if (!studyRouting) {
    if(panel.value!=="unit")panel.value = null;
    currentLoadTask = loadCurrent();
  }
});
watch([sectionId,()=>current.value?.title,menu,panel,boardOpen,padOpen,cover,backCover],()=>{petHost.sectionId=sectionId.value;petHost.sectionTitle=current.value?.title||'星轨编程';petHost.suspended=!!menu.value||panel.value==='learning'||boardOpen.value||(padOpen.value&&!cover.value&&!backCover.value);},{immediate:true});
onMounted(async () => {
  window.addEventListener('plex-pet-login',petLogin);
  mounted = true;
  document.addEventListener("pointerdown", dismissSearch);
  window.addEventListener("scroll", dismissBubble, true);
  document.addEventListener("mousedown", dismissBubble, true);
  void fetch("/learning/monty-unit.json").then(r=>r.json()).then(d=>unitDefinition.value=d).catch(()=>{});
  desktop.value = window.innerWidth >= 1024 && actualReaderWidth.value >= 800;
  ready.value = true;
  window.addEventListener("plex-storage-error", storageNotice);
  darkMedia = matchMedia("(prefers-color-scheme: dark)");
  updateSystemTheme();
  darkMedia.addEventListener("change", updateSystemTheme);
  try {
    await migrateLegacy();
    await migrateLessonData();
    await recordUnitVisit(sectionId.value);
    await readVisits().catch(()=>{});
    await loadNotes();
    preferences.value = sanitizePreferences(
      await getLearning(
        "preferences",
        readStore("preferences", defaultPreferences),
      ),
    );
    bookmarks.value = await getLearning(
      "bookmarks",
      readStore("bookmarks", []),
    );
    resume.value = await getLearning<ReadingLocator | undefined>(
      "reading",
      readStore("reading", undefined),
    );
  } catch (e) {
    storageMessage.value = String(e);
  }
  try {
    manifest.value = await fetch("/book/manifest.json").then((r) => r.json());
    const labKeys=(await Promise.all((manifest.value?.pages||[]).filter(p=>p.id.startsWith("unit/lab/")).map(p=>getPage(p.id)))).flatMap(p=>p.codeExamples.flatMap(e=>e.labKey?[e.labKey]:[]));
    try {labResults.value=await readLabResults(labKeys);} catch(e) {storageMessage.value=String(e);}
    glossary.value = await fetch("/learning/glossary.json").then((r) =>
      r.json(),
    );
    if (
      location.pathname === "/" &&
      resume.value?.sectionId &&
      resume.value.sectionId !== "cover"
    )
      await navigate(resume.value.sectionId, resume.value);
    else await loadCurrent();
    const target=initialMission;if(target&&/^\d+$/.test(target))openVoyage(Number(target));
    if(petHost.pendingLogin){petHost.pendingLogin=false;petLogin();}
  } catch (e) {
    error.value = String(e);
    loading.value = false;
  }
  window.addEventListener("resize", resize);
  window.addEventListener("keydown", keydown);
  window.addEventListener("hashchange", hashchange);
  document.addEventListener("mouseover", onBookMouseOver);
  document.addEventListener("mouseout", onBookMouseOut);
});
onBeforeUnmount(() => {
  window.removeEventListener('plex-pet-login',petLogin);
  petHost.suspended=false;
  if (overlayOpen.value) document.body.style.overflow = previousBodyOverflow;
  ++serial;
  if (semanticSearchTimer) clearTimeout(semanticSearchTimer);
  document.removeEventListener("pointerdown", dismissSearch);
  window.removeEventListener("scroll", dismissBubble, true);
  document.removeEventListener("mousedown", dismissBubble, true);
  clearTimeout(toastTimer);
  disposeDrag?.();
  flip?.destroy();
  stopAnimation();
  clearTimeout(resizeTimer);
  window.removeEventListener("resize", resize);
  window.removeEventListener("keydown", keydown);
  window.removeEventListener("hashchange", hashchange);
  hideTermHover();
  document.removeEventListener("mouseover", onBookMouseOver);
  document.removeEventListener("mouseout", onBookMouseOut);
  window.removeEventListener("plex-storage-error", storageNotice);
  darkMedia?.removeEventListener("change", updateSystemTheme);
});
</script>

<template>
  <div
    class="reader"
    :data-section="current?.id"
    :data-mode="preferences.mode"
    :data-font="preferences.font"
    :class="{
      'is-cover': cover,
      'edition-reader': !cover,
      'tools-visible': showTools || fixedTools || overlayOpen || searchOpen || bookmarkPicker || loading,
      'single-leaf': !desktop,
      'is-immersed': preferences.immersion,
      'is-back-cover': backCover,
      'theme-dark': dark,
      'is-immersive': preferences.immersion,
      'font-serif-body': preferences.font === 'serif',
      'has-floating-window': overlayOpen,
      'graph-experiment-active': panel === 'graph-experiment',
      'monty-stage-active': josephusCodeTransition || panel === 'graph-experiment',
      'monty-code-active': montyCodeReady || josephusCodeReady,
    }"
    :style="{
      '--page-width': pageWidth + 'px',
      '--page-height': pageHeight + 'px',
      '--content-height': pageHeight - (desktop ? 112 : 92) + 'px',
      '--reader-font': preferences.fontSize + 'px',
      '--reader-line': preferences.lineHeight,
      '--reader-body': readerFontFamily,
      '--study-width':
        (preferences.customWidth?.study ?? { narrow: 680, standard: 840, wide: 980 }[preferences.width]) + 'px',
    }"
  >
    <StarDust :paused="overlayOpen || preferences.immersion" />
    <button v-if="preferences.immersion && !overlayOpen" class="immersion-exit" @click="preferences.immersion=false;updatePreferences()">退出沉浸阅读</button>
    <a class="skip-link" href="#reading-content">跳到正文</a>
    <header class="reader-toolbar" :inert="overlayOpen && !montyCodeReady" @click.capture="leaveMontyStageForNavigation">
      <button class="brand" aria-label="返回封面" @click="navigate('cover')">
        <span class="plex-symbol"
          ><img src="/brand/plex-mark.png" alt="" /></span
        >PLEX<span>星轨编程</span>
      </button>
      <div class="reader-masthead"><button @click="openMenu('contents')">章节导航 <Compass :size="16" /></button>
        <button v-if="!cover && current && sections.length" :disabled="loading || !!error" class="ec-launch" @click="openCoach(sectionId)"><span>✦ </span>伴学</button>
        <button v-if="!cover && chapterMission!==undefined" class="vx-open" :title="missions[chapterMission].label" @click="openVoyage(chapterMission)"><FlaskConical :size="15"/> 本章实验</button>
        <button class="fd-key" @click="openDesk('desk',chapterMission??0,null,0,false,sectionId)"><BookOpen :size="15"/>研究台</button><button v-if="!cover" class="toolbar-toggle" aria-label="固定阅读工具" :title="fixedTools?'自动隐藏阅读工具':'固定阅读工具'" :aria-pressed="fixedTools" @click="toggleTools">•••</button></div>
    </header>
    <p v-if="storageMessage" class="storage-notice" role="alert">
      {{ storageMessage
      }}<button @click="openMenu('notes')">备份学习记录</button
      ><button @click="storageMessage = ''">关闭提示</button>
    </p>
    <p v-if="navigationFailure" class="storage-notice" role="alert">
      {{ navigationFailure.message }} 当前阅读位置已保留。<button
        @click="navigate(navigationFailure.id, navigationFailure.place)"
      >
        重试加载
      </button>
    </p>
    <main id="reading-content" class="reading-main" tabindex="-1" :inert="overlayOpen">
      <div v-if="error" class="reader-error" role="alert">
        <h1>暂时无法打开这一页</h1>
        <p>{{ error }}</p>
        <button @click="loadCurrent">重新加载</button
        ><button @click="navigate('cover')">返回封面</button>
      </div>
      <div v-else-if="cover" class="cover-scene">
        <div class="cover-introduction"><span class="cover-series">PLEX / 星轨编程</span><h1 class="orbit-title" aria-label="把好奇心写成代码"><span v-for="(line,i) in ['把好奇心','写成代码']" :key="line" aria-hidden="true"><i v-for="(char,j) in line" :key="j" :style="{'--delay':(i*4+j)*80+'ms'}">{{char}}</i></span></h1><button class="cover-directory" @click="openMenu('contents')">探索全书 <ArrowRight :size="20" /></button></div>
        <button
          ref="coverElement"
          class="cover-book"
          aria-label="打开星轨编程，进入扉页"
          title="点击打开，或按住封面向左拖动"
          @click="next"
        >
          <img
            :src="library.books[0].cover"
            alt="PLEX 星轨编程：Python 与算法的探索之旅。宇航员坐在月牙上读书。"
            fetchpriority="high"
            draggable="false"
          />
        </button>
        <div class="cover-controls">
          <button class="resume-button" @click="openMenu('qa')">QA 留言板</button>
          <button class="open-book" @click="next">
            翻开这本书 <ArrowRight :size="18" /></button
          ><button
            v-if="resume && resume.sectionId !== 'cover'"
            class="resume-button"
            @click="navigate(resume.sectionId, resume)"
          >
            <BookOpen :size="15" />继续上次阅读
          </button>
        </div>
      </div>
      <section
        v-else
        class="open-book-scene"
        :class="{ 'monty-active': montyCodeTransition || josephusCodeTransition }"
        aria-label="电子书阅读区"
        :aria-busy="loading"
      >
        <div class="section-heading">
          <span>{{ current?.group }}</span>
          <h1>{{ current?.title || "星轨编程" }}</h1>
          <button @click="blockNote()">本段笔记</button
          ><button @click="openMenu('qa')">留言</button><div class="smart-search-anchor">
            <form class="cir-search" role="search" @submit.prevent="submitSmartSearch">
              <Search class="cir-search__icon" :size="16" aria-hidden="true" />
              <input
                v-model="query"
                class="cir-search__field"
                aria-label="搜索全书内容"
                placeholder="搜索全书"
                autocomplete="off"
                @focus="searchOpen = !!query.trim()"
                @keydown.esc.stop.prevent="searchOpen = false"
              />
            </form>
            <section
              v-if="searchOpen && query.trim() && !menu"
              class="smart-search-popover"
              aria-label="搜索结果"
              @pointerdown.stop
            >
              <div class="smart-search-tabs" role="tablist" aria-label="搜索方式">
                <button type="button" role="tab" :aria-selected="searchMode === 'exact'" @click="selectSearchMode('exact')">
                  精确查找 <span>{{ index.length ? searchResults.length : "…" }}</span>
                </button>
                <button type="button" role="tab" :aria-selected="searchMode === 'ai'" @click="selectSearchMode('ai')">
                  AI 模糊查找 <span>{{ aiSearching && !aiSearchResults.length ? "…" : aiSearchResults.length }}</span>
                </button>
              </div>
              <div class="smart-search-toolbar">
                <span class="smart-search-count">找到 <strong>{{ activeSearchResults.length }}</strong> 个匹配项</span>
                <div class="smart-search-actions">
                  <button type="button" class="smart-search-all" :disabled="aiSearching" @click="selectSearchMode('ai')">{{ aiSearching ? "AI 查找中…" : "AI 查找全部" }}</button>
                  <button type="button" :disabled="!activeSearchResults.length" @click="stepSearchResult(-1)">上一个</button>
                  <button type="button" :disabled="!activeSearchResults.length" @click="stepSearchResult(1)">下一个</button>
                </div>
              </div>
              <div v-if="searchMode === 'exact'" class="smart-search-body">
                <p v-if="searchIndexError" class="smart-search-message" role="alert">{{ searchIndexError }}</p>
                <p v-else-if="!index.length" class="smart-search-message">正在查找教材内容…</p>
                <p v-else-if="!previewSearchResults.length" class="smart-search-message">没有找到精确匹配，可以试试 AI 相关搜索。</p>
                <button
                  v-for="(entry, resultIndex) in previewSearchResults"
                  :key="entry.id + entry.blockId"
                  type="button"
                  class="smart-search-hit"
                  :class="{ 'is-current': activeSearchResultIndex === previewSearchStart + resultIndex }"
                  @click="openSearchResult(entry, previewSearchStart + resultIndex)"
                >
                  <small><span class="smart-search-number">{{ String(resultIndex + 1).padStart(2, "0") }}</span>{{ entry.group }}</small>
                  <strong>{{ entry.title }}</strong>
                  <p>…{{ entry.before }}<mark v-if="entry.hit">{{ entry.hit }}</mark>{{ entry.after }}…</p>
                </button>
              </div>
              <div v-else class="smart-search-body smart-ai-body">
                <div v-if="aiSearching" class="reader-loading-indicator smart-search-loading" role="status" aria-live="polite">
                  <div class="loader" aria-hidden="true"><span class="loader-text">GENIUS</span><span class="load"></span></div>
                  <small class="loading-caption">{{ aiSearchProgress || "正在理解你的问题…" }}<template v-if="aiSearchResults.length"> · 已先显示教材匹配结果</template></small>
                </div>
                <p v-if="aiSearchError" class="smart-search-message" role="alert">{{ aiSearchError }} <button type="button" class="smart-search-retry" @click="queueSemanticSearch">重试</button></p>
                <p v-if="!aiSearchResults.length && !aiSearching && !aiSearchError" class="smart-search-message">暂未找到相关知识点。可以换一种说法，或切换到精确搜索。</p>
                <template v-if="aiSearchResults.length">
                  <p class="smart-search-message"><strong v-if="matchedConcept">关联知识点：{{ matchedConcept.concept }}</strong><strong v-else>教材语义匹配</strong><br>{{ matchedConcept?.explanation || "根据问题含义，从教材章节中找到了这些相关内容。" }}<small class="smart-search-local-note">{{ matchedConcept ? '预设知识关联；语义模型就绪后补充检索结果' : '本地语义检索' }} · 无需登录</small></p>
                  <button
                    v-for="(entry, resultIndex) in aiSearchResults"
                    :key="entry.id + entry.blockId"
                    type="button"
                    class="smart-search-hit"
                    :class="{ 'is-current': activeSearchResultIndex === resultIndex }"
                    @click="openSearchResult(entry, resultIndex)"
                  >
                    <small><span class="smart-search-number">{{ String(resultIndex + 1).padStart(2, "0") }}</span>{{ entry.group }} · {{ entry.relation }}</small>
                    <strong>{{ entry.title }}</strong>
                    <p>…{{ entry.before }}<mark v-if="entry.hit">{{ entry.hit }}</mark>{{ entry.after }}…</p>
                  </button>
                </template>
              </div>
            </section>
          </div
          ><button
            class="bookmark-page"
            :class="[pageTag ? 'tag-' + pageTag : '', { 'is-bookmarked': currentBookmarked }]"
            :aria-pressed="!!pageTag"
            :aria-label="pageTag ? '修改本页书签分类' : '收藏当前页'"
            @click="toggleTagMenu"
          >
            <Bookmark :size="17" :fill="pageTag ? 'currentColor' : 'none'" />
          </button>
        </div>
        <StudyReader
          v-if="preferences.mode === 'study' && current"
          ref="study"
          :page="current"
          :sections="sections"
          :get-page="getPage"
          :notes="notes"
          :decorate="decorateTerms"
            :paused="coachActive || overlayOpen || boardOpen || frameActive"
            @zoom="paperExpanded=$event"
          :revision="labRevision"
          @position="studyPosition"
          @section="studySection"
          @select="(root: HTMLElement, e?: MouseEvent) => selectText(root, e)"
          @action="clickBook"
        />
        <div
          v-show="preferences.mode === 'flip'"
          class="book-holder"
          :class="{ loading }"
          @mouseup="host && selectText(host, $event)"
          @keyup.shift="host && selectText(host)"
          @click="
            ($event.target as HTMLElement).closest('[data-action=star-map]')
              ? openMenu('contents')
              : clickBook($event)
          "
        >
          <button
            class="edge-nav edge-prev"
            aria-label="页边上一页"
            :disabled="sectionIndex <= 0 && pageIndex === 0"
            @click.stop="previous"
          >
            <ChevronLeft :size="24" />
          </button>
          <div
            ref="host"
            class="book-host vp-raw"
            title="按住书页左右边缘，拖动翻页"
          />
          <i class="folio-corner" aria-hidden="true"></i>
          <Teleport v-if="livePaper && paperSlot" :to="paperSlot">
            <PaperStage :kind="livePaper" :key="livePaper"
              :turn="paperTurn.amount.value" :moving="paperTurn.moving.value"
              :paused="coachActive || overlayOpen || boardOpen || frameActive" @zoom="paperExpanded=$event" @read="readAfterExperiment" />
          </Teleport>
          <button
            class="edge-nav edge-next"
            aria-label="页边下一页"
            :disabled="
              sectionIndex === sections.length - 1 &&
              pageIndex + (desktop ? 2 : 1) >= leaves.length
            "
            @click.stop="next"
          >
            <ChevronRight :size="24" />
          </button>
        </div>
        <OrbitLoader v-if="loading" class="loading-label" label="整理书页" />
        <div class="page-navigation">
          <button
            aria-label="上一节"
            :disabled="sectionIndex <= 0"
            @click="navigate(sections[sectionIndex - 1].id)"
          >
            <ArrowLeft :size="14" />上一节</button
          ><button v-if="visiblePaperSection" class="return-paper" @click="returnToPaper(visiblePaperSection)">立体实验</button>
          <span v-if="preferences.mode === 'flip'"
            >第 {{ pageIndex + 1
            }}{{
              desktop && pageIndex + 1 < leaves.length
                ? "–" + (pageIndex + 2)
                : ""
            }}
            页 / {{ leaves.length }} 页</span
          ><span v-else>连续阅读 · 学习记录自动保存</span
          ><button
            aria-label="下一节"
            :disabled="sectionIndex >= sections.length - 1"
            @click="navigate(sections[sectionIndex + 1].id)"
          >
            下一节<ArrowRight :size="14" />
          </button>
        </div>

      </section>
      <OrbitLoader v-if="!ready" class="loading-label" label="翻开书页" />
    </main>
    <Transition name="graph-stage">
      <section v-if="panel === 'graph-experiment'" class="graph-experiment-stage" :class="{ 'book-concept-stage': conceptId !== 'graph', 'binary-spatial-stage': conceptId === 'binary' }" role="dialog" aria-modal="true" :aria-label="conceptId === 'graph' ? '星航配送实验舱 · 建图' : conceptTitles[conceptId]">
        <div class="graph-experiment-console">
          <button class="dialog-close graph-experiment-close" type="button" aria-label="返回电子书" @click="closeOverlay">×</button>
          <ConceptPlayground :key="conceptId" :concept="conceptId" />
        </div>
      </section>
    </Transition>
    <MontyBookLanding v-if="montyCodeTransition" :carry-doors="false" @landed="montyCodeReady = true" />
    <MontyBookLanding v-if="josephusCodeTransition" @landed="josephusCodeReady = true" />
    <Transition name="monty-enter"><JosephusCodeStage v-if="josephusCodeReady" /></Transition>
    <button v-if="josephusCodeReady" class="monty-experience-close monty-code-close" aria-label="返回电子书" @click="closeOverlay">×</button>
    <Transition name="monty-enter"><MontyCodeStage v-if="montyCodeReady" @navigate="openRecommendedChapter" /></Transition>
    <button v-if="montyCodeReady" class="monty-experience-close monty-code-close" aria-label="返回电子书" @click="closeOverlay">×</button>
    <nav class="reader-rail reader-rail-left" aria-label="阅读导航工具" :inert="(overlayOpen && !montyCodeReady) || loading" @click.capture="leaveMontyStageForNavigation">

      <button @click="openMenu('contents')"><Compass :size="22"/><span>章节目录</span></button>
      <button @click="openMenu('bookmarks')"><Bookmark :size="21"/><span>我的书签</span></button>
      <button @click="openMenu('notes')"><NotebookPen :size="21"/><span>我的笔记</span></button>
      <button @click="openMenu('journey')"><ChartNoAxesCombined :size="21"/><span>学习进度</span></button>
    </nav>
    <nav class="reader-rail reader-rail-right" aria-label="学习创作工具" :inert="(overlayOpen && !montyCodeReady) || loading" @click.capture="leaveMontyStageForNavigation">

      <button @click="fullscreen"><Expand :size="21"/><span>全屏体验</span></button>
      <button @click="openBoard()"><BookOpen :size="21"/><span>随手黑板</span></button>
      <button @click="openPanel('learning')"><FlaskConical :size="21"/><span>实验舱</span></button>
      <button @click="openPet()"><MessageCircle :size="21"/><span>呼唤小E</span></button>
    </nav>
    <nav class="bottom-navigation" aria-label="阅读主导航" :inert="(overlayOpen && !montyCodeReady) || loading" @click.capture="leaveMontyStageForNavigation">
      <button aria-label="打开目录" @click="openMenu('contents')">
        <Compass :size="20" /><span>目录</span>
      </button>
      <button
        aria-label="上一页"
        :disabled="sectionIndex <= 0 && pageIndex === 0"
        @click="previous"
      >
        <ChevronLeft :size="22" /><span>上一页</span>
      </button>
      <button
        class="bottom-progress"
        aria-label="查看学习进度"
        @click="openMenu('journey')"
      >
        <span>{{ progress }}% 全书</span
        ><meter :value="progress" min="0" max="100" aria-label="全书阅读进度" />
      </button>
      <button
        aria-label="下一页"
        :disabled="backCover && pageIndex + (desktop ? 2 : 1) >= leaves.length"
        @click="next"
      >
        <ChevronRight :size="22" /><span>下一页</span>
      </button>
      <button aria-label="设置" @click="openMenu('more')">
        <Settings :size="20" /><span>设置</span>
      </button>
    </nav>
    <div class="measurement-area" aria-hidden="true">
      <div ref="stage" class="leaf-content source-stage" />
      <div ref="measure" class="leaf-content page-measure" />
    </div>
    <ChapterTermNote :context="sectionId + ':' + pageIndex + ':' + preferences.mode" @note="chapterTermNote" />
    <ChapterAnnotation v-if="selection?.sectionId.startsWith('chapter_divide_and_conquer/')" :key="selection.id" :record="selection" :point="annotationPoint" :error="storageMessage" @save="(kind,text)=>{noteText=text;annotate(kind)}" @close="selection=undefined" />
    <!-- 页面笔记脚手架：本段笔记 / 重新关联 时打开 -->
    <ScaffoldNote
      v-if="selection && (selection.blockNote || rebindNote)"
      :title="current?.title || '本页笔记'"
      :draft="scaffoldDraft"
      @save="annotate('note')"
      @cancel="() => { selection = undefined; rebindNote = undefined; scaffoldDraft = { ...BLANK_SCAFFOLD }; }"
    />
    <!-- 选中文字冒出的五色气泡 -->
    <MarkBubble
      v-if="markBubble && selection && !selection.blockNote && !rebindNote"
      :text="selection.exact"
      :x="markBubble.x"
      :y="markBubble.y"
      :placement="markBubble.placement"
      @color="(tone) => annotate('highlight', tone)"
      @underline="(tone) => annotate('underline', tone)"
      @note="(text) => { noteText = text; annotate('note'); }"
      @copy="copySelection"
      @close="closeBubble"
    />
    <!-- 随手记悬浮球 -->
    <button
      v-if="!cover && !backCover"
      ref="fabEl"
      class="pad-fab"
      :class="{ on: padOpen }"
      :style="fabStyle"
      aria-label="打开随手记"
      @pointerdown="fabDown"
      @pointermove="fabMove"
      @pointerup="fabUp"
      @click="togglePad"
    >✎</button>
    <QuickPad
      v-if="padOpen && !cover && !backCover"
      ref="pad"
      :section-id="sectionId"
      :section-title="current?.title || ''"
      :notes="pageNotes"
      @close="padOpen = false"
      @jump="(note: AnnotationRecord) => { closeOverlay(); navigate(note.start.sectionId, note.start); }"
      @remove="removeNote"
      @bookmark="addBookmark"
    />
    <!-- 书签分类弹层：打书签时选分类、写备注 -->
    <BookmarkPicker
      v-if="bookmarkPicker && pendingBookmark"
      :title="pendingBookmark.title"
      :tag="bookmarkDraft.tag"
      :note="bookmarkDraft.note"
      @save="confirmBookmark"
      @cancel="() => { bookmarkPicker = false; pendingBookmark = undefined; }"
    />
    <!-- 右上角书签分类小弹层 -->
    <div v-if="tagMenu" class="block-tag-menu" :style="tagMenuStyle" @mousedown.stop>
      <div class="btm-head">
        <strong>{{ pageTag ? '修改书签分类' : '收进书签' }}</strong>
        <button class="btm-close" aria-label="关闭" @click="tagMenu = null">×</button>
      </div>
      <p class="btm-cur" v-if="pageTag">当前：{{ tagInfo(pageTag).icon }} {{ tagInfo(pageTag).label }}</p>
      <button
        v-for="item in BOOKMARK_TAGS"
        :key="item.key"
        class="btm-tag"
        :class="['btm-' + item.key, { on: pageTag === item.key }]"
        @click="pickPageTag(item.key)"
      >
        <b>{{ item.icon }} {{ item.label }}</b>
        <small>{{ item.hint }}</small>
      </button>
      <input v-model="tagNote" class="btm-note" placeholder="写一句备注（可留空）" />
      <div class="btm-foot">
        <button class="btm-remove" v-if="pageTag" @click="removePageBookmark">取消本页书签</button>
        <span class="btm-hint">点分类即收藏</span>
      </div>
    </div>
    <p v-if="toast" class="reader-toast">{{ toast }}</p>

    <div v-if="menu" class="overlay" :data-window="menu" @click.self="closeOverlay">
      <section
        :class="{ 'qa-dialog': menu === 'qa' }"
        class="navigation-dialog" :data-menu="menu"
        :style="menu === 'products' ? {width:'min(560px, calc(100vw - 32px))'} : undefined"
        role="dialog"
        aria-modal="true"
        :aria-label="menuLabel"
      >
        <div class="dialog-header">
          <div>
            <span class="dialog-eyebrow">星轨编程</span>
            <h2>{{ menuLabel }}</h2>
          </div>
          <button class="dialog-close" aria-label="关闭" @click="closeOverlay">
            <X :size="22" />
          </button>
        </div>
        <VoyageShelf v-if="menu==='bookmarks'||menu==='notes'||menu==='journey'" :mode="menu" :key="menu" @locate="place=>{closeOverlay();navigate(place.sectionId,place)}" @open="openVoyage"/>
        <QaBoard v-if="menu === 'qa'" :current="{ id: sectionId, title: current?.title, group: current?.group }" @navigate="(id: string) => { closeOverlay(); navigate(id); }" />
        <div v-if="menu === 'controls'" id="reader-control-slot"></div>
        <ProductLinks v-if="menu === 'products'" current="genius" style="padding:20px;overflow-y:auto" />
        <div v-if="menu === 'more'" class="more-tools">
          <button @click="openMenu('settings')">阅读设置</button>
          <button @click="openMenu('controls')">翻页设置</button>
          <button @click="menu=null; openPanel('learning')">实验舱</button>
          <button @click="openMenu('products')">谱联产品</button>
        </div>
        <template v-if="menu === 'contents'">
          <div class="pocket-tools"><button @click="router.go('/library/plex-programming/contents')">星轨目录</button><button @click="openMenu('bookmarks')">我的书签</button><button @click="openMenu('notes')">我的笔记</button><button @click="openMenu('journey')">学习进度</button></div>
          <div class="view-tabs">
            <button :class="{ active: mapView }" @click="mapView = true">
              <Compass :size="16" />星域导航</button
            ><button :class="{ active: !mapView }" @click="mapView = false">
              <List :size="16" />全部章节
            </button>
          </div>
          <div class="contents-scroll">
            <button
              class="unit-directory-entry"
              @click="navigate('unit/monty/rules')"
            >
              三扇门挑战 · 游戏规则 →
            </button>
            <StarMap v-if="mapView" :sections="sections" :current="sectionId" :recommended="recommendedSectionId" @navigate="navigate" />
            <div v-if="!mapView || !desktop" class="chapter-directory">
              <section v-for="[group, items] in groups" :key="group">
                <h3>{{ group }}</h3>
                <button
                  v-for="entry in items"
                  :key="entry.id"
                  :class="{ current: entry.id === sectionId }"
                  @click="navigate(entry.id)"
                >
                  {{ entry.title }}<ChevronRight :size="15" />
                </button>
              </section>
            </div>
          </div>
        </template>
        <div v-if="menu === 'settings'" class="settings-sheet">
          <div class="settings-group settings-preview-group">
            <span class="settings-preview-label">预览</span>
            <p class="settings-preview" :style="{fontSize:preferences.fontSize+'px',lineHeight:String(preferences.lineHeight),fontFamily:readerFontFamily,width:({narrow:'70%',standard:'86%',wide:'100%'})[preferences.width],background:dark?'#101c30':'#faf5ea',color:dark?'#ebf3ff':'#232d41',padding:'10px 16px',margin:'0 auto',borderRadius:'10px',boxSizing:'border-box'}">
              沿着星轨，从起点出发。广度优先搜索会先访问邻近的星球，再探索更远的一层。
            </p>
          </div>
          <div class="settings-grid">
            <div class="settings-col">
              <span class="settings-col-label">阅读方式</span>
              <div class="settings-mode settings-mode-col">
                <button
                  :class="{ 'is-on': preferences.mode === 'flip' }"
                  :aria-pressed="preferences.mode === 'flip'"
                  @click="setMode('flip')"
                >
                  <span>翻书模式</span>
                  <small>像看书一样，左右翻页</small>
                </button>
                <button
                  :class="{ 'is-on': preferences.mode === 'study' }"
                  :aria-pressed="preferences.mode === 'study'"
                  @click="setMode('study')"
                >
                  <span>学习模式</span>
                  <small>长页连续滚动，适合做笔记</small>
                </button>
              </div>
              <span class="settings-col-label settings-col-label-plain">沉浸阅读</span>
              <p class="settings-note">收起工具栏与页脚，只留书页 · Esc 退出</p>
              <button
                class="settings-switch"
                aria-label="沉浸阅读"
                :class="{ 'is-on': preferences.immersion }"
                :aria-pressed="preferences.immersion"
                @click="
                  preferences.immersion = !preferences.immersion;
                  updatePreferences();
                "
              >
                <i><em /></i>
                {{ preferences.immersion ? "已开启" : "已关闭" }}
              </button>
            </div>
            <div class="settings-col">
              <span class="settings-col-label">字里行间</span>
              <span class="settings-label">
                字号 <small>{{ preferences.fontSize }} px</small>
              </span>
              <div class="settings-fontsize">
                <button
                  class="step-btn"
                  aria-label="减小字号"
                  :disabled="preferences.fontSize <= 14"
                  @click="
                    preferences.fontSize = Math.max(14, preferences.fontSize - 2);
                    updatePreferences();
                  "
                >
                  A−
                </button>
                <input
                  v-model.number="preferences.fontSize"
                  type="range"
                  min="14"
                  max="26"
                  step="2"
                  aria-label="正文字号"
                  @change="updatePreferences"
                />
                <button
                  class="step-btn"
                  aria-label="增大字号"
                  :disabled="preferences.fontSize >= 26"
                  @click="
                    preferences.fontSize = Math.min(26, preferences.fontSize + 2);
                    updatePreferences();
                  "
                >
                  A+
                </button>
              </div>
              <span class="settings-label">行距</span>
              <div class="settings-seg">
                <button
                  v-for="opt in lineOptions"
                  :key="opt.value"
                  :class="{ 'is-on': preferences.lineHeight === opt.value }"
                  :aria-pressed="preferences.lineHeight === opt.value"
                  @click="
                    preferences.lineHeight = opt.value;
                    updatePreferences();
                  "
                >
                  {{ opt.label }}
                </button>
              </div>
              <span class="settings-label">正文字体</span>
              <div class="settings-seg">
                <button
                  :class="{ 'is-on': preferences.font === 'sans' }"
                  :aria-pressed="preferences.font === 'sans'"
                  @click="
                    preferences.font = 'sans';
                    updatePreferences();
                  "
                >
                  无衬线 · 清爽
                </button>
                <button
                  :class="{ 'is-on': preferences.font === 'serif' }"
                  :aria-pressed="preferences.font === 'serif'"
                  @click="
                    preferences.font = 'serif';
                    updatePreferences();
                  "
                >
                  衬线 · 书卷
                </button>
              </div>
              <span class="settings-label">阅读宽度</span>
              <div class="settings-seg">
                <button
                  v-for="opt in widthOptions"
                  :key="opt.value"
                  :class="{ 'is-on': preferences.width === opt.value }"
                  :aria-pressed="preferences.width === opt.value"
                  @click="
                    preferences.width = opt.value;
                    updatePreferences();
                  "
                >
                  {{ opt.label }}
                </button>
              </div>
            </div>
            <div class="settings-col">
              <span class="settings-col-label">纸面</span>
              <div class="settings-paper settings-paper-col">
                <button
                  :class="{ 'is-on': preferences.theme === 'light' }"
                  :aria-pressed="preferences.theme === 'light'"
                  @click="
                    preferences.theme = 'light';
                    updatePreferences();
                  "
                >
                  <span class="paper-chip" aria-hidden="true">Aa</span>
                  暖白纸面
                </button>
                <button
                  :class="{ 'is-on': preferences.theme === 'dark' }"
                  :aria-pressed="preferences.theme === 'dark'"
                  @click="
                    preferences.theme = 'dark';
                    updatePreferences();
                  "
                >
                  <span class="paper-chip paper-dark" aria-hidden="true">Aa</span>
                  墨夜
                </button>
                <button
                  :class="{ 'is-on': preferences.theme === 'system' }"
                  :aria-pressed="preferences.theme === 'system'"
                  @click="
                    preferences.theme = 'system';
                    updatePreferences();
                  "
                >
                  <span class="paper-chip paper-system" aria-hidden="true" />
                  跟随系统
                </button>
              </div>
              <div class="settings-foot">
                <button class="settings-plain" @click="fullscreen">
                  全屏
                </button>
                <button class="settings-plain" @click="resetPreferences">
                  恢复默认
                </button>
              </div>
            </div>
          </div>
        </div>
        <Journey v-if="menu==='journey'" :current="sectionId" @experiment="id=>{closeOverlay();openVoyage(id)}" @go="(id,blockId)=>returnToRecord({sectionId:id,blockId,offset:0})" @review="closeOverlay();openUnit('progress')" />
        <LearningNotebook
          v-if="menu === 'notes'"
          @navigate="returnToRecord"
          @changed="refreshNotes"
          @rebind="startRebind"
        />
        <section v-if="menu === 'bookmarks'" class="bookmark-panel">
          <div class="bookmark-tools">
            <input v-model="bookmarkQuery" aria-label="搜索书签" placeholder="搜索标题、摘录或备注" />
            <select v-model="bookmarkSort" aria-label="书签排序">
              <option value="recent">最近收藏</option>
              <option value="chapter">按章节</option>
            </select>
            <select v-model="bookmarkGroup" aria-label="书签章节"><option value="">全部章节</option><option v-for="g in [...new Set(sections.filter(s=>bookmarks.some(b=>b.sectionId===s.id)).map(s=>sectionGroup(s.id)))]" :key="g" :value="g">{{g}}</option></select>
            <button class="bookmark-clear" @click="confirmClear">清空</button>
          </div>
          <div class="bookmark-filters">
            <button :class="{ on: bookmarkFilter === '' }" @click="bookmarkFilter = ''">全部</button>
            <button
              v-for="item in BOOKMARK_TAGS"
              :key="item.key"
              :class="['bf-' + item.key, { on: bookmarkFilter === item.key }]"
              @click="bookmarkFilter = item.key"
            >{{ item.icon }} {{ item.label }}</button>
          </div>
          <p v-if="!filteredBookmarks.length" class="bookmark-empty">{{bookmarks.length?'没有符合筛选条件的书签。':'还没有书签。点页面右上角的书签图标收藏当前页。'}}</p>
          <template v-for="[group, marks] in groupedBookmarks" :key="group">
            <h4 class="bookmark-chapter">{{ group }}</h4>
            <article
              v-for="mark in marks"
              :key="bookmarkKey(mark)"
              class="bookmark-item"
              @pointerenter="previewMark(mark)"
              @pointerleave="leavePreview"
              @focus="previewMark(mark)"
              tabindex="0"
              @keydown.enter.self.prevent="bookmarkOpenId=bookmarkOpenId===bookmarkKey(mark)?'':bookmarkKey(mark)"
              @keydown.space.self.prevent="bookmarkOpenId=bookmarkOpenId===bookmarkKey(mark)?'':bookmarkKey(mark)"
              :class="{ open: bookmarkOpenId === bookmarkKey(mark) }"
              @click="bookmarkOpenId = bookmarkOpenId === bookmarkKey(mark) ? '' : bookmarkKey(mark)"
            >
              <div class="bookmark-side">
                <span class="bookmark-badge" :class="'bb-' + tagOf(mark)">{{ tagInfo(tagOf(mark)).icon }}</span>
              </div>
              <div class="bookmark-main">
                <strong class="bookmark-title">{{ mark.title }}</strong>
                <div class="book-sample" v-if="pagePreview && pagePreview.key===bookmarkKey(mark)">
                  <b>{{pagePreview.name}}</b><p>{{pagePreview.line}}</p><p v-if="pagePreview.context">{{pagePreview.context}}</p>
                </div>
                <p class="bookmark-excerpt" v-else-if="mark.excerpt">{{ mark.excerpt }}</p>
                <p class="bookmark-note" v-if="mark.note">{{ mark.note }}</p>
                <small class="bookmark-meta">{{ relativeTime(mark.createdAt) }}</small>
                <div class="bookmark-detail" v-if="bookmarkOpenId === bookmarkKey(mark)">
                  <div v-if="sectionNotes(mark.sectionId).length" class="bookmark-snippets">
                    <button v-for="n in sectionNotes(mark.sectionId)" :key="n.id" class="bookmark-snippet bookmark-preview" @click.stop="returnToRecord(n.start,n.id)">
                      {{scaffoldSummary(n.scaffold)||n.note||n.exact}} ↗
                    </button>
                  </div>
                  <button class="bookmark-go" @click.stop="returnToRecord(mark)">回到原文 →</button>
                  <button class="bookmark-go" @click.stop="removeBookmark(mark)">删除</button>
                </div>
              </div>
            </article>
          </template>
        </section>
      </section>
    </div>
    <div v-if="panel==='learning'" class="learning-tree-overlay" @click.self="closeOverlay">
      <button class="learning-tree-close" aria-label="关闭实验目录" @click="closeOverlay">×</button>
      <LearningHub @voyage="id=>openVoyage(id)" @extended="id=>openVoyage(id,undefined,true)" :section-id="sectionId" @paper="openPaperFromLab" @experiment="openExperiment" />
    </div>
    <FloatingToolWindow v-if="panel && panel!=='learning' && panel!=='graph-experiment'" :title="panelLabel" storage-key="activity-window" :direct-scroll="panel==='chapter-quiz'" mobile-fullscreen @close="closeOverlay">
      <section class="content-dialog movable-activity" :data-window="panel">
        <button
          v-if="
            panelBlock && ['code', 'image', 'expanded'].includes(panel || '')
          "
          class="back-exercises"
          @click="blockNote(panelBlock)"
        >
          为这段代码／图解添加笔记
        </button>
        <CodePanel
          v-if="panel === 'code' && panelSource?.codeExamples[codeIndex]"
          :example="panelSource.codeExamples[codeIndex]"
          @outcome="labOutcome"
          :fold-source-header="panelSource.html.includes('ch12-')"
        />
        <TeachingScene v-if="panel==='teaching'" :key="teachingScene" :scene-id="teachingScene"/>
        <Chapter12Panel v-if="panel === 'chapter12'" :key="chapter12Mode" :mode="chapter12Mode" :section-id="sectionId" @activity="chapterActivity" />
        <ChapterQuiz v-if="panel === 'chapter-quiz'" :key="quizChapter" :chapter="quizChapter" @review="(id: string) => { closeOverlay(); navigate(id); }" />
        <UnitPanel
          v-if="panel === 'unit'"
          :key="unitSection + unitMode"
          :section-id="unitSection"
          :initial-mode="unitMode"
          :current-section-id="sectionId"
          @activity="openLesson"
          @blackboard="openBoard"
          @navigate="(id: string) => { closeOverlay(); navigate(id); }"
        />
        <div v-if="panel === 'term' && term" class="term-sheet">
          <div class="term-head">
            <h2>{{ term.term }}</h2>
            <small>{{ term.english }}</small>
          </div>
          <p class="term-definition">{{ term.definition }}</p>
          <div v-if="term.tip" class="term-tip">
            <span class="term-tip-label">说人话</span>
            <p>{{ term.tip }}</p>
          </div>
          <div v-if="term.keys?.length" class="term-keys">
            <span class="term-tip-label">顺手记</span>
            <kbd v-for="k in term.keys" :key="k">{{ k }}</kbd>
          </div>
          <button v-if="termOrigin?.closest('[data-block]')" class="term-link" @click="annotateTerm">记一笔</button>
          <button class="term-link" @click="navigate(term.sectionId)">
            阅读相关章节 →
          </button>
        </div>
        <H5PPanel v-if="panel === 'activity'" />
        <div v-if="panel === 'image'" class="image-viewer">
          <div class="image-tools" role="group" aria-label="图解缩放">
            <button type="button" aria-label="缩小图解" :disabled="imageZoom <= 100" @click="imageZoom -= 50">−</button>
            <output>{{ imageZoom }}%</output>
            <button type="button" aria-label="放大图解" :disabled="imageZoom >= 350" @click="imageZoom += 50">＋</button>
            <button type="button" @click="imageZoom = 100">适应窗口</button>
          </div>
          <div class="image-viewport" tabindex="0" aria-label="查看图解细节">
            <img :src="imageUrl" :alt="imageAlt" :class="{ fitted: imageZoom === 100 }" :style="{ width: imageZoom + '%' }" />
          </div>
          <p>{{ imageAlt }}</p>
        </div>
        <div
          v-if="panel === 'expanded'"
          class="expanded-viewer leaf-content vp-raw"
          :data-section="expandedSection"
          v-html="expandedHtml"
          @click="clickBook"
        />
      </section>
    </FloatingToolWindow>
    <FloatingToolWindow v-if="boardOpen" v-show="!overlayOpen" :inert="overlayOpen" title="小黑板" class="board-window" storage-key="blackboard-window" mobile-fullscreen @close="closeBoard"><Blackboard :key="boardSection" :section-id="boardSection" /></FloatingToolWindow>

    <div
      v-if="termHover && !panel && !menu"
      ref="termCard" class="term-pop"
      :class="{ below: termHover.below }"
      :style="{ left: termHover.x + 'px', top: termHover.y + 'px' }"
      role="tooltip"
    >
      <div class="term-pop-head">
        <b>{{ termHover.entry.term }}</b>
        <small>{{ termHover.entry.english }}</small>
      </div>
      <p class="term-pop-body">{{ termHover.entry.definition }}</p>
      <div v-if="termHover.entry.tip" class="term-pop-tip">
        {{ termHover.entry.tip }}
      </div>

    </div>
    <Coach v-if="!cover" :section="sectionId" :sections="sections" :notes="notes" :place="locator"
      :blocked="overlayOpen || boardOpen || paperExpanded || frameActive || !!selection || searchOpen"
      @active="coachActive=$event" @saved="loadNotes" @notes="openMenu('notes')" @go="place=>navigate(place.sectionId,place)"/>
    <ReaderControls :settings="menu==='controls'" :blocked="coachActive||overlayOpen||boardOpen||petOpen||paperExpanded" :dictating="dictating" :notice="controlNotice" @command="controlTurn" @fullscreen="fullscreen" @configure="openMenu('controls')" />
  </div>
  <FrameReading v-if="frameActive" :section-id="sectionId" @close="frameActive=false" />
</template>

<style src="./edition/final.css"/>
