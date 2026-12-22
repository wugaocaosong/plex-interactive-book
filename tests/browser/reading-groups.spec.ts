import { expect, test } from '@playwright/test'

const url = '/read/chapter_array_and_linkedlist/array'
const current = '.book-host .book-leaf[aria-hidden=false]'

test('chapter route, illustration and code actions stay in their reading units', async ({page}) => {
  await page.setViewportSize({width:1440,height:900})
  await page.goto(url)
  const opening = page.locator(current)
  await expect(opening.first().locator('.paper-title')).toContainText('数组')
  await expect(opening.first().locator('figure figcaption')).toHaveCount(1)
  const route = opening.last().locator('.explorer-card + .ai-route')
  await expect(route.locator('a')).toHaveCount(5)
  await route.locator('a[href="#ai-trace-left"]').click()
  await expect(opening.first().locator('.ai-trace-left')).toBeVisible()
  await expect(opening.last().locator('.ai-trace-right')).toBeVisible()
  const initialization = page.locator('.book-host .leaf-content:has(> [data-block="blk-5539c33235c2b1c0"])')
  await expect(initialization.locator(':scope > h3 + p + .code-example + .tutor-trace')).toHaveCount(1)
  await expect(page.locator('.book-host .leaf-content > [data-block="blk-f302dfb2ce059d4e"] + p + figure')).toHaveCount(1)
})

for (const [width,height,fontSize] of [[1100,601,18],[1220,615,24],[1440,1000,18],[1920,1080,26]]) {
  test('authored pairs are left aligned, without padding leaves at ' + width + '×' + height, async ({page}) => {
    await page.setViewportSize({width,height})
    await page.addInitScript(size => localStorage.setItem('plex:preferences', JSON.stringify({
      font:'sans',fontSize:size,lineHeight:size>18?2.1:1.8,width:'standard',split:40,theme:'light',mode:'flip'
    })),fontSize)
    await page.goto(url + '#ai-rail-right@0')
    await expect(page.locator(current).first().locator('.ai-rail-left')).toBeVisible()
    await expect(page.locator(current).last().locator('.ai-rail-right')).toBeVisible()
    const pages = page.locator('.book-host .leaf-content[data-section="chapter_array_and_linkedlist/array"]')
    const errors = await pages.evaluateAll(nodes => {
      const faults: string[] = []
      const src = document.querySelector('.source-stage')!
      const blocks = nodes.flatMap(leaf => [...leaf.children]) as HTMLElement[]
      for (const [i,leaf] of nodes.entries()) {
        if (!leaf.childElementCount || leaf.lastElementChild?.matches('h1,h2,h3,h4,h5,h6')) faults.push('orphan ' + i)
        if (leaf.querySelector('[data-spread-start=true]') && i%2) faults.push('misplaced ' + i)
      }
      for (const node of [...src.children] as HTMLElement[]) {
        if (node.matches('.ai-sheet')) break
        const pieces = blocks.filter(el => el.dataset.block === node.dataset.block)
        if (pieces.some(el => el.matches('.expanded-block'))) continue
        const normalize = (s:string) => s.replace(/\s/g,'')
        if (normalize(pieces.map(el=>el.textContent).join('')) !== normalize(node.textContent||'')) faults.push(node.dataset.block!)
      }
      return faults
    })
    expect(errors).toEqual([])
  })
}
