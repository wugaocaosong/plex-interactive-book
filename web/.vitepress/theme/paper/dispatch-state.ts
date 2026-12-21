// Layout coordinates belong to a 1000 × 680 chart, in reading order from the lab.
// 瑶光 and 摇光 are two separate destinations in route_planner.py.
export const stations = [
  { name: '总站', parcels: 12, x: 211, y: 496, radius: 97 },
  { name: '天枢', parcels: 5, x: 338, y: 253, radius: 53 },
  { name: '望舒', parcels: 8, x: 471, y: 333, radius: 70 },
  { name: '瑶光', parcels: 3, x: 514, y: 168, radius: 56 },
  { name: '开阳', parcels: 9, x: 754, y: 231, radius: 68 },
  { name: '玉衡', parcels: 6, x: 702, y: 112, radius: 43 },
  { name: '天璇', parcels: 4, x: 671, y: 467, radius: 55 },
  { name: '摇光', parcels: 7, x: 904, y: 362, radius: 43 },
]
// Two control points per route keep the 5–7 bypass clear of 开阳.
export const routes = [
  [0, 1, 194, 389, 235, 256], [0, 2, 295, 358, 356, 391],
  [1, 3, 417, 248, 461, 246], [2, 3, 542, 273, 453, 258],
  [2, 4, 551, 269, 616, 230], [3, 5, 625, 166, 664, 171],
  [4, 5, 759, 175, 681, 172], [4, 6, 821, 372, 701, 326],
  [5, 7, 926, 107, 965, 198], [6, 7, 794, 477, 771, 366],
]

const graph = stations.map(() => [] as number[])
for (const [a, b] of routes) {
  graph[a].push(b)
  graph[b].push(a)
}

// One breadth-first search gives both the hop count and one valid shortest
// route per destination. The priority list itself is NOT a series of edges.
export const paths: number[][] = stations.map(() => [])
paths[0] = [0]
const queue = [0]
for (const here of queue) {
  for (const next of graph[here]) {
    if (paths[next].length) continue
    paths[next] = [...paths[here], next]
    queue.push(next)
  }
}
export const hops = paths.map(path => path.length - 1)
export const order = stations.map((_, i) => i).sort((a, b) =>
  stations[b].parcels - stations[a].parcels || hops[a] - hops[b],
)
export const waves = Array.from({ length: Math.max(...hops) + 1 }, (_, level) =>
  queue.filter(node => hops[node] === level),
)
export type Mode = 'bfs' | 'order'
export const lastStep = (mode: Mode) => (mode === 'bfs' ? waves : order).length - 1
export function atStep(mode: Mode, step: number) {
  const selected = mode === 'bfs' ? waves[step][0] : order[step || 1]
  return { mode, step, selected }
}

export function restoreDispatch(value?: unknown) {
  const stored = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>
  const mode = stored.mode === 'bfs' ? 'bfs' : 'order'
  function numberIn(key: string, min: number, max: number, fallback: number) {
    const v = stored[key]
    return typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : fallback
  }
  const state = atStep(mode, numberIn('step', 0, lastStep(mode), 0))
  const selected = numberIn('selected', 0, stations.length - 1, state.selected)
  if (mode === 'order' || waves[state.step].includes(selected)) state.selected = selected
  return {
    ...state,
    zoom: numberIn('zoom', -3, 3, 0),
    turn: numberIn('turn', -3, 3, 0),
  }
}

export type DispatchState = ReturnType<typeof restoreDispatch>
export function routeLights({ mode, step, selected }: DispatchState) {
  const path = paths[selected]
  return routes.map(([a, b]) => {
    if (mode === 'order') return path.includes(a) && path.includes(b)
    return hops[b] === step
  })
}

// Use the same projected chart coordinates for focus targets and the 2D
// fallback. Only the paper itself rotates, so labels always stay upright.
export function chartTransform(turn: number, zoom: number, unfold: number) {
  const angle = turn * .051
  const scale = (1 + zoom * .038) * (1 - Math.abs(turn) * .014)
  const cos = scale * Math.cos(angle)
  const sin = scale * Math.sin(angle)
  const a = cos * unfold, b = sin * .76 * unfold, c = -sin * 1.3 * unfold, d = cos
  const e = 400 + (146 + Math.max(0, turn) * 6) * unfold - 546 * a - 325 * c
  const f = 325 + (1 - unfold) * 39 - 546 * b - 325 * d + Math.max(0, zoom) * 4
  const project = (x: number, y: number) => ({ x: x * a + y * c + e, y: x * b + y * d + f })
  return { a, b, c, d, e, f, project }
}
