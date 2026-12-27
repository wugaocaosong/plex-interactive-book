import test from 'node:test'
import assert from 'node:assert/strict'
import {restored,classicSignal,equipment,orbitSites} from '../web/.vitepress/theme/world/orbit.ts'
import {
  initial,launch,inspect,distance,link,alternatives,priority,manifest,inventory,metrics,greedy,search,run,probe,
  restoreLog,report,emptyJournal,logbook,distress,situation,turningPoint
} from '../web/.vitepress/theme/world/mission.ts'

test('the chapter map accepts only real completion events, with one beacon per chapter',()=>{
  const event=(kind,text)=>({kind,text,action:'observe'})
  const done=[
    event('doors','初选 1 号门，保留，得到汽车'),
    event('dispatch','优先级 8 / 8 · 瑶光'),event('ring','预测 1 号，第 6 轮 3 号登艇'),event('merge','归并完成 · 123')
  ]
  assert.equal(classicSignal(event('dispatch','第 4 层 · 摇光')),9)
  assert.equal(classicSignal(event('dispatch','优先级 7 / 8')),undefined)
  assert.equal(classicSignal(event('ring','第 5 轮 1 号登艇')),undefined)
  assert.deepEqual(restored([{chapter:7,done:false},null,{chapter:17,done:true}],[event('doors','选择 1 号门')],[3,7],[{chapter:16,complete:false}]),[])
  const results=orbitSites.flatMap((_,chapter)=>[0,4,9,12,16].includes(chapter)?[]:[{chapter,done:true}])
  assert.deepEqual(restored(results,done,[4,9],[{chapter:16,complete:true,total:22,rescued:22}]),Array.from({length:17},(_,i)=>i))
  assert.deepEqual([0,1,4,7,9,13,17].map(n=>equipment(n)[0]),[0,1,4,4,8,12,17])
})

test('hash lookup follows the collision chain even at wraparound',()=>{
  for(let seed=0;seed<17;seed++){
    const table=distress(seed)
    for(const {id,code} of situation(seed)){
      const found=table.findIndex(x=>x?.id===id)
      let i=code%5
      const tapped=[]
      assert.equal(probe(seed,id,(i+1)%5,tapped),'order')
      while(i!==found){
        assert.equal(probe(seed,id,i,tapped),'collision')
        tapped.push(i);i=(i+1)%5
      }
      assert.equal(probe(seed,id,i,tapped),'located')
    }
  }
})

const a={target:2,path:[0,4,2],ship:0,cargo:[0,1,0,0]}
const b={target:3,path:[0,4,3],ship:1,cargo:[0,0,1,1]}
const c={target:1,path:[0,4,1],ship:0,cargo:[2,0,0,0]}
test('two independent clocks, alternate routes and a storm after clearance',()=>{
  const start=initial()
  assert.deepEqual(priority(start).map(p=>p.id),[2,1,3])
  assert.equal(distance([0,2,1,2]),Infinity)
  assert.equal(distance([0,1,3]),Infinity)
  const first=launch(start,a)
  assert.equal(first.blocked,link(0,1))
  assert.deepEqual(first.ready,[6,0])
  assert.deepEqual(alternatives(1,first.blocked)[0],[0,4,1])
  assert.equal(distance([0,1],first.blocked),Infinity)
  assert.match(inspect(first,{...b,ship:0}),/途中/)
  assert.match(inspect(first,{...c,path:[0,1],ship:1}),/断航/)
  const second=launch(first,b)
  assert.deepEqual(second.ready,[6,10])
  assert.deepEqual(metrics(launch(second,c)),{rescued:22,total:22,minutes:14,fuel:24,capacity:22,used:12,complete:true})
  const slower=launch(launch(first,{...b,path:[0,3]}),c)
  assert.equal(metrics(slower).rescued,22)
  assert.equal(metrics(slower).fuel,26)
  assert.deepEqual(start,initial())
})
test('capacity, quantity, timing and fuel errors block dispatch without mutating the plan',()=>{
  const s=initial()
  assert.match(inspect(s,{...a,cargo:[2,0,0,1]}),/载重/)
  assert.match(inspect(s,{...a,cargo:[0,.5,0,0]}),/库存/)
  assert.match(inspect(s,{...a,cargo:[0,0,0,0]}),/还没/)
  assert.match(inspect(s,{...a,cargo:[3,0,0,0]}),/库存/)
  assert.match(inspect({...s,remaining:5},a),/燃料/)
  assert.match(inspect({...s,ready:[4,4]},a),/窗口/)
  assert.equal(inventory(s.stock,4).every(p=>manifest(p).mass<=4),true)
  assert.deepEqual(s,initial())
})
test('rollback recomputes stock and the interference event, malformed drafts are ignored',()=>{
  const draft={...emptyJournal(0,'attempt'),found:[1,2,3],orders:[a,b,c]}
  const row=report(draft,123)
  assert.equal(row.rescued,22)
  assert.match(logbook(row),/投放 12 吨/)
  assert.equal(restoreLog(draft),draft)
  assert.equal(restoreLog({...draft,found:[1,3]}),undefined)
  assert.equal(restoreLog({...draft,orders:[a,a]}),undefined)
  assert.equal(restoreLog({...draft,orders:[null]}),undefined)
  assert.equal(restoreLog(null),undefined)
  assert.deepEqual(run({...draft,orders:[a]}),launch(initial(),a))
  assert.deepEqual(run({...draft,orders:[]}),initial())
})
test('the reference search and two greedy heuristics use identical constraints',()=>{
  for(let seed=0;seed<3;seed++){
    const s=initial(seed)
    const {best,explored}=search(s)
    assert.ok(explored>1)
    assert.equal(metrics(best).rescued,22)
    assert.deepEqual(best.flights.reduce(launch,s),best)
    assert.ok(metrics(greedy(s,'crew')).rescued<=metrics(best).rescued)
    assert.ok(metrics(greedy(s,'deadline')).rescued<=metrics(best).rescued)
  }
  assert.equal(metrics(greedy(initial(),'crew')).rescued,17)
  assert.equal(metrics(greedy(initial(),'deadline')).rescued,21)
})

test('a turning point compares attainable results rather than matching actions',()=>{
  const start=initial(0),best=search(start).best
  assert.equal(turningPoint(best,best),undefined)
  const greedyRun=greedy(start,'crew'),turn=turningPoint(greedyRun,best)
  assert.ok(turn?.alternative&&turn.old)
  assert.equal(turn.old,greedyRun.flights[turn.i])
  const prefix=greedyRun.flights.slice(0,turn.i).reduce(launch,start)
  assert.equal(inspect(prefix,turn.alternative),'')
  assert.equal(metrics(search(launch(prefix,turn.alternative)).best).rescued,22)
  const finishEarly=turningPoint(launch(start,best.flights[0]),best)
  assert.equal(finishEarly.i,1)
  assert.equal(finishEarly.old,undefined)
  assert.equal(finishEarly.alternative.depart,0)
})
