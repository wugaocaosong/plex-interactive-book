export interface ReadingLocator {
  bookId?: string;
  sectionId: string;
  blockId: string;
  offset: number;
  contentVersion?: string;
}
export interface BookSection {
  id: string;
  title: string;
  kind: string;
  group: string;
  route: string;
  sourcePath: string | null;
  sourceCommit: string | null;
  activityId?: string;
}
export interface BookManifest {
  title: string;
  subtitle: string;
  version: string;
  sourceCommit: string;
  pages: BookSection[];
}
export interface CodeVariant {
  sourceOrigin?: "authored";
  language: string;
  snippet: string;
  fullSource: string;
  sourcePath: string;
  sourceUrl: string;
  extraction: string;
  runnable: boolean;
}
export interface CodeExample {
  legacyDraftKey?: string;
  labKey?: string;
  id: string;
  file: string;
  className: string;
  functionName: string;
  variants: CodeVariant[];
}
export interface BookPage extends BookSection {
  html: string;
  codeExamples: CodeExample[];
  animations: { src: string; alt: string; caption?: string }[][];
  blockAliases?: Record<string, string>;
  contentVersion?: string;
}
export interface ActivityRecord {
  questionScores?: number[];
  contentId: string;
  contentPath: string;
  version: string;
  state?: unknown;
  score?: number;
  maxScore?: number;
  completed?: boolean;
}
export interface SavedBookmark extends ReadingLocator {
  id?:string;groupId?:string;tags?:string[];importance?:string;createdAt?:string;
  title: string;
  /** 定位处正文摘录，便于在书签列表里辨认 */
  excerpt?: string;
  /** 书签分类（三分类） */
  tag?: BookmarkTag;
  /** 打书签时写的一句备注 */
  note?: string;
}
export interface SearchEntry {
  id: string;
  title: string;
  group: string;
  text: string;
  blocks: { blockId: string; text: string }[];
}
export interface ReaderPreferences {
  labLevel: "basic" | "advanced" | "challenge";
  font: "sans" | "serif";
  immersion: boolean;
  customWidth?: Partial<Record<"flip" | "study", number>>;
  galaxySimple?: boolean;
  mode: "flip" | "study";
  fontSize: number;
  lineHeight: number;
  theme: "light" | "dark" | "system";
  width: "narrow" | "standard" | "wide";
  split: number;
}
export type MarkColor = "yellow" | "green" | "blue" | "pink" | "violet";

/** 结构化学习笔记的固定栏目（笔记脚手架） */
export interface NoteScaffold {
  core: string; analogy: string; doubt: string; example: string; restate: string;
}
export const BLANK_SCAFFOLD: NoteScaffold = {
  core: "", analogy: "", doubt: "", example: "", restate: "",
};
export const SCAFFOLD_FIELDS: { key: keyof NoteScaffold; label: string; hint: string }[] = [
  { key: "core", label: "核心概念提炼", hint: "这一页最重要的概念，用一两句话说清" },
  { key: "analogy", label: "我的理解 / 类比", hint: "像查字典、整理扑克牌…它让你想到什么" },
  { key: "doubt", label: "遇到的困惑", hint: "哪里还没想通？写下来等弄懂" },
  { key: "example", label: "新想到的例子 / 迁移想法", hint: "生活里还有哪里用到了它" },
  { key: "restate", label: "自我检测", hint: "我能不能用自己的话复述一遍？" },
];
/** 书签分类：重点掌握 / 存疑待查 / 拓展思考 */
export type BookmarkTag = "mastered" | "doubt" | "extend";
export const BOOKMARK_TAGS: {
  key: BookmarkTag; label: string; icon: string; hint: string;
}[] = [
  { key: "mastered", label: "重点掌握", icon: "✅", hint: "核心概念、必背知识点" },
  { key: "doubt", label: "存疑待查", icon: "❓", hint: "看不懂、有疑问的内容" },
  { key: "extend", label: "拓展思考", icon: "⭐", hint: "感兴趣、想延伸探究的内容" },
];

export interface AnnotationRecord {
  id: string;
  sectionId: string;
  kind: "highlight" | "underline" | "note";
  /** 标记颜色；旧的批注没有这个字段，按黄色处理 */
  color?: MarkColor;
  /** 结构化学习笔记（页面笔记脚手架） */
  scaffold?: NoteScaffold;
  start: ReadingLocator;
  end: ReadingLocator;
  exact: string;
  prefix: string;
  suffix: string;
  note: string;
  status: "located" | "orphan";
  createdAt: string;
  updatedAt: string;
  blockNote?: boolean;
}
export interface ExerciseDefinition {
  serverRef?: string;
  id: string;
  group: string;
  title: string;
  kind: string;
  sectionId: string;
  description: string;
  starter: string;
  solution: string;
  hints: string[];
  tests: { args: unknown[]; expected: unknown }[];
}
export interface ExerciseAttempt {
  exerciseId: string;
  hints: number;
  results: TestResult[];
  updatedAt: string;
}
export interface TestResult {
  input: unknown;
  expected: unknown;
  actual: unknown;
  passed: boolean;
  error?: string;
}
export interface Diagnostic {
  message: string;
  line?: number;
  column?: number;
  filename?: string;
}
