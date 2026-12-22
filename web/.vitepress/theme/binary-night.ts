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
  const left = `<h2 class="bs-title">航行笔记</h2>
    <div class="field-rule">先确认数据有序。</div>
    <div class="field-rule">未命中时，缩小查找区间。</div>
    <div class="field-rule">命中或区间为空时，结束查找。</div>
    <div class="field-art journal" aria-hidden="true"></div>
    <div class="bs-kicker">换个目标，跟随指引练习</div>
    <div class="bsn-goals" data-text-ignore role="group" aria-label="选择目标星标">
      ${goals.map(n => `<button type="button" data-bsn="goal" data-goal="${n}" aria-pressed="false">${n}</button>`).join('')}
    </div>`
  const right = `<div class="field-challenge" data-text-ignore>
    <h2 class="bs-title">新的信号</h2><div>这一次，寻找星标 13。</div>
    <div class="field-stars">${starValues.map(n=>`<button data-bsn="pick" data-goal="${n}" type="button">${n}</button>`).join('')}</div>
    <div class="field-path">我的查找路径</div>
    <div class="bs-actions"><button type="button" data-bsn="empty">目标不存在</button><button type="button" data-bsn="restart">重来</button></div>
    <div class="field-coach"><span>✦　小 E</span><div role="status">先点击中点。你会在什么时候停下来？</div></div>
    <button type="button" data-bsn="guide">切换到引导练习</button>
  </div><div hidden class="bsn-console" data-text-ignore data-goal="${goal}" data-step="0">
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
      <button type="button" data-bsn="cycle">换个目标</button><button type="button" data-bsn="challenge">挑战 13</button>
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
  const challenge=book.querySelector<HTMLElement>('.field-challenge')!
  const action=button.dataset.bsn
  if(action==='pick'||action==='empty'||action==='restart'){
    const frames=route(13)
    const message=challenge.querySelector('[role=status]')!
    let step=Number(challenge.dataset.step||0)
    const {mid}=frames[step]
    const done=action==='empty'&&mid<0
    if(action==='restart')step=0
    else if(action==='pick'&&Number(button.dataset.goal)===starValues[mid])step++
    else if(!done){
      message.textContent=mid<0?'没有剩余星标了，现在可以下结论。':action==='empty'?'区间还没空。先用比较过程验证你的判断。':'只看剩余区间。偶数个星标时选靠左的中点。'
      return true
    }
    challenge.dataset.step=String(step)
    const {left,right}=frames[step]
    challenge.querySelectorAll<HTMLButtonElement>('[data-bsn=pick]').forEach((el,i)=>el.disabled=i<left||i>right)
    challenge.querySelector<HTMLButtonElement>('[data-bsn=empty]')!.disabled=done
    challenge.querySelector('.field-path')!.textContent=step?frames.slice(0,step).map(f=>starValues[f.mid]).join(' → '):'我的查找路径'
    message.textContent=done?'区间已空，未找到 13，返回 −1。':left>right?'现在还有可以检查的星标吗？':step?'继续选择剩余区间的中点。':'先点击中点。你会在什么时候停下来？'
    return true
  }
  challenge.hidden=action!=='challenge'
  book.querySelectorAll<HTMLElement>('.bsn-console').forEach(el=>el.hidden=!challenge.hidden)
  if(action==='challenge'){
    book.querySelectorAll('[data-bsn=goal]').forEach(el=>el.setAttribute('aria-pressed','false'))
    return true
  }
  const controls = book.querySelectorAll<HTMLElement>('.bsn-console')
  for (const root of controls) update(root, action==='guide'?'reset':button.dataset.bsn!, Number(button.dataset.goal))
  for (const option of book.querySelectorAll<HTMLElement>('[data-bsn=goal]')) {
    option.setAttribute('aria-pressed', String(option.dataset.goal === controls[0]?.dataset.goal))
  }
  return true
}
