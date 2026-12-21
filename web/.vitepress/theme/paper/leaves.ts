import type { Leaf } from '../pagination'

export const chapters = {
  'chapter_array_and_linkedlist/josephus': 'ring',
  'unit/monty/rules': 'doors',
  'unit/lab/dispatch': 'dispatch',
  'chapter_divide_and_conquer/divide_and_conquer': 'merge',
} as const
export const expeditions = {
  'chapter_preface/suggestions': 'guide',
  'chapter_introduction/algorithms_are_everywhere': 'order',
  'chapter_computational_complexity/time_complexity': 'growth',
  'chapter_data_structure/basic_data_types': 'types',
  'chapter_array_and_linkedlist/list': 'insert',
  'chapter_stack_and_queue/stack': 'dock',
  'chapter_hashing/hash_collision': 'bucket',
  'chapter_tree/binary_tree_traversal': 'atlas',
  'chapter_heap/heap': 'heap',
  'chapter_graph/graph_traversal': 'graph',
  'chapter_searching/binary_search_edge': 'edge',
  'chapter_sorting/insertion_sort': 'sort',
  'chapter_divide_and_conquer/hanota_problem': 'tower',
  'chapter_backtracking/backtracking_algorithm': 'undo',
  'chapter_dynamic_programming/intro_to_dynamic_programming': 'steps',
  'chapter_greedy/greedy_algorithm': 'mint',
  'chapter_appendix/terminology': 'terms',
} as const
export type FieldKind = typeof expeditions[keyof typeof expeditions]
const all = {...chapters,...expeditions}
export type PaperKind = typeof all[keyof typeof all]
export const names = {ring:'约瑟夫环', doors:'三门问题', dispatch:'星际配送', merge:'星舰分治',
  guide:'怎样读这本书',
  order:'一份着陆指令',
  growth:'对半与逐个',
  types:'遥测数据的类型',
  insert:'挪动还是改连线',
  dock:'栈与队列',
  bucket:'同一个桶',
  atlas:'二叉树遍历',
  heap:'新来的最大值',
  graph:'广度与深度',
  edge:'第一个目标',
  sort:'插入排序',
  tower:'汉诺塔',
  undo:'回到岔路口',
  steps:'登上第五阶',
  mint:'先拿大的？',
  terms:'从动作查术语',
}
export function paperFor(id: string): PaperKind | undefined {
  return Object.hasOwn(all,id) ? all[id as keyof typeof all] : undefined
}

// The turning leaves contain only print. A single live stage spans the
// opening at rest, so PageFlip can clone either leaf without cloning a
// WebGL canvas, keyboard target or running experiment.
export function withPaper(id: string, pages: Leaf[], facing: boolean): Leaf[] {
  const kind = paperFor(id)
  if (!kind) return pages
  const print = (right: boolean): Leaf => {
    const blockId = 'paper-' + kind + (right ? '-verso' : '')
    const html = `<div class="fold-print" data-block="${blockId}" aria-hidden="true"><strong>${names[kind]}</strong><div></div></div>`
    return {blockId, offset:0, spreadStart: !right, paper:kind, html}
  }
  return [print(false), ...(facing ? [print(true)] : []), ...pages]
}
