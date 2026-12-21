import {track} from './paper/coach'
/**
 * A self-contained paper activity. Pages are serialized and cloned by the
 * reader, so each copy owns its cursor and uses the reader's delegated click.
 * SVGs have no global ids: several copies can share the same document.
 */
const values = [1, 3, 2]
const messages = [
  '当前指针指向头节点 1。',
  '沿引用从 1 到达 3。下一站是哪里？',
  '到达尾节点 2。再走一步会怎样？',
  'cur 为 None，已走完整条链表。',
]

const antennas = [
  // Satellite dish and feed horn.
  `<path fill="#a8c8da" d="M-13 6 0-17 13 6H7L0-8-7 6Z"/>
   <g transform="rotate(-27 0 -18)">
     <path fill="#89a9cf" d="M-22-21Q-17 6 6-2Q19-7 21-21Z"/>
     <path fill="#e0eef5" d="M-21-21Q-15 2 7-5Q16-10 21-21Z"/>
     <ellipse cy="-21" rx="22" ry="8" fill="#fff9eb"/>
     <path d="M-17-23Q-5-29 15-24L0-20Z" fill="#c8dbef"/>
     <path d="M-12-18 0-37 13-17M0-37V-20" fill="none" stroke="#50769d" stroke-width="1.5"/>
     <circle cy="-37" r="4" fill="#42e7f3"/>
   </g>`,
  // Relay mast.
  `<path fill="#eff4ef" d="M-13 6 0-34 13 6 3 1 0-14-4 2Z"/>
   <path fill="#a6bdce" d="M0-34 15 6H9Z"/>
   <path stroke="#1346aa" stroke-width="4" d="M-6-18H6M-9-9H9M-12 0H12"/>
   <path stroke="#fbf8e9" stroke-width="2" d="M0-38V-22"/>
   <circle cy="-38" r="4.5" fill="#68f3ff"/>
   <path fill="none" stroke="#86f9ff" stroke-width="1.6" d="M-9-43Q-14-38-9-33M9-43Q14-38 9-33"/>`,
  // Folding solar array.
  `<path fill="#eaf2fa" d="M-14 6 0-17 14 6H8L0-9-8 6Z"/>
   <path fill="#8aacca" d="M-27-12V-8H18L29-35V-39Z"/>
   <g transform="skewX(-22) translate(-10 0)" stroke="#f0f6ff" fill="#226bd8">
     <rect x="-22" y="-38" width="44" height="26" stroke-width="2"/>
     <path d="M-8-38V-12M8-38V-12M-22-29H22M-22-21H22"/>
   </g>`,
]

function station(value: number, index: number) {
  const label = index === 0 ? '头节点' : index === values.length - 1 ? '尾节点' : ''
  return `<g transform="translate(${75 + 150 * index} 86)">
    <ellipse rx="55" ry="16" cy="35" fill="#020f26" opacity=".55"/>
    <ellipse class="chain-orbit" rx="61" ry="13" cy="33" fill="none" stroke="#66f8ff" stroke-width="2"/>
    <path d="M-57 40 52 40 41 19H-42Z" fill="#8aa4b7"/>
    <path d="M-55 38 55 38 41 17H-42Z" fill="#fffaea"/>
    <path d="M-55 38-42 17-34 21Z M55 38 41 17 16 35Z" fill="#b8c5c7"/>
    <path d="M-47 38H34L48 24H-34Z" fill="#678199" opacity=".5"/>
    <g class="chain-station" data-node="${index}" data-current="${index === 0}">
      <path d="M-31 24H19V35H-31Z" fill="#092257"/>
      <path d="M-24 28H6M-24 32H2" stroke="#71ecfe" stroke-width="1.8"/>
      <path d="M-38-24-22-34H37L21-24Z" fill="var(--station-top)"/>
      <path d="M21-24 37-34V17L21 28Z" fill="var(--station-side)"/>
      <path d="M25-14 33-19M25-9 33-14M25-4 33-9" stroke="#d8ebff" stroke-width="2"/>
      <path d="M-38-24H21V28H-38Z" fill="var(--station-front)"/>
      <path d="M-38 28 21-24V28Z" fill="#00359d" opacity=".09"/>
      <path d="M-38-24H21V28" fill="none" stroke="#eff8ff" stroke-opacity=".65"/>
      <path d="M-29-17H10L15-12V17L10 22H-27L-32 17V-13Z" fill="#204374" opacity=".45"/>
      <path d="M-29-19H9L14-14V15L9 20H-27L-32 15V-15Z" fill="#fff8e9"/>
      <text x="-9" y="13" class="chain-digit">${value}</text>
      <path fill="#edf0e9" d="M-36 13-43 35H-30Z M21 12 14 35H29Z"/>
      <path fill="#98b6ca" d="M-36 13-35 35H-30Z M21 12 22 35H29Z"/>
      <g transform="translate(0 -32)">${antennas[index]}</g>
    </g>
    ${label ? `<text y="65" class="chain-label">${label}</text>` : ''}
  </g>`
}

function link(index: number) {
  return `<g transform="translate(${75 + 150 * index} 85)" data-link="${index}">
    <path fill="#183f92" d="M37 6Q66-19 94 0V-9L112 10 94 22V13Q66-6 37 18Z"/>
    <path fill="#7fd6fa" d="M37 3Q66-22 94-3V-12L112 7 94 19V10Q66-9 37 15Z"/>
    <path fill="#3d97ed" d="M69-6Q82-3 94 10V19L112 7 94 0Q82-7 69-6"/>
    <path class="chain-signal" d="M37 9Q66-16 94 3L107 7" pathLength="1" fill="none"
      stroke="#edfeff" stroke-linecap="round" stroke-width="5"/>
  </g>`
}

function sky() {
  const stars = Array.from({length: 58}, (_, i) => {
    const x = ((i + 3) * (i + 57) * 71) % 447
    const y = ((i + 5) * 43) % 114 + 1
    return `M${x} ${y}h.2`
  }).join('')
  return `<path stroke="#d0f2ff" stroke-width="1.6" stroke-linecap="round" opacity=".6" d="${stars}"/>
    <g fill="none" stroke="#a2e0ff" opacity=".25" stroke-width=".85">
      <path d="M-8 109Q123-12 461 8M-5 91Q110 2 424-4" stroke-dasharray="4 5"/>
      <path d="M50 163Q185-1 469 24M4 113Q127 43 263-10M150-10Q251 88 441 104"/>
    </g>
    <path fill="#d3fbff" d="M165 24l1 5 5 1-5 1-1 5-1-5-5-1 5-1ZM319 35l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z"/>
    <path fill="#163e70" opacity=".75" stroke="#79cfff" d="M-9 136Q225 68 459 136V176H-9Z"/>
    <path stroke="#73abcf" fill="none" stroke-width=".7" opacity=".45"
      d="M-5 151Q225 77 455 151M-5 170Q225 86 455 170M118 108 76 173M205 102 194 173M299 104 321 167M376 115 429 172"/>
  `
}

export function makeAtlasChain(): HTMLElement {
  const root = document.createElement('div')
  root.className = 'atlas-chain'
  root.dataset.block = 'atlas-linked-trace'
  root.dataset.step = '0'
  root.dataset.textIgnore = 'true'
  root.setAttribute('role', 'group')
  root.setAttribute('aria-label', '链表遍历实验')
  root.innerHTML = `
    <svg viewBox="0 0 450 162" class="chain-chart" role="img"
      aria-label="头节点 1 指向节点 3，节点 3 指向尾节点 2。尾节点的引用为空。">
      ${sky()}
      ${values.slice(1).map((_, index) => link(index)).join('')}
      ${values.map(station).join('')}
    </svg>
    <div class="chain-line" dir="ltr"><i>Python</i><span>cur = cur.next</span></div>
    <div class="chain-status" role="status" aria-live="polite" aria-atomic="true">${messages[0]}</div>
    <div class="chain-controls">
      <button type="button" data-chain-action="next">
        <svg aria-hidden="true" viewBox="0 0 18 18"><path fill="currentColor" d="M4 2 16 9 4 16Z"/></svg>
        下一步
      </button>
      <button type="button" data-chain-action="reset">
        <svg aria-hidden="true" viewBox="0 0 18 18">
          <path stroke="currentColor" stroke-width="2" fill="none" d="M3 7a6.4 6.4 0 1 1 0 5M2 2V7H7"/>
        </svg>
        重置
      </button>
    </div>`
  return root
}

export function handleAtlasChain(target: HTMLElement): boolean {
  const button = target.closest<HTMLButtonElement>('button[data-chain-action]')
  const root = button?.closest<HTMLElement>('.atlas-chain')
  if (!button || !root) return false
  const step = button.dataset.chainAction === 'reset'
    ? 0
    : Math.min(Number(root.dataset.step) + 1, values.length)
  if(step)track('chapter_array_and_linkedlist/linked_list','observe',messages[step])
  root.dataset.step = String(step)
  for (const node of root.querySelectorAll<SVGGElement>('[data-node]')) {
    node.dataset.current = String(Number(node.dataset.node) === step)
  }
  for (const arrow of root.querySelectorAll<SVGGElement>('[data-link]')) {
    arrow.classList.toggle('in-transit', Number(arrow.dataset.link) === step - 1)
  }
  root.querySelector<HTMLElement>('.chain-status')!.textContent = messages[step]
  root.querySelector<HTMLButtonElement>('[data-chain-action=next]')!.disabled = step === values.length
  return true
}
