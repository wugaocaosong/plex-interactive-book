import { canonicalText } from './text-coordinates.ts'

// Split only at complete rows/items. Repeated headings are presentation-only
// so quote offsets, highlights and search still address the original block.
export function continueBlock(source:HTMLElement, fits:(part:HTMLElement)=>boolean) {
  const selector=source.matches('.admonition.question,.admonition.quote')?':is(p:not(:first-child),ol)':source.matches('table')?'tbody > tr':
    source.matches('details.success, .chapter-itinerary')?'ol > li':''
  if(!selector || source.querySelector('[rowspan],ol[reversed],li[value]'))return
  const rows=Array.from(source.querySelectorAll<HTMLElement>(':scope > '+selector))
  if(rows.length<2 || rows.some(row=>row.parentElement!==rows[0].parentElement))return
  const fragment=(start:number,end:number)=>{
    const copy=source.cloneNode(true) as HTMLElement
    const items=copy.querySelectorAll<HTMLElement>(':scope > '+selector)
    const container=items[0].parentElement!
    const nested=container!==copy
    if(end<items.length){
      const tail=document.createRange()
      tail.selectNodeContents(container)
      tail.setStartBefore(items[end])
      tail.deleteContents()
    }
    if(start){
      const prefix=document.createRange()
      prefix.selectNodeContents(container)
      if(!nested)prefix.setStartBefore(items[0])
      prefix.setEndBefore(items[start])
      prefix.deleteContents()
      if(container instanceof HTMLOListElement)container.start+=start
      for(const heading of copy.querySelectorAll<HTMLElement>(':scope > :is(thead,summary,h2,caption,.admonition-title)')){
        heading.dataset.textIgnore='true'
        heading.dataset.repeatHeading='true'
        heading.removeAttribute('id')
      }
      copy.dataset.continued='true'
    }
    return copy
  }
  const parts:HTMLElement[]=[]
  let offset=Number(source.dataset.start||0)
  for(let start=0;start<rows.length;){
    let low=start+1,high=rows.length,best=start
    while(low<=high){
      const mid=Math.floor((low+high)/2)
      if(fits(fragment(start,mid))){best=mid;low=mid+1}
      else high=mid-1
    }
    if(best===start)return
    const part=fragment(start,best)
    part.dataset.start=String(offset)
    // Use the original prefix, excluding any duplicated layout whitespace.
    if(best<rows.length){
      const before=document.createRange()
      before.selectNodeContents(source)
      before.setEndBefore(rows[best])
      offset=Number(source.dataset.start||0)+canonicalText(before.cloneContents()).length
    }
    parts.push(part)
    start=best
  }
  return parts
}
