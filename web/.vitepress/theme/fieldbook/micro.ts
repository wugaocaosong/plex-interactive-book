import {record} from './hub'
import {dragSort,slide} from './practice'
import {diagram} from './specimen-frames'
import type {specimen} from './plates'
import './micro.css'

type Specimen=ReturnType<typeof specimen>
import {cue,listSection} from './lesson-cue'
const markup=(tag:string,text:string)=>{
  const node=document.createElement(tag)
  node.textContent=text
  return node
}
function button(text:string){
  const node=document.createElement('button')
  node.type='button';node.textContent=text
  return node
}

// A keyed miniature keeps moved items recognisable during sorting, insertion and rotation.
function draw(area:HTMLElement,key:string,frame:number){
  const {nodes,links}=diagram(key,frame)
  const svg=area.querySelector('svg')!
  svg.replaceChildren()
  const radius=key==='binary_tree'?11:nodes.length>7?17:21
  for(const {from,to,arrow} of links){
    const a=nodes[from],b=nodes[to]
    const path=document.createElementNS('http://www.w3.org/2000/svg','path')
    const len=Math.hypot(b.x-a.x,b.y-a.y)
    path.setAttribute('transform','translate('+a.x+' '+a.y+') rotate('+Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI+')')
    const x=len-radius
    path.setAttribute('d','M'+radius+' 0 H '+x+(arrow?' m -8 -5 l 8 5 -8 5':''))
    svg.append(path)
  }
  const previous=new Map([...area.querySelectorAll<HTMLElement>('b')].map(n=>[n.dataset.key,n]))
  for(const n of nodes){
    const existing=previous.get(n.key)
    const cell=existing||markup('b',key==='binary_tree'?'':n.label)
    cell.dataset.key=n.key
    cell.classList.toggle('wide',n.label.length>2||/[\u4e00-\u9fff]/.test(n.label)&&n.label.length>1)
    cell.classList.toggle('dense',nodes.length>7)
    cell.classList.toggle('current',n.active)
    cell.classList.toggle('empty',n.label==='_')
    cell.style.left=n.x/4+'%'
    cell.style.top=n.y+'%'
    cell.style.setProperty('--node',radius/2+'%')
    if(!existing)area.append(cell)
    previous.delete(n.key)
  }
  previous.forEach(n=>n.remove())
}
export function setupTimeline(leaf:HTMLElement,task:Specimen){
  const rail=markup('section','')
  rail.className='ink-motion'
  const area=markup('div','')
  area.className='ink-orbit'
  area.setAttribute('aria-hidden','true')
  area.innerHTML='<svg viewBox="0 0 400 100"></svg>'
  draw(area,task.example,0)
  const steps=markup('div','')
  steps.className='ink-steps'
  task.steps.forEach((value,index)=>{
    const step=button(value)
    step.dataset.moment=String(index)
    step.setAttribute('aria-pressed',String(index===0))
    steps.append(step)
  })
  rail.append(area,steps)
  leaf.append(rail)
}
export function advance(leaf:HTMLElement,step:HTMLElement){
  const frame=Number(step.dataset.moment)
  for (const other of leaf.querySelectorAll('[data-moment]'))other.setAttribute('aria-pressed',String(other===step))
  draw(leaf.querySelector<HTMLElement>('.ink-orbit')!,leaf.dataset.example!,frame)
  cue(leaf,frame===0?'reset':'advance')
}

const pathTimer=new WeakMap<HTMLElement,number>()
function wire(leaf:HTMLElement,mode:string) {
  const status=leaf.querySelector<HTMLElement>('.ink-routing')!
  clearTimeout(pathTimer.get(leaf))
  leaf.dataset.chain=mode
  delete leaf.dataset.linking
  for(const button of leaf.querySelectorAll('[data-rewire]')){
    button.setAttribute('aria-pressed',String((button as HTMLElement).dataset.rewire===mode))
  }
  if(mode==='inserted'){
    const finish=()=>{
      delete leaf.dataset.linking
      status.textContent='A.next = D　·　A → D → B → C'
      if(leaf.isConnected){
        cue(leaf,'insert')
        void record('链表改线','A → D → B → C',undefined,4,listSection)
      }
    }
    if(matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('plex-light'))finish()
    else{
      leaf.dataset.linking='true'
      status.textContent='D.next = A.next　·　D → B'
      cue(leaf,'prepare')
      pathTimer.set(leaf,window.setTimeout(finish,950))
    }

  }else if(mode==='broken'){
    status.textContent='A.next = None　·　A 无法到达 B 和 C'
    cue(leaf,'break',false)
    void record('链表改线','A → None',undefined,4,listSection)
  }else{
    status.textContent='把 D 拖到 A 和 B 之间'
    cue(leaf,'reset')
  }
}
export function setupStation(leaf:HTMLElement){
  const section=markup('section','')
  section.className='ink-harbor'
  leaf.dataset.chain='initial'
  section.innerHTML=`<div class="ink-sky">
    <div class="ink-routes" aria-hidden="true"><i class="ab"></i><i class="ad"></i><i class="db"></i><i class="bc"></i></div>
    <div class="ink-drop" aria-hidden="true">+</div>
    <div class="ink-port a"><b>A</b></div>
    <div class="ink-port b"><b>B</b></div>
    <div class="ink-port c"><b>C</b></div>
    <button type="button" class="ink-port d" data-berth aria-label="将 D 插入 A 和 B 之间"><b>D</b></button>
  </div>
  <output class="ink-routing" aria-live="polite">把 D 拖到 A 和 B 之间</output>
  <div class="ink-sockets">
    <button type="button" data-rewire="inserted">插入 D</button>
    <button type="button" data-rewire="broken">断开 A</button>
    <button type="button" data-rewire="initial">复原</button>
  </div>`
  leaf.append(section)
}

function watchSteps(trigger:HTMLButtonElement, event:PointerEvent){
  const leaf=trigger.closest<HTMLElement>('[data-lesson]')!
  const steps=[...leaf.querySelectorAll<HTMLElement>('[data-moment]')]
  const rail=trigger.closest('.ink-steps')!.getBoundingClientRect()
  const scope=new AbortController()
  const options={signal:scope.signal}
  trigger.setPointerCapture(event.pointerId)
  event.stopPropagation()
  let moved=false
  function move(e:PointerEvent){
    if(e.pointerId!==event.pointerId)return
    moved ||= Math.abs(event.clientX-e.clientX)>6
    if(!moved)return
    e.stopPropagation()
    const i=Math.floor((e.clientX-rail.left)/rail.width*steps.length)
    const step=steps[Math.max(0,Math.min(steps.length-1,i))]
    if(step.getAttribute('aria-pressed')!=='true')advance(leaf,step)
  }
  function finish(e:PointerEvent){
    if(e.pointerId!==event.pointerId)return
    scope.abort()
    if(!moved||e.type!=='pointerup')return
    trigger.dataset.suppress='true'
    window.setTimeout(()=>delete trigger.dataset.suppress,0)
  }
  trigger.addEventListener('pointermove',move,options)
  trigger.addEventListener('pointerup',finish,options)
  trigger.addEventListener('pointercancel',finish,options)
  trigger.addEventListener('lostpointercapture',finish,options)
}

export function watchBerth(){
  const scope=new AbortController()
  function down(e:PointerEvent){
    if(e.button!==0||!e.isPrimary)return
    const item=(e.target as Element).closest?.<HTMLButtonElement>('button.ink-item')
    if(item){dragSort(e,item);return}
    const step=(e.target as Element).closest?.<HTMLButtonElement>('.ink-steps button[data-moment]')
    if(step){watchSteps(step,e);return}
    const port=(e.target as Element).closest?.<HTMLElement>('[data-berth]')
    const leaf=port?.closest<HTMLElement>('[data-chain]')
    if(!leaf||!port)return
    const sky=leaf.querySelector<HTMLElement>('.ink-sky')!
    const rect=sky.getBoundingClientRect()
    if(leaf.dataset.chain==='inserted')return
    const start=port.getBoundingClientRect()
    port.setPointerCapture(e.pointerId)
    e.stopPropagation()
    const dragScope=new AbortController()
    const options={signal:dragScope.signal}
    const offsetX=e.clientX-start.left-start.width/2
    const offsetY=e.clientY-start.top-start.height/2
    let moved=false
    function move(next:PointerEvent){
      if(next.pointerId!==e.pointerId)return
      moved ||= Math.hypot(next.clientX-e.clientX,next.clientY-e.clientY)>5
      if(!moved)return
      next.stopPropagation()
      const x=(next.clientX-rect.left-offsetX)/rect.width
      const y=(next.clientY-rect.top-offsetY)/rect.height
      port!.classList.add('held')
      port!.style.left=Math.min(.9,Math.max(.1,x))*100+'%'
      port!.style.top=Math.min(.85,Math.max(.15,y))*100+'%'
      sky.classList.toggle('aligned',Math.abs(x-.37)<.155&&Math.abs(y-.61)<.325)
    }
    function finish(next:PointerEvent){
      if(next.pointerId!==e.pointerId)return
      dragScope.abort()
      port!.classList.remove('held')
      port!.style.removeProperty('left');port!.style.removeProperty('top')
      const dock=sky.classList.contains('aligned')
      sky.classList.remove('aligned')
      if(!moved||next.type!=='pointerup')return
      // A pointer drag also synthesizes a click. Consume only this one.
      port!.dataset.suppress='true'
      window.setTimeout(()=>delete port!.dataset.suppress,0)
      if(dock)wire(leaf!,'inserted')
      else leaf!.querySelector('.ink-routing')!.textContent='对准 A 和 B 之间的金色圆环'
    }
    port.addEventListener('pointermove',move,options)
    port.addEventListener('pointerup',finish,options)
    port.addEventListener('pointercancel',finish,options)
    port.addEventListener('lostpointercapture',finish,options)
  }
  document.addEventListener('input',slide,{capture:true,signal:scope.signal})
  document.addEventListener('pointerdown',down,{capture:true,signal:scope.signal})
  return ()=>scope.abort()
}
export function stationAction(leaf:HTMLElement,button:HTMLElement){
  wire(leaf,button.dataset.rewire||'inserted')
}
export function guess(leaf:HTMLElement,task:Specimen,success:boolean){
  const output=leaf.querySelector('output')!
  if(success){
    const final=leaf.querySelector<HTMLElement>('[data-moment="2"]')!
    for(const step of leaf.querySelectorAll('[data-moment]'))step.setAttribute('aria-pressed',String(step===final))
    draw(leaf.querySelector<HTMLElement>('.ink-orbit')!,task.example,2)
  }
  output.textContent=success?task.why:'再试一次，点选上方步骤看看变化。'
  output.dataset.correct=String(success)
  cue(leaf,'predict',success)
}
