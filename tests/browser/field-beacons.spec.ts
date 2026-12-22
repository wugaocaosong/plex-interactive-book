import {test,expect} from '@playwright/test'

for(const width of [1280,390])test('beacons labs '+width,async({page})=>{
  await page.setViewportSize({width,height:width===390?844:720})
  async function lab(section:string,id:string,steps:string,result:string){
    await page.goto('/read/chapter_hashing/'+section+'#'+id+'-right@0')
    const root=page.locator('.book-leaf[aria-hidden=false] .'+id+'-right')
    await expect(root).toBeVisible()
    for(const step of steps.split(' '))await root.locator('[data-field-key='+step+']').click({timeout:4500})
    await expect(root).toContainText(result)
    expect(await root.evaluate(el=>Math.max(el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth))).toBeLessThan(4)
    await root.locator('[data-field-key=reset]').click()
    await expect(root).not.toContainText(result)
  }
  await lab('hash_map','rehash','next all','15 % 7 = 1')
  await lab('hash_collision','tombstone','clear next next','提前停止')
  await lab('hash_collision','tombstone','mark next next next','找到 11')
  await lab('hash_algorithm','bucketline','next next next next next','共比较 5 次')
  await lab('hash_algorithm','bucketline','swap next','共比较 1 次')
})
