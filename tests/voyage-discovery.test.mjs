import test from 'node:test'
import assert from 'node:assert/strict'
import {
  hashInitial, hashLayout, hashAction, queenInitial, queenAction, queenMetrics, queenTree, legalColumns,
  cargoInitial, cargoAction, cargoMetrics, cargoValue, oneItem,
} from '../web/.vitepress/theme/voyage/discovery.ts'

function run(action, start, moves){
  let state=start, step
  for (const move of moves) {
    const before=JSON.stringify(state)
    step=action(state,...(Array.isArray(move)?move:[move]))
    assert.equal(before,JSON.stringify(state),'past frames must not change')
    assert.ok(step.code.includes('›'))
    assert.equal(step.hints.length,3)
    state=JSON.parse(JSON.stringify(step.state))
  }
  return step
}

test('hash removal exposes first divergence, preserves search across wrap and rehashes when growing',()=>{
  for(let m=5;m<=9;m++)for(let base=0;base<m;base++){
    const start={...hashInitial(0,m),base}
    const path=[base,(base+1)%m,(base+2)%m]
    const layout=hashLayout(start)
    assert.deepEqual(layout.positions,path)
    const failed=run(hashAction,start,['clear','next','next'])
    assert.equal(failed.outcome,'progress','required counterexample is an observation')
    assert.equal(run(hashAction,start,['mark',['slot',(base+1)%m]]).outcome,'mistake')
    assert.deepEqual(failed.state.clear,path.slice(0,2))
    const fixed=run(hashAction,failed.state,['mark',...path.map(i=>['slot',i])])
    assert.equal(fixed.outcome,'success')
    assert.deepEqual(fixed.state.mark,path)
    const extra=run(hashAction,fixed.state,['reuse','next','next','next'])
    assert.equal(hashLayout(extra.state).slots[path[1]],base+3*m)
    assert.equal(extra.outcome,'success')
    const expanded=run(hashAction,fixed.state,['expand','next'])
    assert.equal(expanded.outcome,'success')
    assert.equal(hashLayout(expanded.state).capacity,m+2)
    const docked=run(hashAction,start,['dock',...path.map(i=>['slot',i])])
    assert.deepEqual(hashLayout(docked.state).slots,layout.slots)
  }
})

test('queens keep branch history through undo, filter conflicts, and support solvable transfer starts',()=>{
  const stuck=run(queenAction,queenInitial(),[['tile',0],['tile',2]])
  assert.equal(queenMetrics(stuck.state).dead,true)
  const invalid=run(queenAction,stuck.state,[['tile',0]])
  assert.equal(invalid.outcome,'mistake')
  const solved=run(queenAction,stuck.state,['undo','undo',...[1,3,0,2].map(i=>['tile',i])])
  assert.equal(solved.outcome,'success')
  assert.equal(queenTree(solved.state).filter(n=>n.end).length,2)
  function count(n,path) {
    if(path.length===n)return 1
    return legalColumns(n,path).reduce((total,c)=>total+count(n,[...path,c]),0)
  }
  assert.deepEqual([4,5,6].map(n=>count(n,[])),[2,10,4])
  for(let seed=1;seed<=12;seed++){
    const {size,path,show}=queenInitial(seed,true)
    assert.ok(count(size,path)>0)
    assert.equal(show,false)
  }
})

test('one cargo manifest exposes the density counterexample, finite fuel, transfer and reversal',()=>{
  const s=cargoInitial(14)
  const wrongly=run(cargoAction,s,[['load',0],['load',1]])
  assert.equal(wrongly.outcome,'mistake')
  assert.equal(cargoMetrics(wrongly.state).value,12)
  const exact=run(cargoAction,s,[['load',1],['load',2]])
  assert.equal(exact.outcome,'success')
  assert.equal(cargoMetrics(exact.state).value,18)
  const other=run(cargoAction,exact.state,['fuel',['load',0],['load',1]])
  assert.equal(other.outcome,'progress','comparing the other chapter cannot complete this one')
  assert.equal(cargoMetrics(other.state).value,19.2)
  assert.deepEqual(other.state.record,{whole:18,fuel:19.2})
  const swap=run(cargoAction,cargoInitial(15),[['load',1],['load',2],'swap','swap','swap','swap','swap',['from',2],'swap'])
  assert.equal(swap.outcome,'success')
  assert.equal(cargoMetrics(swap.state).used,10)
  assert.deepEqual(swap.state.amounts,[6,0,4])
  assert.equal(oneItem(true).at(-1).after[4],3)
  assert.equal(oneItem(false).at(-1).after[4],6)
})

test('all capacities agree with exhaustive 0/1 and fuel comparison, including trace reconstruction',()=>{
  for(let seed=0;seed<3;seed++)for(let cap=7;cap<=16;cap++){
    const s=cargoAction(cargoInitial(14,seed),'capacity',cap).state
    const {whole,fuel}=cargoMetrics(s)
    let full=0,split=0
    const [a,b,c]=s.lots.map(x=>x.weight)
    for(let i=0;i<=a;i++)for(let j=0;j<=b;j++)for(let k=0;k<=c;k++){
      if(i+j+k>cap)continue
      const v=cargoValue(s.lots,[i,j,k])
      split=Math.max(split,v)
      if((!i||i===a)&&(!j||j===b)&&(!k||k===c))full=Math.max(full,v)
    }
    assert.ok(Math.abs(full-whole.optimal)<1e-8)
    assert.ok(Math.abs(split-fuel.optimal)<1e-8)
    assert.ok(Math.abs(cargoValue(s.lots,whole.chosen)-whole.optimal)<1e-8)
    assert.deepEqual(whole.chosen,whole.trace.slice().reverse().map(({take,row})=>take?s.lots[row-1].weight:0))
  }
})
