import {ref,computed,watch,onBeforeUnmount,onMounted} from 'vue'
import {getLearning,putLearning,updateLearning} from '../learning-store'
import {registerLearningFlush} from '../learning-flush'
import {bookEvent} from '../book-activity'
import {sound} from '../paper/sound'
import {
  type Journal,type Order,type State,type LogEntry,emptyJournal,restoreLog,run,priority,fleet,ports,
  manifest,alternatives,distance,link,inspect,launch,distress,probe,metrics,report,routeName,finished,
  initial,greedy,search,situation,kits,loads,turningPoint
} from './mission'

const id=()=>crypto.randomUUID?.()??crypto.getRandomValues(new Uint32Array(4)).join('-')
const slot='world:command'
const archive='world:reports'
const blank=()=>[0,0,0,0]
const sector='chapter_appendix/terminology'

export function useCommand(){
 const journal=ref<Journal>(emptyJournal(0,id()))
 const ready=ref(false),warning=ref(''),message=ref(''),problem=ref(false)
 const target=ref(2),ship=ref(0),cargo=ref(blank()),path=ref([0]),tried=ref<number[]>([])
 const launched=ref<number>(),saved=ref<LogEntry[]>([])
 const panel=ref<'orders'|'results'|'manual'|'history'>('orders')
 const index=ref(0)
 const state=computed(()=>run(journal.value)),counts=computed(()=>metrics(state.value))
 const queue=computed(()=>priority(state.value)),distressGrid=computed(()=>distress(journal.value.seed))
 const craft=computed(()=>fleet[ship.value])
 const call=computed(()=>situation(state.value.seed)[target.value-1])
 const located=computed(()=>journal.value.found.includes(target.value))
 const stock=computed(()=>manifest(cargo.value))
 const depart=computed(()=>state.value.ready[ship.value])
 const routes=computed(()=>alternatives(target.value,state.value.blocked))
 const cost=computed(()=>distance(path.value,state.value.blocked))
 const arrived=computed(()=>path.value.at(-1)===target.value&&Number.isFinite(cost.value))
 const routeIndex=computed(()=>routes.value.findIndex(r=>r.join()===path.value.join()))
 const site=computed(()=>ports[target.value])
 const landing=computed(()=>depart.value+cost.value)
 const sheet=computed<Order>(()=>({target:target.value,path:path.value,ship:ship.value,cargo:cargo.value}))
 const phase=computed(()=>!located.value?0:!arrived.value?1:2)
 const closed=computed(()=>journal.value.ended||finished(state.value))
 const snapshot=computed(()=>report(journal.value,Date.now()))
 const compare=computed(()=>{
   const first=initial(journal.value.seed)
   const reference=search(first)
   return {
     explored:reference.explored,
     loss:turningPoint(state.value,reference.best),
     rows:[['我的路线',state.value],['时限优先',greedy(first,'deadline')],['人数优先',greedy(first,'crew')],['回溯搜索',reference.best]]
      .map(([name,row])=>({name:name as string,...metrics(row as State),plan:(row as State).flights}))
   }
 })
 let queueSave=Promise.resolve(),active=true,flightTimer=0
 function persist(){
   if(!ready.value)return queueSave
   const copy=JSON.parse(JSON.stringify({journal:journal.value,target:target.value,ship:ship.value,path:path.value,cargo:cargo.value,tried:tried.value}))
   queueSave=queueSave.then(()=>putLearning(slot,copy)).catch(()=>{warning.value='未能保存现场，请先导出报告。'})
   return queueSave
 }
 const off=registerLearningFlush(persist)
 async function keep(){
   const row=JSON.parse(JSON.stringify(snapshot.value)) as LogEntry
   try{
     saved.value=await updateLearning<LogEntry[]>(archive,[],xs=>[row,...(Array.isArray(xs)?xs:[]).filter(v=>v.id!==row.id)].slice(0,30))
   }catch{warning.value='报告未保存到本机，请导出文本。'}
 }
 function explain(value:string,error=false){
   message.value=value;problem.value=error
   if(error){
     journal.value.errors++
     note(value)
   }
 }
 function note(value:string){
   journal.value.decisions=[...journal.value.decisions.slice(-49),value]
 }
 function choose(n:number,reset=true){
   if(n<1||n>3||!state.value.waiting[n-1])return
   target.value=n
   if(reset){tried.value=[];path.value=[0];cargo.value=blank()}
   explain(located.value?'已定位。选择去往'+site.value+'的航线。':'信标 '+call.value.code+' 对 5 取余。按顺序探测，找到对应人员。')
 }
 function schedule(){
   ship.value=state.value.ready[0]<=state.value.ready[1]?0:1
   choose(queue.value.find(c=>c.slack>=0)?.id??queue.value[0]?.id??1)
 }
 function locate(slot:number){
   if(located.value)return
   const result=probe(journal.value.seed,target.value,slot,tried.value)
   if(result==='order'){
      explain('探测顺序有误。先从编号除以 5 的余数开始，发生冲突后向右一格，越界回到 0。',true)
      return
   }
   if(result==='collision'){
      tried.value=[...tried.value,slot]
      explain('第 '+slot+' 号位存着 '+distressGrid.value[slot]?.code+'。继续探测下一格。')
      sound('tick');return
   }
   note(site.value+' · 编号 '+call.value.code+'，探测 '+[...tried.value,slot].join(' → ')+'。')
   journal.value.found=[...journal.value.found,target.value]
   tried.value=[]
   explain('已定位 '+site.value+' 的 '+call.value.people+' 人。点击星图规划航线，可经中继。')
   sound('success')
 }
 function move(n:number){
   if(closed.value)return
   if(!located.value){if([1,2,3].includes(n))choose(n);return}
   if(n===0){path.value=[0];explain('从返航湾重新规划。');return}
   if(arrived.value){
     if([1,2,3].includes(n)&&n!==target.value&&state.value.waiting[n-1])choose(n)
     else explain('可点击「换线」比较路线，或点击返航湾重绘。')
     return
   }
   const a=path.value.at(-1)!
   if(path.value.includes(n)){path.value=path.value.slice(0,path.value.indexOf(n)+1);explain('已退回'+ports[n]+'。');return}
   const i=link(a,n)
   if(i<0||i===state.value.blocked){explain('这条航线已中断，请绕行或回退。',true);return}
   path.value=[...path.value,n]
   if(arrived.value){
     explain(landing.value>call.value.limit?'这条航线赶不上时限，请换线或回溯。':'航线就绪。每一格航程消耗一格燃料，返航还要同样的量。')
   }else explain('下一站抵达 '+site.value+'，也可选择其他途经点。')
   sound('tick')
 }
 function cycle(){
   if(!located.value)return
   const n=(routeIndex.value+1)%routes.value.length
   path.value=routes.value[n].slice()
   explain(n===0?'已展示当前最短航线。比较抵达时间与时限。':'备选路线 '+(n+1)+'，比最短航线多 '+(cost.value-distance(routes.value[0]))+' 分。')
   sound('tick')
 }
 function pack(i:number,delta:number){
   const proposed=cargo.value[i]+delta
   if(proposed>=0&&proposed<=state.value.stock[i]){
      cargo.value=cargo.value.map((n,j)=>i===j?proposed:n)
      explain(stock.value.mass>craft.value.limit?'超出飞船载重，请卸下一件。':'已装 '+stock.value.seats+' 座，本次最多接回 '+Math.min(stock.value.seats,state.value.waiting[target.value-1])+' 人。')
      sound('tick')
   }
 }
 function send(){
   if(closed.value||!located.value)return
   const err=inspect(state.value,sheet.value)
   if(err){explain(err,true);return}
   const next=launch(state.value,sheet.value)
   const flight=next.flights.at(-1)!
   if(journal.value.orders.length===0)bookEvent('start','救援指挥台',sector)
   note(craft.value.name+' · '+routeName(flight.path)+'，'+loads(flight.cargo)+'，救回 '+flight.rescued+' 人。')
   journal.value.orders=[...journal.value.orders,flight]
   sound('lift')
   if(finished(next)){finish();return}
   schedule()
   const dust=next.flights.length===1?'风暴来袭。':''
   explain(dust+fleet[flight.ship].name+'救回 '+flight.rescued+' 人。'+craft.value.name+'可在第 '+depart.value+' 分钟出发。')
   if(dust)note(dust)
   clearTimeout(flightTimer);launched.value=next.flights.length
   flightTimer=window.setTimeout(()=>{launched.value=undefined;if(panel.value==='orders')sound('success')},2300)
 }
 function backtrack(){rewind(journal.value.orders.length-1)}
 function rewind(i:number){
   if(i===journal.value.orders.length&&journal.value.ended&&!finished(state.value)){
     journal.value.id=id();journal.value.ended=false;panel.value="orders";schedule();return
   }
   const last=journal.value.orders[i]
   if(!last)return
   journal.value.orders=journal.value.orders.slice(0,i)
   if(journal.value.ended)journal.value.id=id()
   journal.value.ended=false
   ship.value=last.ship;target.value=last.target;path.value=last.path.slice();cargo.value=last.cargo.slice();tried.value=[]
   panel.value='orders';clearTimeout(flightTimer);launched.value=undefined
   note('回溯到第 '+(journal.value.orders.length+1)+' 航次前。')
   explain('已恢复这一航次之前的燃料、人员与库存。可换目标或重装舱体。')
   sound('fold')
 }
 function finish(){
   if(!state.value.flights.length)return
   journal.value.ended=true
   panel.value='results';index.value=0;clearTimeout(flightTimer);launched.value=undefined
   void keep()
   if(counts.value.complete){
     bookEvent('complete','救援指挥台',sector,journal.value.id)
     sound('success')
   }
 }
 function restart(newSeed=false){
   journal.value=emptyJournal(newSeed?(journal.value.seed+1)%999:journal.value.seed,id())
   schedule();panel.value='orders';index.value=0;clearTimeout(flightTimer);launched.value=undefined
 }
 function guidance(){
   const {best,explored}=search(state.value)
   const plan=best.flights[state.value.flights.length]
   if(!plan){explain('现有条件下无法再救回人员。请回溯并修改较早的航次。');return}
   const text='检查了 '+explored+' 个状态。建议派'+fleet[plan.ship].name+'走 '+routeName(plan.path)+'，配'+loads(plan.cargo)+'。'+
       (!metrics(best).complete?'若要全员获救，请回溯之前的航次。':'')
   note('参考回溯建议。')
   explain(text)
 }
 function readHistory(n:number){panel.value='history';index.value=n}
 onMounted(async()=>{
   const [draft,records]=await Promise.all([getLearning<null|{journal:Journal;target:number;ship:number;path:number[];tried:number[];cargo:number[]}>(slot,null),getLearning<LogEntry[]>(archive,[])])
   if(!active)return
   saved.value=Array.isArray(records)?records.filter(row=>row&&Number.isFinite(row.rescued)&&Array.isArray(row.flights)&&row.flights.every(f=>f&&fleet[f.ship]&&Array.isArray(f.path)&&Array.isArray(f.cargo)&&f.cargo.length===kits.length&&f.cargo.every(Number.isInteger))&&Array.isArray(row.decisions)).slice(0,30):[]
   const old=restoreLog(draft?.journal)
   if(old)journal.value=old
   schedule()
   if(old&&draft&&!closed.value){
     const a=draft.target
     if([1,2,3].includes(a)&&state.value.waiting[a-1]){
       choose(a)
       if([0,1].includes(draft.ship)&&state.value.ready[draft.ship]===Math.min(...state.value.ready))ship.value=draft.ship
       if(Array.isArray(draft.path)&&Number.isFinite(distance(draft.path,state.value.blocked)))path.value=draft.path
       if(Array.isArray(draft.cargo)&&draft.cargo.length===kits.length&&draft.cargo.every((n,i)=>Number.isSafeInteger(n)&&n>=0&&n<=state.value.stock[i]))cargo.value=draft.cargo
       if(Array.isArray(draft.tried)&&draft.tried.length<=2&&draft.tried.every((x,i)=>probe(old.seed,a,x,draft.tried.slice(0,i))==='collision'))tried.value=draft.tried
     }
   }
   if(closed.value)panel.value='results'
   ready.value=true
 })
 watch([journal,path,cargo,tried,ship,target],()=>{void persist()},{deep:true})
 onBeforeUnmount(()=>{active=false;off();clearTimeout(flightTimer);void persist()})
 return {journal,ready,warning,message,problem,target,ship,cargo,path,tried,launched,saved,panel,index,state,counts,queue,distressGrid,craft,call,located,stock,depart,routes,cost,arrived,site,landing,phase,closed,snapshot,compare,choose,locate,move,cycle,pack,send,backtrack,rewind,finish,restart,guidance,readHistory,keep}
}
