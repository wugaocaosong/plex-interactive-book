import {ringAt,ringRules} from '../paper/ring-state.ts'
import {routeFor,liftStart,layout} from '../voyage/workshop.ts'
import {queenInitial,queenAction,queenMetrics,attacks,cargoInitial,cargoMetrics} from '../voyage/discovery.ts'
interface Dot{x:number;y:number;text:string;lit?:boolean;warn?:boolean}
export type Sketch={caption:string;dots:Dot[];edges?:number[][]}
export function explain(id:number,state:any):Sketch[]{
 if(id===4){
  const {seats,every}=ringRules(state),total=(seats.length-1)*every
  const start=Math.min(total,Math.max(0,(state?.alive?state.step??state.count:0)||0))
  const steps=Math.min(every,total-start)
  const first=steps?start:0
  return Array.from({length:(steps||every)+1},(_,i)=>{
   const scene=ringAt(first+i,seats,every)
   const dots=seats.map((label,j)=>{
    const a=Math.PI*2*j/seats.length
    return {x:235+117*Math.sin(a),y:128-98*Math.cos(a),text:scene.alive.includes(label)?String(label):'·',lit:label===scene.focus,warn:scene.gone.includes(label)}
   })
   const caption=i===0?'跟随金色座位，从 '+scene.next+' 号接着数。':(first+i)%every===0?scene.last+' 号登艇。跳过空位，从 '+scene.next+' 号重新报数。':scene.last+' 号报 '+(first+i)%every+'，接下来轮到 '+scene.next+' 号。'
   return {dots,caption}
  })
 }
 if(id===7){
  const s=state?.root?state:liftStart(0)
  const path=routeFor(s.root,s.goal),tree=layout(s.root)
  const edges=tree.edges.map(({a,b})=>[tree.nodes.indexOf(a),tree.nodes.indexOf(b)])
  return path.map(n=>({
   caption:n===s.goal?'在第 '+path.length+' 层找到 '+n+'。与原来的路径比较。':'目标 '+s.goal+' 比 '+n+(s.goal<n?' 小，沿左边':' 大，沿右边')+'继续。'+(n===path.at(-1)?'这里没有孩子，未找到。':''),
   dots:tree.nodes.map(p=>({x:26+4.18*p.x,y:8+2.54*p.y,text:String(p.v),lit:n===p.v})),edges
  }))
 }
 if(id===13){
  let s=state?.kind==='queen'?state:queenInitial()
  const result:Sketch[]=[]
  for(let i=0;i<4;i++){
   const q=queenMetrics(s)
   const dots=Array.from({length:s.size*s.size},(_,i)=>{
    const r=Math.floor(i/s.size),c=i%s.size,u=221/s.size
    const lit=s.path[r]===c,warn=q.row===r&&!!attacks(s.path,r,c).length
    return {x:235+(c-(s.size-1)*.5)*u,y:127+(r-(s.size-1)*.5)*u,text:lit?'✦':warn?'×':String(c+1),lit,warn}
   })
   result.push({dots,caption:q.win?'每行一个信标，同列与斜线都没有冲突。':q.dead?'整行都被封锁，退回上一行换个选择。':'第 '+(q.row+1)+' 行，× 表示冲突。试第 '+(q.ends[0]+1)+' 列。'})
   if(q.win)break
   if(q.dead){
    const col=s.path.at(-1)
    const previous=queenAction(s,'undo').state
    const next=queenMetrics(previous).ends.find(k=>k!==col)
    s=next==null?previous:queenAction(previous,'place',next).state
   }else s=queenAction(s,'place',q.ends[0]).state
  }
  return result
 }
 if(id===14){
  const s=state?.kind==='cargo'?state:cargoInitial(14)
  const g=cargoMetrics(s),picked=s.lots.map(()=>false)
  const draw=(caption:string)=>({caption,dots:s.lots.map((v:{name:string;weight:number},i:number)=>({x:95+140*i,y:116,text:v.name+' '+v.weight+'t',lit:picked[i]}))})
  const frames:Sketch[]=[]
  s.amounts.forEach((v:number,i:number)=>picked[i]=v>0)
  frames.push(draw('当前已用 '+g.used+' 吨。现在用整件规则从 '+s.capacity+' 吨反推一次。'))
  picked.fill(false)
  for(const cell of g.whole.trace){
    const item=s.lots[cell.row-1]
    picked[cell.row-1]=cell.take
    frames.push(draw('余量 '+cell.column+' 吨。'+(cell.take?'装入':'跳过')+item.name+'，这一格的最优值是 '+cell.value+'。'))
  }
  return frames
 }
 return []
}