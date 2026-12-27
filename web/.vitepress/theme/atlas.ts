import {addReadingQuestion} from './paper/questions'
import type { BookSection } from './types'
import { makeAtlasChain } from './atlas-chain'

export const chainSection = 'chapter_array_and_linkedlist/linked_list'

/** Purely presentational print furniture lives outside searchable book blocks. */
export function setAtlasFolio(head: HTMLElement, foot: HTMLElement, page: BookSection, index: number, content: HTMLElement) {
  const group = page.group.replace(/\s+/g,' ').trim()
  const chapter = group.match(/^第\s*(\d+)\s*章\s*(.+)$/)
  const label = document.createElement('b')
  const name = document.createElement('span')
  const lab = content.querySelector('.atlas-chain, .paper-lab')
  label.textContent = lab ? '✦' : chapter ? chapter[1].padStart(2,'0') : '✧ PLEX'
  name.textContent = lab ? '动手实验' : chapter?.[2] || group
  head.append(label, name)
  const section = document.createElement('span')
  section.textContent = page.title.replace(/\s+/g, ' ').trim()
  const number = document.createElement('b')
  number.textContent = String(index).padStart(2, '0')
  foot.append(section, number)
}

function insertChainLesson(body: HTMLElement, title: HTMLElement) {
  const opening = body.querySelector<HTMLElement>('[data-block="blk-85df1517b1573cf7"]')
  const concept = body.querySelector<HTMLElement>('[data-block="blk-56ba9358c11ae67c"]')
  if (!opening || !concept || body.querySelector('.atlas-chain')) return
  // Keep the source paragraphs and their IDs intact, including marked text.
  // Put the definition first; the discussion of memory leads into the original diagram.
  const question = document.createElement('p')
  question.className = 'atlas-lead'
  question.dataset.block = 'atlas-chain-question'
  question.textContent = '地址不连续，怎样找到下一个节点？'
  title.after(question)

  const plate = document.createElement('div')
  plate.dataset.block = 'atlas-chain-plate'
  plate.className = 'atlas-plate'
  const image = document.createElement('img')
  image.tabIndex = 0
  image.setAttribute('role', 'button')
  image.dataset.action = 'image'
  image.setAttribute('aria-label','放大插画 · 观测站的信号传递')
  image.src = '/atlas/linked-observatories.png'
  image.alt = '三座相隔很远的观测站通过信号依次连接'
  image.width = 2172
  image.height = 724
  const legend = document.createElement('span')
  legend.textContent = '观测站彼此分散，信号沿着指定的路径传递。'
  plate.append(image, legend)

  const heading = document.createElement('h2')
  heading.dataset.block = 'atlas-chain-heading'
  heading.className = 'atlas-lab-title'
  heading.textContent = '沿着引用走一步'
  heading.dataset.paperBreak = 'before'
  const task = document.createElement('p')
  task.dataset.block = 'atlas-chain-task'
  task.className = 'atlas-lab-task'
  task.textContent = '从头节点出发，试着预测下一站。'
  const tip = document.createElement('p')
  tip.dataset.block = 'atlas-chain-tip'
  tip.className = 'atlas-lab-tip'
  tip.textContent = '数字是节点的值，箭头指向下一个节点。'
  // Allow the original text to follow the tip on a short viewport.
  tip.dataset.paperBreak = 'after'
  concept.after(plate, heading, task, makeAtlasChain(), tip, opening)
  const forecast=body.querySelector(':scope > .forecast')
  if(forecast)tip.after(forecast)
}

export function composeAtlas(root: HTMLElement, page: BookSection) {
  const body = root.matches('.study-article') ? root.querySelector(':scope > .study-body') as HTMLElement : root
  const title = body?.querySelector<HTMLElement>(':scope > h1.paper-title')
  if (!title) return
  const section = page.title.match(/^\s*(\d+\.\d+)\s+/)?.[1]
  if (section && !title.textContent?.trim().startsWith(section)) title.dataset.sectionNumber = section
  if(page.id.startsWith('chapter_'))addReadingQuestion(title,page.id)
  if (page.id === chainSection) insertChainLesson(body, title)
}
