import type {Round} from './timeline'
import {ringAt,crew} from '../paper/ring-state.ts'
import {hashLayout,queenMetrics,cargoMetrics,initial} from './discovery.ts'
import {layout,liftStart} from './workshop.ts'

export type ReplayFrame={text:string;code:string;state:any;source:number}
export type ReplayTrack={frames:ReplayFrame[];cursor:number;seed:number;chapter:number}

// Reconstruct just the selected branch. Undo keeps the forward trail in reverse order.
// The cursor of the stored Round never moves during a replay, including on unmount.
export function routeFrames(r:Round):ReplayTrack{
 const path:number[]=[]
 for(let k=r.pos;k>=0;k=r.frames[k].parent)path.push(k)
 path.reverse()
 const cursor=path.length
 const child=new Map<number,number>()
 r.frames.forEach((f,i)=>child.set(f.parent,i))
 let tail=r.pos
 for(let i=r.trail.length-1;i>=0;i--){
   const k=r.trail[i]
   if(r.frames[k]?.parent!==tail)break
   path.push(k);tail=k
 }
 while(child.has(tail)){tail=child.get(tail)!;path.push(tail)}
 const frames:ReplayFrame[]=[{source:0,state:null,text:'实验起点',code:''}]
 for(const k of path)frames.push({...r.frames[k],source:k+1})
 return {chapter:r.chapter,seed:r.seed,cursor,frames}
}
export function ringFrames(end:number,seats=crew,every=3):ReplayTrack{
 const total=(seats.length-1)*every
 const frames=Array.from({length:Math.min(total,end)+1},(_,count)=>{
   const state={...ringAt(count,seats,every),seats,every,count}
   const boarded=count>0&&count%every===0
   const text=!count?'从 '+seats[0]+' 号开始报数。':state.last+' 号'+(boarded?'登艇':'报到 '+count%every)+'，'+(state.finished?'最后留下 ':'下一位是 ')+state.next+' 号。'
   const code=['alive = ['+seats.join(', ')+']','cursor = 0','for count in range(1, '+(total+1)+'):','    if count % '+every+' == 0:','        alive.pop(cursor)','    else:','        cursor += 1','    cursor %= len(alive)']
     .map((s,i)=>(i===(!count?0:boarded?4:6)?'›':' ')+s).join('\n')
   return {source:count,state,text,code}
 })
 return {chapter:4,seed:0,frames,cursor:frames.length-1}
}

type Values=Record<string,unknown>
export function variables(track:ReplayTrack,frame:ReplayFrame):Values {
 const {chapter:id,seed}=track
 const s=frame.state??(id===7?liftStart(seed):[6,13,14,15].includes(id)?initial(id,seed,false):null)
 if(!s)return {}
 if(id===4&&Array.isArray(s.alive)&&Array.isArray(s.gone)){
  return {count:s.count,alive:s.alive,cursor:s.alive.indexOf(s.next),gone:s.gone}
 }
 if(id===6&&s.kind==='hash'){
   const view=hashLayout(s)
   return {key:view.target,table:view.slots,i:view.last??'—',path:s.path}
 }
 if(id===7&&s.keys){
   const tree=layout(s.root)
   return {root:s.root?.key??'空',height:tree.levels,pivot:s.pivot,goal:s.goal,path:s.path}
 }
 if(id===13&&s.kind==='queen'){
   const q=queenMetrics(s)
   return {row:q.row,path:s.path,attempts:s.attempts,dead:q.dead}
 }
 if((id===14||id===15)&&s.kind==='cargo'){
   const v=cargoMetrics(s)
   return {capacity:s.capacity,amounts:s.amounts,remaining:v.remaining,value:Number(v.value.toFixed(2))}
 }
 return Object.fromEntries(Object.entries(s).filter(([,v])=>typeof v!=='object'||Array.isArray(v)))
}
