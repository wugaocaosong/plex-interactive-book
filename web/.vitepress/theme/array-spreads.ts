import { cargoPair, decorateCargo, handleCargo } from './field-array'
import type { BookPage, CodeExample } from './types'
import {track} from './paper/coach'
import { bookEvent } from './book-activity'

const section = 'chapter_array_and_linkedlist/array'
const insertHeading = 'blk-07c0e6ce6bb78046'
const initial = [1, 2, 5, 4, 0]
const index = 1
const value = 3

// The same assignments drive the snapshot diagram, the timeline and the runnable example.
// Only the initial 0 is a reserved slot. A copied value survives in both places until overwritten.
function stepsForInsert() {
  const nums = [...initial]
  const steps = []
  for (let i = nums.length - 1; i >= index; i--) {
    const writing = i === index
    const rhs = writing ? String(value) : `nums[${i - 1}]`
    nums[i] = writing ? value : nums[i - 1]
    steps.push({
      nums: [...nums], dest: i, code: `nums[${i}] = ${rhs}`,
      note: writing ? `在索引 ${i} 处写入 ${value}，插入完成。` : `把 ${nums[i]} 从索引 ${i - 1} 复制到索引 ${i}。`,
    })
  }
  return steps
}
const steps = stepsForInsert()
const python = steps.map(step => step.code).join('\n')
const example: CodeExample = {
  id: 'plex-array-rail', file: 'array_rail', className: '', functionName: '',
  variants: [{
    language: 'python', snippet: python, runnable: true, extraction: 'authored',
    sourceOrigin: 'authored', sourcePath: 'array_rail.py', sourceUrl: '',
    fullSource: `# 最后一格的 0 只用来占位\nnums = [${initial.join(', ')}]\n${python}\nprint(nums)\n`,
  }],
}

const reset = (name: string) =>
  `<button type="button" class="ai-reset" data-ai-action="${name}-reset" aria-label="重置" title="重置">↺</button>`

function choices(name: string, list: number[]) {
  return `<div class="ai-actions ai-choices" data-text-ignore>
    ${list.map(n => `<button type="button" data-ai-action="${name}" data-value="${n}">${n}</button>`).join('')}${reset(name)}
  </div>`
}

function cars(n: number) {
  const state = steps[n - 1]
  return (state?.nums ?? initial).map((num,i) => {
    const cls = !num ? ' is-empty' : state?.dest === i ? ' is-new' : ''
    return `<span class="ai-car${cls}">${num || ''}</span>`
  }).join('')
}

function train(n: number) {
  return `<div class="ai-train" data-text-ignore aria-hidden="true">${cars(n)}</div>`
}

function practice() {
  return [`
    <h2 class="ai-title">插入元素</h2>
    <p class="ai-copy">数组中的元素紧挨着排列。要在中间插入一个数，得先给它腾出位置。</p>
    <div class="ai-yard">${train(0)}</div>
    <div class="ai-caption">四节车厢紧挨着，末尾留有一个空位。</div>
    <div class="ai-insight">
      <h3>从哪一端开始？</h3>
      <div class="ai-aside" data-text-ignore>如果先把 2 复制到右边，原来的 5 会怎样？</div>
    </div>`,`
    <h2 class="ai-title">动手试一试</h2>
    <p class="ai-copy">在索引 1 处插入 3。</p>
    <div class="ai-dock" data-text-ignore role="img" aria-label="数组 1、2、5、4，末格空闲。3 要插到 2 的位置。">
      <div class="ai-slots">
        ${initial.map((num,i) => `<div class="ai-slot"><span class="ai-block${num ? '' : ' is-empty'}">${num || ''}</span><span class="ai-index">${i}</span></div>`).join('')}
        <span class="ai-block ai-incoming">3</span>
      </div>
    </div>
    <div class="ai-task" data-text-ignore>
      <div class="ai-question" role="status">第一步，应该先移动哪个数？</div>
      ${choices('practice',[2,5,4])}
      <a class="ai-link" href="#ai-trace-left">查看 Python 代码 ↗</a>
    </div>`]
}

// The background spans both leaves. All five cars and their label stay together on each half.
function rail() {
  return [`
    <div class="ai-intro">
      <h2 class="ai-title">插入元素</h2>
      <p class="ai-copy">先腾出位置，再把 3 放进去。</p>
    </div>
    <div class="ai-bridge">${train(0)}</div>
    <div class="ai-caption">插入前</div>
    <div class="ai-summary">
      <h3>如果先移动 2 呢？</h3>
      <div class="ai-aside">观察每一步会覆盖哪一格。</div>
    </div>`,`
    <div class="ai-intro">
      <p class="ai-copy">从右端开始，依次将 4、5、2 向右复制一格。最后，在索引 1 处写入 3。</p>
    </div>
    <div class="ai-bridge">${train(steps.length)}</div>
    <div class="ai-caption" data-text-ignore>插入后</div>
    <div class="ai-playback" data-text-ignore>
      <div class="ai-aside" role="status" aria-live="polite">${steps[steps.length - 1].note}</div>
      <div class="ai-controls">
        <button type="button" data-ai-action="play" aria-label="回放" title="回放"></button>
        <div class="ai-ticks" role="group" aria-label="插入进度">
          ${Array.from({length:steps.length+1}, (_,i) =>
            `<button type="button" data-ai-action="step" data-step="${i}" aria-label="${i ? '第 '+i+' 步' : '初始状态'}" ${i === steps.length ? 'aria-current="step"' : ''}></button>`).join('')}
        </div>
        <a class="ai-link" href="#ai-trace-left">查看代码 ↗</a>
      </div>
    </div>`]
}

const astrolabe = `<svg viewBox="0 0 150 130" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true">
  <path d="M39 116H111L115 120H35ZM52 112H98L105 116H45ZM68 103V112H82V103M72 104V110M75 104V112M78 104V111"/>
  <circle cx="75" cy="56" r="47"/><circle cx="75" cy="56" r="44"/>
  <g transform="rotate(-27 75 56)">
    <ellipse cx="75" cy="56" rx="18" ry="44"/><ellipse cx="75" cy="56" rx="21" ry="44"/>
    <ellipse cx="75" cy="56" rx="44" ry="17"/><ellipse cx="75" cy="56" rx="44" ry="14"/>
    <ellipse cx="75" cy="56" rx="31" ry="44" stroke-dasharray="2 3"/><path d="M75 2V110M31 56H119"/>
    <circle cx="75" cy="56" r="5"/><circle cx="75" cy="56" r="2" fill="currentColor"/>
    <circle cx="75" cy="5" r="2"/><circle cx="75" cy="107" r="2"/>
  </g>
  <g transform="rotate(14 75 56)">
    <path d="M30 49C5 52 0 63 30 68Q76 77 120 68C150 62 145 52 120 49M30 46C1 50 -3 63 30 71Q76 80 120 71C153 62 149 49 120 46"/>
    <path d="M35 53C47 49 94 47 117 53" stroke-dasharray="3 3"/>
  </g>
  <path d="M11 28l2 -8 2 8 7 2 -7 2 -2 8 -2 -8 -7 -2ZM130 23l1 -5 1 5 5 1 -5 1 -1 5 -1 -5 -5 -1Z" fill="currentColor"/>
</svg>`

function cells(nums: number[], dest:number) {
  return `<span class="ai-cells">${nums.map((n, j) => `<span${j === dest ? ' class="is-write"' : ''}>${n}</span>`).join('')}</span>`
}

function trace(codeIndex: number) {
  const rows = (left:boolean) => steps.map((s,i) => {
    const code = `<code>${s.code.replace(/\d+/g, '<b>$&</b>')}</code>`
    return `<div class="ai-row" data-step="${i+1}"${i === 0 ? ' aria-current="step"' : ''}>
      ${left ? `<span class="ai-number">${i+1}</span>${code}` : code + cells(s.nums,s.dest)}
    </div>`
  }).join('')
  return [`
    <div class="ai-heading">
      <div><h2 class="ai-title">插入元素</h2><p class="ai-copy">从右端开始，逐格向右复制。</p></div>${astrolabe}
    </div>
    <div class="ai-ledger" data-text-ignore>${rows(true)}</div>
    <div class="ai-summary">
      <div class="ai-aside">末格的 0 只占位。先复制 4，避免覆盖它。</div>
      <button type="button" class="ai-link" data-action="code" data-code="${codeIndex}">运行 Python ↗</button>
    </div>`,`
    <div class="ai-heading">
      <div><h2 class="ai-title">跟踪数组的变化</h2><p class="ai-copy">在索引 1 处插入 3。</p></div>
    </div>
    <div class="ai-ledger" data-text-ignore>${rows(false)}</div>
    <div class="ai-summary" data-text-ignore>
      <div class="ai-aside" role="status">${steps[0].note}</div>
      <div class="ai-actions">
        <button type="button" data-ai-action="prev" disabled>上一步</button>
        <button type="button" data-ai-action="next">下一步 →</button>
      </div>
    </div>`]
}

function hint(codeIndex: number) {
  return [`
    <h2 class="ai-title">接下来移动谁？</h2>
    <p class="ai-copy">仍然要在索引 1 处插入 3。我们已经把 4 复制到末格，现在有两个 4。</p>
    <div class="ai-diagram" data-text-ignore>
      ${cells(steps[0].nums,steps[0].dest)}
      <div class="ai-caption">蓝色格子是刚刚写入的位置。</div>
    </div>
    <div class="ai-task" data-text-ignore>
      <div class="ai-question" role="status">下一步，该把哪个数复制到索引 3？</div>
      ${choices('hint',[1,2,5])}
      <a class="ai-link ai-hint-jump" href="#ai-hint-right">翻页看提示 →</a>
    </div>`,`
    <button type="button" class="ai-tab" data-action="code" data-code="${codeIndex}" aria-label="查看代码">代码</button>
    <div class="ai-fold">
      <h2 class="ai-title">为什么要倒着移？</h2>
      <div class="ai-note" hidden>
        <p class="ai-copy">如果先把 2 复制到右边，就会覆盖原来的 5。先从右端开始，每个值被覆盖前都已复制到下一格。</p>
        <code>nums[i] = nums[i - 1]</code>
      </div>
      <button type="button" class="ai-link" data-ai-action="toggle" aria-expanded="false" data-text-ignore>展开提示 ↓</button>
    </div>`]
}

export function decorateArrayRoute(body: HTMLElement) {
  if (body.dataset.section !== section || body.querySelector('.ai-route') || !body.querySelector('.ai-practice-left')) return
  const briefing = body.querySelector<HTMLElement>(':scope > .explorer-card')
  if (briefing) {
    // Keep these shortcuts separate from the source paragraph so that a note
    // on the original chapter briefing still points to the same characters.
    const route = document.createElement('nav')
    route.className = 'ai-route'
    route.dataset.textIgnore = ''
    route.setAttribute('aria-label', '插入元素 · 互动导读')
    const labels = ['试一试两种移位方向', '先移动哪个数？', '回放每一次移位', '对照 Python 代码', '为什么要倒着移？']
    route.innerHTML = `<div class="ai-route-title">插入元素 ${astrolabe}</div>` +
      ['cargo','practice','rail','trace','hint'].map((name, i) =>
        `<a href="#ai-${name}-left"><span>0${i + 1}</span>${labels[i]}<span aria-hidden="true">↗</span></a>`
      ).join('')
    briefing.after(route)
    route.dataset.block = 'ai-route'
  }
}

export function withArraySpreads(page: BookPage): BookPage {
  if (page.id !== section || typeof document === 'undefined') return page
  const body = document.createElement('div')
  body.innerHTML = page.html
  const heading = body.querySelector<HTMLElement>(`:scope > [data-block="${insertHeading}"]`)
  if (!heading || body.querySelector('.ai-sheet')) return page
  const sheets = document.createDocumentFragment()
  const codeIndex = page.codeExamples.length
  decorateCargo(body)
  const pairs = {cargo:cargoPair(train(0)), practice: practice(), rail: rail(), trace: trace(codeIndex), hint: hint(codeIndex)}
  for (const [name, pair] of Object.entries(pairs)) {
    pair.forEach((html, side) => {
      const key = `ai-${name}-${side ? 'right' : 'left'}`
      const sheet = document.createElement('section')
      sheet.dataset.block = key
      sheet.dataset.paperBreak = 'before'
      if (!side) sheet.dataset.spreadStart = 'true'
      sheet.className = (name==='cargo'?'bs-sheet field-sheet ':'ai-sheet ') + key
      if (name === 'rail' && side) sheet.dataset.step = String(steps.length)
      if (name === 'trace') sheet.dataset.step = '1'
      if (name === 'practice' && side) sheet.dataset.step = '0'
      sheet.innerHTML = html
      sheets.append(sheet)
    })
  }
  heading.dataset.paperBreak = 'before'
  heading.before(sheets)
  return {...page, html:body.innerHTML, codeExamples:[...page.codeExamples, example]}
}

// Changes to exercise controls and state live inside data-text-ignore; printed text
// and note anchors stay unchanged when a learner replays or resets the experiment.
function feedback(sheet: HTMLElement, button: HTMLButtonElement, first: boolean) {
  const choice = Number(button.dataset.value)
  const reset = !choice
  const correct = choice === (first ? initial[3] : initial[2])
  const prompt = sheet.querySelector<HTMLElement>('[role=status]')!
  sheet.dataset.step = correct ? '1' : '0'
  sheet.querySelectorAll<HTMLButtonElement>('[data-value]').forEach(option => {
    option.disabled = correct
    option.classList.toggle('is-correct', correct && option === button)
    option.classList.toggle('is-wrong', !reset && !correct && option === button)
  })
  if(!reset)track(section,correct?'solve':'retry',(first?'第一次移动':'第二次移动')+' · 选择 '+choice)
  if (!reset) bookEvent(correct ? 'correct' : 'incorrect', first ? 'array-first' : 'array-second', section)
  if (first) {
    prompt.textContent = reset ? '第一步，应该先移动哪个数？'
      : correct ? '对！先把 4 复制到末格。' : `如果先移 ${choice}，就会覆盖 ${choice === 2 ? 5 : 4}。再试试。`
    const dock = sheet.querySelector<HTMLElement>('.ai-dock')!
    dock.setAttribute('aria-label', correct ? '1、2、5、4、4，末格已写入 4。' : '数组 1、2、5、4，末格空闲。3 要插到 2 的位置。')
    const last = dock.querySelector<HTMLElement>('.ai-slot:nth-child(5) .ai-block')!
    last.textContent = correct ? '4' : ''
    last.classList.toggle('is-empty', !correct)
    const aside = sheet.closest('.book-host,.study-article')?.querySelector('.ai-insight .ai-aside')
    if (aside) aside.textContent = correct ? '从右端开始依次向右复制，才能保留所有原值。' : '如果先把 2 复制到右边，原来的 5 会怎样？'
  } else {
    prompt.textContent = reset ? '下一步，该把哪个数复制到索引 3？'
      : correct ? '对！5 已写入索引 3，原来的 4 还在末格。' : '索引 3 左边紧挨着哪个数？再试试。'
    const state = steps[correct ? 1 : 0]
    sheet.querySelector('.ai-diagram .ai-cells')!.outerHTML = cells(state.nums, state.dest)
  }
}

const timers = new WeakMap<HTMLElement, number>()
function pause(sheet: HTMLElement) {
  clearTimeout(timers.get(sheet))
  timers.delete(sheet)
  const play = sheet.querySelector<HTMLButtonElement>('[data-ai-action=play]')!
  const label = Number(sheet.dataset.step) === steps.length ? '回放' : '播放'
  play.title = label
  play.setAttribute('aria-label', label)
  play.classList.remove('is-playing')
}

function displayFrame(sheet: HTMLElement, step: number) {
  sheet.dataset.step = String(step)
  sheet.querySelector('.ai-train')!.innerHTML = cars(step)
  sheet.querySelector('.ai-caption')!.textContent =
    !step ? '插入前' : step === steps.length ? '插入后' : `第 ${step} 步`
  sheet.querySelector('[role=status]')!.textContent =
    steps[step - 1]?.note ?? '末尾有一个空位，准备插入 3。'
  for (const tick of sheet.querySelectorAll<HTMLElement>('[data-ai-action=step]')) {
    if (Number(tick.dataset.step) === step) tick.setAttribute('aria-current', 'step')
    else tick.removeAttribute('aria-current')
  }
}

function timeline(sheet: HTMLElement, button: HTMLButtonElement) {
  const playing = timers.has(sheet)
  pause(sheet)
  if (button.dataset.aiAction === 'step') {
    displayFrame(sheet, Number(button.dataset.step))
    pause(sheet)
    return
  }
  if (playing) return
  let step = Number(sheet.dataset.step)
  if (step === steps.length) displayFrame(sheet, step = 0)
  button.title = '暂停'
  button.setAttribute('aria-label', '暂停')
  button.classList.add('is-playing')
  const advance = () => {
    if (!sheet.isConnected || sheet.closest('.book-leaf[aria-hidden=true]') || document.hidden) {
      pause(sheet)
      return
    }
    displayFrame(sheet, ++step)
    if (step === steps.length) pause(sheet)
    else timers.set(sheet, window.setTimeout(advance, 1150))
  }
  timers.set(sheet, window.setTimeout(advance, 1150))
}

function follow(sheet: HTMLElement, delta: number) {
  const n = Number(sheet.dataset.step) + delta
  const state = steps[n - 1]
  if (!state) return
  const scope = sheet.closest('.book-host, .study-article') ?? sheet
  scope.querySelectorAll<HTMLElement>('.ai-trace-left,.ai-trace-right').forEach(panel => {
    panel.dataset.step = String(n)
    for (const row of panel.querySelectorAll<HTMLElement>('.ai-row')) {
      if (Number(row.dataset.step) === n) row.setAttribute('aria-current','step')
      else row.removeAttribute('aria-current')
    }
  })
  sheet.querySelector('[role=status]')!.textContent = state.note
  sheet.querySelector<HTMLButtonElement>('[data-ai-action=prev]')!.disabled = n === 1
  sheet.querySelector<HTMLButtonElement>('[data-ai-action=next]')!.disabled = n === steps.length
}

export function handleArraySpreads(target: HTMLElement): boolean {
  if(handleCargo(target))return true
  const button = target.closest<HTMLButtonElement>('button[data-ai-action]')
  const sheet = button?.closest<HTMLElement>('.ai-sheet')
  if (!button || !sheet) return false
  switch (button.dataset.aiAction) {
    case 'practice':
    case 'practice-reset': feedback(sheet, button, true); break
    case 'hint':
    case 'hint-reset': feedback(sheet, button, false); break
    case 'step':
    case 'play': timeline(sheet, button); break
    case 'next': follow(sheet, 1); break
    case 'prev': follow(sheet, -1); break
    case 'toggle': {
      const note = sheet.querySelector<HTMLElement>('.ai-note')!
      note.hidden = !note.hidden
      button.setAttribute('aria-expanded', String(!note.hidden))
      button.textContent = note.hidden ? '展开提示 ↓' : '收起提示 ↑'
      break
    }
    default: return false
  }
  return true
}
