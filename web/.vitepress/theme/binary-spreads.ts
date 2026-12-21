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

function introPages() {
  return [`
    <h2 class="bs-title"><i>10.1</i> 二分查找</h2>
    <div class="bs-question">找一颗星，要看遍整片星空吗？</div>
    <div class="bs-window" aria-hidden="true"></div>
    <div class="bs-passage">
      <h2 class="bs-rule">有序，才有捷径</h2>
      <p class="bs-copy">星标按编号从小到大排列。二分查找先比较中间的数，若不相等，就能排除至少一半的范围。</p>
      <p class="bs-aside">有两个中间位置时，取靠左的一个。</p>
    </div>`,`
    <nav class="bs-index" aria-label="本节探索路线" data-text-ignore>
      <a href="#bs-fold-left">折页</a><a href="#bs-trace-left">推演</a><a href="#bs-code-left">代码</a><a href="#bs-night-left">夜航</a>
    </nav>
    <div class="bs-window" aria-hidden="true"></div>
    <div class="bs-passage bs-choose" data-text-ignore>
      <h2 class="bs-rule">寻找星标 11</h2>${strip(0)}
      <div class="bs-prompt" role="status" aria-live="polite">9 小于 11，接下来查哪边？</div>
      <div class="bs-actions">
        <button type="button" data-bs="left">查左边</button>
        <button type="button" data-bs="right">查右边</button>${reset('sky-reset')}
      </div>
    </div>`]
}

// The engraving and its folds share a hinge. Keep this drawing independent of the page turn.
function wing(mirror: boolean) {
  return `<g transform="translate(210 157) scale(${mirror ? -1 : 1} 1)">
    <path d="M-154 -67L-1 14L-75 21Z" fill="none" stroke-width="4"/>
    <g class="bs-wing">
      <path d="M-1 0L-191 -85L-146 -139L41 -61Z" fill="var(--bs-paper)" stroke-width="2"/>
      <path d="M-1 0L-191 -85V-72L-1 14Z" fill="var(--bs-tint)" stroke-width="2"/>
      ${Array.from({length: 4}, (_, i)=>`<path d="M-187 ${-82+2.6*i}l182 82" opacity=".6"/>`).join('')}
      <path d="M-179 -88L-144 -130L28 -59L-4 -10Z" fill="none"/>
      <path stroke-dasharray="3 3" fill="none" d="M-179 -88Q-70 -102 -3 -9M-145 -129Q-86 -45 24 -57M-110 -115L-143 -72M-47 -90L-84 -45M-11 -73L-44 -30"/>
      <path d="M-122 -88l32 26 14 -12 35 25 22 -4" fill="none" opacity=".8"/>
      ${[[-122,-88],[-90,-62],[-76,-74],[-41,-49],[-19,-53]].map(([x,y],i)=>`<path transform="translate(${x} ${y}) scale(${i===2?1:.48})" d="M0 -12L2 -2L9 0L2 2L0 12L-2 2L-9 0L-2 -2Z" fill="currentColor"/>`).join('')}
    </g>
    <circle cy="9" r="8" fill="var(--bs-paper)" stroke-width="2"/><circle cy="9" r="3" fill="currentColor"/>
  </g>`
}

function foldPages() {
  return [`
    <div class="bs-kicker">折页原理</div>
    <h2 class="bs-title">把不可能的一半折起来</h2>
    <p class="bs-copy">中点比目标小，就折起中点和左边的数。中点比目标大，就折起中点和右边的数。</p>
    <svg class="bs-hinge" viewBox="0 0 420 212" stroke="currentColor" role="img" aria-label="两页星图沿中央转轴向内收拢">
      <path d="M65 192H362L344 178H82ZM65 192V200H362V192" fill="var(--bs-tint)" stroke-width="2"/>
      ${wing(false)}${wing(true)}
      <path d="M115 17Q156 -3 186 32M305 17Q264 -3 234 32" fill="none" stroke-dasharray="4 3" stroke-width="1.6"/>
      <path d="M177 29l10 5 -2 -11M243 29l-10 5 2 -11" fill="currentColor"/>
    </svg>
    <div class="bs-rule">折起后，数字还在原位吗？</div>
    <p class="bs-copy">折起只表示不再查找。剩下的数字仍保留原来的下标，从 0 开始计数。</p>`,`
    <h2 class="bs-title">折页实验 · 寻找星标 11</h2>
    <div class="bs-diorama" data-text-ignore>
      <img src="/atlas/dish.webp" width="1536" height="1024" alt="纸艺射电望远镜与雪山"/>
      <div class="bs-keys">${starValues.map((v,i)=>`<span class="bs-flap${i===rounds[0].mid?' is-focus':''}">${v}</span>`).join('')}</div>
    </div>
    <div class="bs-instrument" data-text-ignore data-step="0">
      <div class="bs-prompt" role="status" aria-live="polite">9 小于 11，折起哪一边？</div>
      <div class="bs-actions"><button type="button" data-bs="fold-left">折起左边</button>
        <button type="button" data-bs="fold-right">折起右边</button>${reset('fold-reset')}</div>
    </div>`]
}

function tracePages() {
  return [`
    <div class="bs-kicker">算法图解</div>
    <h2 class="bs-title">一次比较，排除一半</h2>
    <img class="bs-lenses" src="/atlas/focus.webp" width="1536" height="1024" data-action="image" tabindex="0" role="button" aria-label="放大望远镜分解图" alt="从广阔视野到一个焦点"/>
    <div class="bs-rule">从广阔视野到一个焦点</div>
    <p class="bs-copy">从整个数组开始，每轮只保留可能包含目标的区间。中点等于目标，就返回下标。如果区间已空，就返回 −1。</p>
    <div class="bs-aside">下标从 0 开始，区间两端都算在内。</div>`,`
    <h2 class="bs-title">三次比较，找到 <i>11</i></h2>
    <div class="bs-trace" data-round="3" data-text-ignore>
      ${rounds.map(({left,right,mid},i)=>`
        <div class="bs-row">
          <div class="bs-row-head"><strong>第${['一','二','三'][i]}次</strong><span>下标 ${left===right?left:left+' 至 '+right}</span><b>${starValues[mid]} ${['&lt;','&gt;','='][i]} 11</b></div>
          ${strip(i)}
        </div>`).join('')}
      <div class="bs-prompt" aria-live="polite" role="status">找到 11，下标是 4。</div>
      <div class="bs-actions"><button type="button" data-bs="prev">上一步</button><button type="button" data-bs="next">重新推演</button></div>
    </div>`]
}

const stages = ['sky','fold','trace','code','night']
// Both reading modes and note restoration must see the same source blocks.
export function withBinarySpreads(page: BookPage): BookPage {
  if (page.id !== binarySection || typeof document === 'undefined') return page
  const body = document.createElement('div')
  body.innerHTML = page.html
  if (body.querySelector('.bs-sheet')) return page
  const pages = document.createDocumentFragment()
  for (const [i, pair] of [introPages(),foldPages(),tracePages(),binaryCodePages(page.codeExamples.length),binaryNightPages()].entries()) {
    pair.forEach((html, side) => {
      const key = 'bs-' + stages[i] + (side ? '-right' : '-left')
      const sheet = document.createElement('section')
      sheet.className = 'bs-sheet ' + key
      sheet.dataset.block = key
      sheet.dataset.paperBreak = 'before'
      if (!side) sheet.dataset.spreadStart = 'true'
      sheet.innerHTML = html
      pages.append(sheet)
    })
  }
  // Keep the original lesson, sixteen-beacon lab, anchors and exercises together.
  const first = body.firstElementChild
  if (first instanceof HTMLElement) first.dataset.paperBreak = 'before'
  body.prepend(pages)
  return {...page, html:body.innerHTML, codeExamples:[...page.codeExamples, binaryCodeExample]}
}

function predict(sheet: HTMLElement, action: string) {
  const mid = rounds[0].mid
  const correct = action === 'right'
  sheet.querySelectorAll('.bs-values span').forEach((el,i) => {
    el.classList.toggle('is-out', correct && i <= mid)
    el.classList.toggle('is-focus', !correct && i === mid)
  })
  sheet.querySelector('[role=status]')!.textContent = correct ? '对！只需再查 11、15、18、21。'
    : action === 'left' ? '左侧的数都小于 11，再试试。' : '9 小于 11，接下来查哪边？'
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

function trace(sheet: HTMLElement, action: string) {
  const box = sheet.querySelector<HTMLElement>('.bs-trace')!
  const round = Number(box.dataset.round)
  const count = action === 'prev' ? Math.max(1,round - 1) : round % rounds.length + 1
  box.dataset.round = String(count)
  box.querySelectorAll('.bs-row').forEach((row,i) => {
    row.classList.toggle('is-pending', i >= count)
    row.setAttribute('aria-hidden', String(i >= count))
  })
  box.querySelector<HTMLButtonElement>('[data-bs=prev]')!.disabled = count === 1
  box.querySelector('[data-bs=next]')!.textContent = count === rounds.length ? '重新推演' : '下一步'
  box.querySelector('[role=status]')!.textContent = ['保留 9 右边的四个数。','保留 15 左边的 11。', '找到 11，下标是 '+answer+'。'][count-1]
}

export function handleBinarySpread(target: HTMLElement) {
  const sheet = target.closest<HTMLElement>('.bs-sheet')
  if (!sheet) return false
  const action = target.closest<HTMLButtonElement>('button[data-bs]')?.dataset.bs
  if (!action) return handleBinaryCode(target) || handleBinaryNight(target)
  if (action.startsWith('fold-')) fold(sheet, action)
  else if (action === 'prev' || action === 'next') trace(sheet,action)
  else predict(sheet, action)
  return true
}
