import {test,expect} from '@playwright/test'

for(const width of [1280,390])test('complexity labs '+width,async({page})=>{
  await page.setViewportSize({width,height:width===390?844:720})
  async function lab(section:string,id:string,steps:string,result:string){
    await page.goto('/read/chapter_computational_complexity/'+section+'#'+id+'-right@0')
    const root=page.locator('.book-leaf[aria-hidden=false] .'+id+'-right')
    await expect(root).toBeVisible()
    for(const step of steps.split(' '))await root.locator('[data-field-key='+step+']').click({timeout:4500})
    await expect(root).toContainText(result)
    expect(await root.evaluate(el=>el.scrollHeight-el.clientHeight)).toBeLessThan(4)
    await root.locator('[data-field-key=reset]').click()
    await expect(root).not.toContainText(result)
  }
  await lab('performance_evaluation','stars','next more next formula','已配 15 对')
  await lab('iteration_and_recursion','sumstack','next next back next next next next next next','最终结果是 10')
  await lab('time_complexity','growth','twice change four','64 → 256')
  await lab('space_complexity','peak','next mode next next next next next next next','历史峰值仍是 6')
})
