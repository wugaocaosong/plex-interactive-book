
import {control} from './field-pair'

// Keep the original illustration, its caption, and its bookmark on the same leaf.
export function replacePlate(body:HTMLElement,id:string,section:string,key:string,content:string){
  const figure=body.querySelector<HTMLElement>('[data-block="'+id+'"]')
  const image=figure?.querySelector<HTMLImageElement>('img')
  if(!figure||!image)return
  image.hidden=true
  const lab=document.createElement('div')
  lab.dataset.fieldPage=section
  lab.dataset.textIgnore=''
  lab.dataset.exercise=key
  lab.className='field-inline'
  lab.innerHTML=content+`<div class="fi-footer">${control('reset','重来')}${control('original','查看原图')}</div>`
  figure.prepend(lab)
}
export function controls(...buttons:string[][]){
  return `<div class="fi-actions">${buttons.map(([key,label])=>control(key,label)).join('')}</div>`
}
export function showOriginal(button:HTMLButtonElement){
  if(button.dataset.fieldKey!=='original')return false
  button.closest('figure')?.querySelector('img')?.click()
  return true
}
