import {hashLayout,initial} from '../voyage/discovery.ts'
import {layout,liftStart} from '../voyage/workshop.ts'
import {ringAt,ringRules} from './ring-state.ts'
export type Display={chapter:number;state:any;seed:number;challenge:boolean}
export type Piece={kind:'pilot'|'ship'|'beacon'|'case'|'cell'|'cabin'|'dock';x:number;z:number;label:string;lit:boolean;size?:number}
const clamp=(x:number)=>Math.min(1,Math.max(0,x))
// The V joins two equal paper arms of fixed length. Its crown is obtained by
// intersecting the circles centred on the two foot pins in the plane of motion.
export function linkage(open:number,length=1){
 const angle=clamp(open)*Math.PI*.432
 const run=length*Math.cos(angle),rise=length*Math.sin(angle)
 return {run,rise,angle}
}
export function pose(open:number){
 const n=clamp(open)
 return {wing:(1-n)*Math.PI*.484,back:linkage(clamp(n*1.2)),deck:linkage(clamp((n-.08)/.92),.64),front:linkage(clamp((n-.23)/.77),.54)}
}
export function piecesOf({chapter:id,state,seed,challenge}:Display){
 const pieces:Piece[]=[],edges:number[][]=[]
 const add=(kind:Piece['kind'],x:number,z:number,label:string,lit=false,size?:number)=>pieces.push({kind,x,z,label,lit,size})
 const angle=(i:number,n:number)=>(Math.PI*2*i/n)
 let note=''
 if(id===4){
  const {seats,every}=ringRules(state)
  const v=state?.alive?state:ringAt(state?.step||0,seats,every)
  for(const n of v.alive){const a=angle(seats.indexOf(n),seats.length);add('pilot',3.52*Math.sin(a),-3.35*Math.cos(a),String(n),n===v.focus)}
  note='在场 '+v.alive.length+' 人　已登艇 '+v.gone.length+' 人'
 }else if(id===7){
  const s=state??liftStart(seed),tree=layout(s.root)
  for(const n of tree.nodes)add('cabin',(n.x-50)*.096,(n.y-42)*.073,String(n.v),n.v===s.pivot||s.path.includes(n.v))
  for(const {a,b} of tree.edges)edges.push([tree.nodes.indexOf(a),tree.nodes.indexOf(b)])
  note='根节点 '+(s.root?.key??'空')+'　树高 '+(tree.nodes.length?tree.levels:0)
 }else{
  const s=state??initial(id,seed,challenge)
  if(s.kind==='hash'){
   const v=hashLayout(s)
   v.slots.forEach((k,i)=>{const a=angle(i-2,v.capacity);add(k===null||k==='×'?'dock':'ship',3.64*Math.cos(a),3.15*Math.sin(a),k===null?'空':String(k),s.path.includes(i))})
   note='泊位数 '+v.capacity+'　目标船号 '+v.target
  }else if(s.kind==='queen'){
   const u=6.2/s.size
   for(let r=0;r<s.size;r++)for(let c=0;c<s.size;c++){
    const active=s.path[r]===c
    add(active?'beacon':'cell',(c-(s.size-1)/2)*u,(r-(s.size-1)/2)*u,active?String(r+1):'',(r+c)%2===0,u)
   }
   note=s.size+' × '+s.size+'　已安放 '+s.path.length+' 座'
  }else{
   s.lots.forEach((lot:{name:string;weight:number},i:number)=>add('case',(i-1)*2.65,s.amounts[i]?-.88:1.6,lot.name+' '+(s.amounts[i]||lot.weight)+'t',!!s.amounts[i]))
   note='载重上限 '+s.capacity+' 吨　已装 '+s.amounts.reduce((n:number,x:number)=>n+x,0)+' 吨'
  }
 }
 return {pieces,edges,note}
}
