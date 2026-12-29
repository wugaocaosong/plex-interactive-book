import {test} from 'node:test'
import assert from 'node:assert/strict'
import {reelStops,stopTime,elapsedFor,stamp} from '../web/.vitepress/theme/paper/reel.ts'
test('the three minute presentation exposes 11 unique, directly addressable scenes',()=>{
  assert.equal(stopTime,180)
  assert.equal(new Set(reelStops.map(s=>s.key)).size,11)
  assert.deepEqual(reelStops.map((_,i)=>stamp(elapsedFor(i,0))),['00:00','00:12','00:25','00:40','01:00','01:20','01:40','02:00','02:20','02:40','02:55'])
  assert.equal(stamp(elapsedFor(10,60)),'03:00')
  assert.equal(elapsedFor(3,-10),40)
})