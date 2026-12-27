import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mini} from '../web/.vitepress/theme/fieldbook/examples.ts'
import {extra} from '../web/.vitepress/theme/fieldbook/examples2.ts'
import {explain} from '../web/.vitepress/theme/fieldbook/tutorial.ts'
import {ringAt} from '../web/.vitepress/theme/paper/ring-state.ts'
import {liftStart,liftMove} from '../web/.vitepress/theme/voyage/workshop.ts'
import {queenInitial,queenAction,cargoInitial} from '../web/.vitepress/theme/voyage/discovery.ts'
test('Each atlas lesson has a three-frame question, two alternatives, a key and a reason',()=>{
 const chapters=JSON.parse(readFileSync('web/.vitepress/theme/reader-atlas.json'))
 const examples={...mini,...extra}
 const lessons=chapters.flatMap(m=>m.sections.map(s=>s.id.split('/').pop()))
 assert.equal(new Set(lessons).size,69)
 for(const name of lessons){
   const parts=examples[name]?.split('|')
   assert.equal(parts?.length,9,name)
   assert(parts.every(part=>part.trim()))
   assert.match(parts[6],/^[01]$/)
   assert.notEqual(parts[4],parts[5])
 }
})
test('Mechanical tutoring branches are read-only and track actual remaining seats, searches, shadows and optimal load',()=>{
 const state={...ringAt(3),step:3}
 const frames=explain(4,state)
 assert.equal(frames[0].dots.filter(d=>d.warn).length,1)
 assert.equal(frames[3].dots.filter(d=>d.warn).length,2)
 assert.deepEqual(state.alive,ringAt(3).alive)
 assert.equal(explain(7,liftStart(0)).length,3)
 const turned=liftMove(liftStart(0),'left',0).state
 assert.equal(explain(7,turned).length,2)
 const board=queenAction(queenInitial(),'place',1).state
 const picture=explain(13,board)
 assert.equal(picture[0].dots.filter(d=>d.warn).length,3)
 assert.deepEqual(board.path,[1])
 const cargo=cargoInitial(14)
 assert.deepEqual(explain(14,cargo).at(-1).dots.map(d=>d.lit),[false,true,true])
 assert.deepEqual(cargo.amounts,[0,0,0])
})
test('a rearranged ring teaches the selected seats and the exact count, even next to the final turn',()=>{
 const seats=[2,4,5,3,1],every=5
 for(const step of [0,4,7,19]){
  const state={seats,every,step,...ringAt(step,seats,every)}
  const frames=explain(4,state)
  assert.equal(frames.length,Math.min(every,20-step)+1)
  frames.forEach(({dots},i)=>{
   const real=ringAt(step+i,seats,every)
   assert.equal(dots.length,seats.length)
   assert.deepEqual(dots.filter(x=>!x.warn).map(d=>+d.text),real.alive)
   assert.equal(+dots.find(x=>x.lit).text,real.focus)
  })
 }
})
