import { binaryFrames } from './concept-activities'
import { starValues } from './binary-values'

// A normal search, a gap, and both endpoints. All use the textbook's lower midpoint.
const goals = [11, 17, 2, 21]
const route = (goal: number) => binaryFrames(starValues, goal)
const position = (index: number) => (index + .5) * 100 / starValues.length + '%'

function prompt(mid: number, goal: number) {
  const value = starValues[mid]
  return value === goal
    ? `中点是 ${value}，接下来怎么做？`
    : `${value} ${value < goal ? '小于' : '大于'} ${goal}，下一步搜哪边？`
}

// Decorative linework has no IDs, so PageFlip can safely duplicate it.
const moon = `<svg aria-hidden="true" class="bsn-horizon" viewBox="0 0 350 76" fill="none" stroke="currentColor" stroke-width=".9">
  <g opacity=".6">${Array.from({ length: 10 }, (_, i) =>
    `<path transform="translate(0 ${i*4})" d="M0 30Q24 5 47 18T95 24Q110 16 122 25T164 35Q192 28 199 41T232 52"/>`).join('')}</g>
  <path d="M50 68Q182 65 350 1M160 68Q246 46 345 14" stroke-dasharray="3 6"/>
  <g transform="translate(279 24) rotate(-19)">
    <path d="M-31-4H9L29 0 9 4H-31ZM-9-4L-28-17-16-21 5-4M-9 4L-28 17-16 21 5 4M-34-7v14M-42-4l-66 6 66 2" />
    <path d="M-24-5H-6V5H-24ZM12-3L29 0 12 3Z" fill="currentColor"/>
    <circle cx="3" cy="0" r="2.5"/>
  </g>
</svg>`

const satellite = `<svg aria-hidden="true" class="bsn-satellite" viewBox="0 0 160 66" fill="none" stroke="#dde6f4" stroke-width=".85">
  <g transform="rotate(13 80 38)">
    <path d="M24 36H140" stroke-width="3" stroke="#889eba"/>
    <g fill="#1c3970" stroke="#eddaab">
      <path d="M4 24H56L49 45H0ZM111 24H160L156 45H104Z"/>
      <path d="M17 24L12 45M30 24L25 45M43 24L37 45M123 24L117 45M135 24L130 45M148 24L143 45M2 35H52M107 35H158" stroke-width=".55"/>
    </g>
  </g>
  <g transform="translate(80 54) rotate(27)">
    <rect x="-11" y="-55" width="22" height="38" fill="#8191aa" rx="5"/>
    <path d="M-9-51H10V-19H-9Z" fill="#283955"/>
    <path d="M-11-49H11M-12-43H12M-12-28H12M-6-50V-26" stroke-width="1.6"/>
    <path d="M-15-25Q0-33 15-25L12-4H-12Z" fill="#344665"/>
    <path d="M-11-25L-9-6H-4L-6-26M-15-21Q0-29 15-21" fill="#a5bfd9"/>
    <ellipse cy="-5" rx="13" ry="9" fill="#152847"/>
    <ellipse cy="-4" rx="8" ry="6" stroke="#93accf" fill="#20529b"/>
    <ellipse rx="5" ry="4" fill="#9bffff"/>
  </g>
</svg>`

export function binaryNightPages(): [string, string] {
  const goal = goals[0]
  const { mid } = route(goal)[0]
  const left = `<div class="bsn-mission">
    <h2 class="bs-title"><i>10.1</i> 二分查找</h2>
    <div class="bsn-heading">深空搜寻计划</div>
    <p class="bs-copy">星标按编号从小到大排列。选一个目标，从中间开始找。</p>
    <div class="bsn-goals" data-text-ignore role="group" aria-label="选择目标星标">
      ${goals.map(n => `<button type="button" data-bsn="goal" data-goal="${n}" aria-pressed="${n === goal}">${n}</button>`).join('')}
    </div>
    <p class="bs-copy">中间有两颗星时，取靠左的一颗。搜索区间为空时，返回 −1。</p>
    ${moon}
  </div>`
  const right = `<div class="bsn-console" data-text-ignore data-goal="${goal}" data-step="0">
    <h2 class="bs-title">定位星标 <i>${goal}</i></h2>
    <div class="bsn-map" aria-hidden="true" style="--bsn-point:${position(mid)}">
      ${satellite}<div class="bsn-beam"></div><div class="bsn-reticle"></div>
    </div>
    <div class="bsn-stars" role="group" aria-label="按编号升序排列的星标">
      ${starValues.map((v, i) => `<span aria-current="${i === mid}">${v}</span>`).join('')}
    </div>
    <div class="bsn-prompt" role="status" aria-live="polite" aria-atomic="true">${prompt(mid, goal)}</div>
    <div class="bsn-actions">
      <button type="button" data-bsn="left">向左搜索</button>
      <button type="button" data-bsn="hit">命中</button>
      <button type="button" data-bsn="right">向右搜索</button>
    </div>
    <div class="bsn-tools">
      <button type="button" data-bsn="reset">重置</button>
      <button type="button" data-bsn="cycle">换个目标</button>
    </div>
  </div>`
  return [left, right]
}

function update(root: HTMLElement, action: string, selected: number) {
  let goal = Number(root.dataset.goal)
  let step = Number(root.dataset.step)
  const message = root.querySelector<HTMLElement>('.bsn-prompt')!
  const restart = action === 'goal' || action === 'cycle' || action === 'reset'
  if (restart) {
    if (action === 'goal') goal = selected
    if (action === 'cycle') goal = goals[(goals.indexOf(goal) + 1) % goals.length]
    step = 0
  }
  const frames = route(goal)
  const frame = frames[step]
  if (!restart) {
    if (root.dataset.done === 'true') return
    const value = starValues[frame.mid]
    const expected = value === goal ? 'hit' : value < goal ? 'right' : 'left'
    if (action !== expected) {
      message.dataset.error = 'true'
      message.textContent = value === goal
        ? `中点正是 ${goal}，可以命中了。`
        : value < goal ? `${value} 和左边的数都小于 ${goal}。再试试。` : `${value} 和右边的数都大于 ${goal}。再试试。`
      return
    }
    if (expected !== 'hit') step++
  }
  const { left, right, mid, found } = frames[step]
  const hit = !restart && action === 'hit'
  const done = hit || mid < 0
  Object.assign(root.dataset, { goal, step, done })
  root.querySelector('.bs-title i')!.textContent = String(goal)
  const map = root.querySelector<HTMLElement>('.bsn-map')!
  map.classList.toggle('bsn-empty', mid < 0)
  if (mid >= 0) map.style.setProperty('--bsn-point', position(mid))
  root.querySelectorAll('.bsn-stars span').forEach((star, i) => {
    star.classList.toggle('bsn-out', hit ? i !== mid : i < left || i > right)
    star.setAttribute('aria-current', String(i === mid))
  })
  for (const button of root.querySelectorAll<HTMLButtonElement>('.bsn-actions button')) {
    if (done && document.activeElement === button) root.querySelector<HTMLButtonElement>('[data-bsn=reset]')!.focus({preventScroll:true})
    button.disabled = done
  }
  delete message.dataset.error
  message.textContent = hit ? `比较 ${step + 1} 次，找到 ${goal}，下标是 ${found}。`
    : mid < 0 ? `区间已空，未找到 ${goal}，返回 −1。`
    : prompt(mid, goal)
}

export function handleBinaryNight(target: HTMLElement): boolean {
  const button = target.closest<HTMLButtonElement>('button[data-bsn]')
  const book = button?.closest('.book-host, .study-article')
  if (!button || !book) return false
  const controls = book.querySelectorAll<HTMLElement>('.bsn-console')
  for (const root of controls) update(root, button.dataset.bsn!, Number(button.dataset.goal))
  for (const option of book.querySelectorAll<HTMLElement>('[data-bsn=goal]')) {
    option.setAttribute('aria-pressed', String(option.dataset.goal === controls[0]?.dataset.goal))
  }
  return true
}
