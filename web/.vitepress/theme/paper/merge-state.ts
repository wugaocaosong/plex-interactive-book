export const missions = [[7, 2, 5, 3], [9, 6, 8, 1], [4, 1, 7, 6], [8, 3, 9, 2]] as const
export const lastStep = 8

export function readMission(raw: string | null) {
  try {
    const { mission, step } = JSON.parse(raw || 'null')
    if (Number.isInteger(mission) && mission >= 0 && mission < missions.length &&
        Number.isInteger(step) && step >= 0 && step <= lastStep) {
      return { mission: Number(mission), step: Number(step) }
    }
  } catch { /* A missing or incomplete save starts at the first supply line. */ }
  return { mission: 0, step: 0 }
}

// Stable crate identities are their original indices. Even the two small
// runs are built by comparing their heads, not by sorting the whole array.
export function cargoAt(mission: number, step: number) {
  const values = missions[mission]
  const before = (a: number, b: number) => values[a] <= values[b]
  const pair = (a: number) => before(a, a + 1) ? [a, a + 1] : [a + 1, a]
  const left = step < 3 ? [0, 1] : pair(0)
  const right = step < 4 ? [2, 3] : pair(2)
  const output: number[] = []
  for (let n = 4; n < step; n++) {
    const fromLeft = !right.length || (left.length && before(left[0], right[0]))
    const selected = (fromLeft ? left : right).shift()
    if (selected !== undefined) output.push(selected)
  }
  const options = step < 2 ? [] : step === 2 ? left : step === 3 ? right :
    [left[0], right[0]].filter(index => index !== undefined)
  const expected = options.length === 2 && !before(options[0], options[1]) ? options[1] : options[0]
  return { values, left, right, output, options, expected }
}
