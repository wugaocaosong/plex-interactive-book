import {addForecast} from './forecast'
import type {BookSection} from './types'
import {binaryFrames} from './concept-activities'
import {bookEvent} from './book-activity'

import {binarySection} from './binary-spreads'
const beacons = Array.from({length:16}, (_, i) => i + 1)
const target = 11
const frames = binaryFrames(beacons, target)

function element<K extends keyof HTMLElementTagNameMap>(tag:K, className:string, text?:string) {
  const node = document.createElement(tag)
  node.className = className
  if (text) node.textContent = text
  return node
}

function addChapterOpening(body:HTMLElement, page:BookSection, sections:BookSection[]) {
  const chapter = page.id.split('/')[0]
  const topics = sections.filter(s => s.id.startsWith(chapter + '/') && s.id !== page.id)
  const cover = body.querySelector(':scope > figure')
  if (!cover || !topics.length) return
  cover.classList.add('chapter-plate')
  const abstract = body.querySelector(':scope > .admonition.abstract')
  if (abstract) {
    const label = abstract.querySelector('.admonition-title')
    if (label) label.textContent = '导读'
    abstract.classList.add('chapter-abstract')
    cover.before(abstract)
  }
  const nav = element('nav','chapter-itinerary')
  nav.dataset.block = 'handbook-chapter-contents'
  nav.setAttribute('aria-label','本章阅读顺序')
  nav.append(element('h2','', '本章阅读顺序'))
  const ol = document.createElement('ol')
  for (const topic of topics) {
    const item = document.createElement('li')
    const link = element('a','',topic.title.replace(/^\s*\d+(?:\.\d+)+\s*/, ''))
    link.href = topic.route
    item.append(link)
    ol.append(item)
  }
  nav.append(ol)
  cover.after(nav)
}

function binaryLesson(body:HTMLElement) {
  const title = body.querySelector(':scope > h1')
  const definition = body.querySelector(':scope > p[data-block="blk-7135295a2f0739d4"]')
  if (!title || !definition) return
  const idea = element('h2','paper-rule','核心思想')
  idea.dataset.block = 'handbook-binary-idea'
  title.after(idea,definition)
  const example = element('section','binary-example')
  example.dataset.block = 'handbook-binary-example'
  example.innerHTML = `<h2 class="paper-rule">比较一次，排除一半</h2>
    <div class="binary-sample" aria-label="有序序列 2、4、7、9、11、15、18、21，中点为 9">${[2,4,7,9,11,15,18,21].map((v,i)=>'<span'+(i===3?' class="sample-mid"':'')+'><small>'+i+'</small><b>'+v+'</b></span>').join('')}</div>
    <p>目标是 11。中点 9 比目标小，下一次只需检查下标 4 至 7。</p>`
  const method = element('section','binary-method')
  method.dataset.block = 'handbook-binary-method'
  method.innerHTML = '<h2 class="paper-rule">算法步骤</h2><ol><li>取当前区间的中点，与目标值比较。</li><li>相等时返回下标，否则保留可能含有目标的一半。</li><li>重复比较。若区间为空，返回 −1。</li></ol>'
  const lab = element('section','paper-lab')
  lab.dataset.block = 'handbook-binary-fold'
  lab.dataset.paperBreak = 'before'
  lab.innerHTML = `<h2 class="paper-rule">折页实验 · 星标序列</h2>
    <p>在 16 个有序星标里寻找 11。每次比较中点，观察哪一半会折下。</p>
    <div class="beacon-plate" aria-label="16 个有序星标">
      <div class="beacon-fold">${beacons.map(v=>'<span class="beacon"><i aria-hidden="true"></i><b>'+v+'</b></span>').join('')}</div>
    </div>
    <div class="beacon-caption"><span>查找目标 <b>11</b></span><span>星标 1–16</span></div>
    <p class="fold-status" role="status"></p>
    <div class="fold-tools"><button type="button" data-action="paper-binary-next">比较中点</button><button type="button" data-action="paper-binary-reset">重置</button></div>`
  paintFold(lab,0)
  const question = element('p','fold-question','如果目标换成 17，区间最终会在哪里变空？')
  lab.append(question)
  definition.after(example,method,lab)
  if (lab.nextElementSibling instanceof HTMLElement) lab.nextElementSibling.dataset.paperBreak='before'
}

function paintFold(lab:HTMLElement, step:number) {
  const done = step >= frames.length
  const frame = frames[Math.min(step, frames.length - 1)]
  lab.dataset.foldStep = String(step)
  for (const [i, node] of [...lab.querySelectorAll<HTMLElement>('.beacon')].entries()) {
    node.classList.toggle('folded', i < frame.left || i > frame.right)
    node.classList.toggle('midpoint', i === frame.mid)
  }
  lab.querySelector('.fold-status')!.textContent = done ? '找到星标 11，下标是 10。' :
    '保留星标 ' + beacons[frame.left] + '–' + beacons[frame.right] + '，本轮中点是 ' + beacons[frame.mid] + '。'
  const next=lab.querySelector<HTMLButtonElement>('[data-action="paper-binary-next"]')!
  next.disabled = done
  next.textContent = done ? '已找到目标' : '比较中点 ' + beacons[frame.mid]
}

export function handlePaperFold(action:HTMLElement) {
  const lab = action.closest<HTMLElement>('.paper-lab')
  if (!lab || !['paper-binary-next','paper-binary-reset'].includes(action.dataset.action || '')) return false
  const prev=Number(lab.dataset.foldStep || 0)
  const step=action.dataset.action==='paper-binary-reset' ? 0 : Math.min(prev + 1,frames.length)
  paintFold(lab,step)
  if(step===1) bookEvent('start','binary',binarySection)
  if(step===frames.length) bookEvent('complete','binary',binarySection)
  return true
}

export function composeHandbook(root:HTMLElement, page:BookSection, sections:BookSection[]) {
  if (!page.id.startsWith('chapter_')) return
  const body = root.matches('.study-article') ? root.querySelector(':scope > .study-body') as HTMLElement : root
  const h1 = body?.querySelector<HTMLElement>(':scope > h1')
  if (!h1 || h1.classList.contains('paper-title')) return
  h1.classList.add('paper-title')
  const n=Number(page.group.match(/第\s*(\d+)\s*章/)?.[1])
  if(page.id.endsWith('/index') && n>=0 && n<=16){
    const tile=n===0?15:n-1
    h1.classList.add('journal-opening')
    h1.style.setProperty('--plate-x', (tile%4)*100/3+'%')
    h1.style.setProperty('--plate-y', Math.floor(tile/4)*100/3+'%')
  }
  h1.dataset.folio = page.group.replace(/\s+/g,' ').trim()
  const mission=body.querySelector(':scope > .adventure-route-card')
  if (page.id.endsWith('/index')) addChapterOpening(body,page,sections)
  if (page.id===binarySection) binaryLesson(body)
  if (mission) {
    const anchor=body.querySelector(':scope > .paper-lab,:scope > .chapter-itinerary') ||
      [...body.children].find(n=>n!==mission && n.tagName==='FIGURE') || body.querySelector(':scope > p')
    if(anchor) anchor.after(mission)
    if(page.id===binarySection && mission instanceof HTMLElement) mission.dataset.paperBreak='before'
  }
  const number=page.title.match(/^\s*(\d+(?:\.\d+)*)/)?.[1] || page.group.match(/第\s*(\d+)\s*章/)?.[1]
  addForecast(h1,page.id)
  let i=0
  for (const figure of body.querySelectorAll<HTMLElement>(':scope > figure')) {
    const caption=figure.querySelector('figcaption')
    if (caption) caption.setAttribute('data-figure', '图 '+ (number ? number+' · ' : '') + String(++i).padStart(2,'0'))
  }
}
