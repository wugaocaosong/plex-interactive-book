import {test,expect} from '@playwright/test'

for(const width of [1280,390])test('lookup labs '+width,async({page})=>{
  await page.setViewportSize({width,height:width===390?844:720})
  async function lab(section:string,id:string,steps:string,result:string){
    await page.goto('/read/chapter_searching/'+section+'#'+id+'-right@0')
    const root=page.locator('.book-leaf[aria-hidden=false] .'+id+'-right')
    await expect(root).toBeVisible()
    for(const step of steps.split(' '))await root.locator('[data-field-key='+step+']').click({timeout:4500})
    await expect(root).toContainText(result)
    expect(await root.evaluate(el=>Math.max(el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth))).toBeLessThan(4)
    await root.locator('[data-field-key=reset]').click()
    await expect(root).not.toContainText(result)
  }
  await lab('binary_search_insertion','lowerpoint','right left right','插入下标 2')
  await lab('binary_search_insertion','lowerpoint','swap left right left','插入下标 5')
  await lab('binary_search_insertion','lowerpoint','swap swap left left left','插入下标 7')
  await lab('binary_search_edge','limits','left right','右边界为 4')
  await lab('binary_search_edge','limits','swap swap left','候选下标越界')
  await lab('replace_linear_by_hashing','twostars','swap next next next prev next next','返回下标 (2, 3)')
  await lab('searching_algorithm_revisited','choosefind','half scan half map','三项任务均已完成')
})
