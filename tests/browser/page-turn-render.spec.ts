import { expect, test } from '@playwright/test'

test('a quick reversal waits for the current turn and a burst does not skip pages', async ({page}) => {
  await page.setViewportSize({width:1440, height:900})
  await page.goto('/read/chapter_searching/binary_search#bs-sky-left@0')
  const host = page.locator('.book-host')
  const current = host.locator('.book-leaf[aria-hidden=false] .bs-sky-left')
  await expect(current).toBeVisible()
  // The floating tools wake when the pointer enters the bottom margin.
  await page.mouse.move(720,892)
  const buttons = page.locator('.bottom-navigation')
  await buttons.locator('[aria-label="下一页"]').click()
  await expect(host).toHaveClass(/is-page-turning/)
  await buttons.evaluate(nav => {
    for (const name of ['下一页', '下一页', '上一页'])
      nav.querySelector<HTMLButtonElement>('[aria-label="' + name + '"]')!.click()
  })
  await expect(host.locator('[aria-hidden=false] .bs-fold-right')).toHaveCount(1)
  await expect(current).toBeVisible()
  await expect(host).not.toHaveClass(/is-page-turning/)
})

for (const [width, height] of [[1440, 900], [390, 844]]) {
  test('curl stays within the page and stops painting at rest at ' + width, async ({ page }) => {
    await page.setViewportSize({width, height})
    await page.goto('/read/chapter_searching/binary_search#bs-code-left@0')
    const host = page.locator('.book-host')
    await expect(host.locator('[aria-hidden=false] .bs-code-left')).toBeVisible()
    const rect = (await host.boundingBox())!
    const x = rect.x + rect.width - 8
    const y = rect.y + rect.height - 42
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x - rect.width * .39, y - 25, {steps: 10})
    await expect(host).toHaveClass(/is-dragging/)
    await expect.poll(() => host.locator('.stf__item').evaluateAll(items =>
      items.some(el => (el as HTMLElement).style.transform.includes('rotate')))).toBe(true)
    const bounds = await host.evaluate(el => {
      const holder = el.closest('.book-holder')!
      const box = el.getBoundingClientRect()
      const overflow = getComputedStyle(el.querySelector('.stf__parent')!).overflowY
      const below = Array.from({length: 24}, (_, i) =>
        document.elementFromPoint(box.left + box.width * (i + .5) / 24, box.bottom + 2)?.closest('.book-leaf'))
      return {
        clipped: overflow === 'clip' || overflow === 'hidden',
        whiteRim: getComputedStyle(holder, '::before').content !== 'none',
        inset: Math.round(holder.getBoundingClientRect().bottom - box.bottom),
        spill: below.some(Boolean)
      }
    })
    expect(bounds).toEqual({clipped:true, whiteRim:false, inset:0, spill:false})
    await page.mouse.move(rect.x - 10, y, {steps: 8})
    await page.mouse.up()
    await expect(host.locator('[aria-hidden=false] .bs-code-left')).toHaveCount(0)
    await expect(host).not.toHaveClass(/is-page-turning|is-dragging/)
    await page.mouse.move(width/2,height-8)
    await page.locator('.bottom-navigation [aria-label="上一页"]').click()
    await expect(host.locator('[aria-hidden=false] .bs-code-left')).toBeVisible()
    await expect(host).not.toHaveClass(/is-page-turning/)
    const writes = await host.evaluate(async el => {
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
      let writes = 0
      const observer = new MutationObserver(records => {
        writes += records.filter(r => (r.target as Element).matches('.stf__item')).length
      })
      observer.observe(el, {subtree:true, attributes:true, attributeFilter:['style']})
      await new Promise(r => setTimeout(r,250))
      observer.disconnect()
      return writes
    })
    expect(writes).toBe(0)
  })
}
