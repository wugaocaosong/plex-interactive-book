import type {StageStep} from './contract'
export const routeNames=['母港','织女','轩辕','天琴','求救点']
export const routeEdges=[[0,1],[0,2],[1,3],[1,4],[2,3],[3,4]]
export const tasks=['解码','监听','排程','导航','装载','补给','改道','合流']
export const rescueGoals=['解读温度。按 8 位补码调节接收仪，恢复求救帧。','仅留下三条最强信号。选中或取消一条信号。','按强度从高到低排定搜救次序。再次点击已选信号可撤销。','从母港出发，逐站点击连接的星体，到求救点的跳数要最少。','10 吨舱位，整件装入设备使总价值最大。重复点击可移出。','同样的配比改为分装燃料，选择批次，超出舱位时自动截取。','直航关闭。保持货单和燃料，重算最少跳数。','左右船坞已分别有序。逐次取走较小的队首，使星舰按序合拢。']
const lines=[
 '› temp = byte - 256 if byte >= 128 else byte',
 '› strongest = sorted(signals, reverse=True)[:3]',
 '› dispatch = sorted(selected, key=power, reverse=True)',
 '› hops = bfs(routes, home, target)',
 '› best = max(dp[i-1][c], dp[i-1][c-w]+value)',
 '› amount = min(weight, capacity - used)',
 'routes.remove((1,4))\n› hops = bfs(routes, home, target)',
 '› out.append(left.pop(0) if left[0] <= right[0] else right.pop(0))'
]
const tips:[string,string,string][]=[
 ['最高位是 1 还是 0？','最高位为 1 时温度为负。','先按无符号数求值，再减去 256。'],
 ['第三强的门槛是多少？','已选的最弱值能淘汰吗？','先找最大值，再从余下数中找第二和第三。'],
 ['排在前面的应该更紧急。','看上一步选出的三条信号。','从最高值开始，依次取出余下的最大值。'],
 ['一跳能到哪些地方？','哪颗星与终点直连？','从织女中转。'],
 ['最贵的一件可能挤占两件的位置。','先算两件轻型设备的总价值。','比较 6 吨设备和两个 5 吨设备。'],
 ['这次能把燃料切开。','比较每吨的价值。','先取 6 吨高密度燃料，再取 4 吨。'],
 ['哪条边断开了？','终点只能从天琴进入。','从织女或轩辕先到天琴。'],
 ['看看两个队首。','两队分别有序。','取较小者，直到一边为空，再取走其余部分。']
]
export const initRescue=(seed:number)=>({
 phase:0,byte:254-(seed*7)%26,temp:0,power:Array.from({length:6},(_,i)=>9+((i*7+seed*13+3)%23)),
 selected:[] as number[],order:[] as number[],path:[0],route:[] as number[],load:[] as number[],fuel:[] as number[],
 value:[12+2*(seed%3),9+seed%3,9+seed%3],merged:[] as number[],left:[1,4,6],right:[2,3,5],log:[] as string[]
})
type Rescue=ReturnType<typeof initRescue>
export function supply(picks:number[],values:number[]){
 let room=10,value=0
 for(const i of picks){const w=i===0?6:5,amount=Math.min(room,w);room-=amount;value+=amount*values[i]/w}
 return {room,value:Math.round(value*10)/10}
}
export function rescueMove(old:Rescue,action:string):StageStep{
 const s=JSON.parse(JSON.stringify(old)) as Rescue
 const n=s.phase
 function go(text:string,bad=false):StageStep{return {state:s,text,code:lines[Math.min(n,7)],hints:tips[Math.min(n,7)],outcome:bad?'mistake':s.phase===8?'success':'progress',reason:bad?tasks[n]+' · '+text:undefined}}
 const fail=(t:string)=>go(t,true)
 function pass(text:string){
  s.log.push(text);s.phase++
  const result=go(s.phase===8?'救援完成。星舰已合拢，打开手记复盘八次决策。':text+'　下一站 · '+tasks[s.phase])
  if(s.phase<8)result.hints=tips[s.phase]
  return result
 }
 const top=[...s.power].sort((a,b)=>b-a).slice(0,3)
 if(n===8)return go('返航完成')
 if(action==='check'){
  if(n===0)return s.temp===s.byte-256?pass('温度 '+s.temp+'℃，信号解码成功。'):fail('温度仍然不符，检查符号位。')
  if(n===1)return top.every(t=>s.selected.includes(t))&&s.selected.length===3?pass('锁定三条强信号。'):fail('还漏掉了较强信号。')
  if(n===2)return top.join()===s.order.join()?pass('调度顺序 '+top.join(' → ')):fail('优先级仍有倒置。')
  if(n===3||n===6){
   if(s.path.at(-1)!==4||s.path.length!==(n===3?3:4))return fail('当前航线未达到最少跳数。')
   const d=s.path.length-1
   if(n===3){s.route=s.path;s.path=[0]}
   return pass('抵达求救点，共 '+d+' 跳。')
  }
  if(n===4)return s.load.length===2&&!s.load.includes(0)?pass('设备装满，价值 '+supply(s.load,s.value).value+'。'):fail('整件装载价值还可以提高。')
  if(n===5)return supply(s.fuel,s.value).value===supply([0,1],s.value).value?pass('补给就绪，检测到织女直航中断。'):fail('单位价值较高的燃料还没有用完。')
 }
 const i=Number(action),toggle=(a:number[])=>a.includes(i)?a.filter(x=>x!==i):[...a,i]
 if(!Number.isInteger(i))return go('请操作当前控制台。')
 if(n===0)s.temp=i
 if(n===1){
  if(!s.power.includes(i))return go('未知信号')
  if(s.selected.length===3&&!s.selected.includes(i))return go('请先释放一个接收槽。')
  s.selected=toggle(s.selected)
 }
 if(n===2&&s.selected.includes(i))s.order=toggle(s.order)
 if(n===3||n===6){
  if(s.path.includes(i))s.path=s.path.slice(0,s.path.indexOf(i)+1)
  else if(!routeEdges.some(([a,b],k)=>(n!==6||k!==3)&&[a,b].includes(i)&&[a,b].includes(s.path.at(-1)!)))return fail('这两站之间没有可用航线。')
  else s.path.push(i)
 }
 if(n===4||n===5){
  const k=n===4?'load':'fuel',p=toggle(s[k])
  if(n===4&&p.reduce((a,b)=>a+(b===0?6:5),0)>10)return fail('整件设备超重。')
  if(n===5&&p.length>2)return go('油仓已满，先移出一批。')
  s[k]=p
 }
 if(n===7){
  const a=Math.min(s.left[0]??Infinity,s.right[0]??Infinity)
  if(i!==a)return fail('较小的队首仍在等待。')
  if(s.left[0]===i)s.left.shift();else s.right.shift()
  s.merged.push(i)
  if(s.merged.length===6)return pass('完成双坞归并。')
 }
 return go(['读取温度 '+s.temp+'℃','已接收 '+s.selected.length+' / 3','已排程 '+s.order.join(' → '),'航程 '+(s.path.length-1)+' 跳','设备价值 '+supply(s.load,s.value).value,'燃料价值 '+supply(s.fuel,s.value).value,'改道 '+(s.path.length-1)+' 跳','合流 '+s.merged.join(' · ')][n])
}