import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {diagram,strips} from '../web/.vitepress/theme/fieldbook/specimen-frames.ts'
import {controls,start,act} from '../web/.vitepress/theme/fieldbook/hands-on.ts'

test('each lesson has either a station or three bounded visual steps',()=>{
  const atlas=JSON.parse(readFileSync('web/.vitepress/theme/reader-atlas.json'))
  for(const {id} of atlas.flatMap(c=>c.sections)){
    const key=id.split('/').at(-1)
    if(key==='linked_list')continue
    assert.equal(strips[key]?.length,3,key)
    for(const frame of [0,1,2]){
      const {nodes,links}=diagram(key,frame)
      assert.ok(nodes.length>0)
      assert.equal(new Set(nodes.map(n=>n.key)).size,nodes.length)
      for(const n of nodes)assert.ok(n.x>=0&&n.x<=400&&n.y>=0&&n.y<=100)
      for(const {from,to} of links)assert.ok(nodes[from]&&nodes[to]&&from!==to)
    }
  }
  assert.equal(diagram('binary_tree',2).nodes.length,7)
  assert.equal(diagram('graph',2).links.length,3)
})
test('free play uses isolated copies and can be reset',()=>{
  for(const key of controls){
    const init=start(key)
    const updated=act(key,init,'reset')
    assert.deepEqual(updated.state,init)
    assert.notEqual(updated.state.items,init.items)
  }
  const step=(key,...ops)=>ops.reduce((prev,op)=>act(key,prev.state,op),{state:start(key)})
  assert.equal(step('time_complexity','size8').state.scale,8)
  assert.deepEqual(step('array','insert1').state.items,['4','5','7','9'])
  assert.deepEqual(step('array','insert3').state.items,['4','7','9','5'])
  assert.deepEqual(step('stack','push','pop').state.items,['A','B'])
  assert.deepEqual(step('queue','push','pop').state.items,['B','C'])
  assert.equal(step('stack','pop','pop','pop').success,false)
  assert.equal(step('stack','push','push','push','push').success,false)
  assert.equal(step('bubble_sort','0','2').success,false)
  assert.deepEqual(step('bubble_sort','0','1','1','2').state.items,['1','2','3'])
  assert.deepEqual(step('selection_sort','0','2').state.items,['1','3B','3A'])
  assert.deepEqual(step('insertion_sort','2','1').state.items,['2','3','5'])
  assert.equal(step('binary_search','left').success,false)
  assert.equal(step('binary_search','right').state.focus,3)
})
