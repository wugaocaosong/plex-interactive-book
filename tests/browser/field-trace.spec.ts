import {test,expect} from '@playwright/test'

for(const width of [1280,390])test('trace labs '+width,async({page})=>{
  await page.setViewportSize({width,height:width===390?844:720})
  async function lab(section:string,id:string,steps:string,result:string){
    await page.goto('/read/chapter_backtracking/'+section+'#'+id+'-right@0')
    const root=page.locator('.book-leaf[aria-hidden=false] .'+id+'-right')
    await expect(root).toBeVisible()
    for(const step of steps.split(' '))await root.locator('[data-field-key='+step+']').click({timeout:4500})
    await expect(root).toContainText(result)
    expect(await root.evaluate(el=>Math.max(el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth))).toBeLessThan(4)
    await root.locator('[data-field-key=reset]').click()
    await expect(root).not.toContainText(result)
  }
  await lab('backtracking_algorithm','canyon','at1 at3 back back at2 at5','发现电台')
  await lab('permutations_problem','permute','pick1 pick1 pick2 pick3 back back pick3 pick2','已登记 2')
  await lab('subset_sum_problem','totalnine','pick3 pick3 pick3 clear pick4 pick5','全部找到')
  await lab('n_queens_problem','queens','cell0 cell5','同一条对角线')
  await lab('n_queens_problem','queens','cell1 cell7 cell8 cell14 clear cell2 cell4 cell11 cell13','两种布局全部找到')
})
