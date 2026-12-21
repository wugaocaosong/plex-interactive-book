import { test, expect } from '@playwright/test'

const visible = '.book-host .book-leaf[aria-hidden=false] .leaf-content'
test.use({ viewport: {width:1440,height:900} })

test('an inline example opens its own 13 languages and runs locally', async ({page}) => {
  await page.goto('/read/chapter_array_and_linkedlist/array#blk-1967992bce983816@0')
  const sample = page.locator(visible + ' .inline-example').first()
  await expect(sample).toContainText('arr: list[int] = [0] * 5')
  await sample.getByRole('button', {name:'查看 / 运行'}).click()
  const panel = page.locator('.content-dialog')
  await expect(panel.locator('.cm-content').first()).toContainText('nums: list[int]')
  await panel.getByRole('button', {name:'更多语言'}).click()
  await expect(panel.getByRole('tab')).toHaveCount(13)
  await panel.getByRole('tab', {name:'java', exact:true}).click()
  await expect(panel.getByLabel('完整示例代码')).toContainText('int[]')
  await panel.getByRole('tab',{name:'python'}).click()
  await expect(panel.locator('.cm-content').first()).toContainText('print(arr, nums')
  await panel.getByRole('button',{name:'运行 Python'}).click()
  await expect(panel.getByLabel('运行结果')).toContainText('[1, 3, 2, 5, 4]',{timeout:45000})
})

test('the chapter illustration fits and zooms with accessible controls', async ({ page }) => {
  await page.goto('/read/chapter_graph/graph')
  const image = page.locator(visible + ' figure img[data-action=image]').first()
  await expect(image).toBeVisible()
  await image.press('Enter')
  const viewport = page.locator('.image-viewport')
  await expect(viewport).toBeVisible()
  // The dialog slides in by 8px. Measure after its entrance animation.
  await expect.poll(() => viewport.evaluate(e => {
    const body = e.closest('.floating-tool-body')!
    return Math.max(e.scrollHeight - e.clientHeight, body.scrollHeight - body.clientHeight)
  })).toBeLessThanOrEqual(1)
  await page.getByRole('button',{name:'放大图解',exact:true}).click()
  await expect(page.locator('.image-tools output')).toHaveText('150%')
  expect(await viewport.evaluate(e => e.scrollWidth / e.clientWidth)).toBeGreaterThan(1.47)
  await page.getByRole('button',{name:'适应窗口'}).click()
  await expect(page.locator('.image-tools output')).toHaveText('100%')
  expect(await viewport.evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1)
})

for (const [width,height] of [[1440,900],[1366,768],[390,844]]) {
  test('Josephus keeps its invitation beside the prompt at ' + width, async ({page}) => {
    await page.setViewportSize({width,height})
    await page.goto('/read/chapter_array_and_linkedlist/josephus#josephus-cta@0')
    const invitation = page.locator(visible + ' [data-block="josephus-cta"]')
    await expect(invitation).toBeVisible()
    expect(await invitation.evaluate(el => el.previousElementSibling?.textContent)).toContain('最后留下')
  })
}
