import { expect, test } from '@playwright/test'

test('three recorded trials lead from the code diagnosis to a recommended chapter', async ({page}) => {
  await page.goto('/read/title')
  await expect(page.locator('.book-holder')).not.toHaveClass(/loading/)
  await page.evaluate(() => new Promise<void>((resolve,reject) => {
    const request = indexedDB.open('plex-learning',1)
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('records','readwrite')
      const history = [true,false,true].map(won => ({won}))
      tx.objectStore('records').put({
        id:'lab:monty-assessment', value:{runs:[{history}]}, updatedAt:new Date().toISOString()
      })
      tx.oncomplete = () => {db.close(); resolve()}
      tx.onabort = () => reject(tx.error)
    }
  }))
  await page.goto('/read/unit/monty/code-start#blk-a6fbee1ca4da76b6@0')
  await page.locator('.book-host [data-action="monty-code"]:visible').first().click()
  const stage = page.locator('.monty-code-stage')
  await stage.getByLabel(/循环范围/).fill('3')
  await stage.getByLabel(/比较运算符/).fill('=')
  await stage.getByLabel(/累计增量/).fill('1')
  await stage.locator('.terminal-footer button').click()
  await expect(stage.locator('.recommend-start')).toContainText('搜索')
  await stage.locator('.path-button').click()
  await expect(page.locator('.reader')).toHaveAttribute('data-section','chapter_searching/index')
  await expect(stage).toHaveCount(0)
})
