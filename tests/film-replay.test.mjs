import test from 'node:test'
import assert from 'node:assert/strict'
import {append,move,round} from '../web/.vitepress/theme/voyage/timeline.ts'
import {ringFrames,routeFrames,variables} from '../web/.vitepress/theme/voyage/chronicle.ts'
import {hashAction,hashInitial} from '../web/.vitepress/theme/voyage/discovery.ts'
import {liftStart,liftMove} from '../web/.vitepress/theme/voyage/workshop.ts'

test('replay preserves undo branches and does not change the learner cursor',()=>{
 const run=round(6)
 const play=action=>append(run,hashAction(run.frames[run.pos]?.state||hashInitial(),action))
 play('clear');play('next')
 move(run,-1)
 const previous=structuredClone(run)
 const first=routeFrames(run)
 assert.equal(first.cursor,1)
 assert.deepEqual(first.frames.map(f=>f.source),[0,1,2])
 assert.deepEqual(run,previous)
 play('mark');play('next')
 const second=routeFrames(run)
 assert.deepEqual(second.frames.map(f=>f.source),[0,1,3,4])
 assert.equal(variables(second,second.frames[1]).table[2],null)
 assert.equal(variables(second,second.frames[2]).table[2],'×')
 assert.equal(run.pos,3)
})
test('rotation replay exposes actual tree heights, root and search path',()=>{
 const run=round(7)
 const turn=liftMove(liftStart(0),'left',0)
 append(run,turn)
 append(run,liftMove(turn.state,'search',0))
 const record=routeFrames(run)
 const data=record.frames.map(f=>variables(record,f))
 assert.deepEqual(data.map(d=>d.height),[3,2,2])
 assert.equal(data[1].root,20)
 assert.deepEqual(data[2].path,[20,30])
})
test('time machine uses the original crew order and correct count at each boarding',()=>{
 const record=ringFrames(18)
 assert.equal(record.frames.length,19)
 const every=record.frames.map(f=>variables(record,f))
 assert.deepEqual(every[18].gone,[3,6,2,7,5,1])
 assert.deepEqual(every[18].alive,[4])
 assert.equal(every[2].alive.length,7)
 assert.equal(every[3].alive.length,6)
 assert.equal(every[17].count,17)
})
