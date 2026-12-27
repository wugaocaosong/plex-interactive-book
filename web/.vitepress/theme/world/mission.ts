// Integer-weight undirected links. Each dispatch is a round trip to the same harbour.
// The two clocks advance independently, so the first two flights may overlap.
export const ports = ['返航湾','织女','天璇','天狼','中继']
export const fleet = [{name:'白隼',limit:4},{name:'金燕',limit:5}]
export const kits = [
  {name:'双联舱',weight:2,seats:4,count:2},
  {name:'医疗舱',weight:3,seats:5,count:1},
  {name:'折叠舱',weight:4,seats:8,count:1},
  {name:'单人舱',weight:1,seats:1,count:4}
]
export const graph = [
  [0,1,3],[0,2,4],[0,3,6],[0,4,2],[4,1,2],[4,2,1],[4,3,3],[1,2,2],[2,3,2]
]
export const supply=30
export const waves=4
export const routeName=(route:number[])=>route.map(x=>ports[x]).join(' → ')
export const loads=(counts:number[])=>counts.flatMap((n,i)=>n?[kits[i].name+' × '+n]:[]).join('、')
export const sum=(counts:number[])=>counts.reduce((s,n)=>s+n,0)
export function manifest(cargo:number[]){
  return {mass:sum(cargo.map((n,i)=>n*kits[i].weight)),seats:sum(cargo.map((n,i)=>n*kits[i].seats))}
}
export function situation(seed:number){
  const offset=seed%3
  const need=[8,5,9],limit=[11,5,14]
  return [1,2,3].map((id,i)=>{
    const j=(i+offset)%3
    return {id,people:need[j],limit:limit[j],code:11+seed%17+i*5}
  })
}
export type SOS=ReturnType<typeof situation>[number]
export function distress(seed:number){
  const table:(SOS|null)[]=Array(5).fill(null)
  for(const call of situation(seed)){
    let i=call.code%table.length
    while(table[i])i=(i+1)%table.length
    table[i]=call
  }
  return table
}
export function probe(seed:number,target:number,slot:number,tried:number[]){
  const calls=situation(seed),table=distress(seed)
  const expected=(calls[target-1].code+tried.length)%table.length
  if(expected!==slot)return 'order'
  return table[slot]?.id===target?'located':'collision'
}
export const link=(a:number,b:number)=>graph.findIndex(([x,y])=>x===a&&y===b||x===b&&y===a)
export function distance(path:number[],blocked=-1){
  if(path.length<2||path[0]!==0||new Set(path).size!==path.length)return Infinity
  let d=0
  for(let i=1;i<path.length;i++){
    const edge=link(path[i-1],path[i])
    if(edge<0||edge===blocked)return Infinity
    d+=graph[edge][2]
  }
  return d
}
export function alternatives(end:number,blocked=-1){
  const all:number[][]=[]
  const walk=(path:number[])=>{
    const here=path[path.length-1]
    if(here===end){all.push(path);return}
    for(let i=1;i<ports.length;i++){
      const k=link(here,i)
      if(k>=0&&k!==blocked&&!path.includes(i))walk([...path,i])
    }
  }
  walk([0])
  return all.sort((a,b)=>distance(a)-distance(b)||a.length-b.length)
}
export interface Order{target:number;ship:number;path:number[];cargo:number[]}
export interface Flight extends Order{depart:number;arrival:number;returnAt:number;fuel:number;rescued:number;mass:number;seats:number}
export interface State{
 seed:number;blocked:number;stock:number[];waiting:number[];ready:number[];flights:Flight[];remaining:number
}
export function initial(seed=0):State{
 return {seed,blocked:-1,stock:kits.map(x=>x.count),waiting:situation(seed).map(x=>x.people),ready:[0,0],flights:[],remaining:supply}
}
export const now=(s:State)=>Math.min(...s.ready)
export const finished=(s:State)=>!sum(s.waiting)||s.flights.length>=waves
// Minimum slack first, breaking ties in favour of larger crews then lower IDs.
export function priority(s:State){
 return situation(s.seed).filter(c=>s.waiting[c.id-1]>0).map(c=>{
  const route=alternatives(c.id,s.blocked)[0]
  return {...c,route,slack:c.limit-now(s)-distance(route),count:s.waiting[c.id-1]}
 }).sort((a,b)=>a.slack-b.slack||b.count-a.count||a.id-b.id)
}
export function inspect(s:State,o:Order):string {
 if(finished(s))return '任务已结算。'
 if(![1,2,3].includes(o.target)||!s.waiting[o.target-1])return '请先选择仍有人等待的求救星。'
 if(!fleet[o.ship]||s.ready[o.ship]>now(s))return '这艘船仍在途中，请选择空闲飞船。'
 if(o.path?.at(-1)!==o.target||!Number.isFinite(distance(o.path,s.blocked)))return '请从返航湾出发，避开断航线，抵达求救星。'
 if(!Array.isArray(o.cargo)||o.cargo.length!==kits.length||o.cargo.some((n,i)=>!Number.isInteger(n)||n<0||n>s.stock[i]))return '舱体数量超出库存。'
 const {mass}=manifest(o.cargo)
 if(!mass)return '还没装救生舱，请先分配物资。'
 if(mass>fleet[o.ship].limit)return '超出载重 '+(mass-fleet[o.ship].limit)+' 吨。可将两件设备换成一件。'
 const d=distance(o.path,s.blocked)
 if(d*2>s.remaining)return '燃料不足以往返，试试中继或回到上一航次重排。'
 if(now(s)+d>situation(s.seed)[o.target-1].limit)return '抵达时窗口已关闭，请更换路线或回溯先前调度。'
 return ''
}
export function launch(s:State,o:Order):State {
 const error=inspect(s,o)
 if(error)throw new Error(error)
 const {mass,seats}=manifest(o.cargo),depart=now(s),d=distance(o.path)
 const rescued=Math.min(s.waiting[o.target-1],seats)
 const flight:Flight={...o,cargo:[...o.cargo],path:[...o.path],mass,seats,depart,arrival:depart+d,returnAt:depart+d*2,fuel:d*2,rescued}
 const next:State={...s,
  stock:s.stock.map((n,i)=>n-o.cargo[i]),
  waiting:s.waiting.map((n,i)=>i===o.target-1?n-rescued:n),
  ready:s.ready.map((t,i)=>i===o.ship?flight.returnAt:t),
  flights:[...s.flights,flight],remaining:s.remaining-d*2}
 // Already cleared flights retain their route. Only later dispatches see the closure.
 if(s.flights.length===0){
   const dest=priority(next)[0].id
   const via=dest===1?0:4
   next.blocked=link(via,dest)
 }
 return next
}
export function metrics(s:State){
 return {
  rescued:sum(initial(s.seed).waiting)-sum(s.waiting),total:sum(initial(s.seed).waiting),minutes:Math.max(...s.ready),
  fuel:supply-s.remaining,capacity:sum(s.flights.map(f=>f.seats)),used:sum(s.flights.map(f=>f.mass)),complete:!sum(s.waiting)
 }
}
export function inventory(stock:number[],limit:number){
 const out:number[][]=[]
 function pack(i:number,left:number,path:number[]){
   if(i===kits.length){if(left<limit)out.push(path);return}
   for(let n=0;n<=stock[i]&&n*kits[i].weight<=left;n++)pack(i+1,left-n*kits[i].weight,[...path,n])
 }
 pack(0,limit,[])
 return out
}

// Independent reference schedules. Priority dispatches are greedy, strategic search
// explores every feasible shipment for the shortest route to each destination.
function options(s:State):Order[]{
 if(finished(s))return []
 const choice:Order[]=[]
 for(const c of priority(s)){
   const d=distance(c.route)
   if(c.slack<0||d*2>s.remaining)continue
   for(const [ship,craft] of fleet.entries()){
     if(s.ready[ship]>now(s))continue
     for(const cargo of inventory(s.stock,craft.limit))choice.push({target:c.id,path:c.route,cargo,ship})
   }
 }
 return choice
}
export function greedy(s:State,by:'deadline'|'crew'){
 let state=s
 while(!finished(state)){
   const queue=priority(state)
   if(by==='crew')queue.sort((a,b)=>b.count-a.count)
   const rank=(a:Order)=>queue.findIndex(c=>c.id===a.target)
   const score=(a:Order)=>Math.min(manifest(a.cargo).seats,state.waiting[a.target-1])
   const order=options(state).sort((a,b)=>rank(a)-rank(b)||score(b)-score(a)||manifest(a.cargo).mass-manifest(b.cargo).mass||a.ship-b.ship)[0]
   if(!order)break
   state=launch(state,order)
 }
 return state
}
export function search(s:State){
 let explored=0
 const compare=(a:State,b:State)=>sum(a.waiting)-sum(b.waiting)||Math.max(...a.ready)-Math.max(...b.ready)||b.remaining-a.remaining||sum(b.stock)-sum(a.stock)
 let best=s
 const seen=new Set<string>()
 function visit(at:State){
   const key=[at.flights.length,at.blocked,...at.ready,...at.stock,...at.waiting].join('/')
   if(seen.has(key))return
   seen.add(key);explored++
   if(compare(at,best)<0)best=at
   if(!sum(best.waiting)&&sum(at.waiting)>sum(at.stock.map((n,i)=>n*kits[i].seats)))return
   for(const order of options(at))visit(launch(at,order))
 }
 visit(s)
 return {best,explored}
}
// A different first route can tie the reference. Compare attainable outcomes
// after each real commitment, not a string diff against one optimal itinerary.
export function turningPoint(s:State,best=search(initial(s.seed)).best){
 const delta=(a:State,b:State)=>{
   const missed=sum(b.waiting)-sum(a.waiting)
   const late=Math.max(...b.ready)-Math.max(...a.ready)
   const spent=a.remaining-b.remaining
   return missed>0?'少救 '+missed+' 人':late>0?'多用 '+late+' 分钟':spent>0?'多耗 '+spent+' 格燃料':''
 }
 let at=initial(s.seed)
 for(const [i,f] of s.flights.entries()){
   const next=launch(at,f)
   const future=search(next).best
   const loss=delta(best,future)
   if(loss)return {i,loss,old:f,alternative:best.flights[i]}
   at=next
   // Compare the next flight with a continuation of the actual prefix.
   best=future
 }
 const loss=delta(best,s)
 if(loss)return {i:s.flights.length,loss,old:undefined,alternative:best.flights[s.flights.length]}
}

export interface LogEntry extends ReturnType<typeof metrics> {
  id:string;at:number;chapter:16;errors:number;summary:string;notes:string;seed:number;flights:Flight[];decisions:string[]
}
export interface Journal {
 seed:number;orders:Order[];found:number[];errors:number;decisions:string[];notes:string;id:string;ended:boolean
}
export function emptyJournal(seed:number,id:string):Journal{
 return {seed,orders:[],found:[],errors:0,decisions:[],notes:'',id,ended:false}
}
export const run=(record:Journal)=>record.orders.reduce(launch,initial(record.seed))
export function restoreLog(v:unknown):Journal|undefined{
 const r=v as Journal
 if(!r||!Number.isSafeInteger(r.seed)||r.seed<0||r.seed>999||!Array.isArray(r.orders)||r.orders.length>waves||
  typeof r.ended!=='boolean'||!Number.isSafeInteger(r.errors)||r.errors<0||!Array.isArray(r.found)||
  !r.found.every(n=>[1,2,3].includes(n))||typeof r.id!=='string'||typeof r.notes!=='string'||!Array.isArray(r.decisions)||
  !r.decisions.every(t=>typeof t==='string'))return
 try{
  if(r.orders.some(o=>!r.found.includes(o.target)||!Array.isArray(o.path)||!o.path.every(Number.isInteger)))return
  run(r)
  return r
 }catch{return}
}
export function report(r:Journal,stamp:number):LogEntry{
 const s=run(r),m=metrics(s)
 return {...m,id:r.id,at:stamp,chapter:16,errors:r.errors,seed:r.seed,flights:s.flights,notes:r.notes,decisions:r.decisions,
  summary:'救回 '+m.rescued+' / '+m.total+' 人，返航 '+m.minutes+' 分钟，耗油 '+m.fuel+' 格。'}
}
export function logbook(row:LogEntry){
 return ['失落星轨 · 救援报告　'+new Date(row.at).toLocaleString(),row.summary,
   '运力 '+row.capacity+' 座，投放 '+row.used+' 吨，需复查 '+row.errors+' 次。',...row.flights.map((f,i)=>
   (i+1)+'. '+fleet[f.ship].name+'　'+routeName(f.path)+'　'+loads(f.cargo)+'　抵达 '+f.arrival+' 分，救回 '+f.rescued+' 人。'),
   '调度记录',...row.decisions,'我的解释',row.notes||'暂未记录'].join('\n')
}
