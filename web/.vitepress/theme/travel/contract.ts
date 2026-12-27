import {routes} from '../voyage/routes.ts'
import type {Trace} from '../fieldbook/hub'

export interface PageRef {
  id:string
  group:string
  title:string
  sourcePath:string|null
  sourceCommit:string|null
}
export type Frame = {src:string,caption:string,alt:string}
export type Page = PageRef & {html:string, animations?:Frame[][]}
export type Chapter = {chapter:number,title:string,pages:Page[]}
export type Handbook = {owner:string,chapters:Chapter[],images:Record<string,string>,sourceCommit:string}
export type Journal = {
  chapter:number,section:string,at:number,mode:'note'|'experiment'|'question',
  text?:string,answer?:number
}
export type Archive = {format:'plex-fieldnotes',version:1,owner:string,records:Journal[]}

// One independent check after each interactive experiment. Only answers to these
// questions are scored during import. Narrative lab traces are learner notes.
export const checks:[string,string[],number,string][]=[
  ['三扇门，主持人知情且总开空门。始终换门的胜率是？',['1/3','1/2','2/3'],2,'初选错的概率为 2/3。换门恰好在初选错时获胜。'],
  ['距地面 2 米，步长 3 米。怎样恰好着陆？',['下降 3 米','下降 min(2, 3) 米','停在原地'],1,'最后一步不能越过地面，只走余量。'],
  ['四颗星逐对查重，最多检查多少对？',['6 对','8 对','12 对'],0,'只检查无序对，共 3 + 2 + 1 对。'],
  ['按 8 位补码解释 11111111，得到？',['255','−128','−1'],2,'最高位为 1，按无符号数求值后减去 256。'],
  ['从 1 号报数，7 人每数到 3 出列。第二位离开的是？',['5 号','6 号','7 号'],1,'3 号先离开。下一轮从 4 号开始，6 号报到 3。'],
  ['A、B、C 依次入栈，再连续弹出两次。顺序是？',['C、B','A、B','B、C'],0,'栈从末端取出，后来的货箱最先离开。'],
  ['线性探测时怎样删除一条记录，且不中断后续查找？',['清为空位','标记已删除','清空后一个槽'],1,'探测遇到删除标记可以继续，遇到真正的空位才停止。'],
  ['对二叉搜索树做一次合法旋转，哪种遍历的顺序不变？',['前序','后序','中序'],2,'旋转只改变局部父子关系，左、根、右的次序不变。'],
  ['保留最强 3 条信号，小顶堆已存 4、7、9。收到 6 时谁被替换？',['4','7','9'],0,'先和最弱的堆顶比较，6 大于 4，替换后重新调整堆。'],
  ['无权航线图中，从一站出发求最少跳数，适合用？',['深度优先','广度优先','冒泡排序'],1,'广度优先逐层访问，每层多一跳。'],
  ['升序数组中找第一个不小于 8 的值。中点为 8，下一步？',['只查右侧','直接返回','保留中点并向左缩小范围'],2,'中点可能就是答案，也可能左边还有另一个 8。'],
  ['让插入排序保持稳定，基准值遇到相等元素时？',['停止左移','继续越过它','交换首尾'],0,'较晚的同值元素应留在较早者之后。'],
  ['合并 [2, 8] 和 [3, 5]，头两次输出是？',['2、8','2、3','3、5'],1,'先取左首 2，再比较 8 和 3，取右首 3。'],
  ['某行所有列都冲突，回溯时首先撤销什么？',['第一行的信标','所有信标','上一行最后放的信标'],2,'返回最近的选择点，尝试下一个候选列。'],
  ['0/1 背包使用一维状态表时，容量按什么顺序扫描？',['从大到小','从小到大','任意顺序'],0,'倒序更新避免同一物品被当轮重复使用。'],
  ['燃料可任意分装，容量有限时首先装入？',['总价最高','单位重量价值最高','最轻'],1,'逐单位比较收益，再按剩余容量装入。'],
  ['仅一条航线中断，载重和供给不变。优先重新计算？',['温度解码','燃料单价','最短航线'],2,'重新计算受变更影响的路径，保留独立的供给决策。']
]

export function chapterOf(p:PageRef) {
  if(p.id.startsWith('unit/monty/'))return 0
  if(p.id.startsWith('unit/lab/'))return 9
  const match=/^第\s*(\d+)\s*章/.exec(p.group)
  return match?Number(match[1]):-1
}

export function readRecords(data:Archive,owner:string,manifest:PageRef[]):Trace[] {
  const invalid=()=>new Error('作答文件格式或内容不正确，请选择手册导出的原始 JSON 文件。')
  if(!data || data.format!=='plex-fieldnotes' || data.version!==1 || !Array.isArray(data.records) || !data.records.length || data.records.length>500)throw invalid()
  if(!owner || data.owner!==owner)throw new Error('此文件属于其他账号或其他站点，请使用制作手册的账号。')
  const pages=new Map(manifest.map(page=>[page.id,chapterOf(page)]))
  return data.records.map(row=>{
    if(!row || !Number.isSafeInteger(row.at) || row.at<1 || row.at>Date.now()+300000 ||
      !Number.isInteger(row.chapter) || !checks[row.chapter] || pages.get(row.section)!==row.chapter)throw invalid()
    const {at,chapter,section,mode,answer}=row
    if(mode==='question'){
      const [prompt,options,right,why]=checks[chapter]
      if(typeof answer!=='number' || !Number.isInteger(answer) || !options[answer])throw invalid()
      return {at,chapter,section,kind:'离线自测',text:prompt+'　我的选择是 '+options[answer]+'。',correct:answer===right,memo:why}
    }
    if((mode!=='experiment' && mode!=='note') || typeof row.text!=='string' || !row.text.trim() || row.text.length>1200)throw invalid()
    const text=row.text.trim()
    return {at,chapter,section,kind:mode==='experiment'?'离线实验':'离线手记',text}
  })
}

export function combine(old:Trace[],batch:Trace[]){
  const key=(t:Trace)=>JSON.stringify([t.at,t.chapter,t.section,t.kind,t.text])
  const persisted=new Set(old.map(key))
  const seen=new Set(persisted)
  const additions=batch.filter(t=>{
    if(seen.has(key(t)))return false
    seen.add(key(t))
    return true
  })
  const rows=[...old,...additions].sort((a,b)=>b.at-a.at).slice(0,700)
  const count=rows.filter(t=>!persisted.has(key(t))).length
  return {rows,count,skipped:additions.length-count}
}

export const chapterNames=['前言与三门问题','初识算法','复杂度分析','数据结构','数组与链表','栈与队列','哈希表','树','堆','图与综合实验','搜索','排序','分治','回溯','动态规划','贪心','附录']
export const chapters=routes.map(([section,mission,goal],chapter)=>({chapter,title:chapterNames[chapter],section,mission,goal}))
