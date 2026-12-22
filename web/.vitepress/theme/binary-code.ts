import type { CodeExample } from './types'
import { starValues } from './binary-values'

const target = 11
const python = `def binary_search(nums, target):
    i, j = 0, len(nums) - 1
    while i <= j:
        m = (i + j) // 2
        if nums[m] < target:
            i = m + 1
        elif nums[m] > target:
            j = m - 1
        else:
            return m
    return -1`
const lines = python.split('\n')

// The imported chapter's driver uses a different array. Keep its draft and
// run history independent, and run the very same function the reader sees.
export const binaryCodeExample: CodeExample = {
  id: 'plex-binary-stars', file: 'binary_stars', className: '', functionName: 'binary_search',
  variants: [{
    language: 'python', snippet: python, sourceOrigin: 'authored', runnable: true,
    sourcePath: 'binary_stars.py', sourceUrl: '', extraction: 'authored',
    fullSource: `${python}\n\n\nnums = [${starValues.join(', ')}]\ntarget = ${target}\nprint(binary_search(nums, target))\n`,
  }],
}

// Snapshot after each statement. An old m remains in the register after a
// boundary moves, but is no longer selected in the retained interval.
function trace(nums: number[], goal: number) {
  let i = 0, j = nums.length - 1, m = -1, round = 0
  const at = (line: number, note: string) => ({ line, note, i, j, m, round })
  const steps = [at(2, `从下标 0 到 ${j}，两端都可以取。`)]
  while (i <= j) {
    round++
    steps.push(at(3, `左端 ${i} 没有越过右端 ${j}，继续查找。`))
    m = Math.floor((i + j) / 2)
    steps.push(at(4, `取中点下标 ${m}，对应的数是 ${nums[m]}。`))
    const value = nums[m]
    if (value < goal) {
      steps.push(at(5, `${value} 小于 ${goal}，排除中点和它左边的数。`))
      i = m + 1
      steps.push(at(6, `把左端移到下标 ${i}，右端不动。`))
    } else {
      steps.push(at(5, `${value} 不小于 ${goal}，再判断它是否更大。`))
      if (value > goal) {
        steps.push(at(7, `${value} 大于 ${goal}，排除中点和它右边的数。`))
        j = m - 1
        steps.push(at(8, `把右端移到下标 ${j}，左端不动。`))
      } else {
        steps.push(at(7, `${value} 也不大于 ${goal}，两个数相等。`))
        steps.push(at(10, `找到 ${goal}，返回下标 ${m}。下标从 0 开始。`))
        return steps
      }
    }
  }
  steps.push(at(3, '左端已越过右端，结束循环。'), at(11, '查找范围为空，返回 −1。'))
  return steps
}
const steps = trace(starValues, target)

function colorLine(line: string) {
  return line.replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replace(/\b(def|while|if|elif|else|return|len|binary_search|\d+)\b/g, token => {
      const kind = /^\d/.test(token) ? 'value' : /^(len|binary_search)$/.test(token) ? 'name' : 'keyword'
      return `<span class="py-${kind}">${token}</span>`
    })
}

function stateMarkup(index: number) {
  const { line, note, i, j, m, round } = steps[index]
  const values = starValues.map((value, k) => {
    const cls = k < i || k > j ? 'is-out' : k === m ? 'is-focus' : ''
    return `<span class="${cls}">${value}</span>`
  }).join('')
  const regs = [['i', '左端', i], ['m', '中点', m < 0 ? '–' : m], ['j', '右端', j]]
  return `
    <div class="bsc-chart">
      <div class="bsc-caption"><span>下标</span><span>${round ? `第 ${round} 轮` : '初始区间'}</span></div>
      <div class="bsc-indices">${starValues.map((_, k) => `<span>${k}</span>`).join('')}</div>
      <div class="bs-values">${values}</div>
      <div class="bsc-range" aria-hidden="true" style="grid-column:${i + 1} / ${j + 2}"></div>
    </div>
    <div class="bsc-registers">${regs.map(([symbol, label, value]) =>
      `<div><span>${label}下标</span><b><i>${symbol}</i> = ${value}</b></div>`
    ).join('')}</div>
    <div class="bsc-inspect">
      <div class="bsc-current"><span>第 ${line} 行</span><span>${colorLine(lines[line - 1].trim())}</span></div>
      <div class="bsc-note">${note}</div>
    </div>`
}

export function binaryCodePages(exampleIndex: number): [string, string] {
  return [
    `<h2 class="bs-title">把查找写进 Python</h2>
    <div class="bsc-source" dir="ltr" data-text-ignore="true">${lines.map((text, k) =>
      `<div class="bsc-line" data-line="${k + 1}"${k + 1 === steps[0].line ? ' aria-current="step"' : ''}>${colorLine(text)}</div>`
    ).join('')}</div>
    <div class="bsc-run">
      <span>试试把目标改成 17。<br>找不到时会返回什么？</span>
      <button type="button" data-action="code" data-code="${exampleIndex}">运行本例</button>
    </div>`,
    `<h2 class="bs-title">变量追踪 · 星标 ${target}</h2>
    <div class="bsc-state" data-text-ignore="true" data-step="0" role="status" aria-atomic="true">${stateMarkup(0)}</div>
    <div class="field-quiz" data-text-ignore hidden>
      <div aria-live="polite">执行第 8 行后，j 会变成几？</div>
      <div class="bs-actions">${[4,5,6].map(v=>`<button type="button" data-bsc="guess" data-value="${v}">${v}</button>`).join('')}</div>
    </div>
    <div class="bs-actions bsc-actions" data-text-ignore="true">
      <button type="button" data-bsc="prev" disabled>上一步</button>
      <button type="button" data-bsc="next">单步</button>
      <button type="button" data-bsc="round">下一轮</button>
      <button type="button" data-bsc="reset">重置</button>
    </div>`,
  ]
}

export function handleBinaryCode(target: HTMLElement): boolean {
  const button = target.closest<HTMLButtonElement>('button[data-bsc]')
  const panel = button?.closest<HTMLElement>('.bs-code-right')
  const state = panel?.querySelector<HTMLElement>('.bsc-state')
  if (!button || !panel || !state) return false
  let index = Number(state.dataset.step)
  const quiz=panel.querySelector<HTMLElement>('.field-quiz')!
  const predicting=steps[index].line===7 && steps[index+1]?.line===8
  if(button.dataset.bsc==='guess'){
    if(!predicting)return true
    if(Number(button.dataset.value)!==steps[index+1].j){
      quiz.firstElementChild!.textContent='右端要越过中点。再算一次 m − 1。'
      return true
    }
    index++
  } else if(predicting && button.dataset.bsc==='next'){
    quiz.firstElementChild!.textContent='先预测 j 的值，再执行第 8 行。'
    return true
  }
  switch (button.dataset.bsc) {
    case 'prev': index--; break
    case 'next': index++; break
    case 'reset': index = 0; break
    case 'round': {
      const round = steps[index].round
      while (index < steps.length - 1 && !(steps[index].line === 4 && steps[index].round > round)) index++
      break
    }
  }
  if (!steps[index]) return true
  quiz.hidden=steps[index].line!==7||steps[index+1]?.line!==8
  if(!quiz.hidden)quiz.firstElementChild!.textContent='执行第 8 行后，j 会变成几？'
  state.dataset.step = String(index)
  state.innerHTML = stateMarkup(index)
  const scope = panel.closest('.book-host, .study-article')
  for (const row of scope?.querySelectorAll<HTMLElement>('.bsc-line') ?? []) {
    if (Number(row.dataset.line) === steps[index].line) row.setAttribute('aria-current', 'step')
    else row.removeAttribute('aria-current')
  }
  panel.querySelector<HTMLButtonElement>('[data-bsc=prev]')!.disabled = !index
  for (const action of panel.querySelectorAll<HTMLButtonElement>('[data-bsc=next],[data-bsc=round]'))
    action.disabled = index === steps.length - 1
  return true
}
