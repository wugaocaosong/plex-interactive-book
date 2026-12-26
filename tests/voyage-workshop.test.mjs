import {test} from 'node:test'
import assert from 'node:assert/strict'
import {
 bayMove,bayStart,cabinView,possible,liftMove,liftStart,layout,insert,rotate,arrayStart,arrayMove,siftTarget,
 reference,tapeMove,tapeStart,boundary,raceMove,raceStart,raceStats,sorting,samples,cmp
} from '../web/.vitepress/theme/voyage/workshop.ts'

test('bay constrains stack vs deque and accepts only a witnessed obstruction',()=>{
 const run=(actions,seed=0)=>actions.reduce(({state},a)=>bayMove(state,a,seed,false),{state:bayStart(seed)})
 assert.equal(run(['in','in','tail','tail','in','tail']).outcome,'success')
 assert.equal(run(['verify']).outcome,'mistake')
 assert.notEqual(run(['verify'],1).outcome,'success')
 assert.equal(run(['in','in','in','tail','verify'],1).outcome,'success')
 assert.equal(run(['mode2','in','in','in','tail','front','front'],1).outcome,'success')
 assert.equal(possible('ABC','','CAB',0),false)
 assert.equal(possible('ABC','','CAB',2),true)
 assert.equal(possible('ABC','','BAC',1),false)
 assert.equal(possible('ABC','','ABC',1),true)
})
test('rotations preserve in-order and reparent inner subtrees; double rotation reaches target',()=>{
 const r=[10,6,17,15,21].reduce(insert,undefined)
 const right=rotate(r,10,'left')
 assert.equal(right.left.right.key,15)
 assert.deepEqual(layout(right).nodes.map(n=>n.v),[6,10,15,17,21])
 assert.equal(liftMove(liftMove(liftStart(0),'left',0).state,'search',0).outcome,'success')
 const result=['node10','left','node30','right','search'].reduce(({state},a)=>liftMove(state,a,1),{state:liftStart(1)})
 assert.equal(result.outcome,'success')
 assert.equal(result.state.root.key,20)
 const start=liftMove(liftMove(liftStart(0),'left',0).state,'search',0,true)
 assert.equal(liftMove(start.state,'node10',0,true).outcome,'mistake')
 assert.equal(liftMove(start.state,'node30',0,true).outcome,'success')
})
test('receiving array keeps top k across slot counts, time rules, teaching and challenge',()=>{
 for(let seed=0;seed<4;seed++)for(const k of [2,3,4,5])for(const latest of [false,true]){
   let s=arrayStart(seed,k,latest),res
   while(s.head<s.stream.length||s.sift>=0){
     const t=siftTarget(s)
     const key=t>=0?'drop'+t:cmp(s.stream[s.head],s.heap[0],s.latest)>0?'keep':'skip'
     res=arrayMove(s,key,seed,true)
     s=res.state
     assert.deepEqual([...s.heap].sort((a,b)=>cmp(b,a,s.latest)),reference(s))
   }
   assert.equal(res.outcome,'success')
 }
 const init=arrayStart(0)
 assert.equal(arrayMove(init,'skip',0,false).state.head,0)
 const error=arrayMove(init,'skip',0,true)
 assert.equal(error.state.head,1)
 assert.match(error.state.first,/5.*7/)
})
test('first exclusion and proof are recorded for nonmonotone telemetry',()=>{
 const changed=tapeMove(tapeStart(0),'glitch',0,false)
 let s=changed.state
 while(s.lo<s.hi)s=tapeMove(s,'auto',0,false).state
 assert.equal(s.lo,3)
 assert.equal(boundary(s),1)
 assert.equal(s.first,1)
 assert.equal(tapeMove(s,'proof1',0,false).outcome,'success')
 for(let i=0;i<5;i++)for(const upper of [true,false])for(let t=1;t<=14;t++){
   let tape={...tapeStart(i),target:t,upper}
   while(tape.lo<tape.hi)tape=tapeMove(tape,'auto',i,false).state
   assert.equal(tape.lo,boundary(tape))
 }
})
test('all six sorting strategies conserve all IDs per frame, stable modes and swap costs',()=>{
 for(let algo=0;algo<6;algo++)for(const values of samples){
   const frames=sorting(values,algo)
   assert.deepEqual(frames.at(-1).a.map(v=>v.v),[...values].sort((a,b)=>a-b))
   for(const f of frames){
      assert.equal(new Set(f.a.map(x=>x.id)).size,values.length)
      if([1,2,4].includes(algo))assert.equal(f.flipped,false)
   }
 }
 const s=raceStart(0)
 const {paths,first}=raceStats(s)
 assert.deepEqual(first,[3,-1])
 assert.deepEqual(paths.map(a=>a.at(-1).writes),[2,3])
 assert.equal(['pick2','finish','score'].reduce(({state},a)=>raceMove(state,a),{state:s}).outcome,'success')
})

test('oblique camera preserves cabinet identity, link alignment and visible bounds',()=>{
 for(let seed=0;seed<5;seed++)for(const angle of [-30,-15,0,15,30]){
   const {root}=liftStart(seed)
   const {nodes,edges}=cabinView(root,angle,true)
   assert.deepEqual(nodes.map(v=>v.v),layout(root).nodes.map(v=>v.v))
   assert.ok(nodes.every(n=>n.x>5&&n.x<95&&n.y>5&&n.y<95&&n.scale>0))
   assert.ok(edges.every(e=>nodes.includes(e.a)&&nodes.includes(e.b)&&e.b.parent===e.a.v))
 }
})
