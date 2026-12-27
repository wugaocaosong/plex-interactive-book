import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {chapters,program,sceneFor,patchInputs,swapStatement} from '../web/.vitepress/theme/studio/templates.ts'
const driver=readFileSync(new URL('../web/.vitepress/theme/studio/tracer.py',import.meta.url),'utf-8')
function traces(inputs){
 const out=spawnSync('python',['-I','-X','utf8','-c',driver+'\nprint(json.dumps([trace_plex(s) for s in json.load(sys.stdin)]))'],{
    input:JSON.stringify(inputs),encoding:'utf8',maxBuffer:8*1024*1024
 })
 assert.equal(out.status,0,out.stderr)
 return JSON.parse(out.stdout)
}
const source=(id,state)=>program(id,sceneFor(id,state))
test('P38 runs actual student Python and collects the executed lines, changes and terminal scene',()=>{
 const [ring,tree,tape,sort,queens]=traces(chapters.map(id=>source(id)))
 for(const t of [ring,tree,tape,sort,queens]){
    assert.equal(t.error,undefined)
    assert.ok(t.frames.length>5)
    assert.ok(t.frames.at(-1).writes>0)
    assert.ok(t.frames.at(-1).checks>0)
 }
 assert.deepEqual(ring.frames.at(-1).vars.alive,[4])
 assert.deepEqual(ring.frames.at(-1).vars.gone,[3,6,2,7,5,1])
 assert.deepEqual(tree.frames.at(-1).vars.path,[10,20,30])
 assert.equal(tape.frames.at(-1).vars.lo,1)
 assert.ok(tape.frames.find(f=>f.condition===false))
 assert.deepEqual(sort.frames.at(-1).vars.arr,[2,4,6,7,9])
 assert.deepEqual(queens.frames.at(-1).vars.cols,[1,3,0,2])
 assert.ok(queens.frames.some(f=>f.depth>=4))
})
test('P38 field edits retain hand-written code and bring across prior lab checkpoints',()=>{
 const custom=source(11).replace(' > ',' < ')
 const withSwap=custom.split('\n')
 withSwap.splice(1,0,swapStatement(0,1))
 const alt=patchInputs(custom,sceneFor(11),{arr:[2,5,3]})
 const [a,b,c,d,e,f,g]=traces([withSwap.join('\n'),alt,source(4,{step:10}),source(7,{root:{key:20,left:{key:10},right:{key:30}}}).replace('order = 1','order = 0'), source(10,{series:[5,5,5,6],target:5,upper:true}),source(13,{size:4,path:[0]}),source(13,{size:6,path:[]})])
 assert.deepEqual(a.frames[1].vars.arr,[4,9,7,2,6])
 assert.deepEqual(a.frames.at(-1).vars.arr,[9,7,6,4,2])
 assert.deepEqual(b.frames.at(-1).vars.arr,[5,3,2])
 assert.deepEqual(c.frames.at(-1).vars.alive,[4])
 assert.deepEqual(d.frames.at(-1).vars.path,[20,10,30])
 assert.equal(e.frames.at(-1).vars.lo,3)
 assert.equal(f.frames.at(-1).vars.found,false)
 assert.equal(g.frames.at(-1).vars.found,true)
 assert.equal(patchInputs('arr = [5]',sceneFor(11),{arr:[3]}),undefined)
})
test('P38 rejects capabilities outside the classroom subset and bounds loops, recursion, and output',()=>{
 const cases=['import os','import js','open("demo.txt")','eval("1")','arr = []\nprint(arr.__class__)', 'while True:\n    pass','def f():\n    f()\nf()','x = [0] * 100000','x = []\nx.append(x)','for i in range(10000000):\n    pass','print(1/0)','if True','n = 2\nprint(m)']
 const results=traces(cases)
 results.forEach((r,i)=>assert.ok(r.error,cases[i]))
 assert.equal(results[5].frames.length,6000)
 assert.equal(results.at(-1).line,2)
})
