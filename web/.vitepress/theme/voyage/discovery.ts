import type { StageStep } from './contract'

type Result = 'progress' | 'mistake' | 'success'
type Hints = [string, string, string]

function answer(state: Discovery, text: string, code: string, hints: Hints, outcome: Result = 'progress', reason?: string): StageStep {
  return { state, text, code, hints, outcome, reason }
}

// Slot numbers are zero-based. Recompute the berths from the three arrival IDs
// so that changing capacity rehashes every key, not just the search target.
export type HashState = {
  kind: 'hash'
  size: number
  base: number
  filled: number
  deletion: 'none' | 'clear' | 'mark'
  path: number[]
  clear: number[]
  mark: number[]
  extra: 'none' | 'reuse' | 'expand'
}

export function hashInitial(seed = 0, size = 5 + Math.floor(seed / 2) % 4): HashState {
  const base = seed ? (size - 1 + Math.floor(seed / 2)) % size : 1
  return { kind: 'hash', size, base, filled: 3, deletion: 'none', path: [], clear: [], mark: [], extra: 'none' }
}

export function hashLayout(s: HashState) {
  const capacity = s.size + (s.extra === 'expand' ? 2 : 0)
  const keys = [s.base, s.base + s.size, s.base + 2 * s.size]
  const slots: (number | null | '×')[] = Array(capacity).fill(null)
  const positions: number[] = []
  const replacement = s.base + 3 * s.size
  const locate = (key:number) => {
    let at = key % capacity
    while (slots[at] !== null && slots[at] !== '×') at = (at + 1) % capacity
    return at
  }
  for (const k of keys) {
    const at = locate(k)
    positions.push(at)
    if (positions.length <= s.filled && !(k === keys[1] && s.extra === 'expand')) slots[at] = k
  }
  if (s.deletion !== 'none' && s.extra !== 'expand') {
    slots[positions[1]] = s.deletion === 'clear' ? null : '×'
    if (s.extra === 'reuse') slots[locate(replacement)] = replacement
  }
  const target = keys[2]
  const last = s.path.at(-1)
  const hit = last != null && slots[last] === target
  const miss = last != null && slots[last] === null
  const next = s.filled < 3 ? positions[s.filled] : (target + s.path.length) % capacity
  return { capacity, keys, slots, positions, target, next, hit, miss, last, replacement }
}

function hashAnswer(s:HashState, text:string, line:number, outcome:Result='progress', reason?:string) {
  const { capacity, keys, target, positions, next } = hashLayout(s)
  const code = [
    `m, key = ${capacity}, ${target}`,
    'i = key % m',
    'for _ in range(m):',
    '    if table[i] is None:',
    '        return False',
    '    if table[i] == key:',
    '        return True',
    '    i = (i + 1) % m',
    'return False',
  ]
  const extra: Record<number,string> = {
    9: `table[${positions[1]}] = None`,
    10: `table[${positions[1]}] = DELETED`,
    11: `insert(table, ${keys[Math.max(0,s.filled - 1)]})`,
    12: `insert(table, ${s.base + 3*s.size})`,
    13: `table = rehash(table, ${capacity})`,
  }
  const snippet = line >= 9 ? '›'+extra[line] : code.map((t,i)=>(i===line?'›':' ')+t).join('\n')
  const hints: Hints = s.filled < 3 ? [
    '先看飞船编号对泊位数取余的结果。','起点被占用就沿编号递增，越过末尾回到 0。',`这艘船应停在 ${next} 号位。`,
  ] : s.extra==='expand' ? [
    '扩容前后，编号相同的飞船起点相同吗？','所有未删除的编号都要按新容量重新取余。',`${target} % ${capacity} = ${target % capacity}，从这里开始。`,
  ] : [
    `${target} 号可能被前面的船挤到哪里？`,
    `从 ${target % capacity} 出发，遇到 × 要向后查。只有从未占用的空位才能终止探测。`,
    s.deletion === 'clear' && s.path.length > 1 ? '留下删除标记再查一次，比较哪一步开始不同。' : `把 ${keys[1]} 改成删除标记，沿 ${positions.join(' → ')} 查找。`,
  ]
  return answer(s,text,snippet,hints,outcome,reason)
}

export function hashAction(s: HashState, action: string, index = -1): StageStep {
  const view = hashLayout(s)
  const { keys, target, positions, next } = view
  if (action === 'size' || action === 'base') {
    const m = action === 'size' ? Math.max(5, Math.min(9, Math.round(index))) : s.size
    const base = action === 'base' ? Math.max(0, Math.min(m-1, Math.round(index))) : s.base % m
    return hashAnswer({...hashInitial(0,m),base}, `新编号 ${base}、${base+m}、${base+2*m}，它们除以 ${m} 的余数都是 ${base}。`,0)
  }
  if (action === 'dock') return hashAnswer({ ...hashInitial(0,s.size),base:s.base,filled:0 }, `点选 ${keys[0]} 号飞船的泊位。`,1)
  if (s.filled < 3) {
    if (index !== next) return hashAnswer(s,`从 ${s.base} 号位出发，寻找第一个空位。`,7,'mistake','未按线性探测顺序插入')
    return hashAnswer({...s,filled:s.filled+1}, `${keys[s.filled]} 号已停入 ${index} 号位。`+(s.filled===2?'可以移走中间一艘船了。':`下一艘是 ${keys[s.filled+1]} 号。`),11)
  }
  if (action === 'clear' || action === 'mark') {
    return hashAnswer({...s, deletion:action,path:[],extra:'none'}, `${keys[1]} 号已离开。现在查找 ${target} 号。`,action==='clear'?9:10)
  }
  if (action === 'reuse' && s.mark.length) {
    return hashAnswer({...s,deletion:'mark',extra:'reuse',path:[]}, `新船 ${view.replacement} 号复用 × 泊位，原目标还能查到吗？`,12)
  }
  if (action === 'expand' && s.mark.length) {
    return hashAnswer({...s,deletion:'mark',extra:'expand',path:[]}, `将原船队中未删除的 ${keys[0]} 和 ${target} 按 ${s.size+2} 个泊位重新插入，再找 ${target}。`,13)
  }
  if (s.deletion==='none') return hashAnswer(s, `先选择如何删除 ${keys[1]} 号，再逐格探测。`,0)
  const start = view.hit || view.miss
  const expected = start ? target % view.capacity : next
  if (action === 'slot' && index !== expected) return hashAnswer(s, start || !s.path.length ? '第一格应由目标编号取余决定。' : '每次前进一步，遇到表尾回到 0。',start || !s.path.length ? 1:7,'mistake','探测次序错误')
  const path = start ? [expected] : [...s.path,expected]
  const n = {...s,path}
  const {hit,miss} = hashLayout(n)
  if ((hit || miss) && s.extra === 'none') n[s.deletion] = path
  const both = !!(n.clear.length && n.mark.length)
  if (both && (hit || miss) && s.extra==='none') {
    return hashAnswer(n,`对照完成。分歧发生在 ${positions[1]} 号位，清空会提前停止，× 让探测继续。`,hit?6:4,'success')
  }
  // The brief explicitly asks for both runs. Reproducing the expected failure
  // is an observation, not a learner error in the teacher report.
  if (miss) return hashAnswer(n, `遇到空位而停止，${target} 仍在 ${positions[2]} 号位。试试另一种删除方式。`,4)
  if (hit) return hashAnswer(n, `第 ${path.length} 次探测找到 ${target}。`+(s.extra==='none'?'再试直接清空并比较。':''),6,s.extra==='none'?'progress':'success')
  return hashAnswer(n,view.slots[expected]==='×'?'这里有删除标记，继续前进。':`${view.slots[expected]} 与 ${target} 不同，继续前进。`,7)
}

export type QueenState = {
  kind:'queen'
  size:number
  path:number[]
  show:boolean
  attempts:number
  leaves:number[][]
  lock:number
  first:number | null
}

export function queenInitial(seed=0,challenge=false,n = seed ? 5 + (seed-1)%2 : 4):QueenState {
  // A forced first row for transfer rounds must have a valid continuation.
  const firsts = n === 5 ? [0,1,2,3,4] : n === 6 ? [1,2,3,4] : [1,2]
  const first = seed ? firsts[(seed-1)%firsts.length] : null
  return { kind:'queen', size:n, first, path:first===null?[]:[first], show:!challenge, attempts:0, leaves:[],lock:-1 }
}

export function attacks(path:number[], row:number, col:number) {
  return path.flatMap((value,i)=>value===col || Math.abs(value-col)===Math.abs(row-i) ? [i] : [])
}

export function legalColumns(size:number,path:number[]) {
  return Array.from({length:size},(_,i)=>i).filter(c=>!attacks(path,path.length,c).length)
}

export function pathLabel(path:number[]) {
  return path.map(i=>i+1).join(' → ')
}

export function queenMetrics(s:QueenState) {
  const ends = legalColumns(s.size,s.path)
  const win = s.path.length===s.size
  const dead = !win && !ends.length
  const row = s.path.length
  const conflict = s.lock>=0 ? attacks(s.path,row,s.lock) : []
  const solutions = s.leaves.filter(l=>l.length===s.size).length
  const visited = new Set<string>()
  for(const branch of [...s.leaves,s.path]){
    for(let k=1;k<=branch.length;k++) visited.add(branch.slice(0,k).join(''))
  }
  return {ends,win,dead,row,conflict,solutions,nodes:visited.size}
}

// Traces displayed on the right are a prefix tree, including (not overwriting)
// dead ends. Rendering only the recent leaves keeps each vertex readable.
export function queenTree(s:QueenState) {
  const live = s.path.join('')
  const encoded = s.leaves.map(branch=>branch.join(''))
  const recent = encoded.filter(p=>p!==live).slice(-3).concat([live])
  const levels = Array.from({length:s.size+1},()=>new Set<string>())
  levels[0].add('')
  for (const leaf of recent) for(let i=1;i<=leaf.length;i++) levels[i].add(leaf.slice(0,i))
  const at = (k:string) => ({
    x: 16+k.length*284/s.size,
    y: 12+(Array.from(levels[k.length]).indexOf(k)+.5)*134/levels[k.length].size,
  })
  return levels.flatMap(level=>Array.from(level).map(k=>{
    const point = at(k), parent = at(k.slice(0,-1)), middle = (point.x+parent.x)/2
    return { key:k, ...point, edge:k ? `M${parent.x} ${parent.y} C${middle} ${parent.y} ${middle} ${point.y} ${point.x} ${point.y}`:'',
      active:live.startsWith(k), number:k ? Number(k.at(-1))+1 : '✦', end:encoded.includes(k) ? k.length===s.size?'✓':'×':'' }
  }))
}

function queenAnswer(s:QueenState,text:string,line:number,outcome:Result='progress',reason?:string) {
  const q = queenMetrics(s)
  const code = [
    'def place(row):',
    '    if row == n: return True',
    '    for col in range(n):',
    '        if any(c == col or abs(c-col) == row-r',
    '               for r,c in enumerate(path)): continue',
    '        path.append(col)',
    '        if place(row+1): return True',
    '        path.pop()',
    '    return False',
  ].map((t,i)=>(i===line?'›':' ')+t).join('\n')
  const hints: Hints = q.win && s.first!==null ? [
    '固定首行之后，仍可从哪一行更换路线？','沿搜索树往回走，看哪些节点还有其他可行列。','点「另试一条路」，保留第一行，在第二行做不同的选择，比较后续的死路。',
  ] : q.win ? [
    '镜像方案也满足约束吗？','把每一列关于棋盘中线反射。',`各行从左数改成 ${pathLabel(s.path.map(v=>s.size-1-v))}。`,
  ] : q.dead ? [
    '同列与斜线方向有哪些信标？','整行都被照亮，需要撤回最近一次选择。','点「退一行」，再在相同的行选择另一列。没有可选列时继续后退。',
  ] : [
    '观察上一行的斜线，再排除已有信标所在的列。','横纵坐标差的绝对值相同时，两座信标位于同一条斜线。',`第 ${q.row+1} 行可以试第 ${q.ends.map(i=>i+1).join('、')} 列。合法的一步也可能走进死路。`,
  ]
  return answer(s,text,code,hints,outcome,reason)
}

export function queenAction(s:QueenState, action:string, col=-1):StageStep {
  const q = queenMetrics(s)
  if(action==='size'){
    const n = [4,5,6].includes(col)?col:4
    return queenAnswer({...queenInitial(0,!s.show,n)},`新棋盘 ${n} × ${n}，每一行都要放一座信标。`,0)
  }
  if(action==='light')return queenAnswer({...s,show:!s.show,lock:-1},s.show?'已关闭干扰预览，试着独立判断。':'已开启干扰预览。',3)
  if(action==='undo' || action==='restart'){
    const keep = s.first===null?0:1
    const path = s.path.slice(0,action==='restart'?keep:Math.max(keep,s.path.length-1))
    return queenAnswer({...s,path,lock:-1},`回到第 ${path.length+1} 行。已经走到尽头的分支会保留。`,7)
  }
  if(q.win || col<0 || col>=s.size) return queenAnswer(s,'当前棋盘已完成。试试镜像路线。',1)
  if(attacks(s.path,q.row,col).length){
    const blocked=attacks(s.path,q.row,col).map(v=>v+1)
    return queenAnswer({...s,lock:col}, `第 ${blocked.join('、')} 行的信标与此处冲突。`,4,'mistake','同列或对角线冲突')
  }
  const path = [...s.path,col]
  const complete = path.length===s.size
  const dead = !complete && !legalColumns(s.size,path).length
  const next = {...s,path,attempts:s.attempts+1,lock:-1}
  if ((complete||dead) && !s.leaves.some(b=>b.join('')===path.join(''))) next.leaves=[...s.leaves,path]
  if (complete) return queenAnswer(next,`全区点亮。路线 ${pathLabel(path)}，没有同列或对角线冲突。`,1,'success')
  if (dead) return queenAnswer(next,`第 ${path.length+1} 行无合法位置，撤销后保留这条分支。`,8)
  return queenAnswer(next,`第 ${path.length} 行，第 ${col+1} 列已点亮。`,5)
}

export type Lot = { name:string; weight:number; value:number }
export type CargoState = {
  kind:'cargo'
  target:'whole'|'fuel'
  mode:'whole'|'fuel'
  capacity:number
  lots:Lot[]
  amounts:number[]
  record:{whole:number;fuel:number}
  row:number
  column:number
  proof:boolean
  fault:boolean
  reverse:boolean
  from:number
  to:number
}

export function cargoInitial(chapter:number, seed=0):CargoState {
  const mode = chapter===14 ? 'whole' : 'fuel'
  const m=seed%3+5, bonus=seed%3
  // Same manifest for the two chapters. A is denser, but B+C is worth more.
  return {
    kind:'cargo',target:mode,mode,capacity:2*m,
    lots:[{name:'甲',weight:m+1,value:12+2*bonus},{name:'乙',weight:m,value:9+2*bonus},{name:'丙',weight:m,value:9+2*bonus}],
    amounts:[0,0,0],record:{whole:0,fuel:0},row:3,column:2*m,proof:false,fault:false,reverse:false,from:1,to:0,
  }
}

export type Cell = {row:number;column:number;take:boolean;value:number}
export function cargoTable(lots:Lot[], capacity:number) {
  const table = Array.from({length:lots.length+1},()=>Array<number>(capacity+1).fill(0))
  for(let i=1;i<=lots.length;i++){
    const {weight:w,value:v}=lots[i-1]
    for(let c=1;c<=capacity;c++)table[i][c]=Math.max(table[i-1][c], c>=w?table[i-1][c-w]+v:0)
  }
  const trace:Cell[]=[]
  const chosen = lots.map(()=>0)
  let room=capacity
  for(let i=lots.length;i>0;i--){
    const use=table[i][room] > table[i-1][room]
    trace.push({row:i,column:room,take:use,value:table[i][room]})
    if(use){chosen[i-1]=lots[i-1].weight;room-=lots[i-1].weight}
  }
  return {table, trace, chosen, optimal:table[lots.length][capacity]}
}

export function cargoFuel(lots:Lot[], capacity:number) {
  const chosen=lots.map(()=>0)
  let room=capacity
  const order=lots.map((_,i)=>i).sort((i,j)=>density(lots[j])-density(lots[i]))
  for(const i of order){
    const add=Math.min(lots[i].weight,room)
    chosen[i]=add
    room-=add
  }
  return {chosen, optimal:cargoValue(lots,chosen),order}
}

export function density(lot:Lot){ return lot.value/lot.weight }
export function pretty(n:number){return Number(n.toFixed(2))}
export function cargoValue(lots:Lot[],amounts:number[]){
  return amounts.reduce((sum,amt,i)=>sum + amt*density(lots[i]),0)
}
export function cargoMetrics(s:CargoState){
  const whole=cargoTable(s.lots,s.capacity)
  const fuel=cargoFuel(s.lots,s.capacity)
  const best=s.mode==='whole'?whole:fuel
  const used=s.amounts.reduce((a,b)=>a+b,0)
  const remaining=s.capacity-used
  const value=cargoValue(s.lots,s.amounts)
  const lot=s.lots[s.row-1]
  const skip=whole.table[s.row-1][s.column]
  const source=s.column-lot.weight
  const add=source>=0?whole.table[s.row-1][source]+lot.value:null
  const won=Math.abs(value-best.optimal)<1e-7
  const delta=density(s.lots[s.to])-density(s.lots[s.from])
  const limit=s.from===s.to?0:Math.min(s.amounts[s.from],s.lots[s.to].weight-s.amounts[s.to])
  return { whole,fuel,best,used,remaining,value,won,skip,source,add,lot,delta,limit }
}

export function oneItem(reverse:boolean){
  const dp=[0,0,0,0,0]
  const writes = reverse?[4,3,2]:[2,3,4]
  return writes.map(c=>{
    const read=dp[c-2]
    dp[c]=Math.max(dp[c],read+3)
    return {c,read,after:dp.slice()}
  })
}

function cargoAnswer(s:CargoState,text:string,line:number,outcome:Result='progress',reason?:string){
  const g=cargoMetrics(s), whole=s.mode==='whole'
  const lines = s.fault ? [
    'dp = [0] * 5',
    'for c in '+(s.reverse?'range(4, 1, -1)':'range(2, 5)')+':',
    '    dp[c] = max(dp[c], dp[c-2]+3)',
  ] : whole ? [
    'for i, (w, v) in enumerate(lots, 1):',
    '    for c in range(capacity+1):',
    '        best = dp[i-1][c]',
    '        if c >= w:',
    '            best = max(best, dp[i-1][c-w]+v)',
    '        dp[i][c] = best',
    'for i in range(len(lots), 0, -1):',
    '    if dp[i][room] > dp[i-1][room]:',
    '        room -= lots[i-1][0]',
  ] : [
    'order = sorted(lots, key=lambda x: -x.value/x.weight)',
    'for lot in order:',
    '    amount = min(room, lot.weight)',
    '    total += amount * lot.value / lot.weight',
    '    room -= amount',
    'gain = swap * (to_density - from_density)',
  ]
  const hints:Hints=s.fault?[
    '这里只有一台设备。为什么可能被记了两次？',
    '看写入容量 4 时，读取的 dp[2] 是否在本轮被写过。',
    '倒序读取可保证使用上一轮的值，单件设备最高价值为 3。',
  ]:whole?[
    '先尝试把单位价值最高的一件搬进来。还剩几吨空位？',
    '点表格的一格，查看同一容量下不装它，或先为它腾出空间再装入的价值。',
    `可选 ${s.lots.filter((_,i)=>g.whole.chosen[i]).map(l=>l.name).join('、')}，总价值 ${g.whole.optimal}。每件只出现一次。`,
  ]:[
    '两批燃料一样重时，哪一批能带来更高价值？',
    '试试把低密度燃料换成相同重量的高密度燃料，观察总价值如何变化。',
    `依次装入 ${g.fuel.order.filter(i=>g.fuel.chosen[i]).map(i=>s.lots[i].name+g.fuel.chosen[i]+' 吨').join('、')}，最大价值 ${pretty(g.fuel.optimal)}。`,
  ]
  return answer(s,text,lines.map((t,i)=>(i===line?'›':' ')+t).join('\n'),hints,outcome,reason)
}

export function cargoAction(s:CargoState,act:string,i=0,k=0):StageStep {
  const g=cargoMetrics(s)
  const whole=s.mode==='whole'
  if(act==='capacity'){
    const capacity=Math.max(7,Math.min(16,Math.round(i)))
    return cargoAnswer({...s,capacity,column:capacity,row:3,amounts:[0,0,0],record:{whole:0,fuel:0},proof:false,fault:false},`船舱限重已调整到 ${capacity} 吨，重新试装。`,0)
  }
  if(act==='whole'||act==='fuel') {
    return cargoAnswer({...s,mode:act,amounts:[0,0,0],proof:false,fault:false},act==='whole'?'设备不可拆，每件只能装一次。':'燃料可分，同一批的单位价值保持不变。',0)
  }
  if(act==='empty')return cargoAnswer({...s,amounts:[0,0,0],proof:false,fault:false},'已卸货，保留同一限重下的记录。',0)
  if(act==='proof'){
    return cargoAnswer({...s,proof:!s.proof,fault:false},s.proof?'关闭对照。':whole?
      `最优值为 ${g.whole.optimal}，从最后一格沿高亮路线向上读，找出装入的设备。`:
      `最优值为 ${pretty(g.fuel.optimal)}。在未用完高密度燃料前，可以等重换走低密度燃料。`,whole?7:0)
  }
  if(act==='fault'||act==='reverse'){
    const reverse=act==='fault'?false:!s.reverse
    const fault=act==='fault'?!s.fault:true
    return cargoAnswer({...s,fault,reverse},!fault?'回到本次的三件设备。':reverse?'倒序写入，读取上一轮，设备只算一次。':'正序更新，读取了本轮刚写入的值，出现重复设备。',2)
  }
  if(act==='cell'){
    const n={...s,row:i,column:k}
    const v=cargoMetrics(n)
    return cargoAnswer(n,`容量 ${k} 吨。不装 ${v.skip}，`+(v.add===null?'装不下。':`装入 ${v.add}，取较大值。`),v.add===null?2:4)
  }
  if(act==='from'||act==='to')return cargoAnswer({...s,[act]:i},`选中${act==='from'?'换出':'换入'}燃料 ${s.lots[i].name}。`,5)
  const amounts=s.amounts.slice()
  let text=''
  if(act==='swap'){
    if(!g.limit || whole)return cargoAnswer(s,'先装入换出的燃料，再选择另一种有库存的燃料。',5)
    const w=Math.min(1,g.limit)
    amounts[s.from]-=w
    amounts[s.to]+=w
    text=`用 ${s.lots[s.to].name} 替换 ${w} 吨${s.lots[s.from].name}，价值变化 ${pretty(w*g.delta)}。`
  }else if(act==='load'||act==='valve'){
    const item=s.lots[i]
    const w=act==='valve'&&!whole?Math.round(k*2)/2:amounts[i]>0?0:whole?item.weight:Math.min(item.weight,g.remaining)
    if(w<0||w>item.weight||w>g.remaining+amounts[i]||(!w&&!amounts[i]&&act!=='valve')){
      return cargoAnswer(s,`舱内只剩 ${g.remaining} 吨，先卸货或调整载重。`,whole?3:2,'mistake','载重超限')
    }
    amounts[i]=w
    text=`${item.name} 已装 ${w} 吨。`
  }else return cargoAnswer(s,'选择一件物资。',0)
  const value=cargoValue(s.lots,amounts)
  const n = {...s,fault:false,amounts,record:{...s.record,[s.mode]:Math.max(s.record[s.mode],value)}}
  const met = Math.abs(value-g.best.optimal)<1e-7
  const success=met && s.target===s.mode
  return cargoAnswer(n,text+`当前价值 ${pretty(value)}。`+(success?'达成本章最优装载。':met?'已达对照组最优，切回本章规则试试。':''),
    act==='swap'?5:whole?4:3,success?'success':'progress')
}

export type Discovery = HashState|QueenState|CargoState

export function initial(chapter:number,seed:number,challenge:boolean):Discovery{
  return chapter===6?hashInitial(seed):chapter===13?queenInitial(seed,challenge):cargoInitial(chapter,seed)
}
