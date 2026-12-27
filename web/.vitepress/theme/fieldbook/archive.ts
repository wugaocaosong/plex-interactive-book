import type {LearningRecord} from '../learning-store'
import type {DrawingBoard} from '../blackboard-model'
import {fromSection,missions} from '../voyage/catalog'
import {clean} from './hub'
export interface Item {at:number;chapter:number;kind:string;body:string;code?:string;board?:DrawingBoard;section?:string}
export function digest(list:LearningRecord[]){
 const rows:Item[]=[]
 for(const {id,value,updatedAt} of list){
  const v=value as any,stamp=Date.parse(updatedAt)
  if(!v||!Number.isFinite(stamp))continue
  function add(chapter:number,at:number,kind:string,body:string,extra:Partial<Item>={}){
   if(missions[chapter]&&body&&typeof body==='string'&&typeof kind==='string'&&Number.isFinite(at))rows.push({chapter,at,kind,body,...extra})
  }
  const arr=Array.isArray(v)?v.filter(Boolean):[]
  if(id==='fieldbook:log')for(const p of clean(arr))add(p.chapter,p.at,p.kind,p.text,{section:p.section})
  if(id==='fieldbook:creations')for(const p of arr)add(p.chapter,p.at,'创作舱',p.title)
  if(id==='fieldbook:code')for(const p of arr)add(p.chapter,p.createdAt,'Python 程序',p.title+(Number.isFinite(p.steps)?'　·　'+p.steps+' 步':'')+(Number.isFinite(p.cost)?'　·　比较 '+p.cost+' 次':'')+'\n'+p.output,{code:String(p.code)})
  if(id.startsWith('voyage:v1:')&&Array.isArray(v.frames)){
   const first=v.frames[0],last=v.frames[v.pos]
   const time=first?.at||stamp
   add(v.chapter,time,'首次预测',v.firstPrediction||v.prediction)
   if(v.firstPrediction&&v.prediction!==v.firstPrediction)add(v.chapter,stamp,'修正预测',v.prediction)
   if(first)add(v.chapter,time,'第一次操作',first.text,{code:first.code})
   const miss=v.frames.find((f:any)=>f?.outcome==='mistake')
   if(miss)add(v.chapter,miss.at,'首次偏差',[miss.reason,miss.text].filter(Boolean).join(' · '))
   if(last&&last!==first)add(v.chapter,last.at,'当前操作',last.text,{code:last.code})
   add(v.chapter,stamp,'实验解释',v.explanation)
   add(v.chapter,stamp,'迁移思考',v.transfer)
  }
  if(id==='voyage-results')for(const p of arr)add(p.chapter,p.at,'实验记录',(p.done?'完成':'进行中')+' · '+p.mistakes+' 次偏差　'+(p.reason||''))
  if(id==='voyage-pins')for(const p of arr)add(p.chapter,p.at,'实验收藏',[p.note,p.step?.text,p.guide].filter(Boolean).join('\n'),{code:p.step?.code})
  if(id.startsWith('coach:v1:'))for(const p of arr){
   if(typeof p.section!=='string'||p.kind?.startsWith?.('voyage-'))continue
   add(fromSection(p.section)??0,p.at,({try:'尝试',solve:'完成',retry:'再试',hint:'提示',observe:'观察'} as Record<string,string>)[p.action]||'观察',p.text)
  }
  if(id.startsWith('annotation:')&&typeof v.sectionId==='string')add(fromSection(v.sectionId)??0,stamp,'正文笔记',[v.exact,v.note].filter(Boolean).join('\n'))
  if(id.startsWith('blackboard:')&&typeof v.sectionId==='string'&&Array.isArray(v.boards)){
   for(const b of v.boards)if(b?.marks?.length)add(fromSection(v.sectionId)??0,stamp,'随手黑板',b.name+'　·　'+b.marks.length+' 笔',{board:b})
  }
  if(id==='world:reports')for(const p of arr)add(16,p.at,'双舰救援',[p.summary,'救援 '+p.rescued+' / '+p.total+' 人',p.notes].filter(Boolean).join('\n'))
  if(v.firstPrediction?.choice)add(0,Date.parse(v.firstPrediction.at)||stamp,'首次预测',[v.firstPrediction.choice,v.firstPrediction.reason].filter(Boolean).join('\n'))
 }
 return rows.sort((a,b)=>b.at-a.at)
}
