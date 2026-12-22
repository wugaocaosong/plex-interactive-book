import {expect,test} from '@playwright/test'

for(const [width,height] of [[1280,720],[390,844],[1100,601],[1440,900]]){
  test('field controls fit '+width+'x'+height,async({page})=>{
    test.setTimeout(65000)
    await page.setViewportSize({width,height})
    for(const [section,id,actions] of [
      ['chapter_introduction/what_is_dsa','rover-right','go go go go stop'],
      ['chapter_dynamic_programming/knapsack_problem','payload-right','next next next']
    ]){
      await page.goto('/read/'+section+'#'+id+'@0')
      const sheet=page.locator('.book-leaf[aria-hidden=false] .'+id)
      await expect(sheet).toBeVisible()
      await page.evaluate(()=>document.fonts.ready)
      for(const key of ['', ...actions.split(' ')]){
        if(key)await sheet.locator('[data-field-key='+key+']').click()
        const overflow=await sheet.evaluate(el=>{
          const box=el.getBoundingClientRect()
          return Math.max(el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight,
            ...Array.from(el.querySelectorAll('button,[role=status]')).filter(e=>e.clientWidth).map(e=>{
              const r=e.getBoundingClientRect()
              return Math.max(box.left-r.left,r.right-box.right,r.bottom-box.bottom,box.top-r.top)
            }))
        })
        expect(overflow,id+' after '+key).toBeLessThanOrEqual(1)
      }
    }
  })
}
