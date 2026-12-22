import {test,expect} from '@playwright/test'

for(const width of [1280,390])test('preface labs '+width,async({page})=>{
  await page.setViewportSize({width,height:width===390?844:720})
  async function lab(section:string,id:string,steps:string,result:string){
    await page.goto('/read/chapter_preface/'+section+'#'+id+'-right@0')
    const root=page.locator('.book-leaf[aria-hidden=false] .'+id+'-right')
    await expect(root).toBeVisible()
    for(const step of steps.split(' '))await root.locator('[data-field-key='+step+']').click({timeout:4500})
    await expect(root).toContainText(result)
    expect(await root.evaluate(el=>Math.max(el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth))).toBeLessThan(4)
    await root.locator('[data-field-key=reset]').click()
    await expect(root).not.toContainText(result)
  }
  await lab('about_the_book','startmap','practice','12.4')
  await lab('suggestions','readkeys','no yes','全部答对')
})
test('reading route shortcuts open the intended exercise',async({page})=>{
  for(const [key,block] of [['first','daily-letters'],['review','orbit-right'],['practice','tower-right']]){
    await page.goto('/read/chapter_preface/about_the_book#startmap-right@0')
    const leaf=page.locator('.book-leaf[aria-hidden=false]')
    await leaf.locator('.startmap-right [data-field-key='+key+']').click()
    await leaf.locator('.guide-link').click()
    await expect(leaf.locator('[data-block="'+block+'"]')).toBeVisible()
  }
})
