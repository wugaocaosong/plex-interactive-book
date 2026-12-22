import {test,expect} from '@playwright/test'

for(const width of [1280,390])test('skygraph labs '+width,async({page})=>{
  await page.setViewportSize({width,height:width===390?844:720})
  async function lab(section:string,id:string,steps:string,result:string){
    await page.goto('/read/chapter_graph/'+section+'#'+id+'-right@0')
    const root=page.locator('.book-leaf[aria-hidden=false] .'+id+'-right')
    await expect(root).toBeVisible()
    for(const step of steps.split(' '))await root.locator('[data-field-key='+step+']').click({timeout:4500})
    await expect(root).toContainText(result)
    expect(await root.evaluate(el=>Math.max(el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth))).toBeLessThan(4)
    await root.locator('[data-field-key=reset]').click()
    await expect(root).not.toContainText(result)
  }
  await lab('graph','skymatrix','siteB','B 的邻接表　A、D')
  await lab('graph_operations','skyedit','siteB siteD siteC siteD','D 的邻接表　空')
  await lab('graph_operations','skyedit','siteA siteD','已开通 A—D')
  await lab('graph_traversal','skywalk','siteA siteB siteD siteC siteD','A → B → C → D')
  await lab('graph_traversal','skywalk','mode siteA siteB siteD back siteD siteC','A → B → D → C')
})
