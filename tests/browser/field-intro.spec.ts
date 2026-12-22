import {test,expect} from '@playwright/test'
for(const width of [1280,390])test('intro field lessons '+width,async({page})=>{
  test.setTimeout(90000)
  await page.setViewportSize({width,height:width===390?844:720})
  async function solve(section:string,id:string,selector:string,keys:string,result:string){
    await page.goto('/read/chapter_introduction/'+section+'#'+id+'@0')
    const lab=page.locator('.book-leaf[aria-hidden=false] '+selector)
    for(const key of keys.split(' '))await lab.locator('[data-field-key='+key+']').click({timeout:8000})
    await expect(lab.locator('[role=status]')).toContainText(result)
    await lab.locator('[data-field-key=reset]').click()
    await expect(lab.locator('[role=status]')).not.toContainText(result)
    return lab
  }
  const a='algorithms_are_everywhere',b='what_is_dsa'
  await solve(a,'daily-letters','[data-exercise=letters]','later later earlier match','找到 r')
  await solve(a,'blk-5bab4783b8b2ec1a','[data-exercise=cards]','gap1 gap0 gap4','全部有序')
  await solve(a,'blk-92d327acb8c99140','[data-exercise=coins]','coin20 coin10 coin1 swap coin3 coin3','少一枚')
  await solve(b,'rover-right','.fi-rover','fuzzy go go go go stop change go go stop','到达第 3 格')
  await solve(b,'blk-87b71f6bfc0ef01a','[data-exercise=structure]','chain array','下标 3')
  const last=await solve(b,'blk-d75e8b037d9f08be','[data-exercise=blocks]','data method','正确')
  await last.locator('[data-field-key=original]').click()
  await expect(page.getByLabel('放大图解',{exact:true})).toBeVisible()
})
