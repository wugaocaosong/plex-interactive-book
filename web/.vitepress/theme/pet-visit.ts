import type {Point} from './pet-path'

export type PetVisit = {node:HTMLElement; point:Point; title:string}
export function bookRect() {
  return [...document.querySelectorAll<HTMLElement>('.paper-ready,.book-holder:not(.loading) .book-host,.study-reader')]
    .map(node=>node.getBoundingClientRect()).find(r=>r.width>0 && r.height>0)
}

// Only inspect headings on the actual spread. The flip engine keeps a second,
// invisible copy of the chapter around for measurement and pagination.
export function findTopic(section:string): PetVisit|undefined {
  const spread=document.querySelector<HTMLElement>('.paper-ready .paper-live')
  const pages=spread?.getClientRects().length?[spread]:[...document.querySelectorAll<HTMLElement>(
    '.book-holder:not(.loading) .book-leaf[aria-hidden="false"] .leaf-content,.study-reader .study-article',
  )].filter(page=>page.dataset.section===section)
  for(const selector of ['h1,h2,h3,h4','p,[data-block]']){
    for(const page of pages) {
      for(const node of page.querySelectorAll<HTMLElement>(selector)){
        if(node.closest('[inert],[aria-hidden=true],nav,button,.forecast,form,dialog:not(.paper-spread)'))continue
        const r=node.getBoundingClientRect()
        if(!r.width || !r.height || r.top<58 || r.top>innerHeight-95 || r.right<0 || r.left>innerWidth)continue
        const y=r.top+Math.min(25,r.height/2)
        const x=r.left+r.width/2<innerWidth/2?r.left:r.right
        const title=node.matches('h1,h2,h3,h4')?node.innerText.trim().replace(/\s+/g,' ').slice(0,24):''
        return {node,point:{x,y},title}
      }
    }
  }
}
export function topicVisible({node,point}:PetVisit){
  if(!node.isConnected||node.closest('[inert],[aria-hidden=true]'))return false
  const r=node.getBoundingClientRect()
  return !!r.width && Math.abs(r.top+Math.min(25,r.height/2)-point.y)<6
}
