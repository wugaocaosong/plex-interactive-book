import {test,expect} from '@playwright/test'

for(const width of [1280,390])test('data labs '+width,async({page})=>{
  await page.setViewportSize({width,height:width===390?844:720})
  async function lab(section:string,id:string,steps:string,result:string){
    await page.goto('/read/chapter_data_structure/'+section+'#'+id+'-right@0')
    const root=page.locator('.book-leaf[aria-hidden=false] .'+id+'-right')
    await expect(root).toBeVisible()
    for(const step of steps.split(' '))await root.locator('[data-field-key='+step+']').click({timeout:4500})
    await expect(root).toContainText(result)
    expect(await root.evaluate(el=>el.scrollHeight-el.clientHeight)).toBeLessThan(4)
    await root.locator('[data-field-key=reset]').click()
    await expect(root).not.toContainText(result)
  }
  await lab('classification_of_data_structure','dispatch','fork loop','网状结构')
  await lab('basic_data_types','payload','bool int float bool','全部匹配')
  await lab('number_encoding','switches','all clear bit7','最小值')
  await lab('character_encoding','telegram','a star ship','4 字节')
})
