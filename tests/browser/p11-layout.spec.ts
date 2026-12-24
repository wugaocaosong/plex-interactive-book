import { test, expect } from '@playwright/test'

for (const [width,height] of [[1280,720],[390,844]]) {
  test('long answers, tables and labs stay on paper at '+width,async({page})=>{
    await page.setViewportSize({width,height})
    const ids = [
      'chapter_data_structure/exercises','chapter_appendix/terminology',
      'chapter_backtracking/permutations_problem','chapter_divide_and_conquer/hanota_problem',
      'unit/lab/report','chapter_divide_and_conquer/build_binary_tree_problem'
    ]
    for (const id of ids) {
      await page.goto('/read/'+id)
      const leaves=page.locator('.book-host .leaf-content[data-section="'+id+'"]')
      await expect(leaves.first()).toBeAttached()
      await expect(leaves.locator('.expanded-block')).toHaveCount(0)
      if(id.endsWith('/terminology')){
        await expect(leaves.locator('table[data-continued] thead[data-repeat-heading]').first()).toBeAttached()
        const count=await page.locator('.source-stage table tbody tr').count()
        expect(count).toBeGreaterThan(30)
        await expect(leaves.locator('table tbody tr')).toHaveCount(count)
      }
      if(id==='unit/lab/report')await expect(leaves.locator('textarea.lab-editor-code')).toHaveCount(1)
    }
  })
}

test('real input, mentor feedback, sound preference and progress',async({page})=>{
 await page.goto('/read/chapter_heap/top_k#forecast-chapter_heap-top_k@0')
 const box=page.locator('.book-host .book-leaf[aria-hidden=false] .forecast')
 await box.locator('input').fill('4')
 await box.getByText('验证',{exact:true}).click()
 await expect(box.locator('output')).toContainText('正确')
 await page.locator('.pet-character').click()
 await expect(page.locator('.pet-welcome')).toContainText('你上次填了 4')
 await page.locator('.pet-character').click()
 await box.locator('input').fill('2')
 await box.getByText('验证',{exact:true}).click()
 await page.locator('.bottom-progress').click()
 await expect(page.locator('.journey-advice')).toContainText('再试一次')
 await page.locator('.journey-advice').click()
 await expect(box).toBeVisible()
 await page.locator('.bottom-navigation [aria-label="设置"]').click()
 await page.getByText('交互音效 · 关',{exact:true}).click()
 await page.reload()
 await page.locator('.bottom-navigation [aria-label="设置"]').click()
 await expect(page.getByText('交互音效 · 开',{exact:true})).toBeVisible()
 await page.locator('.more-tools').getByText('学习进度').click()
 await expect(page.locator('.journey dl')).toContainText('1 节')
})
