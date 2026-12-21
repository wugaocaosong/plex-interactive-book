import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  atStep, chartTransform, hops, lastStep, order, paths, routes, restoreDispatch, routeLights, stations, waves,
} from '../web/.vitepress/theme/paper/dispatch-state.ts'

test('dispatch reproduces the eight stations, ten connections and parcel counts from the lab', () => {
  const source = readFileSync(new URL('../content/learning/route-lab/route_planner.py', import.meta.url), 'utf8')
  const data = key => JSON.parse(source.match(new RegExp('^' + key + ' = (.*)$', 'm'))[1])
  assert.deepEqual(stations.map(s => s.name), data('STATIONS'))
  assert.deepEqual(stations.map(s => s.parcels), data('PACKAGES'))
  assert.deepEqual(routes.map(pair => pair.slice(0, 2)), data('ROUTES'))
})

test('BFS marks only the current frontier, priority paths use real edges from the depot', () => {
  assert.deepEqual(hops, [0, 1, 1, 2, 2, 3, 3, 4])
  assert.deepEqual(waves, [[0], [1,2], [3,4], [5,6], [7]])
  assert.deepEqual(order, [0, 4, 2, 7, 5, 1, 6, 3])
  assert.equal(lastStep('order'), 7)
  assert.equal(lastStep('bfs'), 4)
  const preview = restoreDispatch()
  assert.deepEqual(paths[preview.selected], [0, 2, 4])
  for (const selected of order) {
    const lit = routeLights({ ...preview, selected })
    const path = paths[selected]
    const expected = path.slice(1).map((id, i) => [path[i], id])
    assert.deepEqual(routes.filter((_, i) => lit[i]).map(edge => edge.slice(0, 2)), expected)
    assert.equal(path[0], 0)
    assert.equal(path.at(-1), selected)
  }
  for (let step = 0; step <= lastStep('bfs'); step++) {
    const lit = routeLights({ ...preview, ...atStep('bfs', step) })
    assert.deepEqual(lit, routes.map(([, to]) => step > 0 && waves[step].includes(to)))
  }
})

test('restore never autoplays and never selects a station outside the active BFS layer', () => {
  const state = { ...atStep('bfs', 2), selected: 4, turn: -2, zoom: 3 }
  assert.deepEqual(restoreDispatch({ ...state, playing: true }), state)
  assert.equal(restoreDispatch({ ...state, selected: 7 }).selected, 3)
  assert.deepEqual(restoreDispatch({ step: -1, mode: 'bad', selected: 8, turn: 4, zoom: .7 }), restoreDispatch())
})

test('every port center stays on the chart at full zoom and rotation', () => {
  for (let turn = -3; turn <= 3; turn++) {
    for (let zoom = -3; zoom <= 3; zoom++) {
      const { project } = chartTransform(turn, zoom, 1)
      for (const s of stations) {
        const { x, y } = project(s.x, s.y)
        assert.ok(x > 0 && x < 1000 && y > 0 && y < 680, s.name)
      }
    }
  }
})
