// All positions are integral SVG coordinates. A route is an undirected, positive edge.
export type Point=[number,number]
export type Link=[number,number,number,boolean]
export type Graph={kind:'graph';nodes:Point[];links:Link[];start:number;end:number}
export type Sort={kind:'sort';values:number[]}
export type Cargo={kind:'cargo';items:Point[];capacity:number;split:boolean}
export type Design=Graph|Sort|Cargo
export type Kind=Design['kind']
export type Work={id:string;title:string;at:number;chapter:number;steps:string[];design:Design}
export const key='fieldbook:creations'
export const names={graph:'星际航线',sort:'星港分拣',cargo:'补给装舱'}
export const chapterOf=(d:Design)=>d.kind==='graph'?9:d.kind==='sort'?11:d.split?15:14
export const sample=(kind:Kind):Design=>{
 if(kind==='sort')return {kind,values:[6,3,6,1,4,3,2]}
 if(kind==='cargo')return {kind,capacity:10,items:[[2,60],[4,100],[6,120]],split:false}
 return {kind,nodes:[[80,175],[270,65],[270,276],[467,152],[633,213]],
 links:[[0,1,1,true],[1,3,2,true],[3,4,2,true],[0,2,5,true],[2,4,6,true],[2,3,2,true]],start:0,end:4}
}
function int(x:unknown,l:number,h:number){return Number.isInteger(x)&&Number(x)>=l&&Number(x)<=h}
export function valid(x:any):x is Design{
 if(!x||typeof x!=='object'||Array.isArray(x))return false
 const fields=(keys:string)=>Object.keys(x).sort().join()===keys
 const pair=(p:unknown)=>Array.isArray(p)&&p.length===2
 if(x.kind==='sort')return fields('kind,values')&&Array.isArray(x.values)&&int(x.values.length,2,10)&&x.values.every((v:unknown)=>int(v,1,99))
 if(x.kind==='cargo')return fields('capacity,items,kind,split')&&typeof x.split==='boolean'&&int(x.capacity,1,50)&&Array.isArray(x.items)&&int(x.items.length,1,7)&&x.items.every((p:any)=>pair(p)&&int(p[0],1,50)&&int(p[1],1,999))
 if(x.kind!=='graph'||!fields('end,kind,links,nodes,start')||!Array.isArray(x.nodes)||!int(x.nodes.length,2,8)||!x.nodes.every((p:any)=>pair(p)&&int(p[0],40,660)&&int(p[1],40,300)))return false
 const node=(i:any)=>int(i,0,x.nodes.length-1)
 const ids=new Set<string>()
 return node(x.start)&&node(x.end)&&x.start!==x.end&&Array.isArray(x.links)&&x.links.length<=28&&x.links.every((e:any)=>{
  if(!Array.isArray(e)||e.length!==4||!node(e[0])||!node(e[1])||e[0]===e[1]||!int(e[2],1,99)||typeof e[3]!=='boolean')return false
  const id=e.slice(0,2).sort().join()
  if(ids.has(id))return false
  ids.add(id)
  return true
 })
}
export type Frame={caption:string;path?:number[];order?:number[];focus?:number[];load?:number[]}
export type Lane={name:string;frames:Frame[];result:string;score:number}
export type Study={lanes:[Lane,Lane];question:string;answer:number;explain:string}
export const fmt=(v:number)=>String(+v.toFixed(2))
export const route=(path:number[])=>path.map(n=>n+1).join(' → ')
function navigate(g:Graph,weighted:boolean):Lane{
 const name=weighted?'最省燃料 · Dijkstra':'最少跳数 · BFS'
 const cost=g.nodes.map(()=>Infinity),back=g.nodes.map(()=>-1),done=new Set<number>()
 const waiting=[g.start],frames:Frame[]=[]
 cost[g.start]=0
 while(waiting.length){
  if(weighted)waiting.sort((a,b)=>cost[a]-cost[b]||a-b)
  const v=waiting.shift()!
  done.add(v)
  const path=[v]
  while(back[path[0]]!==-1)path.unshift(back[path[0]])
  const score=path.slice(1).reduce((sum,x,i)=>sum+g.links.find(([a,b])=>(a===path[i]&&b===x)||(a===x&&b===path[i]))![2],0)
  const result=(path.length-1)+' 跳 · '+score+' 燃料'
  frames.push({path,caption:route(path)+'　'+result})
  if(v===g.end)return {name,frames,result,score}
  for(const [a,b,w,on] of g.links){
   if(!on||v!==a&&v!==b)continue
   const n=v===a?b:a,d=cost[v]+(weighted?w:1)
   if(done.has(n)||cost[n]<=d)continue
   cost[n]=d;back[n]=v
   if(!waiting.includes(n))waiting.push(n)
  }
 }
 frames.push({path:[],caption:'航线中断，终点不可达'})
 return {name,frames,result:'不可达',score:-1}
}
function sorted(d:Sort,insert:boolean):Lane{
 const a=d.values.map((_,i)=>i),frames:Frame[]=[{order:[...a],caption:'初始顺序'}]
 let score=0,swaps=0
 const step=(i:number,j:number,swap:boolean)=>{
  score++
  if(swap){[a[i],a[j]]=[a[j],a[i]];swaps++}
  frames.push({order:[...a],focus:[i,j],caption:score+' 次比较 · '+swaps+' 次交换'})
 }
 if(insert){
  for(let i=1;i<a.length;i++){
   for(let j=i;j>0;j--){
    const swap=d.values[a[j-1]]>d.values[a[j]]
    step(j-1,j,swap)
    if(!swap)break
   }
  }
 }else{
  for(let i=0;i<a.length-1;i++){
   let min=i
   for(let j=i+1;j<a.length;j++){
    step(j,min,false)
    if(d.values[a[j]]<d.values[a[min]])min=j
   }
   if(min!==i){
    [a[i],a[min]]=[a[min],a[i]];swaps++
    frames.push({order:[...a],focus:[i,min],caption:score+' 次比较 · '+swaps+' 次交换'})
   }
  }
 }
 const changed=a.some((n,i)=>i>0&&d.values[a[i-1]]===d.values[n]&&a[i-1]>n)
 const tied=new Set(d.values).size!==a.length
 const result=score+' 次比较'+(tied?(changed?' · 重号换位':' · 重号保序'):'')
 frames[frames.length-1].caption+='。'+(tied?(changed?'本轮重号换位':'本轮重号保序'):'')
 return {name:insert?'插入排序':'选择排序',frames,result,score}
}
function load(d:Cargo,optimal:boolean):Lane{
 const {items,capacity,split}=d,load=items.map(()=>0)
 const frames:Frame[]=[{load:[...load],caption:'空舱'}]
 const order=items.map((_,i)=>i)
 let weight=0,score=0
 function pick(i:number,f:number){
  load[i]=f;weight+=items[i][0]*f;score+=items[i][1]*f
  frames.push({load:[...load],focus:[i],caption:'ABCDEFG'[i]+(f===1?' 整件':f?' 取 '+fmt(f*100)+'%':' 跳过')+' · '+fmt(weight)+' 吨 · 价值 '+fmt(score)})
 }
 if(optimal){
  // At most seven items. Enumerate all subsets to obtain an independent exact baseline.
  let best=0,chosen=0
  for(let mask=1;mask<(1<<items.length);mask++){
   let w=0,v=0
   for(const i of order)if(mask&(1<<i)){w+=items[i][0];v+=items[i][1]}
   if(w<=capacity&&v>best){best=v;chosen=mask}
  }
  for(const i of order)pick(i,chosen&(1<<i)?1:0)
 }else{
  order.sort((a,b)=>items[b][1]/items[b][0]-items[a][1]/items[a][0])
  for(const i of order){
   const space=capacity-weight
   pick(i,items[i][0]<=space?1:split?Math.max(0,space/items[i][0]):0)
  }
 }
 return {name:optimal?'整件最优':(split?'可拆分':'整件')+' · 按单价',frames,result:'价值 '+fmt(score),score}
}
export function study(d:Design):Study{
 if(!valid(d))throw Error('请检查实验参数')
 if(d.kind==='graph'){
  const a=navigate(d,false),b=navigate(d,true)
  return {lanes:[a,b],question:'最少消耗多少燃料？不可达填 −1',answer:b.score,
   explain:b.score<0?'两种算法都无法到达终点。试着重新连通航线。':a.score>b.score?'少跳并不保证省油。逐段相加，能省下 '+(a.score-b.score)+' 单位燃料。':'本轮两条线路耗油相同。改变一条边的权重再试。'}
 }
 if(d.kind==='sort'){
  const a=sorted(d,true),b=sorted(d,false)
  return {lanes:[a,b],question:'插入排序需要比较多少次？',answer:a.score,
   explain:'选择排序每轮都要扫完剩余区间。插入排序遇到有序前缀就停，本轮少比较 '+(b.score-a.score)+' 次。'}
 }
 const a=load(d,false),b=load(d,true)
 return {lanes:[a,b],question:'只拿整件，最大总价值是多少？',answer:b.score,
 explain:d.split?'允许拆分后，按单价装载比整件最优多得 '+fmt(a.score-b.score)+'。':b.score>a.score?'整件按单价优先少得 '+fmt(b.score-a.score)+'。换一组整件能更好地利用容量。':'本轮两种策略价值相同。改变容量，寻找整件贪心失效的反例。'}
}
export function summary(d:Design){
 const {lanes}=study(d)
 return lanes.map(l=>l.name+' · '+l.result)
}
