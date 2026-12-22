import {test,expect} from '@playwright/test'

for(const width of [1280,390])test('signals labs '+width,async({page})=>{
  await page.setViewportSize({width,height:width===390?844:720})
  async function lab(section:string,id:string,steps:string,result:string){
    await page.goto('/read/chapter_heap/'+section+'#'+id+'-right@0')
    const root=page.locator('.book-leaf[aria-hidden=false] .'+id+'-right')
    await expect(root).toBeVisible()
    for(const step of steps.split(' '))await root.locator('[data-field-key='+step+']').click({timeout:4500})
    await expect(root).toContainText(result)
    expect(await root.evaluate(el=>Math.max(el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth))).toBeLessThan(4)
    await root.locator('[data-field-key=reset]').click()
    await expect(root).not.toContainText(result)
  }
  await lab('heap','uplink','stop at2 at0 stop','任务 10 停在下标 0')
  await lab('heap','uplink','swap stop','任务 6 停在下标 5')
  await lab('build_heap','sift','at6 at5 finish at3 finish at1 at4 back at4 finish','建堆完成')
  await lab('top_k','spectrum','skip keep keep skip keep skip keep back keep skip','第三强为 10')
})
