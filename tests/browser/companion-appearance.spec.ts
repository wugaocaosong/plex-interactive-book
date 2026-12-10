import {expect, test} from '@playwright/test'

for (const width of [1440, 390]) {
  test(`小 E 以透明背景悬浮，点击可对话（${width}px）`, async ({browser}) => {
    const context = await browser.newContext({
      viewport: {width, height: 900},
      hasTouch: width < 500,
      isMobile: width < 500,
      reducedMotion: 'no-preference',
    })
    try {
      const page = await context.newPage()
      const origin = test.info().project.use.baseURL
      await page.goto(new URL('/read/chapter_searching/binary_search', origin).href)
      const pet = page.locator('.pet-character')
      const rig = pet.locator('.handbook-robot')
      await expect(pet).toBeVisible()
      for (const layer of [pet, rig]) {
        await expect(layer).toHaveCSS('background-color','rgba(0, 0, 0, 0)')
        await expect(layer).toHaveCSS('background-image','none')
        await expect(layer).toHaveCSS('border-left-width','0px')
        await expect(layer).toHaveCSS('box-shadow','none')
      }
      await expect(pet).toHaveText('')
      await expect(page.locator('.pet-mini-tools')).toHaveCSS('opacity','0')
      await expect(rig).not.toHaveCSS('animation-name','none')
      const start = await rig.evaluate(el => getComputedStyle(el).transform)
      await expect.poll(() => rig.evaluate(el => getComputedStyle(el).transform)).not.toBe(start)
      await page.emulateMedia({reducedMotion:'reduce'})
      await expect(rig).toHaveCSS('animation-name','none')
      if (width < 500) await pet.tap()
      else await pet.click()
      await expect(page.getByRole('dialog',{name:'小艺聊天气泡'})).toBeVisible()
      await page.getByRole('button',{name:'关闭聊天气泡'}).click()
      await expect(page.locator('.pet-bubble')).toHaveCount(0)
    } finally { await context.close() }
  })
}
