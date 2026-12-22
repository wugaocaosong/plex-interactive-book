import {test,expect} from '@playwright/test'

for(const width of [1280,390])test('states labs '+width,async({page})=>{
  await page.setViewportSize({width,height:width===390?844:720})
  async function lab(section:string,id:string,steps:string,result:string){
    await page.goto('/read/chapter_dynamic_programming/'+section+'#'+id+'-right@0')
    const root=page.locator('.book-leaf[aria-hidden=false] .'+id+'-right')
    await expect(root).toBeVisible()
    for(const step of steps.split(' '))await root.locator('[data-field-key='+step+']').click({timeout:4500})
    await expect(root).toContainText(result)
    expect(await root.evaluate(el=>Math.max(el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth))).toBeLessThan(4)
    await root.locator('[data-field-key=reset]').click()
    await expect(root).not.toContainText(result)
  }
  await lab('intro_to_dynamic_programming','stepcount','num2 num3 num5 num8','8 种走法')
  await lab('dp_problem_features','stepcost','num6 num3 num8 num5','最小代价为 5')
  await lab('dp_solution_pipeline','minroute','left left up left left up left left','最小路径和为 11')
  await lab('unbounded_knapsack_problem','repeatpack','down next next next','只得到 3')
  await lab('unbounded_knapsack_problem','repeatpack','up next next next','最大价值 6')
  await lab('edit_distance_problem','edittable','num0 num1 num2 num1 num1 num1','编辑距离为 1')
})
