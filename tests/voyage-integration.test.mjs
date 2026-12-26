import test from 'node:test'
import assert from 'node:assert/strict'
import {round,append,move,report,jump,saveResult,statistics,validRound,validRecord} from '../web/.vitepress/theme/voyage/timeline.ts'
import {initRescue,rescueMove,routeEdges} from '../web/.vitepress/theme/voyage/rescue.ts'

test('first prediction, previous branches and independent completion survive scrubbing',()=>{
 const r=round(6)
 r.prediction='探测到 2'
 const act=(i,ok=false)=>append(r,{state:{i},text:String(i),code:'› x = '+i,hints:['1','2','3'],outcome:ok?'success':'progress'})
 act(0);act(1)
 move(r,-1)
 act(9,true)
 assert.deepEqual(r.frames.map(f=>f.parent),[-1,0,0])
 assert.ok(validRound(r,6))
 assert.ok(!validRound(r,7))
 assert.equal(report('search',r).includes('探测到 2'),true)
 move(r,-1);move(r,1)
 assert.equal(r.frames[r.pos].state.i,9)
 jump(r,1);assert.equal(r.frames[r.pos].state.i,1)
 const rows=saveResult([],statistics(r))
 r.assisted=3
 assert.equal(saveResult(rows,statistics(r))[0].level,0)
})
test('rescue integrates eight decisions, refusal of broken routes, indivisible vs fractional cargo',()=>{
 for(let seed=0;seed<30;seed++){
 let s=initRescue(seed),last
 function act(...a){for(const v of a){last=rescueMove(s,String(v));s=last.state}}
 act(s.byte-256,'check')
 const powers=s.power.slice().sort((a,b)=>b-a).slice(0,3)
 act(...powers,'check',...powers,'check',1,4,'check',1,2,'check',0,1,'check')
 assert.equal(s.phase,6)
 act(1,4)
 assert.equal(last.outcome,'mistake')
 act(3,4,'check',1,2,3,4,5,6)
 assert.equal(s.phase,8);assert.equal(s.log.length,8);assert.equal(last.outcome,'success')
 assert.deepEqual(s.load,[1,2]);assert.deepEqual(s.fuel,[0,1])
 }
})

test('round validation rejects mismatched chapters, invalid replay pointers and corrupt bookmarks',()=>{
 const record=round(6)
 assert.ok(validRecord('voyage:v1:6:previous',record))
 assert.ok(!validRecord('voyage:v1:5',record))
 assert.ok(!validRecord('voyage:v1:6',{...record,trail:[-1]}))
 assert.ok(!validRecord('voyage-pins',[{chapter:6,step:null}]))
 assert.ok(!validRecord('voyage-results',[{chapter:17}]))
 assert.ok(!validRecord('voyage-last',18))
})
