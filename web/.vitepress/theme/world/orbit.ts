// A restored star needs a finished experiment, never a click or a reading percentage.
export const orbitSites = [
 ['启明星门','重启观测站，读出第一批漂流信号。','星门'],
 ['缓降平原','着陆器平稳触地，开辟第一条补给线。','着陆台'],
 ['巡天岭','消除重复目标，重开巡天雷达。','雷达'],
 ['译电台','找回受损星图上的航标编号。','天线'],
 ['转运环','修复环线，让救生艇循环出港。','吊桥'],
 ['双轨港','重排货箱，恢复自动装卸。','吊臂'],
 ['索引港','重建索引，让失联飞船重新显现。','泊位'],
 ['云顶塔','校正升降轨道，恢复塔顶通讯。','电梯'],
 ['听潮岛','从噪声中捕获三束微弱呼救。','天线'],
 ['天桥星','打通航道，恢复最短配送路线。','航线'],
 ['曙光峡','在黑匣子里找出风暴最早的异常。','雷达'],
 ['序列工厂','分拣燃料与备件，重开机械工厂。','吊臂'],
 ['双子坞','合拢两片船身，点火试航。','着陆台'],
 ['静海月面','逐行排除干扰，点亮安全信标。','信标'],
 ['满载港','选出关键物资，装满运输舰。','运输舰'],
 ['金星集市','接通燃料阀门，启动最后补给。','星门'],
 ['返航湾','联通三颗求救星，护送船员归航。','天文台']
] as const
export const gear = [
 [0,'见习领航员','试飞'],
 [1,'黄铜航向仪','指引'],
 [4,'双翼推进器','加速'],
 [8,'星图天线','监听'],
 [12,'远征披风','巡航'],
 [17,'银河勋章','庆祝']
] as const
export function equipment(n:number) {
  return gear.filter(([min])=>n>=min).at(-1) ?? gear[0]
}
export function classicSignal(entry:unknown):number|undefined {
  if(!entry||typeof entry!=='object')return
  const e=entry as {kind?:string;action?:string;text?:string}
  if(typeof e.text!=='string')return
  if(e.kind==='doors'&&e.action==='observe'&&/得到(汽车|山羊)/.test(e.text))return 0
  if(e.kind==='ring'&&/第 6 轮 \d+ 号登艇/.test(e.text))return 4
  if(e.kind==='dispatch'&&e.action==='observe'&&/^(第 4 层|优先级 8 \/ 8)/.test(e.text))return 9
  if(e.kind==='merge'&&e.action==='observe'&&e.text.startsWith('归并完成'))return 12
}
export function restored(results:unknown, logs:unknown, saved:unknown, reports:unknown) {
  const done=new Set<number>()
  if(Array.isArray(results))for(const row of results) {
    if(row?.done===true&&Number.isInteger(row.chapter)&&row.chapter>=0&&row.chapter<orbitSites.length)done.add(row.chapter)
  }
  if(Array.isArray(saved))for(const c of saved)if([0,4,9,12].includes(c))done.add(c)
  if(Array.isArray(logs))for(const entry of logs){
    const n=classicSignal(entry)
    if(n!==undefined)done.add(n)
  }
  if(Array.isArray(reports)&&reports.some(r=>r?.complete===true&&r.chapter===16&&r.rescued>0&&r.rescued===r.total))done.add(16)
  return [...done].sort((a,b)=>a-b)
}
