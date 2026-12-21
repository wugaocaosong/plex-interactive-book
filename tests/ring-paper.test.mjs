import test from 'node:test'
import assert from 'node:assert/strict'
import {crew, total, ringAt, restoreRing} from '../web/.vitepress/theme/paper/ring-state.ts'

test('every third count leaves the ring, ending with astronaut 4', () => {
  const order = [3,6,2,7,5,1]
  for(let i=0;i<total;i++){
    const state=ringAt(i)
    assert.equal(state.target,order[Math.floor(i/3)])
    assert.deepEqual(state.gone,order.slice(0,Math.floor(i/3)))
    assert.deepEqual(state.alive,crew.filter(n=>!state.gone.includes(n)))
    assert.equal(state.next,ringAt(i+1).last)
  }
  assert.deepEqual(ringAt(total).alive,[4])
  assert.equal(ringAt(total).finished,true)
  assert.deepEqual(ringAt(0).alive,[1,2,3,4,5,6,7])
})

test('partial ring checkpoints survive reload, invalid steps and stale predictions do not',()=>{
  for(const entry of [null, {}, 'junk', {step:-1}, {step:total+1}, {step:1.25}, {step:'3'}]){
    assert.deepEqual(restoreRing(entry),{step:0,pick:0})
  }
  assert.deepEqual(restoreRing({step:2,pick:3}),{step:2,pick:3})
  assert.deepEqual(restoreRing({step:3,pick:3}),{step:3,pick:0})
  assert.deepEqual(restoreRing({step:total,pick:4}),{step:total,pick:0})
})
