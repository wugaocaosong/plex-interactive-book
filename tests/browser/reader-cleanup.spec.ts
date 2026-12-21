import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

const sourceRoot = 'content/upstream/hello-algo/docs/'
const tutorLinks = (section: string) =>
  readFileSync(sourceRoot + section + '.md', 'utf8')
    .split(/\r?\n/).map(line => line.trim()).filter(line => line.startsWith('https://pythontutor.com/'))

test('Tutor trace keeps source URL and copy behavior in both reader modes', async ({ page }) => {
  const section = 'chapter_array_and_linkedlist/array'
  const [original] = tutorLinks(section)
  // Never write to the user's system clipboard during a regression test.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text: string) => sessionStorage.setItem('copied', text) },
    })
  })
  await page.setViewportSize({width: 1440, height: 900})
  await page.goto('/read/' + section + '#blk-1967992bce983816@0')
  for (const mode of ['.book-leaf[aria-hidden=false]', '.study-article']) {
    const block = page.locator(mode + ' .tutor-trace[data-block="blk-1967992bce983816"]')
    const link = block.getByRole('link', {name: /查看执行过程/})
    await expect(link).toBeVisible()
    await expect(link).toHaveAttribute('href', original)
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    await expect(block).not.toContainText('https://')
    await page.evaluate(() => sessionStorage.removeItem('copied'))
    const copy = block.getByRole('button')
    await copy.click()
    await expect(copy).toHaveText('已复制')
    expect(await page.evaluate(() => sessionStorage.getItem('copied'))).toBe(original)
    if (mode === '.study-article') break
    await page.getByRole('button', {name: '设置', exact: true}).click()
    await page.getByRole('button', {name: '阅读模式', exact: true}).click()
  }
})

test('multiplication markers in imported Python Tutor samples survive Markdown conversion', async ({page}) => {
  for (const id of ['chapter_data_structure/basic_data_types', 'chapter_heap/heap', 'chapter_array_and_linkedlist/list']) {
    await page.goto('/read/' + id)
    const links = page.locator('.source-stage .tutor-trace a')
    const expected = tutorLinks(id)
    await expect(links).toHaveCount(expected.length)
    expect(await links.evaluateAll(nodes => nodes.map(a => a.getAttribute('href')))).toEqual(expected)
  }
})

test('translated template labels keep block anchors and exclude non-label content', async ({ page }) => {
  await page.goto('/read/chapter_searching/binary_search')
  await expect(page.locator('.source-stage [data-block="blk-086dc5d420e4f186"]')).toHaveText('想一想')
  await page.goto('/read/chapter_divide_and_conquer/hanota_problem')
  await expect(page.locator('.source-stage .admonition.question .admonition-title').first()).toHaveText('想一想')
  await expect(page.locator('.source-stage .admonition.quote .admonition-title').first()).toHaveText('拓展阅读')
  await page.goto('/read/chapter_array_and_linkedlist/exercises')
  await expect(page.locator('.source-stage [data-block="blk-b65d0afa02b77984"] a')).toHaveText('LeetCode')
})
