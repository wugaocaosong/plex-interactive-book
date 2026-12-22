import type {Lesson} from './field-lessons'
import {pair} from './field-pair'
import {controls} from './field-inline'

export interface Studio{
  section:string
  anchor:string
  id:string
  label:string
  title:string
  lead:string
  tip:string
  art?:string
  task:string
  actions:string[][]
  update:(state:HTMLElement,key:string)=>[string,string]
}
export function studio(config:Studio):Lesson{
  function render(root:HTMLElement,key:string){
    if(key==='reset')root.removeAttribute('data-value')
    const focused=root.querySelector<HTMLElement>('.fs-diagram :focus')?.dataset.fieldKey
    const [diagram,feedback]=config.update(root,key)
    root.querySelector('.fs-diagram')!.innerHTML=diagram
    if(focused)root.querySelector<HTMLElement>('[data-field-key='+focused+']')?.focus({preventScroll:true})
    root.querySelector('[role=status]')!.textContent=feedback
  }
  return {
    section:config.section,
    prepare(body){
      const anchor=body.querySelector<HTMLElement>('[data-block="'+config.anchor+'"]')
      if(!anchor)return
      pair(anchor,config.id,config.section,
        `<div class="bs-kicker">${config.label}</div><h2 class="bs-title">${config.title}</h2>
        <p class="bs-copy">${config.lead}</p><div class="field-art ${config.art||''}"></div>
        <p class="bs-copy">${config.tip}</p>`,
        `<h2 class="bs-title">${config.task}</h2><div class="fs-lab" data-text-ignore>
        <div class="fs-diagram"></div>${controls(...config.actions,['reset','重来'])}<div role="status"></div></div>`)
      render(body.querySelector('.'+config.id+'-right .fs-lab')!,'reset')
    },
    click(button){render(button.closest<HTMLElement>('.fs-lab')!,button.dataset.fieldKey!)}
  }
}
