import {expect, test} from '@playwright/test'

test.use({isMobile: true, hasTouch: true})

for (const [width, height, route] of [
  [320, 568, 'unit/lab/dispatch'],
  [390, 844, 'chapter_array_and_linkedlist/josephus-code'],
  [568, 320, 'unit/lab/dispatch'],
  [844, 390, 'unit/lab/dispatch'],
  [1024, 768, 'chapter_searching/binary_search'],
  [1120, 601, 'unit/lab/dispatch'],
] as const) {
  test(`小屏阅读工具不遮挡书页（${width}×${height}）`, async ({page}) => {
    await page.setViewportSize({width, height})
    await page.goto('/read/' + route)
    const pet = page.locator('.ebook-pet.docked .pet-character')
    const note = page.locator('.pad-fab')
    await expect(page.locator('.open-book-scene')).toHaveAttribute('aria-busy', 'false')
    await expect(pet).toBeVisible()
    await expect(note).toBeVisible()

    const header = page.locator('.section-heading')
    await expect(header).toBeInViewport({ratio: 1})
    const lines = await header.locator(':scope > button:not(.bookmark-page)').evaluateAll(buttons =>
      buttons.map(button => {
        const range = document.createRange()
        range.selectNodeContents(button)
        return new Set([...range.getClientRects()].map(rect => rect.top)).size
      })
    )
    expect(lines).toEqual([1, 1])
    const book = await page.locator('.book-host').boundingBox()
    expect(book!.x).toBeGreaterThanOrEqual(0)
    expect(book!.x + book!.width).toBeLessThanOrEqual(width)
    const body = await page.locator('.reading-main').boundingBox()
    const nav = page.locator('.bottom-navigation > button')
    await expect(nav).toHaveCount(5)
    let right = 0
    for (const control of [note, ...await nav.all(), pet]) {
      const rect = (await control.boundingBox())!
      expect(rect.width).toBeGreaterThanOrEqual(44)
      expect(rect.height).toBeGreaterThanOrEqual(44)
      expect(rect.x).toBeGreaterThanOrEqual(right)
      expect(rect.y).toBeGreaterThanOrEqual(body!.y + body!.height)
      expect(rect.y + rect.height).toBeLessThanOrEqual(height)
      right = rect.x + rect.width
    }
    expect(right).toBeLessThanOrEqual(width)

    const search = header.locator('input')
    await search.fill('链表')
    await expect(header.locator('.smart-search-popover')).toBeInViewport({ratio: 1})
    await search.press('Escape')
    await note.tap()
    await expect(page.locator('.quickpad')).toBeVisible()
    await page.locator('.qp-close').tap()
    await pet.tap()
    await expect(page.getByRole('dialog', {name: '小艺聊天气泡'})).toBeInViewport({ratio: 1})
    await expect(page.locator('.pet-actions button').last()).toBeInViewport({ratio: 1})
    await page.getByRole('button', {name: '关闭聊天气泡'}).tap()
    await expect(page.locator('.pet-bubble')).toHaveCount(0)
  })
}
