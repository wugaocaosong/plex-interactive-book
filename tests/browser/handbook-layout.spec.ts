import {test,expect} from '@playwright/test'

test('the original sixteen-beacon experiment remains addressable and resets in place', async ({page}) => {
  await page.setViewportSize({width:1440,height:900})
  await page.goto('/read/chapter_searching/binary_search#handbook-binary-fold@0')
  const visible = page.locator('.book-host .book-leaf[aria-hidden=false]')
  await expect(visible.first().getByRole('heading',{name:'核心思想'})).toBeVisible()
  const experiment = visible.locator('.paper-lab')
  await expect(experiment).toBeVisible()
  await expect(experiment.locator('.beacon')).toHaveCount(16)
  for (const middle of [8,12,10,11]) {
    await experiment.getByRole('button',{name:'比较中点 '+middle,exact:true}).click()
  }
  await expect(experiment.getByRole('status')).toContainText('下标是 10')
  await experiment.getByRole('button',{name:'重置'}).click()
  await expect(experiment.locator('.folded')).toHaveCount(0)
})

test('chapter-opening links lead into the original content', async ({page}) => {
  await page.setViewportSize({width:1440,height:900})
  await page.goto('/read/chapter_searching/')
  const pageLinks = page.locator('.book-host .book-leaf[aria-hidden=false] .chapter-itinerary')
  await pageLinks.getByRole('link',{name:'二分查找',exact:true}).click()
  await expect(page.locator('.section-heading h1')).toContainText('二分查找')
})
