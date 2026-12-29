import { binaryFrames } from './concept-activities'
import { starValues } from './binary-values'
import { binaryCodePages, binaryCodeExample, handleBinaryCode } from './binary-code'
import type { BookPage } from './types'
import { binaryNightPages, handleBinaryNight } from './binary-night'
import {track} from './paper/coach'
import { bookEvent } from './book-activity'

export const binarySection = 'chapter_searching/binary_search'
const target = 11
const rounds = binaryFrames(starValues, target)
const answer = rounds[rounds.length - 1].found

function strip(round: number) {
  const frame = rounds[round]
  return '<div class="bs-values">' + starValues.map((value, i) => {
    const style = i === frame.mid ? 'is-focus' : i < frame.left || i > frame.right ? 'is-out' : ''
    return `<span class="${style}">${value}</span>`
  }).join('') + '</div>'
}

const reset = (action: string) =>
  `<button type="button" class="bs-reset" data-bs="${action}" title="重置" aria-label="重置">↺</button>`


const art = (kind:string) => `<div class="field-art ${kind}" aria-hidden="true"></div>`
const action = (id:string, label:string) => `<button type="button" data-bs="${id}">${label}</button>`
function introPages() {
  return [`<div class="bs-kicker">观测任务　·　搜索</div>
    <h2 class="bs-title"><i>10.1</i> 二分查找</h2>
    <div class="bs-question">找一颗星，要看遍整片星空吗？</div>
    <p class="bs-copy">观测站收到一段微弱的信号。它来自编号 11 的星标。</p>
    <p class="bs-copy">星标从小到大排列。先看中间一个，有两个中点时取靠左的那个。</p>${art('observatory')}`,
    `<nav class="bs-index" aria-label="本节探索路线" data-text-ignore>
    ${['原理','推演','对照','代码','挑战'].map((label,i)=>`<a href="#bs-${stages[i+1]}-left">${label}</a>`).join('')}</nav>
    <h2 class="bs-title">寻找星标 11</h2>
    <div class="bs-choose" data-text-ignore>${strip(0)}
      <div class="bs-prompt" role="status">9 小于 11，接下来查哪边？</div>
      <div class="bs-actions">${action('left','查左边')}${action('right','查右边')}${reset('sky-reset')}</div>
    </div>`]
}

function foldPages() {
  return [`<h2 class="bs-title">为什么能排除一半？</h2>
    <p class="bs-copy">星标按编号从小到大排列。每次查找时，我们只在尚未排除的区间内选择中点。</p>
    <p class="bs-copy">这次的目标是 11，中点是 9。左边的编号都不大于 9，所以目标不可能出现在左边。</p>
    <p class="bs-copy">中点本身也不等于目标。下一轮从它右边的第一个位置开始，保留原来的下标。</p>
    ${art('ridge')}`, `<h2 class="bs-title">看清边界</h2>
    <div class="field-proof" data-text-ignore>
      ${strip(0)}
      <div class="field-braces"><span>排除左半区</span><span>保留右半区</span></div>
      <div class="field-zoom">11　15　18　21</div>
      <div class="field-hypothesis" aria-live="polite">如果编号没有按顺序排列呢？</div>
      <div class="bs-actions">${action('shuffle','打乱顺序试试')}</div>
    </div>
    <div class="bs-instrument" data-text-ignore data-step="0">
      <div class="bs-keys">${starValues.map((v,i)=>`<span class="bs-flap${i===rounds[0].mid?' is-focus':''}">${v}</span>`).join('')}</div>
      <div class="bs-prompt" role="status">9 小于 11，折起哪一边？</div>
      <div class="bs-actions">${action('fold-left','折起左边')}${action('fold-right','折起右边')}${reset('fold-reset')}</div>
    </div>`]
}

function tracePages() {
  return [`<h2 class="bs-title">追踪查找区间</h2><div class="bs-kicker">目标星标　11</div>
    ${rounds.map(({left,right},i)=>`<div class="bs-row" data-text-ignore>
    <div class="bs-row-head"><strong>第${i+1}轮</strong><span>下标 ${left} 至 ${right}</span></div>
    ${strip(i)}</div>`).join('')}
    <div class="field-summary">先比较中点，判断下一轮的范围。</div>`,
    `<h2 class="bs-title">让区间动起来</h2>
    <div class="bs-diorama" data-text-ignore>
      <img src="/atlas/dish.webp" width="1536" height="1024" alt="纸艺射电望远镜与雪山"/>
      <div class="bs-keys">${starValues.map((v,i)=>`<span class="bs-flap${i===3?' is-focus':''}">${v}</span>`).join('')}</div>
    </div>
    <div class="field-player" data-round="1" data-text-ignore>
      <div class="bs-prompt" role="status">第 1 轮　9 小于 11，保留右侧。</div>
      <div class="field-stops">${rounds.map((_,i)=>action('seek-'+i,'第 '+(i+1)+' 轮')).join('')}</div>
      <div class="bs-actions">${action('prev','上一步')}${action('play','播放')}${action('next','下一步')}</div>
    </div>`]
}

function race(goal:number, binary:boolean) {
  const path = binary ? binaryFrames(starValues,goal).filter(f=>f.mid>=0).map(f=>starValues[f.mid])
    : starValues.slice(0,starValues.indexOf(goal)+1)
  return `<div class="field-goal">✦　目标星标　${goal}　✦</div>
    <div class="bs-values">${starValues.map(v=>`<span style="--order:${path.indexOf(v)}" class="${v===goal?'is-focus':path.includes(v)?'checked':''}">${v}</span>`).join('')}</div>
    <div class="field-path">${path.join(' → ')}</div><div class="field-count"><b>${path.length}</b> 次比较</div>`
}
function comparePages() {
  return [false,true].map(binary=>`<h2 class="bs-title">${binary?'二分':'顺序'}查找</h2>
    <div class="field-race" data-text-ignore aria-live="polite">${race(11,binary)}</div>
    ${art(binary?'rocket':'rover')}
    ${binary?`<div class="bs-actions" data-text-ignore>${[2,21,11].map(v=>action('goal-'+v,'改查 '+v)).join('')}</div>`:
    '<div class="bs-question">换个目标，结果还一样吗？</div>'}`)
}

const stages = ['sky','fold','trace','compare','code','night']
// Both reading modes and note restoration must see the same source blocks.
export function withBinarySpreads(page: BookPage): BookPage {
  if (page.id !== binarySection || typeof document === 'undefined') return page
  const body = document.createElement('div')
  body.innerHTML = page.html
  if (body.querySelector('.bs-sheet')) return page
  const pages = document.createDocumentFragment()
  for (const [i, pair] of [introPages(),foldPages(),tracePages(),comparePages(),binaryCodePages(page.codeExamples.length),binaryNightPages()].entries()) {
    pair.forEach((html, side) => {
      const key = 'bs-' + stages[i] + (side ? '-right' : '-left')
      const sheet = document.createElement('section')
      sheet.className = 'bs-sheet field-sheet ' + key
      sheet.dataset.block = key
      sheet.dataset.paperBreak = 'before'
      if (!side) sheet.dataset.spreadStart = 'true'
      sheet.innerHTML = html
      if (key==='bs-trace-left') sheet.querySelectorAll('.bs-row').forEach((row,j)=>row.classList.toggle('is-pending',j>0))
      if (key==='bs-trace-right') sheet.querySelector<HTMLButtonElement>('[data-bs=prev]')!.disabled = true
      pages.append(sheet)
    })
  }
  // Keep the original lesson, sixteen-beacon lab, anchors and exercises together.
  const first = body.firstElementChild
  if (first instanceof HTMLElement) first.dataset.paperBreak = 'before'
  body.prepend(pages)
  return {...page, html:body.innerHTML, codeExamples:[...page.codeExamples, binaryCodeExample]}
}


// The pilot uses the live spread. Do not synthesize a student click or record
// the demonstrated step as a learner's answer.
export function startStarCue() {
  const sheet=document.querySelector<HTMLElement>('.book-leaf[aria-hidden="false"] .bs-sky-right')
  const box=sheet?.querySelector<HTMLElement>('.bs-choose')
  if(!sheet || !box || !box.getClientRects().length)return
  predict(sheet,'sky-reset')
  box.classList.add('bs-awaiting-e')
  box.querySelector('[role=status]')!.textContent=starValues[rounds[0].mid]+' < '+target
  const finish=(advance:boolean)=>{
    if(!box.classList.contains('bs-awaiting-e'))return
    box.classList.remove('bs-awaiting-e')
    if(box.isConnected && sheet.contains(box))predict(sheet,advance?'right':'sky-reset',advance)
  }
  return {release:()=>finish(false),advance:()=>finish(true)}
}

export function finishStarCue(){
 const sheet=document.querySelector<HTMLElement>('.book-leaf[aria-hidden="false"] .bs-sky-right')
 if(sheet?.querySelector('.bs-choose[data-step="1"]'))predict(sheet,'left',true)
}

function predict(sheet:HTMLElement, action:string, animate=false) {
  const box=sheet.querySelector<HTMLElement>('.bs-choose')!
  let step=Number(box.dataset.step||0)
  const status=box.querySelector('[role=status]')!
  if(action==='sky-reset') step=0
  else if (action===(starValues[rounds[step].mid]<target?'right':'left')) step++
  else {
    status.textContent=step?'15 和右边的数都太大了。':'左侧的数都小于 11，再试试。'
    return
  }
  box.dataset.step=String(step)
  if(animate){
    const frame=rounds[step]
    box.querySelectorAll('.bs-values span').forEach((el,i)=>{
      el.classList.toggle('is-focus',i===frame.mid)
      el.classList.toggle('is-out',i<frame.left || i>frame.right)
    })
  }else box.querySelector('.bs-values')!.outerHTML=strip(step)
  status.textContent=['9 小于 11，接下来查哪边？','15 大于 11，接下来查哪边？','找到了！11 的下标是 4。'][step]
  box.querySelectorAll<HTMLButtonElement>('button:not(.bs-reset)').forEach(b=>b.disabled=step===2)
}

function shuffle(sheet:HTMLElement,button:HTMLButtonElement) {
  const proof=sheet.querySelector('.field-proof')!
  const mixed=proof.classList.toggle('mixed')
  const values=mixed?[2,11,7,9,4,15,18,21]:starValues
  proof.querySelectorAll('.bs-values span').forEach((el,i)=>el.textContent=String(values[i]))
  proof.querySelector('.field-zoom')!.textContent=values.slice(4).join('　')
  proof.querySelector('.field-hypothesis')!.textContent=mixed?'11 被排除了！无序时，中点无法决定方向。':'如果编号没有按顺序排列呢？'
  button.textContent=mixed?'恢复有序':'打乱顺序试试'
  sheet.querySelector<HTMLElement>('.bs-instrument')!.hidden=mixed
}
function fold(sheet: HTMLElement, action: string) {
  const controls = sheet.querySelector<HTMLElement>('.bs-instrument')!
  const status = controls.querySelector<HTMLElement>('[role=status]')!
  let step = Number(controls.dataset.step)
  const current = starValues[rounds[step].mid]
  if (action === 'fold-reset') step = 0
  else if (current === target) return
  else if ((current < target) !== (action === 'fold-left')) {
    track(binarySection,'retry','中点 '+current+' · 折起'+(action==='fold-left'?'左侧':'右侧'),current<target?'中点比 11 小，应保留右侧。':'中点比 11 大，应保留左侧。')
    status.textContent = current < target ? '右侧可能有 11，保留右侧。' : '左侧可能有 11，保留左侧。'
    return
  } else {
    if (!step) bookEvent('start','binary',binarySection)
    step++
  }
  controls.dataset.step = String(step)
  const {left, right, mid, found} = rounds[step]
  sheet.querySelectorAll('.bs-flap').forEach((el,i) => {
    el.classList.toggle('is-out',i < left || i > right)
    el.classList.toggle('is-focus',i === mid)
  })
  for (const btn of controls.querySelectorAll<HTMLButtonElement>('button:not(.bs-reset)')) btn.disabled = found >= 0
  status.textContent = found >= 0 ? '找到 11，下标 ' + found + '。' : step ? '15 大于 11，折起哪一边？' : '9 小于 11，折起哪一边？'
  if(action!=='fold-reset')track(binarySection,found>=0?'solve':'try','中点 '+current+' · '+status.textContent)
  if (found >= 0) bookEvent('complete','binary',binarySection)
}


const players=new WeakMap<HTMLElement,number>()
function trace(sheet:HTMLElement,action:string){
  const box=sheet.querySelector<HTMLElement>('.field-player')!
  const play=box.querySelector<HTMLButtonElement>('[data-bs=play]')!
  const playing=players.has(box)
  window.clearTimeout(players.get(box))
  players.delete(box)
  play.textContent='播放'
  if(action==='play' && playing)return
  const current=Number(box.dataset.round)-1
  const step=action.startsWith('seek-')?Number(action.slice(5)):action==='prev'?Math.max(0,current-1):(current+1)%rounds.length
  box.dataset.round=String(step+1)
  const frame=rounds[step]
  const left=sheet.closest('.book-host,.study-article')?.querySelector('.bs-trace-left')
  left?.querySelectorAll('.bs-row').forEach((row,i)=>row.classList.toggle('is-pending',i>step))
  if(left)left.querySelector('.field-summary')!.textContent=step===2?'三次比较，找到目标。':'先比较中点，判断下一轮的范围。'
  sheet.querySelectorAll('.bs-flap').forEach((el,i)=>{
    el.classList.toggle('is-out',i<frame.left||i>frame.right)
    el.classList.toggle('is-focus',i===frame.mid)
  })
  box.querySelector('[role=status]')!.textContent=['第 1 轮　9 小于 11，保留右侧。','第 2 轮　15 大于 11，保留左侧。','第 3 轮　找到 11，下标为 '+answer+'。'][step]
  box.querySelector<HTMLButtonElement>('[data-bs=prev]')!.disabled=!step
  box.querySelector('[data-bs=next]')!.textContent=step===2?'重来':'下一步'
  if(action==='play' && step<2){
    play.textContent='暂停'
    players.set(box,window.setTimeout(()=>{
      players.delete(box)
      play.textContent='播放'
      if(box.isConnected&&!box.closest('[aria-hidden=true]'))trace(sheet,'play')
    },1500))
  }
}

export function handleBinarySpread(target: HTMLElement) {
  const sheet = target.closest<HTMLElement>('.bs-sheet')
  if (!sheet) return false
  const action = target.closest<HTMLButtonElement>('button[data-bs]')?.dataset.bs
  if (!action) return handleBinaryCode(target) || handleBinaryNight(target)
  if(action==='shuffle') shuffle(sheet,target.closest('button')!)
  else if(action.startsWith('goal-')){
    const goal=Number(action.slice(5))
    sheet.closest('.book-host,.study-article')?.querySelectorAll('.field-race').forEach(el=>{
      el.innerHTML=race(goal,!!el.closest('.bs-compare-right'))
    })
  }
  else if (action.startsWith('fold-')) fold(sheet, action)
  else if (sheet.classList.contains('bs-trace-right')) trace(sheet,action)
  else predict(sheet, action)
  return true
}
