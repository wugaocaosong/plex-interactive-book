import type {StageStep} from './contract.ts'
export type Step=StageStep & { parent:number; at:number }
export type Round={
 version:1; chapter:number; seed:number; challenge:boolean; run:string
 frames:Step[]; pos:number; trail:number[]; levels:Record<string,number>; assisted:number
 prediction:string; firstPrediction?:string; explanation:string; transfer:string
}
export interface Pin{ id:string; at:number; note:string; step:Step; chapter:number; seed:number; challenge:boolean; place?:{sectionId:string; blockId:string; offset:number}; guide:string }
export interface Result{chapter:number; seed:number; run:string; level:number; mistakes:number; challenge:boolean; at:number; done:boolean; reason:string}
export function round(chapter:number,seed=0,challenge=false):Round{
 return {version:1,chapter,seed,challenge,run:crypto.randomUUID(),frames:[],pos:-1,trail:[],levels:{},assisted:0,prediction:'',explanation:'',transfer:''}
}
const chapterNumber=(n:number)=>Number.isInteger(n)&&n>=0&&n<=16
const stepShape=(step:Step)=>!!step&&typeof step.code==='string'&&typeof step.text==='string'&&Array.isArray(step.hints)&&step.hints.length===3&&step.hints.every(h=>typeof h==='string')&&step.state!=null&&typeof step.state==='object'
export function validRecord(id:string,data:any){
 if(id==='voyage-pins')return Array.isArray(data)&&data.every(p=>p&&chapterNumber(p.chapter)&&typeof p.note==='string'&&typeof p.guide==='string'&&typeof p.id==='string'&&Number.isSafeInteger(p.seed)&&p.seed>=0&&stepShape(p.step))
 if(id==='voyage-results')return Array.isArray(data)&&data.every(r=>r&&chapterNumber(r.chapter)&&typeof r.run==='string'&&typeof r.done==='boolean'&&Number.isSafeInteger(r.seed)&&r.seed>=0)
 if(id==='voyage-last')return chapterNumber(data)
 if(id.startsWith('voyage:v1:')){
   const n=Number(id.split(':')[2])
   return chapterNumber(n)&&validRound(data,n)
 }
 return true
}
export function validRound(value:Round,chapter:number){
 return value?.version===1&&value.chapter===chapter&&typeof value.run==='string'&&typeof value.challenge==='boolean'&&typeof value.prediction==='string'&&typeof value.transfer==='string'&&typeof value.explanation==='string'&&Array.isArray(value.frames)&&Number.isInteger(value.pos)&&value.pos>=-1&&value.pos<value.frames.length&&Array.isArray(value.trail)&&value.trail.every(i=>Number.isInteger(i)&&i>=0&&i<value.frames.length)&&Number.isSafeInteger(value.seed)&&value.seed>=0&&value.levels&&typeof value.levels==='object'&&value.frames.every((step,i)=>Number.isInteger(step?.parent)&&step.parent<i&&step.parent>=-1&&stepShape(step))
}
export function append(r:Round,s:StageStep){
 if(!r.frames.length)r.firstPrediction=r.prediction.trim()
 r.frames.push({...JSON.parse(JSON.stringify(s)),parent:r.pos,at:Date.now()})
 r.pos=r.frames.length-1;r.trail=[]
}
export function move(r:Round,dir:number){
 if(dir<0&&r.pos>=0){r.trail.push(r.pos);r.pos=r.frames[r.pos].parent}
 else if(dir>0&&r.trail.length){r.pos=r.trail.pop()!;if(!r.trail.length)jump(r,r.pos)}
}
export function jump(r:Round,n:number){
 if(n< -1||n>=r.frames.length)return
 r.pos=n;r.trail=[]
 for(let i=r.frames.length-1;i>n;i--){
  if(r.frames[i].parent===n){r.trail.push(i);break}
 }
}
export function statistics(r:Round):Result{
 const bad=r.frames.filter(f=>f.outcome==='mistake')
 return {chapter:r.chapter,seed:r.seed,run:r.run,level:r.assisted,mistakes:bad.length,challenge:r.challenge,at:Date.now(),done:r.frames.some(f=>f.outcome==='success'),reason:bad[0]?.reason||bad[0]?.text||''}
}
export function saveResult(rows:Result[],row:Result){
 const old=rows.find(x=>x.run===row.run)
 if(old?.done)return rows
 const all=[row,...rows.filter(x=>x.run!==row.run)]
 // Keep the latest completed attempt in every chapter as well as recent trials.
 const retained=new Set<number>()
 return all.filter((x,i)=>{const first=x.done&&!retained.has(x.chapter);if(x.done)retained.add(x.chapter);return i<120||first})
}
export function report(title:string,r:Round){
 const s=statistics(r)
 return [title+' · 实验手记', (r.challenge?'独立挑战':'练习')+' · 题组 '+(r.seed+1)+' · '+(s.done?'本轮曾达成目标':'进行中')+' · 最高提示等级 '+s.level,
 '首次操作前的预测　'+(r.firstPrediction||'未记录'),'当前想法　'+r.prediction,
 '首次偏差　'+(s.reason||'无记录'),'当前定位　第 '+(r.pos+1)+' 步',
 ...r.frames.map((f,i)=>'第 '+(i+1)+' 步 ← '+(f.parent+1)+'　'+f.text+'\n'+f.code),
 '解释　'+r.explanation,'更换条件后的发现　'+r.transfer].join('\n\n')
}
