import {controls,act,start,type Practice,type State} from './hands-on'
import {cue} from './lesson-cue'

const memory=new WeakMap<HTMLElement,State>()
const names:Record<Practice,string>={
  stack:'入栈与出栈',queue:'进站与出站',array:'移动下标',time_complexity:'调整规模',
  bubble_sort:'交换相邻项',selection_sort:'交换元素',insertion_sort:'拖动插入',binary_search:'查找 9'
}
function keyFor(leaf:HTMLElement){return leaf.dataset.example as Practice}
function run(leaf:HTMLElement,op:string){
  const key=keyFor(leaf)
  const fresh=op==='open'
  const v=fresh?{state:start(key),success:true,note:''}:act(key,memory.get(leaf)||start(key),op)
  const {state,note,success}=v
  memory.set(leaf,state)
  leaf.dataset.practice=key
  const art=leaf.querySelector<HTMLElement>('.ink-orbit')!
  const pad=leaf.querySelector<HTMLElement>('.ink-practice')!
  const output=leaf.querySelector('output')!
  output.dataset.correct=String(success)
  output.textContent=note||names[key]
  const sort=key.endsWith('_sort')
  if(key==='time_complexity'){
    const k=state.scale
    art.innerHTML='<div class="ink-race">'+[['逐项',2**k],['减半',k]].map(([label,c])=>'<div>'+label+'<i style="width:'+Math.max(2,Number(c)/(2**k)*60)+'%"></i>'+c+'</div>').join('')+'</div>'
    output.textContent='规模 '+(2**k)+'　·　逐项扫描与减半到 1'
  }else{
    const items=state.items
    art.innerHTML='<div class="ink-freight">'+items.map((item,i)=>{
      const current=i===(key==='binary_search'?Math.floor((state.lo+state.hi)/2):state.focus)
      const dim=key==='binary_search'&&(i<state.lo||i>state.hi)
      const tag=sort?'button':'div'
      return '<'+tag+' class="ink-item'+(current?' current':'')+(dim?' dim':'')+'" '+(sort?'type="button" data-op="'+i+'"':'')+'>'+item+'</'+tag+'>'
    }).join('')+(items.length?'':'空')+'</div>'
    if(sort){
      const nodes=art.querySelectorAll<HTMLButtonElement>('button')
      nodes.forEach((n,i)=>n.setAttribute('aria-pressed',String(state.held===i)))
      if(!fresh&&op!=='reset')nodes[Number(op)]?.focus({preventScroll:true})
    }
  }
  const slider=pad.querySelector<HTMLInputElement>('input')
  if(slider){
    const isArray=key==='array'
    slider.value=String(isArray?Math.max(state.focus,0):state.scale)
    slider.setAttribute('aria-valuetext',isArray?'下标 '+slider.value:'规模 '+2**state.scale)
  }
  if(!fresh&&!op.startsWith('index')&&key!=='time_complexity')cue(leaf,op==='reset'?'reset':'advance',success)
}

export function tool(leaf:HTMLElement){
  const key=keyFor(leaf)
  if(!controls.includes(key)||leaf.dataset.lesson?.split('/').pop()!==key)return
  const pad=document.createElement('div')
  pad.className='ink-practice'
  const stack=key==='stack'
  const actions=key==='time_complexity'?'<input type="range" min="1" max="8" step="1" value="3" aria-label="调整输入规模">':
    key==='array'?'<input type="range" min="0" max="3" step="1" value="0" aria-label="移动下标"><button type="button" data-op="insert">插入 5</button>':
    key==='binary_search'?'<button type="button" data-op="left">向左</button><button type="button" data-op="right">向右</button>':
    stack||key==='queue'?'<button type="button" data-op="push">'+(stack?'入栈':'进站')+'</button><button type="button" data-op="pop">'+(stack?'出栈':'出站')+'</button>':''
  pad.innerHTML=actions+'<button type="button" data-op="reset">重来</button><button type="button" data-op="close">回到例题</button>'
  leaf.querySelector('.ink-motion')!.append(pad)
  const begin=document.createElement('button')
  begin.type='button';begin.dataset.op='open';begin.className='ink-begin'
  begin.textContent=names[key]
  leaf.querySelector('.ink-prediction')!.append(begin)
}

export function practice(leaf:HTMLElement,cmd:string,restore:()=>void){
  const area=leaf.querySelector<HTMLElement>('.ink-orbit')!
  if(cmd==='close'){
    memory.delete(leaf)
    delete leaf.dataset.practice
    area.setAttribute('aria-hidden','true')
    area.innerHTML='<svg viewBox="0 0 400 100"></svg>'
    leaf.querySelector('output')!.textContent=''
    for(const b of leaf.querySelectorAll('[data-predict]'))b.removeAttribute('aria-pressed')
    restore()
    leaf.querySelector<HTMLElement>('.ink-begin')?.focus({preventScroll:true})
  }else{
    area.removeAttribute('aria-hidden')
    run(leaf,cmd==='insert'?'insert'+leaf.querySelector('input')!.value:cmd)
    if(cmd==='open')leaf.querySelector<HTMLElement>('.ink-item:is(button),.ink-practice :is(input,button)')?.focus({preventScroll:true})
  }
}
export function slide(event:Event){
  const range=(event.target as HTMLElement)?.closest?.<HTMLInputElement>('.ink-practice input')
  const leaf=range?.closest<HTMLElement>('[data-practice]')
  if(!range||!leaf)return
  run(leaf,(keyFor(leaf)==='array'?'index':'size')+range.value)
}

export function dragSort(e:PointerEvent,node:HTMLButtonElement){
  const leaf=node.closest<HTMLElement>('[data-practice]')!
  const cells=[...leaf.querySelectorAll<HTMLButtonElement>('.ink-item')]
  const centers=cells.map(c=>{const r=c.getBoundingClientRect();return r.left+r.width/2})
  const scope=new AbortController()
  const options={signal:scope.signal}
  node.setPointerCapture(e.pointerId)
  e.stopPropagation()
  let moved=false,index=0
  node.addEventListener('pointermove',next=>{
    if(next.pointerId!==e.pointerId)return
    const offset=next.clientX-e.clientX
    moved ||= Math.abs(offset)>6
    if(!moved)return
    node.style.transform='translateX('+offset+'px)'
    node.classList.add('move')
    index=centers.reduce((best,x,i)=>Math.abs(x-next.clientX)<Math.abs(centers[best]-next.clientX)?i:best,0)
  },options)
  function finish(next:PointerEvent){
    if(next.pointerId!==e.pointerId)return
    scope.abort()
    node.classList.remove('move')
    node.style.removeProperty('transform')
    if(!moved||next.type!=='pointerup')return
    const state=memory.get(leaf)
    if(state)state.held=Number(node.dataset.op)
    run(leaf,String(index))
  }
  node.addEventListener('pointerup',finish,options)
  node.addEventListener('pointercancel',finish,options)
  node.addEventListener('lostpointercapture',finish,options)
}
