import {test,expect} from '@playwright/test'

for(const width of [1280,390])test('divide labs '+width,async({page})=>{
  await page.setViewportSize({width,height:width===390?844:720})
  async function lab(section:string,id:string,steps:string,result:string){
    await page.goto('/read/chapter_divide_and_conquer/'+section+'#'+id+'-right@0')
    const root=page.locator('.book-leaf[aria-hidden=false] .'+id+'-right')
    await expect(root).toBeVisible()
    for(const step of steps.split(' '))await root.locator('[data-field-key='+step+']').click({timeout:4500})
    await expect(root).toContainText(result)
    expect(await root.evaluate(el=>Math.max(el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth))).toBeLessThan(4)
    await root.locator('[data-field-key=reset]').click()
    await expect(root).not.toContainText(result)
  }
  await lab('divide_and_conquer','modules','split split merge merge','合并完成')
  await lab('binary_search_recur','recursearch','right left hit','命中下标 4')
  await lab('build_binary_tree_problem','rebuild','root1 root2 root4 root5 root3','重建完成')
  await lab('hanota_problem','tower','rod0 rod2 rod0 rod2','大环不能压在小环上')
  await lab('hanota_problem','tower','rod0 rod2 back rod0 rod2 rod0 rod1 rod2 rod1 rod0 rod2 rod1 rod0 rod1 rod2 rod0 rod2','达成最少 7 步')
  await lab('hanota_problem','tower','mode rod0 rod1','4 环　·　已走 1 步')
})
