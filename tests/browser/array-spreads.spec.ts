import { expect, test, type Locator } from '@playwright/test'

const chapter = 'chapter_array_and_linkedlist/array'
const lesson = '/read/' + chapter
const visible = '.book-host .book-leaf[aria-hidden=false]'
const forward = '.bottom-navigation [aria-label="下一页"]'
const pairs = ['practice', 'rail', 'trace', 'hint']
const states = [
  ['1', '2', '5', '4', ''],
  ['1', '2', '5', '4', '4'],
  ['1', '2', '5', '5', '4'],
  ['1', '2', '2', '5', '4'],
  ['1', '3', '2', '5', '4'],
]
const statements = ['nums[4] = nums[3]', 'nums[3] = nums[2]', 'nums[2] = nums[1]', 'nums[1] = 3']

async function checkFit(sheets: Locator, expected: number) {
  await expect(sheets).toHaveCount(expected)
  await expect.poll(() => sheets.evaluateAll(items => items.flatMap(el => {
    const {clientWidth: w, clientHeight: h, scrollWidth: sw, scrollHeight: sh} = el
    return w && h && sw <= w + 2 && sh <= h + 2 ? [] : [el.className + ' ' + sw + '×' + sh + ' in ' + w + '×' + h]
  }))).toEqual([])
}

async function predict(panel: Locator) {
  const blocks = panel.locator('.ai-slot .ai-block')
  const answer = (n: number) => panel.locator('[data-ai-action=practice][data-value="' + n + '"]')
  await expect(blocks).toHaveText(states[0])
  await answer(2).click()
  await expect(blocks).toHaveText(states[0])
  await expect(panel.getByRole('status')).toContainText('5')
  await answer(4).click()
  await expect(panel.getByRole('status')).toContainText('4')
  await expect(blocks).toHaveText(states[1])
  await checkFit(panel, 1)
  await panel.locator('[data-ai-action=practice-reset]').click()
  await expect(blocks).toHaveText(states[0])
  await expect(answer(4)).toBeEnabled()
}

async function fold(panel: Locator) {
  const toggle = panel.locator('[data-ai-action=toggle]')
  const note = panel.locator('.ai-note')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(note).toBeHidden()
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(note).toBeVisible()
  await expect(note).toContainText('nums[i] = nums[i - 1]')
  await checkFit(panel, 1)
  await toggle.click()
  await expect(note).toBeHidden()
}

for (const [width, height] of [[1440, 900], [1280, 720]]) {
  test('array insertion keeps its four pairs and interactive states at ' + width, async ({page}) => {
    await page.setViewportSize({width, height})
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.goto(lesson + '#ai-practice-left@0')
    const leaves = page.locator(visible)
    for (const name of pairs) {
      if (name !== 'practice') await page.locator(forward).click()
      const left = leaves.first().locator('.ai-' + name + '-left')
      const right = leaves.last().locator('.ai-' + name + '-right')
      await expect(leaves).toHaveCount(2)
      await expect(left).toBeVisible()
      await expect(right).toBeVisible()
      await checkFit(leaves.locator('.ai-sheet'), 2)
      if (name === 'practice') {
        await predict(right)
      } else if (name === 'rail') {
        const cars = right.locator('.ai-train .ai-car')
        const play = right.locator('[data-ai-action=play]')
        await expect(cars).toHaveText(states[4])
        await play.click()
        await expect(play).toHaveAttribute('aria-label', '暂停')
        await play.click()
        for (const [step, state] of states.entries()) {
          const tick = right.locator('[data-ai-action=step][data-step="' + step + '"]')
          await tick.click()
          await expect(tick).toHaveAttribute('aria-current', 'step')
          await expect(cars).toHaveText(state)
          await expect(left.locator('.ai-train .ai-car')).toHaveText(states[0])
        }
      } else if (name === 'trace') {
        const next = right.locator('[data-ai-action=next]')
        const prev = right.locator('[data-ai-action=prev]')
        const active = '.ai-row[aria-current=step]'
        await expect(prev).toBeDisabled()
        for (const step of [1, 2, 3, 4]) {
          if (step > 1) await next.click()
          await expect(left.locator(active + ' code')).toHaveText(statements[step - 1])
          await expect(right.locator(active + ' .ai-cells > span')).toHaveText(states[step])
          await expect.poll(() => leaves.locator(active).evaluateAll(rows => {
            const [a,b] = rows.map(row => row.getBoundingClientRect().top)
            return Math.abs(a - b)
          })).toBeLessThanOrEqual(2)
        }
        await expect(next).toBeDisabled()
        await prev.click()
        await expect(left.locator(active + ' code')).toHaveText(statements[2])
        await expect(right.locator(active + ' .ai-cells > span')).toHaveText(states[3])
      } else {
        const cells = left.locator('.ai-diagram .ai-cells > span')
        await expect(cells).toHaveText(states[1])
        await left.locator('[data-ai-action=hint][data-value="2"]').click()
        await expect(cells).toHaveText(states[1])
        await fold(right)
        await left.locator('[data-ai-action=hint][data-value="5"]').click()
        await expect(cells).toHaveText(states[2])
      }
      await checkFit(leaves.locator('.ai-sheet'), 2)
    }
  })
}

test('the array example runs the same assignments shown on the facing page', async ({page}) => {
  await page.goto(lesson + '#ai-trace-left@0')
  await page.locator(visible + ' .ai-trace-left [data-action=code]').click()
  const panel = page.locator('.content-dialog')
  await expect(panel.getByLabel('完整示例代码').locator('.cm-line')).toContainText(statements)
  await panel.getByRole('button', {name:'运行 Python', exact:true}).click()
  await expect(panel.getByLabel('运行结果')).toHaveText('[1, 3, 2, 5, 4]', {timeout:45000})
})

test('an existing bookmark still opens the original insertion heading', async ({page}) => {
  const block = 'blk-07c0e6ce6bb78046'
  await page.goto(lesson + '#' + block + '@0')
  await expect(page.locator(visible + ' [data-block="' + block + '"]')).toContainText('插入元素')
})

for (const [mode, theme] of [['flip', 'dark'], ['study', 'light']]) {
  test('array panels remain usable at 390px in ' + mode + ' mode, ' + theme, async ({page}) => {
    await page.setViewportSize({width:390, height:844})
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.addInitScript(({mode, theme}) => localStorage.setItem('plex:preferences', JSON.stringify({
      mode, theme, font:'sans', fontSize:18, lineHeight:1.8, width:'standard', split:40,
    })), {mode, theme})
    await page.goto(lesson + '#ai-practice-left@0')
    const scope = page.locator(mode === 'study' ? '.study-article[data-section="' + chapter + '"]' : visible)
    await expect(scope).toHaveCount(1)
    if (theme === 'dark') await expect(page.locator('.reader')).toHaveClass(/theme-dark/)
    for (const name of pairs) {
      for (const side of ['left', 'right']) {
        const panel = scope.locator('.ai-' + name + '-' + side)
        if (mode === 'study') await panel.scrollIntoViewIfNeeded()
        else if (name !== 'practice' || side !== 'left') await page.locator(forward).click()
        await expect(panel).toBeInViewport()
        await checkFit(panel, 1)
        if (side === 'left') continue
        if (name === 'practice') await predict(panel)
        if (name === 'trace') {
          await panel.locator('[data-ai-action=next]').click()
          const row = panel.locator('.ai-row[aria-current=step]')
          await expect(row.locator('code')).toBeVisible()
          await expect(row.locator('code')).toHaveText(statements[1])
          await expect(row.locator('.ai-cells > span')).toHaveText(states[2])
        }
        if (name === 'hint') await fold(panel)
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  })
}
test('cargo copy direction, undo, address and capacity',async({page})=>{
  await page.goto(lesson+'#ai-cargo-left@0')
  const panel=page.locator(visible+' .ai-cargo-right')
  const act=(key:string)=>panel.locator('[data-cargo='+key+']').click()
  await act('forward')
  await expect(panel.getByRole('status')).toContainText('覆盖')
  await act('back')
  await expect(panel.locator('.cargo-state b')).toHaveText(['1','2','5','4','空'])
  await act('reverse')
  for(let i=0;i<3;i++)await act('advance')
  await expect(panel.locator('.cargo-state b')).toHaveText(states[4])
  await checkFit(panel,1)
  for(const [hash,kind,slot,answer] of [['blk-ae060044abbf33b3','address',3,'1012'],['blk-cba806ffb70a654b','insert',1,'丢失'],['blk-7edc7e239881e17e','delete',2,'左移 2'],['cargo-capacity','grow',8,'余下 3']]){
    await page.goto(lesson+'#'+hash+'@0')
    const lab=page.locator(visible+' [data-cargo-lab='+kind+']')
    await lab.locator('[data-cargo=slot'+slot+']').click()
    await expect(lab.getByRole('status')).toContainText(String(answer))
  }
})
