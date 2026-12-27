import test from 'node:test'
import assert from 'node:assert/strict'
import {pose,piecesOf} from '../web/.vitepress/theme/paper/hinges.ts'
import {hashAction,hashInitial,queenInitial} from '../web/.vitepress/theme/voyage/discovery.ts'
import {liftStart,liftMove} from '../web/.vitepress/theme/voyage/workshop.ts'
test('hinges preserve length, reverse on the same path, front waits for the platform',()=>{
 const path=Array.from({length:101},(_,i)=>pose(i/100))
 assert.equal(path[0].deck.rise,0)
 assert.equal(path[22].front.rise,0)
 assert.equal(path[100].wing,0)
 for(let i=100;i>=0;i--){
  const p=pose(i/100)
  assert.deepEqual(p,path[i])
  for(const [k,len] of [['front',.54],['deck',.64],['back',1]])assert.ok(Math.abs(Math.hypot(p[k].run,p[k].rise)-len)<1e-7)
 }
})
test('five paper models read the live arrangement, not static showcase defaults',()=>{
 const pieces=(chapter,state)=>piecesOf({chapter,state,seed:0,challenge:false})
 assert.equal(pieces(4,{step:6}).pieces.length,5)
 assert.equal(pieces(6,hashAction(hashInitial(),'clear').state).pieces.filter(x=>x.kind==='ship').length,2)
 const tree=liftMove(liftStart(0),'left',0).state
 assert.equal(pieces(7,tree).edges.length,2)
 assert.match(pieces(7,tree).note,/20/)
 assert.equal(pieces(13,{...queenInitial(),path:[1,3]}).pieces.filter(x=>x.kind==='beacon').length,2)
 assert.equal(pieces(14,null).pieces.length,3)
})
