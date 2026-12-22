import {stories} from './diagram-stories'
import {recordVisit} from './reader-journey'

let timer:ReturnType<typeof setInterval>|undefined
let playing:HTMLElement|undefined
export function stopDiagram(){
  clearInterval(timer)
  const button=playing?.querySelector('[data-diagram=play]')
  if(button)button.textContent='播放'
  playing=undefined
}
function paint(root:HTMLElement,index:number){
  const storyboard=stories[Number(root.dataset.story)][1].split('|')
  const [tokens,note]=storyboard[index].split('/')
  root.dataset.index=String(index)
  const line=root.querySelector<HTMLElement>('.dt-line')!
  const old=new Map([...line.children].map(el=>[el.textContent,el.getBoundingClientRect().left]))
  const cells=tokens.split(' ').map(token=>{
    const cell=document.createElement('span')
    cell.textContent=token.replace(/^\*/,'')
    cell.classList.toggle('dt-hot',token.startsWith('*'))
    return cell
  })
  line.replaceChildren(...cells)
  root.querySelector('.dt-label')!.textContent=note
  root.querySelector('.dt-count')!.textContent=(index+1)+' / '+storyboard.length
  if(root.isConnected&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    for(const cell of cells){
      const x=old.get(cell.textContent)
      cell.animate([{transform:x===undefined?'translateY(6px)':'translateX('+(x-cell.getBoundingClientRect().left)+'px)',opacity:.45},{transform:'translate(0)',opacity:1}],{duration:340,easing:'ease-out'})
    }
  }
  return index===storyboard.length-1
}
export function prepareDiagrams(root:HTMLElement,id:string){
  if(!id.startsWith('chapter_')||id.endsWith('/index'))return
  for(const figure of root.querySelectorAll<HTMLElement>('figure[data-block]:not(.step-player):not([data-animation]):not(.dt-figure)')){
    const img=figure.querySelector<HTMLImageElement>('img[data-action=image]:not([hidden])')
    if(!img||figure.querySelector('.field-inline'))continue
    const story=stories.findIndex(([r])=>r.test(img.alt))
    if(story<0)continue
    const box=document.createElement('div')
    box.className='dt-player'
    box.dataset.textIgnore='true'
    box.dataset.story=String(story)
    box.dataset.source=id
    box.innerHTML='<div class="dt-top"><small>动态示例</small><span class="dt-count"></span></div><div class="dt-line"></div><div class="dt-label" role="status"></div><div class="dt-buttons"><button data-diagram="prev" aria-label="上一步图解">‹</button><button data-diagram="play">播放</button><button data-diagram="next" aria-label="下一步图解">›</button><button data-diagram="original">原图</button></div>'
    figure.classList.add('dt-figure')
    img.after(box)
    paint(box,0)
  }
}
export function clickDiagram(target:HTMLElement){
  const btn=target.closest<HTMLButtonElement>('button[data-diagram]')
  const box=btn?.closest<HTMLElement>('.dt-player')
  if(!box||!btn)return false
  const action=btn.dataset.diagram
  const wasPlaying=playing===box
  stopDiagram()
  if(action==='original'){
    box.closest('figure')!.querySelector('img')?.click()
    return true
  }
  if(action==='play'&&wasPlaying)return true
  recordVisit(box.dataset.source!,true)
  const length=stories[Number(box.dataset.story)][1].split('|').length
  const index=Number(box.dataset.index)
  if(action==='play'){
    if(index===length-1)paint(box,0)
    btn.textContent='暂停'
    playing=box
    timer=setInterval(()=>{
      if(!box.isConnected||box.closest('.book-leaf[aria-hidden=true]')||paint(box,Number(box.dataset.index)+1))stopDiagram()
    },1550)
  }else paint(box,(index+(action==='next'?1:-1)+length)%length)
  return true
}
