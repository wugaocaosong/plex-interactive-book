import {test,expect} from '@playwright/test'

for(const width of [1280,390])test('greed labs '+width,async({page})=>{
  await page.setViewportSize({width,height:width===390?844:720})
  async function lab(section:string,id:string,steps:string,result:string){
    await page.goto('/read/chapter_greedy/'+section+'#'+id+'-right@0')
    const root=page.locator('.book-leaf[aria-hidden=false] .'+id+'-right')
    await expect(root).toBeVisible()
    for(const step of steps.split(' '))await root.locator('[data-field-key='+step+']').click({timeout:4500})
    await expect(root).toContainText(result)
    expect(await root.evaluate(el=>Math.max(el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth))).toBeLessThan(4)
    await root.locator('[data-field-key=reset]').click()
    await expect(root).not.toContainText(result)
  }
  await lab('greedy_algorithm','market','ten back seven seven','仅用两枚')
  await lab('fractional_knapsack_problem','fraction','lot2 back lot1 lot0','最大价值 21')
  await lab('max_capacity_problem','reservoir','right left right right left left','最大容量是 24')
  await lab('max_product_cutting_problem','cutrope','three cut9 cut8','最大乘积 36')
})
