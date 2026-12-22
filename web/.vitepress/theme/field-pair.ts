
export function pair(anchor:HTMLElement,key:string,section:string,left:string,right:string){
  for(const [side,content] of [left,right].entries()){
    const leaf=document.createElement('section')
    leaf.dataset.fieldPage=section
    leaf.dataset.block=key+(side?'-right':'-left')
    leaf.dataset.paperBreak='before'
    if(!side)leaf.dataset.spreadStart='true'
    leaf.className='bs-sheet field-sheet '+leaf.dataset.block
    leaf.innerHTML=content
    anchor.before(leaf)
  }
  anchor.dataset.paperBreak='before'
}
export const control=(key:string,label:string)=>`<button type="button" data-field-key="${key}">${label}</button>`
