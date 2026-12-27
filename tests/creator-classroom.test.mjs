import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sample,study,valid} from '../web/.vitepress/theme/creator/engine.ts'
import {followup} from '../web/.vitepress/theme/classroom/followup.ts'

test('Graph: shortest hop and least fuel diverge, closure changes both, unreachable is explicit',()=>{
 const d=sample('graph')
 const [a,b]=study(d).lanes
 assert.deepEqual(a.frames.at(-1).path,[0,2,4])
 assert.deepEqual(b.frames.at(-1).path,[0,1,3,4])
 assert.equal(b.score,5)
 d.links[0][3]=false
 assert.equal(study(d).answer,9)
 d.links[3][3]=false
 assert.equal(study(d).answer,-1)
 assert(!valid({...d,links:[...d.links,[1,0,1,true]]}))
 assert(!valid({...d,links:[[0,1,-1,true]]}))
 assert(!valid({...d,start:2,end:2}))
 assert(!valid({...d,metadata:'private'}))
})
test('Sorting: preserve duplicate identities and independently count comparisons',()=>{
 const d={kind:'sort',values:[3,3,1]}
 const [a,b]=study(d).lanes
 assert.deepEqual(a.frames.at(-1).order,[2,0,1])
 assert.deepEqual(b.frames.at(-1).order,[2,1,0])
 assert.equal(study({kind:'sort',values:[1,3,4,7]}).answer,3)
 assert.equal(study({kind:'sort',values:[7,4,3,1]}).answer,6)
 assert(!valid({kind:'sort',values:[1,1.1]}))
})
test('Packing: greedy counterexample, divisible optimum and integer optimum',()=>{
 const d=sample('cargo')
 assert.deepEqual(study(d).lanes.map(l=>l.score),[160,220])
 d.split=true
 assert.deepEqual(study(d).lanes.map(l=>l.score),[240,220])
 for(let capacity=1;capacity<=50;capacity++){
  const [left,right]=study({...d,capacity}).lanes
  assert(left.score+1e-7>=right.score)
  for(const lane of [left,right])for(const f of lane.frames)
   assert(f.load.reduce((a,x,i)=>a+x*d.items[i][0],0)<=capacity+1e-7)
 }
 assert(!valid({...d,items:[[0,2]]}))
})
test('Teacher follow-up drafts fit live classroom publishing limits for every chapter',()=>{
 const questions=new Set()
 for(let n=0;n<17;n++){
  const {question,options}=followup(n)
  questions.add(question)
  assert(question.length<=200)
  assert(options.length>=2&&options.length<=5&&new Set(options).size===options.length)
  assert(options.every(s=>s.trim()&&s.length<=60))
 }
 assert.equal(questions.size,17)
})