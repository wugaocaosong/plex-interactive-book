import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lightPuzzle, lightState, neighbours, nextSignal, sky } from '../web/.vitepress/theme/pet-puzzle.ts'

test('the star map links only orthogonal neighbours, including on the edges', () => {
  assert.deepEqual(neighbours(0), [0, 1, 3])
  assert.deepEqual(neighbours(5), [2, 4, 5, 8])
  assert.deepEqual(neighbours(4), [1, 3, 4, 5, 7])
})

test('Xiao E can guide the reader to a fully lit sky from every possible position', () => {
  const seen = new Set()
  for (let mask = 0; mask < 2 ** sky.length; mask++) {
    const puzzle = sky.flatMap((_, i) => (mask & (1 << i)) ? [i] : [])
    const moves = [1, 1, 5, 8]
    let state = lightState(puzzle, moves)
    seen.add(state.lit.join())
    for (let step = 0; step < sky.length && !state.lit.every(Boolean); step++) {
      assert.ok(state.hint >= 0 && state.hint < sky.length)
      moves.push(state.hint)
      state = lightState(puzzle, moves)
    }
    assert.ok(state.lit.every(Boolean))
    assert.equal(state.hint, undefined)
  }
  assert.equal(seen.size, 512)
})

test('rounds start unsolved and successive relay signals are distinct', () => {
  for (let i = 0; i < sky.length; i++) {
    const puzzle = lightPuzzle(i + 1)
    assert.equal(new Set(puzzle).size, i + 1)
    assert.ok(!lightState(puzzle, []).lit.every(Boolean))
    const signal = nextSignal(i)
    assert.ok(signal !== i && sky[signal])
  }
})
