import {routes} from '../voyage/routes'
import {getLearning, updateLearning} from '../learning-store'
import {chapters,expeditions,names,type PaperKind,paperFor} from './leaves'
import {lessons} from './lessons'
import {questions} from './questions'

export type Action='try'|'retry'|'solve'|'observe'|'hint'
export interface Entry {kind?:PaperKind; action:Action; text:string; at:number; section:string; cue?:string}
export const sectionFor=(kind:PaperKind)=>kind.startsWith('voyage-')?routes[Number(kind.slice(7))][0]:Object.entries({...chapters,...expeditions}).find(([,k])=>k===kind)![0]
export const chapterOf=(id:string)=>id.startsWith('unit/')?id.split('/').slice(0,2).join('/'):id.split('/')[0]
export const titleFor=(id:string)=>names[paperFor(id)!]
const key=(id:string)=>'coach:v1:'+chapterOf(id)
const clean=(list:Entry[])=>Array.isArray(list)?list.filter(r=>r&&typeof r.section==='string'&&typeof r.text==='string'&&typeof r.at==='number'&&['try','retry','solve','observe','hint'].includes(r.action)).slice(-60):[]
let writes=Promise.resolve()
export function track(section:string,action:Action,text:string,cue?:string,kind?:PaperKind){
  const entry:Entry={section,kind,action,text,at:Date.now(),cue}
  writes=writes.then(async()=>{
    await updateLearning<Entry[]>(key(section),[],old=>[...clean(old).slice(-59),entry])
  }).catch(()=>{ /* learning-store reports failed writes to the reader */ })
  window.dispatchEvent(new CustomEvent('plex-coach-step',{detail:entry}))
}
export function logStep(kind:PaperKind,action:Action,text:string,cue?:string){
  track(sectionFor(kind),action,text,cue,kind)
}
export async function historyFor(section:string){
  await writes
  return clean(await getLearning<Entry[]>(key(section),[])).filter(r=>chapterOf(r.section)===chapterOf(section))
}
export function openCoach(section:string,review=false){
  window.dispatchEvent(new CustomEvent('plex-coach-open',{detail:{section,review}}))
}
type Guide=[string,string,string,string]
const special:Partial<Record<PaperKind,Guide>>={
  dock:['同样的装入顺序，为什么先出来的箱子不同？','沿着箭头找出口。栈只能从上面取，队列从左边取。','试着把一摞书和一排人都编号。取走第一件后，新的出口分别靠近谁？','如果再放进 4 号箱，两个出口会怎样变化？'],
  atlas:['这次轮到根节点，还是它的孩子？','把当前子树圈出来。前序先记根，中序在左右之间记根，后序最后记根。','一棵子树走完后，回到它的父节点。检查还有没有没走过的右子树。','同一棵树，三种顺序里 1 号分别出现在什么位置？'],
  steps:['最后一步，能从哪两阶出发？','从终点往回退一步或两步。比较两条弧线的起点。','两组路线的最后一步不同，不会重复。把两个起点各自的走法数相加。','如果还可以一次迈三阶，递推式里要多哪一项？'],
  mint:['每次拿大的，硬币一定最少吗？','先算拿走最大面值后还剩多少，再看看能不能用两枚相同的硬币凑齐。','比较两种方案的枚数。只要有一组金额让贪心多用一枚，就找到了反例。','凑 6 和凑 7 时，为什么同一条规则会有不同表现？'],
  ring:['有人登艇后，下一轮从哪里开始数？','从刚离开的人往前走一格，跳过已经空出来的位置。','让下一位在场的队员报 1。沿着圆环再数两人，比较预测和实际结果。','如果每轮都从 1 号重新报数，结果会一样吗？'],
  doors:['主持人知道奖品在哪扇门后，这重要吗？','先分成两种情况，第一次选中了汽车，或选中了山羊。','主持人一定会排除一只山羊。想想初选落在山羊上时，换门会得到什么。','一轮输赢能说明哪种策略更好吗？你会怎样验证？'],
  dispatch:['离总站最近的站点，一定最先送达吗？','看当前规则。按层搜索比较跳数，按优先级配送比较任务量。','切换两种规则，跟踪同一座站。检查抵达它要经过哪些中转站。','如果要求中转次数最少，你会选哪种路线？'],
  merge:['两组都排好了，为什么只比较队首？','每一组从小到大排列，后面不会藏着更小的货箱。','取走较小的队首，只移动这一侧。另一侧留在原处，等下一轮比较。','其中一组用完后，剩下的货箱还要重新排序吗？']
}
export function guideFor(id:string,latest?:Entry):Guide{
  if(id.endsWith('/array'))return ['插入新数时，先移动哪一格？','先找空位。它在数组末尾，和谁相邻？','从右往左搬动，先给最后一个元素腾出位置，再把空位往左传。','如果从左往右移动，哪个值会被覆盖？']
  if(id.endsWith('/linked_list'))return ['下一个节点在哪里？','先看当前节点的 next 字段。','沿 next 保存的地址走，不要按数字从小到大走。遇到 None 就停。','如果把两个节点的存储位置换掉，遍历顺序一定会变吗？']
  if(id.endsWith('/binary_search'))return ['目标 11 还可能在哪一边？','先拿中点和 11 比较。',latest?.cue||'在升序数组中，比目标小的中点和左侧元素都可以一起排除。','如果序列没有排好，为什么不能直接折掉一半？']
  const kind=paperFor(id)
  const question=questions[id.split('/').at(-1)||'']
  if(kind&&special[kind]){
    const g=special[kind]!
    if(latest?.cue && latest.action==='retry')return [g[0],latest.cue,g[2],g[3]]
    return g
  }
  if(kind&&kind in lessons){
    const l=lessons[kind as keyof typeof lessons]
    const round=latest?.cue==='second'?1:0
    return [l.trials[round][0],l.frames[round][1],l.trials[round][3],l.trials[1-round][0]]
  }
  return [question||'这一节最想解决什么问题？','在正文中找一个最小的例子，先写下输入和期待的结果。','只改动一个条件，沿着原来的步骤再推一遍。找出结果第一次发生变化的地方。','你能用自己的例子解释这一节的关键步骤吗？']
}
