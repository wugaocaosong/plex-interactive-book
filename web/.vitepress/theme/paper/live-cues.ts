import type {StageStep} from '../voyage/contract'
import {hashLayout,queenMetrics,cargoMetrics} from '../voyage/discovery'
import {routeFor} from '../voyage/workshop'

export interface LiveStep {id:number;step:StageStep;challenge:boolean;proactive:boolean}
export interface Cue {target:string; text:string; mood:'thinking'|'encourage'|'answer'|'error'}
export function readScene({id,step}:LiveStep):Cue | undefined {
  const s=step.state
  const win=step.outcome==='success',miss=step.outcome==='mistake'
  const cue=(target:string,text:string,mood:Cue['mood']=win?'encourage':miss?'error':'thinking')=>({target,text,mood})
  const act=(name:string)=>'[data-voyage-act="'+name+'"]'
  if(id===6 && s.kind==='hash'){
    const h=hashLayout(s)
    if(h.hit) return cue(act('slot-'+h.last),'找到 '+h.target+' 号了。哪一个泊位告诉探测器还要继续？','encourage')
    if(h.miss)return cue(act('slot-'+h.last),'这里已经空了，探测器就停了。试试留下删除标记。','answer')
    if(s.deletion==='clear'&&!s.path.length)return cue(act('slot-'+h.positions[1]),'船还在，查找却可能中断。你猜探测器会在哪儿停？')
    if(s.deletion==='mark'&&!s.path.length&&s.extra==='none')return cue(act('slot-'+h.positions[1]),'看这个 ×。它和从未使用的空泊位有什么区别？')
  }
  if(id===7 && s.keys){
    const dest=routeFor(s.root,s.goal)
    if(win)return cue(act('node'+s.goal),'原来经过 '+s.original.length+' 个舱，现在经过 '+dest.length+' 个。中序排列变了吗？')
    if(miss)return cue(act('node'+(s.path.at(-1)??s.pivot)),step.reason?.includes('支点')?'要左旋得先有右孩子，右旋则相反。看看这个支点。':'先比较目标和当前舱号。下一站应该在哪一侧？')
    if(step.text.includes('完成')&&step.text.includes('旋'))return cue(act('node'+s.root.key),'现在根节点是 '+s.root.key+' 号。再找 '+s.goal+' 号，数一数经过几层。','answer')
  }
  if(id===13 && s.kind==='queen'){
    const q=queenMetrics(s)
    if(q.win)return cue('.cq-placed','所有信标都避开了干扰。把布局左右翻转，还能成功吗？')
    if(q.conflict.length)return cue(act('queen-'+(q.row*s.size+s.lock)),'沿着光线往回看。第 '+q.conflict.map(i=>i+1).join('、')+' 行的信标挡住了这里。')
    if(q.dead)return cue('.cq-placed','第 '+(q.row+1)+' 行无处可放。退一行，换一条分支试试。')
    if(step.text.includes('回到'))return cue('.cq-placed','撤掉一座信标后，哪些列重新可以放了？','answer')
  }
  if(id===14 && s.kind==='cargo'){
    const g=cargoMetrics(s)
    if(g.won)return cue('.cq-gauge','总价值达到 '+Number(g.value.toFixed(2))+'。如果改变限重，原方案还最优吗？','encourage')
    if(miss)return cue('.cq-gauge','还剩 '+g.remaining+' 吨。把它和刚才那件设备的重量比一比。')
    if(g.used&&s.mode==='whole'&&s.lots.every((v:{weight:number},i:number)=>s.amounts[i]||v.weight>g.remaining)){
      return cue('.cq-gauge','还剩 '+g.remaining+' 吨，却装不下别的设备了。换个组合，价值会更高吗？')
    }
  }
  if(id===4&&s.alive){
    if(s.finished)return cue('[data-astronaut="'+s.next+'"]',s.next+' 号留到了最后。如果从下一位开始，结果会怎样？','encourage')
    if(miss||win||s.count===(s.every||3))return cue('[data-astronaut="'+s.next+'"]',(win?'猜对了！':'')+s.last+' 号登艇。跳过空位，下一轮从 '+s.next+' 号报 1。')
  }
  if(miss && step.hints?.[0])return cue('',step.hints[0])
}
