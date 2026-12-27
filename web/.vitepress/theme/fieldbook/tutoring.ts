import {reactive} from 'vue'
import {missions} from '../voyage/catalog'
import {hashLayout,hashInitial,hashAction} from '../voyage/discovery'
import {routeFor} from '../voyage/workshop'
import type {LiveStep} from '../paper/live-cues'
import {record,recollections,remember} from './hub'
export const lastStep=new Map<number,LiveStep>()
const counts=reactive(new Map<number,{type:string;n:number}>())
export function watchSteps(){
 function capture(event:Event){
  const d=(event as CustomEvent<LiveStep>).detail
  if(!missions[d?.id]||!d.step?.state)return
  lastStep.set(d.id,d)
  const {state:s,outcome,reason,text}=d.step
  const cleared=d.id===6&&s.kind==='hash'&&s.deletion==='clear'&&hashLayout(s).miss
  const type=cleared?'清空后中断':outcome==='mistake'?reason||'重试':''
  if(type){
    const before=counts.get(d.id)
    counts.set(d.id,{type,n:before?.type===type?before.n+1:1})
  }else if(outcome==='success'||(d.id===6&&s.deletion==='mark'))counts.delete(d.id)
  if(type||outcome==='success')void record(cleared?'对照观察':type?'实验重试':'实验通过',text,cleared?undefined:!type,d.id,missions[d.id].section,type)
 }
 window.addEventListener('plex-live-step',capture)
 return ()=>window.removeEventListener('plex-live-step',capture)
}
export function nudge(id:number){
 const count=counts.get(id)
 if(count&&count.n>=3)return count.type==='清空后中断'?'三次都停在空位了。让我在副本里换成 ×，看探测器往哪里走。':'连续遇到「'+count.type+'」。看一次分步演示，再回到刚刚的位置。'
 return ''
}
export function context(id:number){
 const prev=remember.value?recollections.value.find(t=>t.chapter===id):undefined
 return nudge(id)||lastStep.get(id)?.step.reason||prev?.idea||missions[id].goal
}
export function probe(state:any){
 const base=state?.kind==='hash'?{...hashInitial(0,state.size),base:state.base}:hashInitial()
 const v=hashLayout(base)
 return (['clear','mark'] as const).map(op=>{
  let s=hashAction(base,op).state
  const steps=[{v:hashLayout(s),text:'移走 '+v.keys[1]+' 号船，'+(op==='mark'?'保留删除标记。':'直接清空泊位。')}]
  for(let i=0;i<3;i++){
   const step=hashAction(s,'slot',hashLayout(s).next)
   s=step.state
   const view=hashLayout(s)
   steps.push({v:view,text:step.text})
   if(view.hit||view.miss)break
  }
  return steps
 })
}
export function variant(id:number,index:number,s:any){
 const n=3+(index%5),m=n+2
 const make=(q:string,a:number,b:number,why:string)=>({q,options:index%2?[a,b]:[b,a],correct:index%2?0:1,why})
 if(id===6){
  const slot=index%3,k=m-1+2*m+slot
  return make('泊位 0 到 '+(m-1)+'。'+k+' 号从 '+(k%m)+' 出发，第 '+slot+' 格有删除标记。下一格查几号位？',slot+1,slot,'线性探测在表尾回到 0，遇到 × 继续到第 '+(slot+1)+' 格。')
 }
 if(id===4)return make('环上还有 '+(m+1)+' 人，从 2 号报 1，每数到 '+n+' 就出列。第一位是谁？',n+1,n,'从 2 号起向后走 '+(n-1)+' 个位置。')
 if(id===7&&s?.root){
  const path=routeFor(s.root,s.goal)
  if(path.at(-1)===s.goal&&index===0)return make('当前这棵树从根找到 '+s.goal+' 号，最少访问几个节点？',path.length,path.length+1,'沿搜索树比较，经过 '+path.join(' → ')+'。')
 }
 if(id===7)return make('升序逐个插入 1 到 '+m+'，不调整树形。从根查找 '+m+'，要比较几次？',m,Math.ceil(Math.log2(m)),'新值始终落在右侧，查找需要经过整个单链。')
 if(id===13)return make('棋盘第 1 行第 '+n+' 列放了信标。第 2 行的哪一列与它斜向冲突？',n+1,n+2,'相邻两行的列差恰好为 1，才会在同一斜线上。')
 if(id===14||id===15)return make('容量 '+(n*2)+' 吨，只有一件重 '+n+' 吨、价值 '+m+' 的设备，不许重复。最多得到多少价值？',m,2*m,'容量足够也只有一件。检查转移是否重复使用当前物品。')
 if(id===0)return make('有 '+m+' 扇门和 1 辆车，知情主持人始终只保留初选和另一扇，换门获胜的概率分子是多少？分母为 '+m+'。',m-1,1,'换门获胜等价于初选未中。')
 if(id===8||id===11)return make('信号强度为 '+n+'、'+(n+3)+'、'+(n+1)+'。保留最大的两项后，最小入选值是多少？',n+1,n,'按强度排序，舍去最小项。')
 if(id===5)return make('按递增顺序把 1 到 '+m+' 号依次压栈，第一次弹出几号？',m,1,'最后进入的元素先离开。')
 if(id===9||id===16)return make('从起点直航 '+(2*m)+' 分钟。经停两段分别是 '+n+' 分钟和 '+m+' 分钟，不需等待，最短耗时多少？',n+m,2*m,'先累加两段，再与直达路线比较。')
 if(id===10||id===12||id===2)return make('把 '+2**n+' 个候选反复减半，缩到 1 个需要几次？',n,n+1,'每次除以 2，直到剩下 1 个，初始状态不计。')
 if(id===3)return make(n+' 个二进制位有多少种不同组合？',2**n,2**(n-1),'每个位都有两种独立选择。')
 return make('下降 '+(3*n+1)+' 米，每次最多 3 米，最少需要几次？',n+1,n,'前 '+n+' 步走完还差最后 1 米。')
}
