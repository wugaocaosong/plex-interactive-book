import type { ObjectDirective } from 'vue'
import './carry.css'

type Move = {
  label:string
  accepts?: (target:string)=>boolean
  drop:(target:string)=>void
  move?:(target:string|null,deltaX:number)=>void
}
type Source = HTMLElement|SVGElement
const cleanup=new WeakMap<Source,()=>void>()

// A drag is a preview. Commit exactly once on release over a valid target.
// Keep native button clicks for keyboard, touch taps and assistive technology.
function attach(el:Source,read:()=>Move|false){
  let cancel:(()=>void)|undefined
  let suppress=false, timer=0
  function click(e:MouseEvent){
    if(suppress&&e.detail){e.preventDefault();e.stopImmediatePropagation()}
  }
  function start(e:PointerEvent){
    const value=read(), stage=el.closest('[data-workbench]')
    if(!value||cancel||!stage||!e.isPrimary||e.button!==0||el.closest('[inert],:disabled'))return
    const config:Move=value, id=e.pointerId
    let badge:HTMLElement|undefined, target:Element|null=null
    const hit=(event:PointerEvent)=>{
      const {clientX:x,clientY:y}=event
      const node=document.elementFromPoint(x,y)?.closest('[data-berth]')
      if(!node||!stage.contains(node)||node.closest('[inert]'))return null
      return !config.accepts||config.accepts(node.getAttribute('data-berth')!)?node:null
    }
    function update(event:PointerEvent){
      if(event.pointerId!==id)return
      const {clientX:x,clientY:y}=event
      if(!badge){
        if(Math.hypot(x-e.clientX,y-e.clientY)<6)return
        el.setPointerCapture(id)
        badge=document.createElement('div')
        badge.className='voyage-carried'
        badge.setAttribute('aria-hidden','true')
        badge.textContent=config.label
        ;(document.fullscreenElement||document.body).appendChild(badge)
        el.classList.add('voyage-lifted')
      }
      badge.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-114%)'
      const next=hit(event)
      if(target!==next){
        target?.classList.remove('voyage-receiving')
        target=next
        target?.classList.add('voyage-receiving')
      }
      badge.style.visibility=!config.label||target?.getAttribute('data-berth')==='hold'?'hidden':'visible'
      config.move?.(target?.getAttribute('data-berth')??null,x-e.clientX)
    }
    function finish(event:PointerEvent){
      if(event.pointerId!==id)return
      const berth=event.type==='pointerup'&&badge?hit(event)?.getAttribute('data-berth'):null
      const valid=!!read()&&!el.closest('[inert]')
      cancel?.()
      if(valid&&berth)config.drop(berth)
    }
    function escape(event:KeyboardEvent){
      if(event.key==='Escape'&&badge){event.stopPropagation();cancel?.()}
    }
    cancel=()=>{
      window.removeEventListener('pointermove',update,true)
      window.removeEventListener('pointerup',finish,true)
      window.removeEventListener('pointercancel',finish,true)
      window.removeEventListener('blur',lose)
      window.removeEventListener('keydown',escape,true)
      cancel=undefined
      if(!badge)return
      badge.remove()
      el.classList.remove('voyage-lifted')
      target?.classList.remove('voyage-receiving')
      config.move?.(null,0)
      suppress=true
      clearTimeout(timer)
      timer=window.setTimeout(()=>{suppress=false},0)
    }
    function lose(){cancel?.()}
    window.addEventListener('pointermove',update,true)
    window.addEventListener('pointerup',finish,true)
    window.addEventListener('pointercancel',finish,true)
    window.addEventListener('blur',lose)
    window.addEventListener('keydown',escape,true)
  }
  el.addEventListener('pointerdown',start as EventListener)
  el.addEventListener('click',click as EventListener,true)
  cleanup.set(el,()=>{
    cancel?.()
    clearTimeout(timer)
    el.removeEventListener('pointerdown',start as EventListener)
    el.removeEventListener('click',click as EventListener,true)
  })
}
const options=new WeakMap<Source,Move|false>()
function apply(el:Source,move:Move|false){
  options.set(el,move)
  el.toggleAttribute('data-carry',!!move)
}
export const vCarry:ObjectDirective<Source,Move|false>={
  mounted(el,{value}){
    apply(el,value)
    attach(el,()=>options.get(el)??false)
  },
  updated(el,{value}){apply(el,value)},
  beforeUnmount(el){cleanup.get(el)?.();cleanup.delete(el);options.delete(el)}
}
