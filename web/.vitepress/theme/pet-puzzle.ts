export const sky = ['左上', '上方', '右上', '左侧', '中央', '右侧', '左下', '下方', '右下']

export function neighbours(index: number) {
  return sky.map((_, i) => i).filter(i =>
    Math.abs(i % 3 - index % 3) + Math.abs(Math.floor(i / 3) - Math.floor(index / 3)) <= 1)
}

// Generate from the solved sky. A second tap on the same star cancels
// the first one, so the outstanding taps also give a valid next hint.
export function lightPuzzle(size: number) {
  const candidates = sky.map((_, i) => i)
  return Array.from({ length: Math.min(size, sky.length) }, () =>
    candidates.splice(Math.floor(Math.random() * candidates.length), 1)[0])
}

export function lightState(puzzle: number[], history: number[]) {
  const taps = new Set(puzzle)
  for (const star of history) {
    if (!taps.delete(star)) taps.add(star)
  }
  const lit = sky.map(() => true)
  for (const star of taps) {
    for (const i of neighbours(star)) lit[i] = !lit[i]
  }
  return { lit, hint: [...taps][0] }
}

export function nextSignal(previous?: number) {
  const choices = sky.map((_, i) => i).filter(i => i !== previous)
  return choices[Math.floor(Math.random() * choices.length)]
}
