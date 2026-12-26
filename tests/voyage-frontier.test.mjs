import test from 'node:test'
import assert from 'node:assert/strict'
import {
  initFrontier,doorTrial,doorInit,doorStep,landInit,landStep,fly,scanInit,scanData,scanStep,
  teleInit,teleStep,packet,ringInit,ringData,ringStep,graphInit,graphData,graphStep,dockData,dockInit,dockStep,
} from '../web/.vitepress/theme/voyage/frontier.ts'
test('the informed host leaves the prize hidden, same-position counterfactual always complements',()=>{
  for(const n of [3,10,100]){
    for(let t=0;t<300;t++)for(let pick=0;pick<n;pick++){
      const {prize,other,stay}=doorTrial(n,9,t,pick)
      assert.notEqual(other,pick)
      assert.ok([pick,other].includes(prize))
      assert.equal(stay,prize===pick)
    }
    let s=doorStep(doorInit(0,n),0,'pick',0).state
    s=doorStep(s,0,'swap').state
    s=doorStep(s,0,'guess',1).state
    const result=doorStep(s,0,'batch')
    assert.equal(result.state.trial,1001)
    assert.ok(Math.abs(result.state.swapWins/1001-(n-1)/n)<.06)
    assert.deepEqual(result,doorStep(s,0,'batch'))
    assert.equal(result.outcome,'success')
  }
})
test('lander detects nonprogress, overshoot and premature break; constrained descent terminates',()=>{
  assert.equal(fly(landInit(0),true).status,'crash')
  assert.equal(fly({...landInit(0),mode:'early'},true).status,'hover')
  assert.equal(fly({...landInit(0),d:0},true).status,'stall')
  assert.equal(landStep(landInit(0),'check').outcome,'mistake')
  for(let h=0;h<=12;h++)for(let d=0;d<=6;d++){
    const s={...landInit(0),h,d,mode:'safe',guard:true}
    const {status,trail}=fly(s,true)
    assert.equal(status,d?'landed':'reject')
    assert.equal(trail.length,d?Math.ceil(h/d):0)
    assert.equal(landStep(s,'check').outcome,'success')
  }
})
test('pair count and cell accesses use identical IDs and include initialization',()=>{
  for(const n of [8,16,32,64])for(const range of [64,256])for(const dup of [0,1,2]){
    const s={...scanInit(0),n,range,dup}
    const d=scanData(s,3)
    assert.ok(d.data.every(v=>v>=0&&v<range))
    assert.equal(new Set(d.data).size,n-(dup?1:0))
    assert.equal(d.pairs,dup===1?1:n*(n-1)/2)
    assert.equal(d.marks,range+(dup===1?3:2*n-(dup?1:0)))
    assert.equal(scanStep({...s,bet:d.pairs<d.marks?'pairs':'marks'},3,'run').outcome,'success')
  }
})
test('packet repair respects leading zeros, signed bytes and character boundaries',()=>{
  for(let seed=0;seed<12;seed++){
    const base=teleInit(seed),p=packet(base)
    if(!seed)assert.equal(p.temp,254)
    assert.notEqual(p.id,base.id)
    assert.ok(p.station.includes('�'))
    let s=teleStep(base,'signed').state
    s=teleStep(s,'text').state
    assert.equal(teleStep(s,'send').outcome,'mistake')
    s=teleStep(s,'split',3).state
    assert.equal(packet(s).temp,s.target)
    assert.equal(teleStep(s,'send').outcome,'success')
    assert.equal(teleStep(teleStep(s,'bit',0).state,'send').outcome,'mistake')
  }
})
test('arbitrary seating and interval produce same removals as rotating queue',()=>{
  for(let n=3;n<=10;n++)for(let k=2;k<=6;k++)for(let start=1;start<=n;start++){
    const seats=Array.from({length:n},(_,i)=>(i+start-1)%n+1)
    const order=[]
    while(seats.length>1){
      for(let i=1;i<k;i++)seats.push(seats.shift())
      order.push(seats.shift())
    }
    const s={...ringInit(0),n,k,start}
    const end=ringData(ringStep(s,'run').state)
    assert.deepEqual(end.order,order)
    assert.deepEqual(end.seats,seats)
    assert.equal(end.hops,(k-1)*(n-1))
  }
  const state={...ringInit(0),tick:2}
  assert.equal(ringStep(state,'wire',4).state.tick,3)
  assert.equal(ringStep(state,'wire',1).outcome,'mistake')
})
test('changing edges updates weighted and unweighted routes, including disconnected targets',()=>{
  const start=graphInit(0)
  assert.deepEqual(graphData(start).bfs.paths[5],[0,1,3,5])
  assert.deepEqual(graphData(start).fast.paths[5],[0,2,4,5])
  let s=graphStep(start,'edge',5).state
  assert.equal(start.links[5][2],9)
  assert.deepEqual(graphData(s).bfs.paths[5],[0,2,4,5])
  s=graphStep(s,'edge',6).state
  s=graphStep(s,'edge',8).state
  assert.equal(graphData(s).reachable,false)
  s=graphStep(s,'link',0).state
  const fixed=graphStep(s,'link',5)
  assert.equal(fixed.outcome,'success')
  assert.equal(graphData(fixed.state).fast.cost[5],2)
})
test('recursive dock prerequisites and different split heights, cargo order and identities preserved',()=>{
  for(const cut of ['half','one']){
    let s=dockInit(0)
    assert.equal(dockStep(s,'merge').outcome,'mistake')
    for(let j=0;j<7;j++){
      s=dockStep(s,'cut',cut==='half'?Math.floor(dockData(s).d.data.length/2):1).state
      s=dockStep(s,'split').state
    }
    assert.equal(dockData(s).height,cut==='half'?3:7)
    for(let j=0;j<7;j++){
      const candidates=s.nodes.filter(n=>n.cut&&!dockData(s).done(n)&&s.nodes.filter(c=>c.id.slice(0,-1)===n.id).every(dockData(s).done))
      assert.ok(candidates.length)
      s=dockStep(s,'focus',0,candidates[0].id).state
      const {left,right}=dockData(s)
      assert.equal(dockStep(s,left[0]>right[0]?'left':'right').outcome,'mistake')
      s=dockStep(s,'merge').state
    }
    assert.ok(dockData(s).complete)
    assert.deepEqual(s.nodes[0].out,[1,2,3,4,5,6,7,8,9].filter(n=>n!==4))
  }
})
test('initial snapshots all round-trip losslessly',()=>{
  for(const chapter of [0,1,2,3,4,9,12])for(const seed of [0,1,6,11]){
    const initial=initFrontier(chapter,seed)
    assert.deepEqual(JSON.parse(JSON.stringify(initial)),initial)
  }
})
