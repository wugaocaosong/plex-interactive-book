import { test, expect } from '@playwright/test'

const section = '/read/chapter_array_and_linkedlist/linked_list'
const start = section + '#blk-497c0f88fe4b51c4@0'
const pages = '.book-leaf[aria-hidden=false]'
const activity = '.atlas-chain'

for (const [width,height] of [[1280,720],[1366,768],[1440,900],[1536,864]]) {
  test('the linked list plate opens next to the working station chart at ' + width, async ({ page }) => {
    await page.setViewportSize({width,height})
    await page.goto(start)
    const leaves = page.locator(pages)
    await expect(leaves).toHaveCount(2)
    await expect(leaves.first().locator('.paper-title')).toHaveAttribute('data-section-number','4.2')
    const plate = leaves.first().locator('.atlas-plate img')
    await expect(plate).toBeVisible()
    expect(await plate.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
    const panel = leaves.last().locator(activity)
    await expect(panel).toBeVisible()
    await expect(panel.locator('svg .chain-digit')).toHaveText(['1','3','2'])
    await expect(panel.locator('svg .glossary-term')).toHaveCount(0)
    const next = panel.getByRole('button', { name: '下一步' })
    for(const [step,digit] of ['1','3','2'].entries()){
      await expect(panel).toHaveAttribute('data-step',String(step))
      await expect(panel.locator('[data-current=true] .chain-digit')).toHaveText(digit)
      await next.click()
    }
    await expect(panel.getByRole('status')).toContainText('None')
    await expect(next).toBeDisabled()
    await panel.getByRole('button',{name:'重置'}).click()
    await expect(panel).toHaveAttribute('data-step','0')
    await expect(next).toBeEnabled()
    await expect(leaves.first().locator('.atlas-plate')).toBeVisible()
    if (width === 1440) {
      await plate.press('Enter')
      await expect(page.locator('.image-viewport img')).toHaveAttribute('src', /linked-observatories\.png/)
    }
    await expect(page.locator('.source-stage [data-block="blk-85df1517b1573cf7"]')).toContainText('内存空间')
    await expect(page.locator('.source-stage [data-block="blk-d42866d48063b50c"] img')).toHaveAttribute('alt','链表定义与存储方式')
  })
}

for (const [mode,theme] of [['study','light'],['flip','dark']]) {
  test('the station chart works in ' + mode + ' / ' + theme, async ({page})=>{
    await page.setViewportSize({width:390,height:844})
    await page.addInitScript(({mode,theme}) => localStorage.setItem('plex:preferences',JSON.stringify({
      mode, theme, font:'sans', fontSize:18, lineHeight:1.8, width:'standard',split:40,
    })),{mode,theme})
    await page.goto(section + '#atlas-linked-trace@0')
    const panel = page.locator((mode==='study'?'.study-reader':pages)+' .atlas-chain')
    await expect(panel).toBeVisible()
    await expect(page.locator('.reader')).toHaveAttribute('data-font','sans')
    if (theme==='dark') await expect(page.locator('.reader')).toHaveClass(/theme-dark/)
    const button = panel.getByRole('button',{name:'下一步'})
    await button.focus()
    await page.keyboard.press('Enter')
    await expect(panel).toHaveAttribute('data-step','1')
    expect(await panel.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1)
  })
}

test('visible code retains its exact syntax, color tokens and launch button', async ({page})=>{
  await page.setViewportSize({width:1440,height:900})
  await page.goto('/read/chapter_array_and_linkedlist/array#blk-1967992bce983816@0')
  const sample = page.locator(pages+' .inline-example').first()
  await expect(sample.locator('pre .py-comment').first()).toContainText('初始化数组')
  await expect(sample.locator('pre .py-value').first()).toHaveText('0')
  await expect(sample.locator('pre code')).toContainText('arr: list[int] = [0] * 5')
  await expect(sample.getByRole('button',{name:'查看 / 运行'})).toBeVisible()
})

test('phone keeps the Josephus fill-in, its hint and the editor entry together', async ({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/read/chapter_array_and_linkedlist/josephus-code')
  const leaf = page.locator(pages)
  await expect(leaf.locator('pre[data-block="josephus-code-example"]')).toBeVisible()
  await expect(leaf.locator('[data-block="josephus-code-hint"]')).toBeVisible()
  await expect(leaf.locator('[data-action="josephus-code"]')).toBeInViewport()
})
