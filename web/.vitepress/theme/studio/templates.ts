export const chapters = [4,7,10,11,13] as const
export type Lesson = (typeof chapters)[number]
export type Value = number | boolean | null | Value[]
export type Bindings = Record<string,Value>
export type Frame = {
  line:number; vars:Bindings; depth:number; checks:number; writes:number; words:number
  output:number; condition?:boolean
}
export type Trace = {frames:Frame[]; output:string[]; error?:string; line?:number}
export type Edition = {chapter:number; title:string; code:string; output:string; steps:number; cost:number; createdAt:number}
const names:Record<Lesson,[string,string,string]>={
  4:['约瑟夫环','ring.py','点选一名探险员作起点，调整报数间隔，观察下一位从哪里开始。'],
  7:['树的遍历','tree.py','点选节点作为子树的根，切换遍历顺序，对照访问轨迹。'],
  10:['二分边界','edge.py','选择一个数作为目标，观察左闭右开区间怎样缩小。'],
  11:['星港排序','sort.py','依次点两张数字牌交换位置。把第一个 > 改成 < 再运行，观察出港顺序。'],
  13:['月面信标','queens.py','逐行点亮信标。用 Python 搜索剩余各行，观察死路与回退。']
}
export const lesson=(id:number):Lesson => chapters.find(n=>n===id)??11
export function describe(id:Lesson){
  const [title,file,help]=names[id]
  return {title,file,help}
}
const bounded=(x:unknown,fallback:number,min:number,max:number)=>typeof x==='number'&&Number.isInteger(x)&&x>=min&&x<=max?x:fallback
const items=(n:number)=>Array.from({length:n},(_,i)=>i)
const isInts=(x:unknown):x is number[]=>Array.isArray(x)&&x.length<=16&&x.every(k=>Number.isSafeInteger(k)&&Math.abs(k)<=9999)
export function ints(x:unknown,fallback:number[]=[]){return isInts(x)?x:fallback}
export function numbers(x:unknown,fallback:number[]){return isInts(x)&&x.length?x.slice():fallback}
export function rows(x:unknown){
  return Array.isArray(x)?x.filter(v=>isInts(v)&&v.length===3).slice(0,16) as number[][]:[]
}
export function safeQueen(path:number[],column:number){
  return !path.some((v,r)=>v===column||Math.abs(column-v)===path.length-r)
}
export function sceneFor(id:Lesson,state:unknown):Bindings{
  const src=state && typeof state==='object'?state as Record<string,unknown>:{}
  if(id===4){
    const n=bounded(src.n,7,2,14), stride=bounded(src.k,3,1,12)
    const count=bounded(src.tick??src.step??src.count,0,0,(n-1)*stride)
    const alive=items(n).map(i=>i+1), gone:number[]=[]
    let cursor=bounded(src.start,1,1,n)-1
    for(let c=1;c<=count;c++){
      if(c%stride===0)gone.push(...alive.splice(cursor,1))
      else cursor++
      cursor%=alive.length
    }
    return {alive,gone,cursor,stride,count}
  }
  if(id===7){
    const tree:number[][]=[]
    function add(value:unknown):number{
      if(!value || typeof value!=='object' || tree.length>12)return -1
      const {key,left,right}=value as Record<string,unknown>
      const at=tree.length
      tree.push([bounded(key,at,0,999),-1,-1])
      tree[at][1]=add(left)
      tree[at][2]=add(right)
      return at
    }
    add(src.root)
    if(!tree.length)tree.push([10,-1,1],[20,-1,2],[30,-1,-1])
    return {tree,root:0,order:1}
  }
  if(id===10){
    const series=numbers(src.series,[2,5,5,5,9])
    const lo=bounded(src.lo,0,0,series.length),hi=bounded(src.hi,series.length,lo,series.length)
    return {series,target:bounded(src.target,5,-9999,9999),upper:src.upper===true,lo,hi}
  }
  if(id===13){
    const n=bounded(src.size,4,4,6), cols:number[]=[]
    for(const c of ints(src.path)){
      if(c<0 || c>=n || !safeQueen(cols,c) || cols.length===n)break
      cols.push(c)
    }
    return {n,cols}
  }
  return {arr:numbers(src.values,[9,4,7,2,6])}
}
// Only splice the controlled input statements. Never overwrite a student's algorithm.
export function literal(x:Value){
  return typeof x==='boolean'?(x?'True':'False'):JSON.stringify(x)
}
export function patchInputs(code:string,prior:Bindings,next:Bindings):string|undefined{
  const lines=code.split('\n')
  for(const [key,value] of Object.entries(next)){
    if(literal(prior[key])===literal(value))continue
    const line=lines.indexOf(key+' = '+literal(prior[key]))
    if(line<0)return
    lines[line]=key+' = '+literal(value)
  }
  return lines.join('\n')
}
export function swapStatement(a:number,b:number){
  const key='arr['+a+'], arr['+b+']'
  return key+' = arr['+b+'], arr['+a+']'
}
export function program(id:Lesson,bindings:Bindings){
  const init=Object.entries(bindings).map(([k,v])=>k+' = '+literal(v)).join('\n')
  return init+'\n'+algorithms[id]
}
const algorithms:Record<Lesson,string>={
  11:`for end in range(len(arr) - 1, 0, -1):
    for j in range(end):
        if arr[j] > arr[j + 1]:
            arr[j], arr[j + 1] = arr[j + 1], arr[j]
print(arr)`,
  10:`while lo < hi:
    mid = (lo + hi) // 2
    if series[mid] < target or (upper and series[mid] == target):
        lo = mid + 1
    else:
        hi = mid
print(lo)`,
  4:`while len(alive) > 1:
    count += 1
    if count % stride == 0:
        gone.append(alive.pop(cursor))
    else:
        cursor += 1
    cursor %= len(alive)
print(gone, alive)`,
  7:`path = []
def visit(i):
    if i < 0:
        return
    key, left, right = tree[i]
    if order == 0:
        path.append(key)
    visit(left)
    if order == 1:
        path.append(key)
    visit(right)
    if order == 2:
        path.append(key)
visit(root)
print(path)`,
  13:`def solve():
    row = len(cols)
    if row == n:
        return True
    for col in range(n):
        safe = True
        for i in range(row):
            if cols[i] == col or abs(cols[i] - col) == row - i:
                safe = False
                break
        if safe:
            cols.append(col)
            if solve():
                return True
            cols.pop()
    return False
found = solve()
print(found, cols)`
}
