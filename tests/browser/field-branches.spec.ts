import {test,expect} from '@playwright/test'

for(const width of [1280,390])test('branches labs '+width,async({page})=>{
  await page.setViewportSize({width,height:width===390?844:720})
  async function lab(section:string,id:string,steps:string,result:string){
    await page.goto('/read/chapter_tree/'+section+'#'+id+'-right@0')
    const root=page.locator('.book-leaf[aria-hidden=false] .'+id+'-right')
    await expect(root).toBeVisible()
    for(const step of steps.split(' '))await root.locator('[data-field-key='+step+']').click({timeout:4500})
    await expect(root).toContainText(result)
    expect(await root.evaluate(el=>Math.max(el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth))).toBeLessThan(4)
    await root.locator('[data-field-key=reset]').click()
    await expect(root).not.toContainText(result)
  }
  await lab('binary_tree','leafhunt','at0 at3 at4 at5','全部找到')
  await lab('binary_tree','leafhunt','swap at1 at5 at6','2、6、7')
  await lab('array_representation_of_tree','treeindex','pack','错位')
  await lab('binary_search_tree','bstpath','right left right','已插入 6')
  await lab('binary_search_tree','bstpath','swap right left','找到 10')
  await lab('avl_tree','balance','left right','已平衡')
  await lab('avl_tree','balance','swap left','已平衡')
  await lab('avl_tree','balance','swap swap left right','已平衡')
  await lab('avl_tree','balance','swap swap swap right left','已平衡')
})
