import { stations, routes } from '../paper/dispatch-state.ts'
import type { StageStep } from './contract'
type Result = 'success' | 'mistake' | 'progress'
type Tips = [string, string, string]
const event = (state: unknown, text: string, code: string, hints: Tips, outcome: Result = 'progress', reason = ''): StageStep =>
  ({ state, text, code, hints, outcome, ...(reason ? {reason} : {}) })
const list = (n:number) => Array.from({length:n}, (_,i)=>i)
const limit = (n:number, min:number, max:number) => Math.min(max, Math.max(min, Math.round(n)||0))

// Each draw determines the prize before the player chooses. The host always
// knows the answer and keeps precisely one alternative closed.
function draw(n:number, seed:number, trial:number, channel:number) {
  let k = Math.imul(seed+1,0x9e3779b9) ^ Math.imul(trial+1,0x85ebca6b) ^ (channel * 0x51b1a33)
  k = Math.imul(k ^ k>>>16,0x7feb352d)
  k = Math.imul(k ^ k>>>15,0x846ca68b)
  return Math.floor(((k ^ k>>>16)>>>0) / 4294967296 * n)
}
export function doorTrial(n:number, seed:number, trial:number, pick:number) {
  const prize=draw(n,seed,trial,0)
  const other=prize===pick ? (pick+1+draw(n-1,seed,trial,1))%n : prize
  return {prize,other,stay:prize===pick}
}
export const doorInit = (seed:number,n=[3,10,100][seed%3]) => ({ n, pick:-1, trial:0, swapWins:0, choice:'', guess:'', start:0 })
export function doorStep(s:ReturnType<typeof doorInit>,seed:number,key:string,num=0) {
  const tips:Tips=['选中的门最初有多大机会中奖？','主持人会避开你的门和奖品，只留下另一扇门。','若最初选错，剩下的另一扇一定有奖。换门概率为 (n−1)/n。']
  const turn=doorTrial(s.n,seed,s.start,s.pick)
  const code='n = '+s.n+'\nprize = randrange(n)\npick = '+Math.max(0,s.pick)+'\n› swap_wins += int(pick != prize)'
  if(key==='size')return event(doorInit(seed,num),'本轮改用 '+num+' 扇门，重新统计。','› n = '+num,tips)
  if(key==='pick'){
    const pick=limit(num,0,s.n-1),other=doorTrial(s.n,seed,s.trial,pick).other
    return event({...s,pick,start:s.trial},'初选 '+(pick+1)+' 号。主持人打开 '+(s.n-2)+' 扇空门，只留下 '+(other+1)+' 号与你的门。','› pick = '+pick+'  # 门号减一\nother = prize if prize != pick else choice([i for i in range(n) if i != pick])',tips)
  }
  if(key==='again')return event({...s,pick:-1,choice:'',start:s.trial},'奖品已重新放置。统计保留。','› prize = randrange(n)',tips)
  if(key==='guess')return event({...s,guess:num?'swap':'stay'},'已预测长期'+(num?'换门':'保留')+'更有利。','› prediction = "'+(num?'swap':'stay')+'"',tips)
  if(key==='batch'){
    if(!s.guess)return event(s,'先预测哪种策略长期更有利。',code,tips)
    let swapWins=s.swapWins
    for(let j=0;j<1000;j++)if(!doorTrial(s.n,seed,s.trial+j,s.pick).stay)swapWins++
    return event({...s,swapWins,trial:s.trial+1000},'同一批 1,000 局已复演。理论上换门胜率为 '+(s.n-1)+'/'+s.n+'，每批频率会波动。',code,tips,s.guess==='swap'?'success':'mistake',s.guess==='swap'?'':'保留与换门的条件概率')
  }
  const swap=key==='swap'
  return event({...s,choice:key,trial:s.trial+1,swapWins:s.swapWins+Number(!turn.stay)},'奖品在 '+(turn.prize+1)+' 号门。'+(swap!==turn.stay?'本局选对。':'本局未中。')+'用相同奖品位置比较另一种选择。',code,tips)
}

export type LandMode='plain'|'early'|'safe'
export const landInit=(seed:number)=>({h:seed?4+seed*3%9:8,d:seed?2+seed%4:3,mode:'plain' as LandMode,guard:false,trail:[] as number[],status:''})
export type Landing=ReturnType<typeof landInit>
export function fly(s:Landing,all:boolean){
  const trail=[...s.trail]
  let h=trail.at(-1)??s.h, status=''
  for(let i=0;i<(all?14:1);i++){
    if(s.guard && s.d===0){status='reject';break}
    if(h<=0){status=h===0?'landed':'crash';break}
    if(s.mode==='early' && h<s.d){status='hover';break}
    const next=h-(s.mode==='safe'?Math.min(h,s.d):s.d)
    trail.push(next)
    if(h===next){status='stall';break}
    h=next
    if(h<=0){status=h===0?'landed':'crash';break}
  }
  return {...s,trail,status}
}
export const landMessages:Record<string,string>={crash:'越过地面',hover:'提前停机',stall:'循环未前进',landed:'平稳着陆',reject:'拒绝非法步长'}
export function landStep(s:Landing,key:string,num=0){
  const tips:Tips=['最后一步还剩多少米？','比较剩余高度和步长，过早停止仍会悬空。','步长必须大于 0。每次走 min(height, step)，高度严格减少直至 0。']
  let now={...s,trail:[] as number[],status:''}
  if(key==='height')now.h=limit(num,0,12)
  if(key==='stepSize')now.d=limit(num,0,6)
  if(key==='guard')now.guard=!s.guard
  if(key==='plain'||key==='early'||key==='safe')now.mode=key
  const code='height, step = '+now.h+', '+now.d+'\n'+(now.guard?'if step <= 0: raise ValueError()\n':'')+'while height > 0:\n'+(now.mode==='early'?'    if height < step: break\n':'')+'›    height -= '+(now.mode==='safe'?'min(height, step)':'step')
  if(key==='check'){
    const inputs=[[0,3],[1,3],[8,3],[9,3],[6,0]]
    for(const [h,d] of inputs){
      const tested=fly({...now,h,d},true)
      if(tested.status!==(d?'landed':'reject'))return event(tested,'复验失败。高度 '+h+'、步长 '+d+' 时'+landMessages[tested.status]+'。',code.replace('= '+now.h+', '+now.d,'= '+h+', '+d),tips,'mistake',landMessages[tested.status])
    }
    return event(fly(now,true),'通过 5 组边界复验，含高度 0、1、8、9 米和零步长。',code,tips,'success')
  }
  if(key==='step'||key==='run'){
    const test=fly(s,key==='run')
    const bad=['crash','hover','stall'].includes(test.status)
    return event(test,(landMessages[test.status]??'下降完成')+'。当前高度 '+(test.trail.at(-1)??test.h)+' 米。'+(test.status==='landed'?'再用边界数据验证程序。':''),code,tips,bad?'mistake':'progress',bad?landMessages[test.status]:'')
  }
  return event(now,'着陆程序已装载。从 '+now.h+' 米开始，步长 '+now.d+' 米。',code,tips)
}

// Both methods solve exactly the same duplicate-detection task. Define one cost
// unit as a key comparison or a table cell access. Auxiliary data only.
export const scanInit=(seed:number)=>({n:[16,32,64,8][seed%4],range:seed%2?256:64,dup:seed%3,tick:0,bet:''})
type Scan=ReturnType<typeof scanInit>
export function scanData(s:Scan,seed:number){
  const data=list(s.n).map(i=>(i*13+7+seed*5)%s.range)
  if(s.dup===1)data[1]=data[0]
  if(s.dup===2)data[s.n-1]=data[s.n-2]
  const checks:[number,number][]=[]
  outer:for(let i=0;i<s.n;i++)for(let j=i+1;j<s.n;j++){
    checks.push([i,j])
    if(data[i]===data[j])break outer
  }
  const seen=new Set<number>(), accesses:number[]=[]
  for(let i=0;i<data.length;i++){
    accesses.push(i)
    if(seen.has(data[i]))break
    seen.add(data[i])
    accesses.push(i)
  }
  const pairs=checks.length, marks=accesses.length+s.range
  return {data,pairs,marks,checks,accesses,last:Math.max(pairs,marks)}
}
export function scanStep(s:Scan,seed:number,key:string,num=0){
  const tips:Tips=['先让两条轨道处理同一批不重复的编号。','逐对比较最多 n(n−1)/2 次。标记法还需先清空整个编号表。','标记表每次读取一个槽，若未标记再写入。编号范围远大于 n 时，初始化成本可能占主导。']
  const code='seen = [False] * '+s.range+'\nfor x in ids:\n›    if seen[x]: return True\n    seen[x] = True\nreturn False'
  const pairCode='for i in range(len(ids)):\n    for j in range(i + 1, len(ids)):\n›        if ids[i] == ids[j]: return True\nreturn False'
  let t={...s,tick:0,bet:''}
  if(key==='n')t.n=num
  if(key==='range')t.range=num
  if(key==='dup')t.dup=num
  if(key==='bet')return event({...t,bet:num?'marks':'pairs'},'预测'+(num?'标记表':'逐对法')+'更省操作。',num?code:pairCode,tips)
  if(key==='step'||key==='more'||key==='run'){
    if(!s.bet)return event(s,'先在两种算法中选一个作为预测。',code,tips)
    const d=scanData(s,seed),tick=Math.min(s.tick+(key==='step'?1:key==='more'?16:d.last),d.last)
    const correct=d.pairs===d.marks || s.bet===(d.pairs<d.marks?'pairs':'marks')
    const desc='逐对比较 '+Math.min(tick,d.pairs)+' 次，标记表读写 '+Math.min(tick,d.marks)+' 次。'
    return event({...s,tick},desc+(tick===d.last?'两者都判定'+(s.dup?'存在重复。':'无重复。'):'运行中。'),tick<=s.range?code.replace('›','').replace('seen =','› seen ='):s.bet==='marks'?code:pairCode,tips,tick<d.last?'progress':correct?'success':'mistake',tick===d.last&&!correct?'时间与空间代价比较':'')
  }
  return event(t,'任务设为 '+t.n+' 个编号，标记表 '+t.range+' 格。',code.replace(String(s.range),String(t.range)),tips)
}

export const teleInit=(seed:number)=>{
  const id=String(7+seed*11%93).padStart(3,'0'), target=seed?-1-seed*7%124:-2
  return {id,target,raw:256+target,label:['云A','星B','月C','港D'][seed%4],text:false,signed:false,split:2,validated:false}
}
export function packet(s:ReturnType<typeof teleInit>){
  const bytes=Array.from(new TextEncoder().encode(s.label))
  const decode=(a:number[])=>new TextDecoder().decode(Uint8Array.from(a))
  return {bytes,station:decode(bytes.slice(0,s.split))+decode(bytes.slice(s.split)),temp:s.signed&&s.raw>127?s.raw-256:s.raw,id:s.text?s.id:String(+s.id)}
}
export function teleStep(s:ReturnType<typeof teleInit>,key:string,num=0){
  const now={...s,validated:false}
  if(key==='bit')now.raw^=1<<(7-limit(num,0,7))
  if(key==='signed')now.signed=!s.signed
  if(key==='text')now.text=!s.text
  if(key==='split')now.split=limit(num,1,3)
  const d=packet(now)
  const tips:Tips=['舱号的前导零能丢吗？看温度字段的最高位。','八位补码的最高位权重是 −128。一个常用中文字符在 UTF-8 中占 3 字节。','舱号保留文本。把字节设为 '+(s.target+256).toString(2)+' 并按补码读取，在第 3 字节后切分。']
  const code='id = '+(now.text?'"'+s.id+'"':'int("'+s.id+'")')+'\nraw = '+now.raw+'\ntemp = '+(now.signed?'raw - 256 if raw >= 128 else raw':'raw')+'\nbuf = "'+s.label+'".encode("utf-8")\nname = buf[:'+now.split+'].decode(errors="replace") + buf['+now.split+':].decode(errors="replace")'
  const line=key==='text'?'id =':key==='split'?'name =':key==='bit'?'raw =':'temp ='
  const actual=code.replace(line,'› '+line)
  if(key==='send'){
    const why=d.id!==s.id?'舱号丢失前导零':d.temp!==s.target?'温度解释错误':d.station!==s.label?'UTF-8 字符被截断':''
    return event({...now,validated:!why},why?'通信失败，'+why+'。':'收到 '+s.label+' 回执，'+s.id+' 号舱温度 '+s.target+'℃。',actual,tips,why?'mistake':'success',why)
  }
  return event(now,'接收值　'+d.id+' 号舱 · '+d.temp+'℃ · '+d.station,actual,tips)
}

export const ringInit=(seed:number)=>({n:seed?5+seed%6:7,k:seed?2+seed%4:3,start:seed?seed%5+1:1,tick:0,pick:0,wired:false})
type Ring=ReturnType<typeof ringInit>
export function ringData(s:Ring){
  const seats=list(s.n).map(i=>i+1), order:number[]=[]
  let index=s.start-1,moves=0,hops=0,last=0
  for(let step=1;step<=Math.min(s.tick,(s.n-1)*s.k);step++){
    last=seats[index]
    if(step%s.k===0){
      order.push(last)
      moves+=seats.length-index-1
      seats.splice(index,1)
    }else{index++;hops++}
    index%=seats.length
  }
  const previous=seats[(index+seats.length-1)%seats.length]
  return {seats,order,moves,hops,last,previous,current:seats[index],after:seats[(index+1)%seats.length],finished:seats.length===1}
}
export function ringStep(s:Ring,key:string,num=0){
  const tips:Tips=['先选一个人作为最后的幸存者。','从第一位报 1，出列后由下一位接着报 1。数组中右侧的人要向左移动。','持有前驱时，只需让前驱指向当前节点的后继。连线改动的次数和报数指针移动次数分别统计。']
  const code='i = (i + '+(s.k-1)+') % len(seats)\n› seats.pop(i)\n# 循环链表中对应的操作\nprev.next = current.next'
  const m=ringData(s)
  if(key==='wire'){
    if(num!==m.after)return event(s,'应跳过 '+m.current+' 号，接回它的下一位。',code,tips,'mistake','误接后继')
    return event({...s,wired:true,tick:s.tick+1},'重新接线 '+m.previous+' → '+m.after+'，'+m.current+' 号离开。',code.replace('› ','').replace('prev','› prev'),tips,m.seats.length===2?'success':'progress')
  }
  if(key==='pick')return event({...s,pick:num},'预测 '+num+' 号将留下。','› predicted = '+num,tips)
  if(key==='step'||key==='next'||key==='run'){
    const t={...s,tick:Math.min((s.n-1)*s.k,key==='step'?s.tick+1:key==='next'?s.tick+s.k-s.tick%s.k:s.n*s.k)}
    const a=ringData(t)
    const desc=a.finished?'最后留下 '+a.current+' 号。'+(s.pick?'预想'+(s.pick===a.current?'吻合。':'不同，复盘第一次出列。'):''):a.last+' 号报 '+((t.tick-1)%s.k+1)+(t.tick%s.k===0?'，出列。':'。')
    const wrong=a.finished&&!!s.pick&&s.pick!==a.current
    return event(t,desc,code,tips,a.finished?(wrong?'mistake':s.pick?'success':'progress'):'progress',wrong?'环形报数起点':'')
  }
  const t={...s,tick:0,pick:0,wired:false}
  if(key==='n'){t.n=num;t.start=Math.min(t.n,t.start)}
  if(key==='k')t.k=num
  if(key==='start')t.start=num
  return event(t,'共 '+t.n+' 人，从 '+t.start+' 号开始，每 '+t.k+' 人离开一位。','› n, step, start = '+[t.n,t.k,t.start].join(', '),tips)
}

// Share the base map and IDs with the printed chapter. Durations are independent
// of the hop metric and apply in both directions.
export { stations }
type Edge = [number,number,number]
export const mapEdges:Edge[]=routes.map(([a,b],i)=>[a,b,[2,4,2,4,1,9,2,5,3,3][i]])
export const graphInit=(seed:number)=>({links:mapEdges.map(e=>e.slice() as Edge),target:[5,7,4,6][seed%4],from:-1,kind:'hops',cursor:0,history:[] as string[],isolated:false,changed:false,priority:0})
type Graph=ReturnType<typeof graphInit>
export function solveChart(edges:Edge[],fast:boolean){
  const n=stations.length
  const cost=list(n).map(()=>Infinity),paths=list(n).map(()=>[] as number[])
  const visited=new Set<number>()
  const neighbors=list(n).map(()=>[] as number[])
  for(const [u,v,w] of edges)if(w>0){neighbors[u].push(v);neighbors[v].push(u)}
  paths[0]=[0];cost[0]=0
  // BFS (FIFO) for hops. Minimum tentative distance first for travel time.
  const queue=[0]
  while(queue.length){
    if(fast)queue.sort((a,b)=>cost[a]-cost[b]||a-b)
    const i=queue.shift()!
    if(visited.has(i))continue
    visited.add(i)
    for(const j of neighbors[i]){
      const w=fast?edges.find(([a,b])=>a===i&&b===j||b===i&&a===j)![2]:1
      if(cost[j]>cost[i]+w){
        cost[j]=cost[i]+w
        paths[j]=[...paths[i],j]
        queue.push(j)
      }
    }
  }
  return {cost,paths,neighbors,order:[...visited]}
}
export function graphData(s:Graph){
  const bfs=solveChart(s.links,false),fast=solveChart(s.links,true)
  const best=s.kind==='hops'?bfs:fast
  const order=list(stations.length).filter(i=>i&&best.paths[i].length).sort((i,j)=>
    s.priority?best.cost[i]-best.cost[j]||stations[j].parcels-stations[i].parcels:stations[j].parcels-stations[i].parcels||best.cost[i]-best.cost[j])
  const path=best.paths[s.target]
  return {bfs,fast,best,order,path,reachable:path.length>0}
}
export function graphStep(s:Graph,key:string,num=0){
  const tips:Tips=['只切断一条航线，是否一定会增加跳数？','选中线路可以封航。移除所有连向目标的航线使它失联，再接通一条新航线。','最少跳数用 BFS，非负航时的最短时间可用 Dijkstra。配送顺序还取决于包裹优先级。']
  const t={...s,links:s.links.map(e=>[...e] as Edge),cursor:0}
  let text=''
  if(key==='target'){t.target=num;t.from=-1;t.isolated=false;t.changed=false;text='目标为 '+stations[num].name+'。'}
  if(key==='hops'||key==='fast'){t.kind=key;text=key==='hops'?'按无权图比较跳数。':'按航行时长选择路径。'}
  if(key==='priority'){t.priority=1-s.priority;text=t.priority?'先派送距离更近的站点。':'先派送包裹更多的站点。'}
  if(key==='step'){t.cursor=(s.cursor+1)%(graphData(s).best.order.length+1);text=t.cursor?'已经访问 '+t.cursor+' 个站点。':'重新开始遍历。'}
  if(key==='edge'){
    const edge=t.links[num]
    edge[2]=edge[2]?0:(mapEdges[num]?.[2]??2)
    text=stations[edge[0]].name+' — '+stations[edge[1]].name+(edge[2]?' 已通航。':' 已封航。')
    t.changed=true
  }
  if(key==='link'){
    if(s.from<0||s.from===num){t.from=s.from===num?-1:num;text=t.from===-1?'已取消搭桥。':'再选一个站点，修复或新建一条 2 分钟航线。'}
    else {
      const a=Math.min(num,s.from),b=Math.max(num,s.from),prev=t.links.find(e=>e[0]===a&&e[1]===b)
      if(prev?.[2])return event({...s,from:-1},'这两个站点之间已有航线。','› if v in graph[u]: continue',tips)
      if(prev)prev[2]=2
      else t.links.push([a,b,2])
      t.from=-1;t.changed=true;text='新架设 '+stations[a].name+' — '+stations[b].name+'，航时 2 分钟。'
    }
  }
  const d=graphData(t)
  const diff='最少 '+d.bfs.cost[t.target]+' 跳，最快 '+d.fast.cost[t.target]+' 分钟。'
  const info=d.reachable?diff:'目标已经失联。请选择两个站点重新搭桥。'
  const edited=key==='edge'||(key==='link'&&s.from>=0&&t.from===-1)
  if(edited)t.history=[...s.history.slice(-2),text+info]
  if(!d.reachable)t.isolated=true
  const code=t.kind==='hops'?'while queue:\n    u = queue.popleft()\n›    for v in graph[u]:\n        if v not in seen:\n            seen.add(v)\n            queue.append(v)':'for v, weight in graph[u]:\n›    if dist[u] + weight < dist[v]:\n        dist[v] = dist[u] + weight\n        heappush(heap, (dist[v], v))'
  return event(t,text+info,code,tips,edited&&s.isolated&&d.reachable&&!graphData(s).reachable?'success':'progress')
}

// A dock can merge exactly when both sorted subdocks have completed.
// Subdock IDs encode the ancestry. Each completed action is replayable.
export interface Dock {id:string;data:number[];out:number[];cut:number}
export const dockInit=(seed:number)=>({
  nodes:[{id:'R',data:list(8).map((_,i)=>[7,2,5,3,9,6,8,1][(i+seed)%8]),out:[],cut:0}] as Dock[],
  active:'R',split:4,escapes:0,comparisons:0,
})
type Ship=ReturnType<typeof dockInit>
export function dockData(s:Ship) {
  const get=(key:string)=>s.nodes.find(n=>n.id===key)
  const done=(d:Dock)=>d.data.length===d.out.length
  const d=get(s.active)!,l=get(s.active+'L'),r=get(s.active+'R')
  const ready=!!l&&!!r&&done(l)&&done(r)
  const left=l?.out.filter(v=>!d.out.includes(v))??[],right=r?.out.filter(v=>!d.out.includes(v))??[]
  return {d,l,r,left,right,ready,done,complete:done(s.nodes[0]),height:Math.max(...s.nodes.map(n=>n.id.length))-1}
}
export function dockStep(s:Ship,key:string,num=0,id=''){
  const t={...s,nodes:s.nodes.map(n=>({...n,out:[...n.out]}))}
  const {d,left,right,ready,done}=dockData(t)
  const tips:Tips=['找到一件货的子坞。它已经天然有序。','某个船坞的两个子任务都已经完成，才可以比较队首。','8 件均分只需 3 层拆分，每次只拆 1 件则要 7 层。合并时先取更小的队首。']
  const code='if len(a) <= 1: return a\n› left = sort(a[:k])\nright = sort(a[k:])\nreturn merge(left, right)'
  const fail=(reason:string)=>event({...s,escapes:s.escapes+1},reason,code.replace('› ','').replace('return merge','› return merge'),tips,'mistake',reason)
  if(key==='cut')t.split=limit(num,1,d.data.length-1)
  if(key==='focus'){
    const target=t.nodes.find(v=>v.id===id)
    if(!target)return fail('找不到子任务')
    t.active=id;t.split=Math.max(1,Math.floor(target.data.length/2))
  }
  if(key==='split'){
    if(d.cut||done(d))return fail('当前任务已经拆分或完成')
    d.cut=s.split
    for(const [i,data] of [d.data.slice(0,s.split),d.data.slice(s.split)].entries())t.nodes.push({id:d.id+(i?'R':'L'),data,out:data.length===1?data.slice():[],cut:0})
    const next=t.nodes.find(n=>n.data.length>1&&!n.cut)
    if(next){t.active=next.id;t.split=Math.floor(next.data.length/2)}
    return event(t,'船坞分为 '+s.split+' 和 '+(d.data.length-s.split)+' 件，单件直接归位。',code,tips)
  }
  if(key==='merge'||key==='left'||key==='right'){
    if(!ready)return fail('子任务尚未完成')
    if(done(d))return fail('当前船坞已经合拢')
    while(left.length||right.length){
      const useLeft=!right.length||(left.length&&left[0]<=right[0])
      if(key==='left'&&!useLeft||key==='right'&&useLeft)return fail('先取较小的队首')
      if(left.length&&right.length)t.comparisons++
      d.out.push((useLeft?left:right).shift()!)
      if(key!=='merge')break
    }
    if(done(d)&&d.id!=='R'){
      t.active=d.id.slice(0,-1)
      if(!dockData(t).ready){
        const available=t.nodes.find(n=>n.cut&&!done(n)&&dockData({...t,active:n.id}).ready)
        if(available)t.active=available.id
      }
    }
    const complete=dockData(t).complete
    return event(t,complete?'星舰合拢！拆分高度 '+dockData(t).height+'，比较 '+t.comparisons+' 次。':'有序输出 '+d.out.join(' · ')+'。','while left and right:\n›    take(left if left[0] <= right[0] else right)',tips,complete?'success':'progress')
  }
  return event(t,key==='cut'?'切分位置 '+t.split+'。':'选中船坞 '+t.active+'。',code,tips)
}

export function initFrontier(chapter:number,seed:number){
  switch(chapter){
    case 0:return doorInit(seed)
    case 1:return landInit(seed)
    case 2:return scanInit(seed)
    case 3:return teleInit(seed)
    case 4:return ringInit(seed)
    case 9:return graphInit(seed)
    default:return dockInit(seed)
  }
}
