import test from 'node:test'
import assert from 'node:assert/strict'
import { cargoAt, missions, lastStep, readMission } from '../web/.vitepress/theme/paper/merge-state.ts'

test('paper shuttle splits, compares and merges a real pair of runs', () => {
  const picks = Array.from({length:6}, (_, i) => {
    const {values, expected} = cargoAt(0, i+2)
    return values[expected]
  })
  assert.deepEqual(picks, [2, 3, 2, 3, 5, 7])
  const {left, right, output} = cargoAt(0, 4)
  assert.deepEqual([left, right, output], [[1, 0], [3, 2], []])
})

test('all missions conserve all four crates and output a sorted supply line', () => {
  missions.forEach((values, mission) => {
    for (let step = 0; step <= lastStep; step++) {
      const {left, right, output, options, expected} = cargoAt(mission, step)
      assert.deepEqual([...left, ...right, ...output].sort(), [0,1,2,3])
      assert.equal(output.length, Math.max(0, step - 4))
      if (step >= 2 && step < lastStep) {
        assert.equal(values[expected], Math.min(...options.map(i => values[i])))
      } else assert.equal(options.length, 0)
      if (step === lastStep) {
        assert.deepEqual(output.map(i => values[i]), values.slice().sort((a,b) => a-b))
      }
    }
  })
})

test('restore only an existing step and mission without autoplay', () => {
  assert.deepEqual(readMission('{"step":4,"mission":2,"playing":true}'), {step:4, mission:2})
  for (const bad of [null, '{', '{"mission":-1,"step":1}', '{"mission":0,"step":9}', '{"mission":0,"step":2.5}']) {
    assert.deepEqual(readMission(bad), {step:0, mission:0})
  }
})
