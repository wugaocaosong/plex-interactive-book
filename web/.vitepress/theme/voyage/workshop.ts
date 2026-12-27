import type {StageStep} from './contract'

type Tone = 'success'|'mistake'|'progress'
type Tip = [string,string,string]
const step = (state:object,text:string,code:string,hints:Tip,outcome:Tone='progress',reason?:string):StageStep =>
  ({ state, text, code, hints, outcome, reason })
const letters = (s:string)=>s.split('').join(' → ') || '空'
const turn = <T>(a:T[],i:number,j:number)=>{[a[i],a[j]]=[a[j],a[i]]}

export const bayModes = ['单栈','队列','双向队列']
export type Bay = {source:string; order:string; queue:string; out:string; mode:number; last:string; proven:boolean}
export function bayStart(seed:number):Bay {
  const order=['BAC','CAB','DCBA','BADC','ACDB','CADB'][seed%6]
  return {source:'ABCD'.slice(0,order.length),order,queue:'',out:'',mode:0,last:'',proven:false}
}
export function possible(source:string,queue:string,order:string,mode:number):boolean{
  if(!order)return true
  if(mode!==1 && queue.at(-1)===order[0] && possible(source,queue.slice(0,-1),order.slice(1),mode))return true
  if(mode!==0 && queue[0]===order[0] && possible(source,queue.slice(1),order.slice(1),mode))return true
  return !!source&&possible(source.slice(1),queue+source[0],order,mode)
}
export function bayMove(old:Bay,act:string,seed:number,challenge:boolean){
  const s={...old}, {queue,order,mode,out}=s
  const incoming=s.source[out.length+queue.length]
  const next=order[out.length]
  const code=['from collections import deque','port = deque()','port.append(incoming)','depart = port.popleft()','depart = port.pop()']
  function log(text:string,line=0,tone:Tone='progress',reason?:string){
    const goal=s.order[s.out.length],rest=s.source.slice(s.queue.length+s.out.length)
    const valid=possible(rest,s.queue,s.order.slice(s.out.length),s.mode)
    return step(s,text,code.filter((_,i)=>i<2||i===line).map((t,i)=>(i===2?'› ':'')+t).join('\n'),[
      goal?'下一只应当交付 '+goal+'，它是在轨道内还是还没有抵达？':'试试改用另一种装置。',s.mode===0?'最后入栈的箱子必须最先离开。':s.mode===1?'队列只允许最先入队的货物离开。':'前后两端都开放。',!valid?'当前路径已被堵住。请判断这是一步失误，还是装置本身的限制。':goal?(s.queue[0]===goal&&s.mode!==0?'从队首出港。':s.queue.at(-1)===goal&&s.mode!==1?'从尾端出港。':'把下一件货送进轨道。'):'试试目标 C → A → B。'
    ],tone,reason)
  }
  if(act==='retry'||act.startsWith('mode')||act==='order'){
    const jobs=['BAC','CAB','ABC','DCBA','BADC','ACDB','CADB']
    const target=act==='order'?jobs[(jobs.indexOf(order)+1)%jobs.length]:order
    Object.assign(s,bayStart(0),{source:'ABCD'.slice(0,target.length),order:target,mode:act.startsWith('mode')?Number(act.slice(4)):mode})
    return log('货物已归位。用'+bayModes[s.mode]+'交付 '+letters(s.order)+'。')
  }
  if(act==='verify'){
    if(possible(s.source,'',order,mode))return log('这台装置有可行解。检查你第一次错过出港机会的时刻。',0,'mistake','把局部死路当成无解')
    if(!order.startsWith(out))return log('已经发错货了。先恢复正确的交付前缀。',0,'mistake','首个错误出港')
    if(!possible(s.source.slice(out.length+queue.length),queue,order.slice(out.length),mode)&&queue.includes(next)){
      s.proven=true
      return log('无解证据成立。'+next+' 被挡住，继续进货也无法取出它。换用其他装置再试。',0,'success')
    }
    return log('请先保持正确的交付顺序，直到目标货箱进入轨道却无法取出。')
  }
  if(act==='in'&&incoming){
    s.queue+=incoming;s.last=incoming
    return log(incoming+' 已进入'+bayModes[mode]+'。轨道内有 '+s.queue.length+' 件货。',2)
  }
  const front=act==='front'
  if(!queue.length||(front&&mode===0)||(!front&&mode===1))return log('此出口未开放。')
  const item=front?queue[0]:queue.at(-1)!
  const line=front?3:4
  const bad=item!==next
  if(!bad||challenge){
    s.out+=item;s.queue=front?queue.slice(1):queue.slice(0,-1);s.last=item
  }
  if(bad)return log('接收站需要 '+next+'，当前出口是 '+item+'。'+(challenge?'已发出，回看第一次分歧。':'请改变出港时机。'),line,'mistake','货物次序不符')
  if(!s.order.startsWith(s.out))return log('交付次序已偏离目标。请回到第一次发错货的位置。',line,'mistake','货物次序不符')
  if(s.out===order)return log('交付完成。'+letters(s.out)+' 与任务单一致。',line,'success')
  return log(item+' 已出港，下一件应为 '+order[s.out.length]+'。',line)
}

// Maintain identity by key while the links change. A rotation reparents the
// middle subtree without rebuilding it from the sorted keys.
export type Node = {key:number; left?:Node; right?:Node}
type Branch = 'left'|'right'
export function insert(root:Node|undefined,key:number):Node {
  if(!root)return {key}
  const side:Branch=key<root.key?'left':'right'
  return key===root.key?root:{...root,[side]:insert(root[side],key)}
}
// Relink children without losing the in-order successor's right subtree.
export function removeNode(root:Node|undefined,key:number):Node|undefined{
  if(!root)return root
  if(root.key!==key){
    const side=key<root.key?'left':'right'
    return {...root,[side]:removeNode(root[side],key)}
  }
  if(!root.left)return root.right
  if(!root.right)return root.left
  let successor=root.right
  while(successor.left)successor=successor.left
  return {key:successor.key,left:root.left,right:removeNode(root.right,successor.key)}
}
export function rotate(root:Node|undefined,pivot:number,side:Branch):Node|undefined{
  if(!root)return root
  if(root.key!==pivot){
    const route:Branch=pivot<root.key?'left':'right'
    return {...root,[route]:rotate(root[route],pivot,side)}
  }
  const via=side==='left'?'right':'left',child=root[via]
  if(!child)return root
  return {...child,[side]:{...root,[via]:child[side]}}
}
export function routeFor(root:Node|undefined,key:number):number[]{
  if(!root)return []
  return [root.key,...(root.key===key?[]:routeFor(key<root.key?root.left:root.right,key))]
}
export function layout(root?:Node){
  const nodes:{v:number;depth:number;parent?:number;x:number;y:number}[]=[]
  function walk(n:Node|undefined,depth=1,parent?:number){
    if(!n)return
    walk(n.left,depth+1,n.key)
    nodes.push({v:n.key,depth,parent,x:0,y:0})
    walk(n.right,depth+1,n.key)
  }
  walk(root)
  const levels=Math.max(1,...nodes.map(n=>n.depth))
  nodes.forEach((n,i)=>{n.x=50+(i-(nodes.length-1)/2)*Math.min(22,76/Math.max(1,nodes.length-1));n.y=13+(n.depth-1)*72/Math.max(2,levels-1)})
  const edges=nodes.filter(n=>n.parent!==undefined).map(n=>({a:nodes.find(p=>p.v===n.parent)!,b:n}))
  return {nodes,edges,levels}
}
export type Lift={root?:Node; keys:number[]; pivot:number; goal:number; original:number[]; path:number[]; turns:number}
export function liftStart(seed:number):Lift{
  const keys=[[10,20,30],[30,10,20],[10,30,20],[60,40,20],[10,20,30,40,50]][seed%5]
  const root=keys.reduce<Node|undefined>((r,k)=>insert(r,k),undefined),goal=keys.at(-1)!
  return {root,keys,pivot:keys[0],goal,original:routeFor(root,goal),path:[],turns:0}
}
export function liftMove(old:Lift,act:string,seed:number,challenge=false){
  let s={...old}
  const search=['while node:', '    if key == node.key: break', '    node = node.left if key < node.key else node.right']
  function log(text:string,tone:Tone='progress',reason?:string,code=search){
    const length=layout(s.root).nodes.length
    return step(s,text,code.join('\n'),['目标舱在哪一层？比较旋转前后的路径长度。','左旋会让右孩子上升，右旋会让左孩子上升。',length<s.keys.length?'依次点击剩余编号，让它们插入搜索树。':'选支点，先把中间键转到上方，再搜索 '+s.goal+'。'],tone,reason)
  }
  if(act==='manual'){
    s={...s,root:undefined,pivot:0,path:[],turns:0,original:[]}
    return log('依次点选舱号插入。尝试用同一组键造出不同的树。')
  }
  if(act==='reset'){
    s=liftStart(seed)
    return log('已恢复最初的舱室排列。')
  }
  if(act==='remove'||act.startsWith('insert:')){
    if(challenge||layout(s.root).nodes.length!==s.keys.length)return log('先完成当前建树。')
    const removing=act==='remove'
    const k=removing?s.pivot:Number(act.slice(7))
    if(removing){
      if(k===s.goal||s.keys.length<=2||!s.keys.includes(k))return log('请保留目标舱和至少两座舱室。')
      s.root=removeNode(s.root,k)
      s.keys=s.keys.filter(v=>v!==k)
    }else{
      if(!Number.isInteger(k)||k<1||k>99||s.keys.includes(k)||s.keys.length>=6)return log('编号须在 1 到 99 之间，且不能重复。')
      s.root=insert(s.root,k)
      s.keys=[...s.keys,k]
    }
    s.pivot=removing?s.root!.key:k
    s.path=[];s.turns=0;s.original=routeFor(s.root,s.goal)
    return log((removing?'已移除 ':'已插入 ')+k+' 号舱。当前共 '+layout(s.root).levels+' 层。','progress',undefined,
      removing?['if not node.left: return node.right','if not node.right: return node.left','› node.key = minimum(node.right).key','node.right = delete(node.right, node.key)']:
      ['if not node: return Node(key)','if key < node.key: node.left = insert(node.left, key)','else: node.right = insert(node.right, key)'])
  }
  if(act.startsWith('promote:')){
    const [,a,b]=act.split(':').map(Number)
    if(layout(s.root).nodes.length!==s.keys.length||!layout(s.root).edges.some(edge=>edge.a.v===a&&edge.b.v===b))return log('两座舱室需直接相连。')
    s.pivot=a
    act=b>a?'left':'right'
  }
  if(act.startsWith('add')){
    const k=+act.slice(3)
    s.root=insert(s.root,k);s.pivot=s.root.key;s.path=[]
    if(layout(s.root).nodes.length===s.keys.length)s.original=routeFor(s.root,s.goal)
    return log('已接入 '+k+' 号。左侧的键更小，右侧更大。','progress',undefined,['if not node: return Node(key)','› if key < node.key: node.left = insert(node.left, key)','else: node.right = insert(node.right, key)'])
  }
  if(act.startsWith('node')){
    const key=+act.slice(4)
    if(challenge&&s.path.length&&s.path.at(-1)!==s.goal){
      const path=routeFor(s.root,s.goal)
      if(key!==path[s.path.length])return log('当前舱为 '+s.path.at(-1)+'。先比较目标与它的大小，只能前往一个直接孩子。','mistake','搜索走错子树')
      s.path=[...s.path,key]
      if(key!==s.goal)return log('已到 '+key+' 号，选择下一站。')
      act='searchDone'
    }else{
      s.pivot=key;s.path=[]
      return log('已选择 '+s.pivot+' 号支点。')
    }
  }
  if(act==='search'||act==='searchDone'){
    s.path=routeFor(s.root,s.goal)
    if(challenge&&act==='search'&&s.path.length>1){
      s.path=[s.path[0]]
      return log('从 '+s.path[0]+' 号出发。点击下一座途经舱，寻找 '+s.goal+' 号。')
    }
    const {levels,nodes}=layout(s.root)
    const pass=nodes.length===s.keys.length&&levels===Math.ceil(Math.log2(s.keys.length+1))&&nodes.every((v,i)=>!i||nodes[i-1].v<v.v)
    return log('访问 '+s.path.join(' → ')+'。'+(pass?'中序有序，树已达到最少层数。':'试着减少整棵树的层数。'),pass?'success':'progress',undefined,search.map((t,i)=>i===1?'›'+t:t))
  }
  const side:Branch=act==='left'?'left':'right',via=side==='left'?'right':'left'
  const after=rotate(s.root,s.pivot,side),where=side==='left'?'右':'左'
  const code=['p = pivot','q = p.'+via,'› p.'+via+' = q.'+side,'q.'+side+' = p','return q']
  const before=layout(s.root).nodes
  if(layout(after).nodes.every((n,i)=>n.parent===before[i]?.parent))return log(s.pivot+' 号没有'+where+'孩子可以升起。','mistake','旋转支点无对应孩子',code)
  s.root=after;s.path=[];s.turns++
  return log(s.pivot+' 号完成'+(side==='left'?'左':'右')+'旋。检查中序刻度，再搜索目标。','progress',undefined,code)
}

// Signals carry their arrival index so ties are visible, even when priorities match.
export type Signal={power:number; id:number}
export type ArrayState={heap:Signal[]; stream:Signal[]; head:number; sift:number; latest:boolean; first:string; mistakes:number}
export function arrayStart(seed:number,k=3,latest=false):ArrayState{
  const high=[[7,12,4,10,6,11,9],[8,10,8,5,11,12,8],[5,5,9,8,7,9,5],[4,14,2,9,10,13,11]][seed%4]
  const heap=[5,9,8,11,12].slice(0,k).map((power,id)=>({power,id}))
  return {heap,stream:high.map((power,i)=>({power,id:k+i})),latest,head:0,sift:-1,first:'',mistakes:0}
}
export const cmp=(a:Signal,b:Signal,latest:boolean)=>a.power-b.power||(latest?a.id-b.id:b.id-a.id)
export function siftTarget(s:ArrayState){
  let best=s.sift
  if(best===-1)return -1
  for(const child of [best*2+1,best*2+2])if(s.heap[child]&&cmp(s.heap[child],s.heap[best],s.latest)<0)best=child
  return best===s.sift?-1:best
}
export function reference(s:ArrayState){
  const bank=arrayStart(0,s.heap.length).heap.concat(s.stream.slice(0,s.head))
  return bank.sort((a,b)=>cmp(b,a,s.latest)).slice(0,s.heap.length)
}
export function arrayMove(old:ArrayState,act:string,seed:number,challenge:boolean){
  let s={...old,heap:old.heap.slice()}
  const top=s.heap[0],v=s.stream[s.head],target=siftTarget(s)
  const py=['if rank(signal) > rank(heap[0]):','    heap[0] = signal','    sift_down(heap, 0)','else: discard(signal)']
  function log(text:string,line=0,tone:Tone='progress',why?:string){
    const t=siftTarget(s)
    return step(s,text,py.map((l,i)=>i===line?'› '+l:l).join('\n'),[
      '当前最弱的入选信号位于哪一格？','同强度按所选时间规则比较。下沉时选优先级更低的孩子。',
      t>=0?'点数组下标 '+t+'，把更弱的孩子换到上方。':s.stream[s.head]?(cmp(s.stream[s.head],s.heap[0],s.latest)>0?'下一条优于堆顶，替换。':'下一条没有更强，跳过。'):'对照首次分歧和终局。'
    ],tone,why)
  }
  if(act==='tie'||act==='reset'||act.startsWith('slots')){
    s=arrayStart(seed,act.startsWith('slots')?+act.slice(5):s.heap.length,act==='tie'?!s.latest:s.latest)
    return log('新一轮已开始。强度相同优先保留'+(s.latest?'较晚':'较早')+'收到的信号。')
  }
  let message=''
  if(target!==-1){
    if(act!=='drop'+target)return log('下沉只能与更弱的直接孩子交换。比较两个孩子的强度和抵达顺序。',2,'mistake','下沉时选错孩子')
    turn(s.heap,s.sift,target);s.sift=target
    if(siftTarget(s)!==-1)return log('这一步正确。继续比较下一层。',2)
    s.sift=-1;message='小顶堆已恢复。'
  }else if(v){
    const keep=act==='keep', good=cmp(v,top,s.latest)>0
    if(keep!==good&&!challenge)return log('新信号 '+v.power+(good?' 应替换':' 不应替换')+' 堆顶 '+top.power+'。'+(v.power===top.power?'别忘了到达顺序。':''),0,'mistake','入选门槛判断错误')
    if(keep){
      s.heap[0]=v;s.sift=0
      if(siftTarget(s)===-1)s.sift=-1
    }
    s.head++
    message=keep?'已替换堆顶。':(act==='timeout'?'接收窗口关闭，已跳过 ':'已跳过 ')+v.power+'。'
    if(keep!==good){
      s.mistakes++
      if(!s.first){
        const bottom=[...s.heap].sort((a,b)=>cmp(a,b,s.latest))[0],ideal=reference(s).at(-1)!
        s.first='第 '+s.head+' 条后，门槛为 '+bottom.power+' (#'+(bottom.id+1)+')，应为 '+ideal.power+' (#'+(ideal.id+1)+')'
      }
      return log(message+s.first+(s.sift>=0?' 请先恢复小顶堆。':''),keep?1:3,'mistake','入选门槛判断错误')
    }
  }
  if(s.sift>=0)return log(message+'点击较弱的孩子，让新信号下沉。',1)
  if(s.head===s.stream.length){
    const correct=reference(s).every(v=>s.heap.some(t=>t.id===v.id))
    if(s.mistakes)return log(correct?'终局吻合，但过程有分歧。回到第一次遗漏的位置试试。':'终局存在遗漏。检查第一次分歧。',0,'mistake','信号流曾经丢失正确成员')
    return log('全程保留了最强的 '+s.heap.length+' 条信号。',0,'success')
  }
  return log(message+'当前门槛为 '+s.heap[0].power+'。',target>=0?2:act==='keep'?1:3)
}

export type Tape={series:number[];target:number;lo:number;hi:number;first:number;selected:number;upper:boolean;steps:number;trail:number[]}
export function reelStart(series:number[],target:number,upper=false):Tape{
  return {series,target,lo:0,hi:series.length,first:-1,selected:-1,upper,steps:0,trail:[]}
}
export function tapeStart(seed:number){
  return reelStart([[2,5,5,5,9],[1,3,5,7,8,10,13],[2,3,4,4,9,12],[1,2,3,5,7,8],[2,2,2,6,8,8,10]][seed%5],[5,6,4,9,2][seed%5])
}
export function boundary(s:Tape){
  const n=s.series.findIndex(v=>s.upper?v>s.target:v>=s.target)
  return n===-1?s.series.length:n
}
export function tapeMove(old:Tape,act:string,seed:number,challenge:boolean){
  let s={...old}
  const {series,lo,hi,target,upper}=s,mid=Math.floor((lo+hi)/2),value=series[mid]
  const goodRight=upper?value<=target:value<target
  const code=['lo, hi = 0, len(a)','while lo < hi:','    m = (lo + hi) // 2','    if a[m] '+(upper?'<=':'<')+' t: lo = m + 1','    else: hi = m','return lo']
  function log(text:string,line=0,tone:Tone='progress',reason?:string){
    return step(s,text,code.map((l,i)=>i===line?'› '+l:l).join('\n'),[
      '向右越过一帧，凭什么能排除它左边的所有帧？','边界条件需要整段满足先假后真。若出现真、假、真，二分可能排除答案。',
      s.hi===s.lo?'用从左到右逐帧检查的结果进行核对。':s.series[Math.floor((s.lo+s.hi)/2)]<s.target+(s.upper?1:0)?'按算法，排除中点及其左侧。':'中点也可能是边界，令右界等于中点。'
    ],tone,reason)
  }
  if(act==='reset'||act==='glitch'||act==='bound'||act.startsWith('target')){
    s=act==='reset'?tapeStart(seed):act==='glitch'?reelStart([2,5,3,5,9],5):reelStart(series,act.startsWith('target')?+act.slice(6):target,act==='bound'?!upper:upper)
    return log(act==='glitch'?'遥测出现乱序。按二分算法处理，看看它排除了哪一帧。':'区间已重置，先判断中点。')
  }
  if(act.startsWith('frame')){
    const pos=+act.slice(5)
    if(s.selected===-1){s.selected=pos;return log('已选中下标 '+pos+'。再选另一帧交换，或再次点击取消。')}
    const a=series.slice();turn(a,pos,s.selected);s=reelStart(a,target,upper)
    return log('已更新输入。新序列还满足二分条件吗？')
  }
  if(act.startsWith('proof')){
    const ok=+act.slice(5)===s.first
    return log(ok?'定位成功。第一次排除真实边界的位置就是第 '+s.first+' 步。':'追踪真实边界，直到它第一次离开候选范围。',5,ok?'success':'mistake',ok?undefined:'未定位首次错误排除')
  }
  if(act==='check'){
    const b=boundary(s)
    if(b!==lo)return log('逐帧核查得到 '+b+'，二分得到 '+lo+'。在记录里找出第一次排除 '+b+' 的步骤。',5,'mistake','边界被错误排除')
    const unordered=series.some((v,i)=>i>0&&v<series[i-1])
    return log('线性核查一致，边界在 '+lo+'。'+(!series.includes(target)?'没有相等值。':upper?'这是首次超过阈值的位置。':series[lo]===target?'这是首个命中。':'较大的值在相等值前出现。')+(unordered?' 输入含乱序，不能据此保证其他阈值也正确。':''),5,'success')
  }
  if(lo>=hi)return log('区间已经收拢。')
  const right=act==='right'||(act==='auto'&&goodRight)
  if(right!==goodRight&&!challenge)return log('中点为 '+value+'，请按当前边界条件再次判断。',3,'mistake','边界收缩方向错误')
  s.selected=-1
  if(right)s.lo=mid+1
  else s.hi=mid
  s.steps++;s.trail=[...s.trail,mid]
  const b=boundary(s)
  if((b<s.lo||b>s.hi)&&s.first===-1)s.first=s.steps
  return log('中点 '+mid+' 的读数为 '+value+'。'+(s.lo===s.hi?'边界收拢至 '+s.lo+'，现在可以核查。':'下一段为 ['+s.lo+', '+s.hi+')。'),right?3:4,right===goodRight?'progress':'mistake',right===goodRight?undefined:'边界收缩方向错误')
}

// One frame is one key comparison or one operation on the conveyor. A move is
// counted as one main-lane write per slot. Temporary records never count as lost.
export const sorts=['选择','插入','冒泡','快速','归并','堆']
export type Crate={v:number;id:number}
export type Frame={a:Crate[]; pair:number[]; turns:number; writes:number; temp:number; extra:number; note:string; code:string; flipped:boolean}
export function sorting(input:number[],algo:number){
  const a=input.map((v,id)=>({v,id})),n=a.length
  const frames:Frame[]=[]
  let turns=0,writes=0,temp=0,extra=1
  const record=(pair:number[],note:string,code:string)=>{
    const flipped=a.some((x,i)=>a.slice(i+1).some(y=>y.v===x.v&&y.id<x.id))
    frames.push({a:[...a],turns,writes,temp,extra,note,code,pair,flipped})
  }
  function less(i:number,j:number){
    turns++;record([i,j],'比较 '+a[i].v+' 和 '+a[j].v,'› a[i] < a[j]')
    return a[i].v<a[j].v
  }
  function swap(i:number,j:number){
    if(i===j)return
    turn(a,i,j);writes+=2
    record([i,j],'交换 '+(i+1)+' 与 '+(j+1)+' 号位','› a[i], a[j] = a[j], a[i]')
  }
  function quick(l:number,r:number){
    if(l>=r)return
    let p=l
    for(let i=l;i<r;i++)if(less(i,r))swap(i,p++)
    swap(p,r)
    quick(l,p-1);quick(p+1,r)
  }
  function merge(l:number,r:number){
    if(r-l<2)return
    const m=(l+r)>>1
    merge(l,m);merge(m,r)
    let i=l,j=m
    const b:Crate[]=[]
    while(i<m||j<r){
      b.push(a[i===m||(j<r&&less(j,i))?j++:i++]);temp++
      extra=Math.max(extra,b.length)
    }
    a.splice(l,b.length,...b);writes+=b.length
    record([l,r-1],'合并两个有序段','› a[l:r] = merged')
  }
  function sift(i:number,size:number){
    while(i*2+1<size){
      let k=i*2+1
      if(k+1<size&&less(k,k+1))k++
      if(!less(i,k))return
      swap(i,k);i=k
    }
  }
  record([],'传送带就位','› a = '+JSON.stringify(input))
  if(algo===0){
    for(let i=0;i<n-1;i++){
      let k=i
      for(let j=i+1;j<n;j++)if(less(j,k))k=j
      swap(i,k)
    }
  }else if(algo===1){
    for(let i=1;i<n;i++){
      let j=i
      while(j>0&&less(i,j-1))j--
      if(i!==j){
        const [box]=a.splice(i,1)
        a.splice(j,0,box);writes+=i-j+1
        record([j,i],'插入并移动 '+(i-j)+' 箱','item = a[i]\nfor k in range(i, j, -1):\n    a[k] = a[k-1]\n› a[j] = item')
      }
    }
  }else if(algo===2){
    for(let i=n-1;i>0;i--){
      let changed=false
      for(let j=0;j<i;j++)if(less(j+1,j)){swap(j+1,j);changed=true}
      if(!changed)break
    }
  }else if(algo===3)quick(0,n-1)
  else if(algo===4)merge(0,n)
  else{
    for(let i=Math.floor(n/2)-1;i>=0;i--)sift(i,n)
    for(let j=n-1;j>0;j--){swap(0,j);sift(0,j)}
  }
  return frames
}
export const samples=[[2,2,1],[1,2,4,3,5,6],[6,5,4,3,2,1],[3,1,3,2,1,3],[3,5,1,6,2,4]]
export type Race={algo:number[];values:number[];kind:number;pick:number;tick:number;selected:number;result:boolean}
export function raceStart(seed:number):Race{
  const kind=seed%samples.length
  return {algo:[0,1],values:samples[kind],kind,pick:-1,tick:0,selected:-1,result:false}
}
export function raceStats(s:Race){
  const paths=s.algo.map(v=>sorting(s.values,v))
  const current=paths.map(a=>a[Math.min(a.length-1,s.tick)])
  const last=Math.max(...paths.map(a=>a.length))-1
  const first=paths.map(a=>a.findIndex(f=>f.flipped))
  return {paths,current,last,first}
}
export function raceMove(old:Race,act:string){
  const s={...old}, {last,first}=raceStats(old)
  function log(text:string,tone:Tone='progress',reason?:string){
    const {current}=raceStats(s)
    return step(s,text,current.map((f,i)=>'# '+sorts[s.algo[i]]+'排序\n'+f.code).join('\n'),['同一批货中，键值相同的箱子还能按抵达顺序出港吗？','比较次数只统计关键字之间的比较。交换两个货箱需要写入两格。','尝试 2甲、2乙、1丙。选择排序交换首尾后，甲和乙的相对顺序就改变了。'],tone,reason)
  }
  if(act.startsWith('plan')){
    const [i,n]=act.slice(4).split('-').map(Number)
    s.algo=old.algo.slice()
    if(s.algo[1-i]===n)s.algo[1-i]=s.algo[i]
    s.algo[i]=n
  }else if(act.startsWith('sample')){
    const i=+act.slice(6)
    s.kind=i;s.values=samples[i]
  }else if(act.startsWith('box')){
    const n=+act.slice(3)
    if(s.selected<0){s.selected=n;return log('再点一个货箱交换位置。')}
    s.values=s.values.slice();turn(s.values,s.selected,n);s.kind=-1
  }else if(act.startsWith('pick')){
    s.pick=+act.slice(4)
    return log('已记录预测。比较相同输入下的关键字比较次数。')
  }else if(act==='score'){
    const [a,b]=raceStats(s).current
    const ideal=a.turns===b.turns?2:a.turns<b.turns?0:1
    s.result=true
    return log('比较次数 '+a.turns+' 对 '+b.turns+'。'+(s.pick===ideal?'预测正确。':'与预测不同，换一组输入再试。')+'等值逆序只需一个反例。',s.pick===ideal?'success':'mistake',s.pick===ideal?undefined:'误判比较次数')
  }else if(act.startsWith('operate')){
    const [lane,slot]=act.slice(7).split('-').map(Number)
    const upcoming=raceStats(old).paths[lane][old.tick+1]
    if(!upcoming||!upcoming.pair.includes(slot))return log('这个货箱不在下一步处理范围内。查看另一条线或高亮位置。','mistake','排序定位错误')
    s.tick++
    return log((lane?'乙':'甲')+'线完成操作。'+upcoming.note+'。')
  }else if(act==='advance'||act==='finish'||act==='flip'){
    s.tick=act==='finish'?last:act==='advance'?Math.min(last,s.tick+1):Math.min(...first.filter(i=>i>0),last)
    const {current}=raceStats(s)
    return log('第 '+s.tick+' 帧。'+current.map((f,i)=>sorts[s.algo[i]]+'排序已比较 '+f.turns+' 次').join('，')+'。')
  }
  s.result=false;s.selected=-1;s.tick=0;s.pick=-1
  return log('传送带已复位。先预测哪条线的比较次数更少。')
}

// The camera operates in local cabin coordinates. Limiting azimuth keeps
// siblings in the same reading order as their in-order scale.
export function cabinView(root:Node|undefined,angle:number,spatial:boolean){
  const {nodes,edges,levels}=layout(root)
  const yaw=angle*Math.PI/180, tilt=.28
  const view=nodes.map(n=>{
    const x=n.x-50,y=(n.y-49)*.89,z=(n.depth-(levels+1)/2)*9
    const a=x*Math.cos(yaw)+z*Math.sin(yaw)
    const b=z*Math.cos(yaw)-x*Math.sin(yaw)
    const depth=b*Math.cos(tilt)-y*Math.sin(tilt)
    const scale=145/(145-depth)
    return spatial?{...n,x:50+a*scale*.91,y:50+(y*Math.cos(tilt)+b*Math.sin(tilt))*scale*.87,scale,depth}:{...n,scale:1,depth:0}
  })
  const nodeAt=(v:number)=>view.find(p=>p.v===v)!
  return {nodes:view,levels,edges:edges.map(e=>({a:nodeAt(e.a.v),b:nodeAt(e.b.v)}))}
}
