import fs from 'node:fs'
const read=path=>fs.readFileSync(path,'utf8')
const pages=JSON.parse(read('web/public/book/manifest.json')).pages
const guide=read('docs/interactive-reading-guide.md')
const atlas=Array.from({length:17},(_,n)=>({name:'',sections:[],labs:[]}))
for(const [,title,id,block] of guide.matchAll(/^- \[([^\]]+)\]\(.+?\/read\/([^#]+)#([^@]+)@0\)/gm)){
  const c=atlas[parseInt(title)]
  const p=pages.find(p=>p.id===id)
  c.name=p.group.replace(/^第 \d+ 章\s*/,'')
  c.sections.push({id,title,block})
}
const extra={
  'chapter_array_and_linkedlist/linked_list':[['沿指针访问','atlas-linked-trace']],
  'chapter_introduction/algorithms_are_everywhere':[['整理卡牌','blk-5bab4783b8b2ec1a'],['硬币找零','blk-92d327acb8c99140']],
  'chapter_introduction/what_is_dsa':[['定位站点','blk-87b71f6bfc0ef01a'],['拼装电台','blk-d75e8b037d9f08be']],
  'chapter_sorting/quick_sort':[['基准与平衡','balance-right']],
  'chapter_array_and_linkedlist/array':[['移位方向','ai-cargo-right'],['根据偏移求下标','cargo-offset'],['数组扩容','cargo-capacity'],['数组轨道','ai-rail-right'],['追踪移动','ai-trace-right'],['提示推演','ai-hint-right']],
  'chapter_searching/binary_search':[['星标折叠','handbook-binary-fold'],['预测中点','bs-sky-right'],['区间追踪','bs-trace-right'],['查找比较','bs-compare-right'],['代码单步','bs-code-right'],['独立挑战','bs-night-right']]
}
for(const p of pages){
  const number=p.id.startsWith('unit/monty/')?1:p.id.startsWith('unit/lab/')?9:Number(p.group.match(/^第 (\d+) 章/)?.[1])
  const c=atlas[number]
  if(!c)continue
  const path='web/public/book/pages/'+p.id+'.json'
  if(!fs.existsSync(path))continue
  const page=JSON.parse(read(path))
  const add=(kind,title,key='')=>c.labs.push({id:p.id,kind,title,key})
  for(const [title,block] of extra[p.id]||[])add('互动',title,block)
  if(p.activityId)add('专题','二分查找 · 交互练习','activity')
  if(p.id.endsWith('/josephus-code'))add('专题',p.title)
  if(p.id.startsWith('unit/'))add('专题',p.title)
  for(const [,scene,title] of page.html.matchAll(/data-action="teaching-scene" data-scene="([^"]+)">([^<]+)/g))add('演示',title.replace(/^打开/,''),scene)
  for(const [,i,block] of page.html.matchAll(/<figure[^>]+data-animation="(\d+)" data-block="([^"]+)"/g))add('动画',page.animations[i][0].alt,block)
  for(const [,mode,label] of page.html.matchAll(/data-action="chapter12" data-mode="([^"]+)">([^<]+)/g)){
    if(!['qa','route'].includes(mode))add('分治',p.title.trim().replace(/\s+/g,' ')+' · '+label,mode)
  }
  if(number>=2&&number<=15&&c.sections.some(s=>s.id===p.id)){
    for(const [,block,title] of page.html.matchAll(/<figure data-block="([^"]+)"><img alt="([^"]*)/g))add('图解',title,block)
  }
  page.codeExamples.forEach((ex,i)=>add('示例',p.title.trim().replace(/\s+/g,' ')+' · '+(ex.functionName||ex.file||i+1),String(i)))
}
if(atlas.some(c=>!c.sections.length))throw Error('Missing chapter')
fs.writeFileSync('web/.vitepress/theme/reader-atlas.json',JSON.stringify(atlas,null,2)+'\n')
console.log(atlas.map(c=>[c.name,c.sections.length,c.labs.length]))
console.log(atlas.flatMap(c=>c.labs).reduce((s,x)=>(s[x.kind]=(s[x.kind]||0)+1,s),{}))
