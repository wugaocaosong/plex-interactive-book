import {test,expect} from '@playwright/test'

for(const width of [1280,390])test('cargo labs '+width,async({page})=>{
  await page.setViewportSize({width,height:width===390?844:720})
  async function lab(section:string,id:string,steps:string,result:string){
    await page.goto('/read/chapter_sorting/'+section+'#'+id+'-right@0')
    const root=page.locator('.book-leaf[aria-hidden=false] .'+id+'-right')
    await expect(root).toBeVisible()
    for(const step of steps.split(' '))await root.locator('[data-field-key='+step+']').click({timeout:4500})
    await expect(root).toContainText(result)
    expect(await root.evaluate(el=>Math.max(el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth))).toBeLessThan(4)
    await root.locator('[data-field-key=reset]').click()
    await expect(root).not.toContainText(result)
  }
  await lab('sorting_algorithm','stability','yes no yes','判断正确')
  await lab('selection_sort','minimum','pick0 pick3 back pick3 pick1 pick4 pick3','排序完成')
  await lab('bubble_sort','adjacent','flip stay flip flip stay flip flip flip stay stay','排序完成')
  await lab('insertion_sort','insertbox','gap0 gap2 gap0 gap2','排序完成')
  await lab('merge_sort','tworails','left right right left right left','归并完成')
  await lab('heap_sort','heapend','at4 at1 at3 at2 at2 at1 at1','全部归位')
  await lab('bucket_sort','bins','bin2 bin0 bin1 bin0 bin1 bin2 bin2','桶内排序完成')
  await lab('counting_sort','tally','bin2 bin0 bin1 bin2 bin0 bin2 bin2','写回完成')
  await lab('radix_sort','digits','bin1 bin2 bin1 bin2 bin0 bin1 bin2 bin1 bin1 bin2','两轮完成')
})
