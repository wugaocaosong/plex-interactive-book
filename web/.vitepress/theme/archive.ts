import { readStore, saveStore } from './storage'
export const worlds = [
  {
    title: '三扇舱门',
    color: '#64cfff',
    story: '月球基地仅有一扇门藏着能源核心。先选一扇门，小 E 知道答案，会在其余门中随机打开一扇空门。',
    tasks: ['选择舱门', '决定是否换门', '观测一万次', '编写模拟程序'],
    hints: [
      '每扇门一开始都有 1/3 的机会。',
      '我一定会避开核心。猜错第一扇时，换门会怎样？',
      '换门恰好在初选错误时成功。拖动倍率到一万次，观察比例。',
      '统计核心位置与初选门 first 不同的轮数。',
    ],
  },
  {
    title: '最后的席位',
    color: '#ffd477',
    story: '救援舱只剩一个席位。从 1 号开始顺时针报数，报到指定数字的人退出，下一人从 1 重新开始。',
    tasks: ['设置报数规则', '手动报数', '重连座位', '预测幸存者'],
    hints: [
      '改变报数间隔，看看最后留下的人会不会改变。',
      '依次点击亮起的座位。退出者的前驱要指向谁？',
      '点击退出者的下一位，跳过空椅，重新接好环。',
      '索引从 0 开始，每次删除 (起点 + 间隔 − 1) % 人数 处的元素。',
    ],
  },
  {
    title: '星际配送',
    color: '#60ffeb',
    story: '补给船失联了。冰星 A 到绿洲 C 的直航中断，试试从沙星 B 中转。',
    tasks: [
      '修复航线',
      '重建通信',
      '雷达逐层扫描',
      '无人机深入探索',
      '规划低耗路线',
      '编写飞行程序',
      '送达补给',
    ],
    hints: [
      '从 B 拖向 C，或依次点击两颗星球。',
      '双向航线在矩阵里有两个对称的 1。补全 B 和 C 的记录。',
      '新发现的星球排到队尾。下一颗应从队首取出。',
      '先沿编号靠前的邻居深入，走到尽头再回退。',
      '每段航线的数字代表能耗。经过的星球少，耗能一定少吗？',
      '从起点出发，优先扩展累计能耗最小的路线。',
      '确认飞行程序生成的航线，再启动引擎。',
    ],
  },
  {
    title: '能源危机',
    color: '#dd99ff',
    story: '星舰反应堆离线。机械臂只能处理单个能量块，先把模块对半拆开，再按能量从小到大归并。',
    tasks: ['拆分模块', '递归至单块', '归并子模块', '重启反应堆'],
    hints: [
      '点击整组模块，对半拆成两组。',
      '继续点击每一组，长度为 1 时递归返回。',
      '先合并左右两对，再比较两组最前面的数，每次取较小的一个。',
      '检查能量是否递增，再把完整模块送回核心。',
    ],
  },
]
export const labels = 'ABCDE'
export const coords = [
  [17, 32],
  [49, 69],
  [82, 28],
  [29, 77],
  [62, 22],
]
export const links: [[number, number, number], ...[number, number, number][]] = [
  [0, 1, 2],
  [1, 2, 2],
  [0, 3, 1],
  [3, 2, 6],
  [1, 4, 1],
  [4, 2, 4],
]
export function neighbors(i: number) {
  return links.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : [])).sort((a, b) => a - b)
}
export function traverse(depth: boolean) {
  const order: number[] = [],
    frames: number[][] = [],
    queue = [0]
  while (queue.length) {
    frames.push(queue.slice())
    const node = queue.shift()!
    order.push(node)
    const next = neighbors(node).filter((n) => !order.includes(n))
    if (depth) {
      // A newly reached neighbor can be pending lower down the DFS stack.
      for (const n of next) if (queue.includes(n)) queue.splice(queue.indexOf(n), 1)
      queue.unshift(...next)
    } else queue.push(...next.filter((n) => !queue.includes(n)))
  }
  return { order, frames }
}
export function cost(path: number[]) {
  return path
    .slice(1)
    .reduce(
      (sum, n, i) =>
        sum +
        (links.find(([a, b]) => (a === n && b === path[i]) || (b === n && a === path[i]))?.[2] ?? Infinity),
      0,
    )
}
export function exits(seats: number[], start: number, k: number) {
  const ring = seats.slice(),
    out: number[] = []
  while (ring.length > 1) {
    start = (start + k - 1) % ring.length
    out.push(...ring.splice(start, 1))
  }
  return [...out, ...ring]
}
export function sample(n: number) {
  let switched = 0
  for (let i = 0; i < n; i++) if (Math.floor(Math.random() * 3) !== 0) switched++
  return switched
}
export function initial() {
  return {
    step: 0,
    achieved: 0,
    entries: [] as string[],
    updates: 0,
    draft: '',
    runs: 0,
    prize: Math.floor(Math.random() * 3),
    pick: -1,
    empty: -1,
    last: -1,
    count: 0,
    wins: 0,
    scale: 2,
    seats: [1, 2, 3, 4, 5, 6, 7],
    cursor: 0,
    k: 3,
    tally: 0,
    removed: 0,
    prediction: 1,
    sequence: [] as number[],
    matrix: [0, 0],
    scan: [] as number[],
    bfs: '',
    dfs: '',
    path: [0],
    flight: [] as number[],
    groups: [[8, 3, 6, 1]],
    merged: [] as number[],
    pair: 0,
    stack: ['[8,3,6,1]'],
  }
}
export type RecordState = ReturnType<typeof initial>
export function loadArchive() {
  return worlds.map((_, i) => ({ ...initial(), ...readStore('archive:v1:' + i, {} as Partial<RecordState>) }))
}
export function persist(i: number, state: RecordState) {
  state.updates = Date.now()
  saveStore('archive:v1:' + i, state)
}
export const starters = [
  `def solve(cores, first):
    # cores 是各轮核心所在的门，first 是初选门
    return sum(door != first for door in cores)`,
  '',
  `from heapq import heappop, heappush

def solve(edges, start, end):
    # 双向航线，能耗非负。不可达时返回空字符串
    graph = {}
    for a, b, cost in edges:
        graph.setdefault(a, []).append((b, cost))
        graph.setdefault(b, []).append((a, cost))
    queue = [(0, start, start)]
    seen = set()
    while queue:
        energy, here, path = heappop(queue)
        if here in seen:
            continue
        if here == end:
            return path
        seen.add(here)
        for dest, cost in graph.get(here, []):
            heappush(queue, (energy + cost, dest, path + dest))
    return ""`,
]
export function terminalCases(index:number){
  if(index===0){
    const cores=Array.from({length:10000},()=>1+Math.floor(Math.random()*3))
    return [
      {args:[[],1],expected:0},
      {args:[[1,2,2,3],2],expected:2},
      {args:[[3,2,1,2],3],expected:3},
      {args:[cores,1],expected:cores.filter(x=>x!==1).length}
    ]
  }
  return [
    {args:[[], 'B','B'],expected:'B'},
    {args:[[ ['B','C',1] ],'A','C'],expected:''},
    {args:[[ ['A','B',8],['A','D',1],['B','D',2] ],'B','A'],expected:'BDA'},
    {args:[links.map(([a,b,w])=>[labels[a],labels[b],w]),'A','C'],expected:'ABC'}
  ]
}
