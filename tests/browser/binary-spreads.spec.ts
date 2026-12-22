import { expect, test, type Locator } from '@playwright/test'

const lesson = '/read/chapter_searching/binary_search'
const visible = '.book-host .book-leaf[aria-hidden=false]'

async function checkFit(sheets: Locator) {
  await expect.poll(() => sheets.evaluateAll(nodes => nodes.flatMap(node => {
    const { clientWidth: w, clientHeight: h, scrollWidth: sw, scrollHeight: sh } = node
    return w > 0 && h > 0 && sw <= w + 2 && sh <= h + 2 ? [] :
      [node.className + ' ' + sw + '×' + sh + ' in ' + w + '×' + h]
  })), { timeout: 5000 }).toEqual([])
}

async function fold(panel: Locator) {
  const excluded = panel.locator('.bs-flap.is-out')
  const left = panel.locator('[data-bs=fold-left]')
  const right = panel.locator('[data-bs=fold-right]')
  await right.click()
  await expect(excluded).toHaveCount(0)
  await left.click()
  await expect(excluded).toHaveCount(4)
  await right.click()
  await expect(excluded).toHaveCount(7)
  await expect(panel.getByRole('status')).toContainText(/下标\D*4/)
  await checkFit(panel)
  await panel.locator('[data-bs=fold-reset]').click()
  await expect(excluded).toHaveCount(0)
}

for (const [width, height] of [[1440, 900], [1280, 720]]) {
  test('the six binary search spreads stay paired and readable at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(lesson)
    const leaves = page.locator(visible)
    const next = page.locator('.bottom-navigation [aria-label="下一页"]')
    for (const name of ['sky', 'fold', 'trace', 'compare', 'code', 'night']) {
      if (name !== 'sky') await next.click()
      const left = leaves.first().locator('.bs-' + name + '-left')
      const right = leaves.last().locator('.bs-' + name + '-right')
      await expect(leaves).toHaveCount(2)
      await expect(left).toBeVisible()
      await expect(right).toBeVisible()
      await checkFit(leaves.locator('.bs-sheet'))

      if (name === 'sky') {
        const status = right.getByRole('status')
        const initial = await status.textContent()
        await right.locator('[data-bs=left]').click()
        await expect(status).not.toHaveText(initial || '')
        await expect(right.locator('.bs-values .is-out')).toHaveCount(0)
        await right.locator('[data-bs=right]').click()
        await expect(right.locator('.bs-values .is-out')).toHaveCount(4)
      } else if (name === 'fold') {
        await right.locator('[data-bs=shuffle]').click()
        await expect(right.locator('.field-hypothesis')).toContainText('被排除')
        await right.locator('[data-bs=shuffle]').click()
        await fold(right)
      } else if (name === 'trace') {
        const trace = right.locator('[data-round]')
        await expect(trace).toHaveAttribute('data-round', '1')
        await right.locator('[data-bs=play]').click()
        await expect(trace).toHaveAttribute('data-round', '2')
        await right.locator('[data-bs=play]').click()
        await right.locator('[data-bs=seek-2]').click()
        await expect(trace).toHaveAttribute('data-round', '3')
        await right.locator('[data-bs=prev]').click()
        await expect(trace).toHaveAttribute('data-round', '2')
        await right.locator('[data-bs=next]').click()
        await expect(trace).toHaveAttribute('data-round', '3')
      } else if(name === 'compare'){
        await right.locator('[data-bs=goal-2]').click()
        await expect(left.locator('.field-count')).toContainText('1 次')
        await expect(right.locator('.field-count')).toContainText('3 次')
        await right.locator('[data-bs=goal-21]').click()
        await expect(left.locator('.field-count')).toContainText('8 次')
        await expect(right.locator('.field-count')).toContainText('4 次')
        await checkFit(left)
      } else if (name === 'code') {
        const advance = right.locator('[data-bsc=round]')
        await advance.click()
        await advance.click()
        await right.locator('[data-bsc=next]').click()
        await right.locator('[data-bsc=next]').click()
        await right.locator('[data-value="5"]').click()
        await expect(right.locator('.field-quiz')).toContainText('再算一次')
        await checkFit(right)
        await right.locator('[data-value="4"]').click()
        await expect(right.getByRole('status')).toContainText('右端移到下标 4')
        await right.locator('[data-bsc=reset]').click()
        for (const value of ['9', '15', '11']) {
          await advance.click()
          await expect(right.locator('.bs-values .is-focus')).toHaveText(value)
          await expect(left.locator('[aria-current=step]')).toHaveAttribute('data-line', '4')
        }
        await advance.click()
        await expect(right.getByRole('status')).toContainText(/下标\D*4/)
        await expect(left.locator('[aria-current=step]')).toContainText('return m')
      } else {
        await right.locator('[data-bsn=empty]').click()
        await expect(right.getByRole('status')).toContainText('还没空')
        for(const n of [9,15,11]) await right.locator('[data-bsn=pick][data-goal="'+n+'"]').click()
        await right.locator('[data-bsn=empty]').click()
        await expect(right.getByRole('status')).toContainText('未找到 13')
        await right.locator('[data-bsn=guide]').click()
        const act = (name: string) => right.locator('[data-bsn=' + name + ']').click()
        for (const step of ['right', 'left', 'hit']) await act(step)
        await expect(right.getByRole('status')).toContainText(/下标\D*4/)
        await left.locator('[data-bsn=goal][data-goal="17"]').click()
        for (const step of ['right', 'right', 'left']) await act(step)
        await expect(right.getByRole('status')).toContainText(/未找到 17.*[−-]1/)
      }
      await checkFit(right)
    }
  })
}

test('the paired Python example runs in the code lab', async ({page}) => {
  await page.goto(lesson + '#bs-code-left@0')
  await page.locator(visible).getByRole('button', {name:'运行本例'}).click()
  await expect(page.getByLabel('完整示例代码')).toContainText('target = 11')
  await page.getByRole('button', {name:'运行 Python', exact:true}).click()
  await expect(page.getByLabel('运行结果')).toHaveText('4', {timeout:45000})
})

test('the first spread supports persistent highlights', async ({page}) => {
  await page.goto(lesson + '#bs-sky-left@0')
  const copy = page.locator(visible).locator('.bs-copy').first()
  await expect(copy).toBeVisible()
  await copy.evaluate(el => {
    const range = document.createRange()
    range.setStart(el.firstChild!, 0)
    range.setEnd(el.firstChild!, 6)
    getSelection()!.removeAllRanges()
    getSelection()!.addRange(range)
    el.dispatchEvent(new MouseEvent('mouseup', {bubbles:true}))
  })
  await page.getByRole('button', {name:'用重点 · 黄标记'}).click()
  const highlight = copy.locator('mark[data-annotation]').first()
  await expect(highlight).toBeVisible()
  await page.reload()
  await expect(highlight).toBeVisible()
})

for (const [mode, theme] of [['flip', 'dark'], ['study', 'light']]) {
  test('mobile paper folds support ' + mode + ' mode in ' + theme, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.addInitScript(({ mode, theme }) => localStorage.setItem('plex:preferences', JSON.stringify({
      mode, theme, font: 'sans', fontSize: 18, lineHeight: 1.8, width: 'standard', split: 40,
    })), { mode, theme })
    await page.goto(lesson + '#bs-fold-right@0')
    const scope = page.locator(mode === 'study' ? '.study-article[data-section="chapter_searching/binary_search"]' : visible)
    await expect(scope).toHaveCount(1)
    const panel = scope.locator('.bs-fold-right')
    await expect(panel).toBeInViewport()
    await checkFit(panel)
    await fold(panel)
  })
}
