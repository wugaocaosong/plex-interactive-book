import { routes, stations } from './dispatch-state.ts'

// Printed artwork and the flat chart share a single, deterministic pen plot.
function pen(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
}
const random = pen(274)
const series = (n: number, fn: (i: number) => string) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const engraving = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)} `

export const starDots = series(286, () => {
  const x = random() * 600, y = random() * 680, r = .26 + random() ** 5 * 1.1
  return `M${engraving(x, y)}h${r.toFixed(1)}`
})
export const craters = series(95, () => {
  const t = random() * 6.28, d = Math.sqrt(random()), r = 1 + random() ** 4 * 20
  const cx = Math.cos(t) * d * 330, cy = Math.sin(t) * d * 292
  return series(3, i => {
    const a = (r + i * 2).toFixed(1), b = ((r + i * 2) * (1 - .72 * d)).toFixed(1)
    return `M${engraving(cx-r, cy+i*1.2)}a${a} ${b} -33 1 1 ${a} ${b}`
  })
})
export const mountains = series(31, i => {
  return series(106, j => {
    const x = j * 6
    const h = Math.max(95 - Math.abs(x - 23) * .77, 54 - Math.abs(x - 120) * .83,
      54 - Math.abs(x - 420) * .29, 37 - Math.abs(x - 530) * .65, 0)
    return (j ? 'L' : 'M') + engraving(x, 123 - h * (1 - i / 35) + i * .75 + Math.sin(.17*x) * 3 + random() * 3)
  })
})

// A stack of fly-leaves with gently undulating edges and fine topographic ink.
export function contour(u: number, v: number, layer: number) {
  const lobes = Math.sin(Math.PI * u) ** .59
  const flank = (v - .5) * 2
  const ripple = Math.sin(u * 19 + v * 2 + layer * .62) * 19 + Math.cos(v * 9 - u * 33) * 6
  const width = lobes * (158 + Math.sin(u * 15) * 15) + 10
  const x = 9 + 960 * u + flank * width * .30 + 26 * layer * Math.cos(u * 14)
  const y = 621 - 542 * u + flank * width * .80 + ripple + (layer - 1) * 31 * lobes
  const z = 48 + 9 * Math.cos(u * 19 + v * 2) + 4 * Math.sin(u * 36 - v * 9) - 16 * layer
  return { x, y, z }
}
export const sheets = [2, 1, 0].map(layer => {
  const side = (v: number) => series(65, i => {
    const p = contour((v ? 64 - i : i) / 64, v, layer)
    return engraving(p.x, p.y)
  })
  return 'M' + side(0) + side(1) + 'Z'
})
export const hatch = series(31, i => {
  return 'M' + series(65, j => {
    const p = contour(j / 64, i / 30, 0)
    return engraving(p.x, p.y)
  })
})
export const arcs = routes.map(([a, b, x1, y1, x2, y2]) => {
  const from = stations[a], to = stations[b]
  return `M${from.x} ${from.y} C${x1} ${y1} ${x2} ${y2} ${to.x} ${to.y}`
})
