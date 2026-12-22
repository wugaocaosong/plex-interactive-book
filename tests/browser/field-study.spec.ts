import {test,expect} from '@playwright/test'

test('study mode keeps chapter interactions live in light theme',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('plex:preferences',JSON.stringify({
    mode:'study',theme:'light',font:'sans',fontSize:18,lineHeight:1.8,width:'standard',split:40
  })))
  for(const [section,id,keys,feedback] of [
    ['chapter_tree/binary_tree_traversal','orbit','node2','返回 2'],
    ['chapter_sorting/quick_sort','pivot','next next next next next next next next next pick3','正确'],
    ['chapter_backtracking/n_queens_problem','queens','cell0 cell5','同一条对角线'],
    ['chapter_dynamic_programming/knapsack_problem','payload','next next next','不合法']
  ]){
    await page.goto('/read/'+section+'#'+id+'-right@0')
    const sheet=page.locator('.study-article[data-section="'+section+'"] .'+id+'-right')
    await expect(sheet).toBeVisible()
    for(const key of keys.split(' '))await sheet.locator('[data-field-key='+key+']').click({timeout:6000})
    await expect(sheet).toContainText(feedback)
  }
})
