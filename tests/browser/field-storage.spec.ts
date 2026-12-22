import {test,expect} from '@playwright/test'

for(const width of [1280,390])test('storage labs '+width,async({page})=>{
  await page.setViewportSize({width,height:width===390?844:720})
  async function lab(section:string,id:string,steps:string,result:string){
    await page.goto('/read/chapter_array_and_linkedlist/'+section+'#'+id+'-right@0')
    const root=page.locator('.book-leaf[aria-hidden=false] .'+id+'-right')
    await expect(root).toBeVisible()
    for(const step of steps.split(' '))await root.locator('[data-field-key='+step+']').click({timeout:4500})
    await expect(root).toContainText(result)
    expect(await root.evaluate(el=>Math.max(el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth))).toBeLessThan(4)
    await root.locator('[data-field-key=reset]').click()
    await expect(root).not.toContainText(result)
  }
  await lab('linked_list','relay','link save','指向了自己')
  await lab('linked_list','relay','link undo save link','接通了')
  await lab('list','bay','next next next next next next next prev next','共写了 5 次')
  await lab('ram_and_cache','cacheline','next next finish','命中率 75%')
  await lab('ram_and_cache','cacheline','mode finish','命中率 0%')
})
