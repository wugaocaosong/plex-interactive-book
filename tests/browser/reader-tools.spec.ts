import {test,expect,type Page} from '@playwright/test'
import atlas from '../../web/.vitepress/theme/reader-atlas.json' with {type:'json'}
import {algorithms} from '../../web/.vitepress/theme/algorithm-labs'
const url='/read/chapter_tree/binary_tree_traversal#orbit-right@0'
async function rail(p:Page,label:string){
  await p.locator('.open-book-scene[aria-busy=false]').waitFor()
  if(p.viewportSize()!.width<600){
    await p.mouse.move(170,p.viewportSize()!.height-10)
    if(label!=='实验舱'){await p.locator('.bottom-navigation [aria-label="打开目录"]').click();await p.locator('.pocket-tools').getByText(label).click();return}
    await p.locator('.bottom-navigation [aria-label="设置"]').click()
    await p.locator('.more-tools').getByText(label,{exact:true}).click()
  }else{
    const size=p.viewportSize()!
    await p.mouse.move(label==='实验舱'?size.width-12:12,size.height/2)
    await p.locator('.reader-rail-right button,.reader-rail-left button').filter({hasText:label}).click()
  }
}
for(const width of [390,1280])test('tools fit and chapter paths '+width,async({page:p})=>{
  await p.setViewportSize({width,height:width===390?844:720})
  await p.goto(url)
  for(const label of ['我的书签','我的笔记','学习进度']){
    await rail(p,label)
    const dialog=p.locator('.navigation-dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.locator('input,.journey').first()).toBeVisible()
    expect(await dialog.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThan(2)
    expect((await dialog.boundingBox())!.width).toBeLessThanOrEqual(Math.min(width,label==='学习进度'?798:590))
    if(label==='学习进度'){
      const chart=dialog.locator('.journey')
      await expect(chart.locator('[data-journey-star]')).toHaveCount(16)
      expect(await chart.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThan(2)
      await chart.locator('[data-journey-star="4"]').click()
      await expect(chart.locator('.chart-heading')).toContainText('数组与链表')
      await expect(chart.locator('.chart-lab')).toContainText('约瑟夫环')
      await expect(chart.getByLabel('进度章节')).toHaveValue('4')
    }
    await dialog.locator('.dialog-close').click()
  }
  await rail(p,'实验舱')
  await p.getByRole('button',{name:'全部实验',exact:true}).click()
  await expect(p.locator('.lab-canopy button')).toHaveCount(17)
  await p.locator('.lab-canopy button').nth(7).click()
  await p.locator('.lab-shelf nav').getByText('推演').click()
  await p.locator('.lab-options button').last().click()
  await expect(p.locator('.algorithm-lab select').first()).toBeVisible()
  await expect(p.locator('.lab-visual svg circle')).toHaveCount(7)
  await p.locator('.lab-shelf header button').click()
  await p.locator('.lab-shelf nav').getByText('编程').click()
  await p.locator('.lab-options button').first().click()
  await expect(p.locator('.lab-shelf .code-panel')).toBeVisible()
  await p.locator('.lab-shelf header button').click()
  await p.locator('.lab-shelf nav').getByText('图解').click()
  await p.locator('.lab-options button').filter({hasText:'二叉树的层序遍历'}).click()
  const fig=p.locator('.book-leaf[aria-hidden=false] [data-block=blk-891d24378bc57f83]')
  await fig.locator('[data-diagram=next]').click()
  await expect(fig.locator('.dt-count')).toHaveText('2 / 4')
  await fig.locator('[data-diagram=play]').click()
  await expect(fig.locator('.dt-count')).toHaveText('4 / 4')
  await fig.locator('[data-diagram=original]').click()
  await expect(p.getByRole('dialog',{name:'查看图解'})).toBeVisible()
})
test('every chapter has a main experiment and its entire catalog',async({page:p})=>{
  await p.goto(url)
  await rail(p,'实验舱')
  await p.getByRole('button',{name:'全部实验',exact:true}).click()
  // The four classics are direct links above the 17 chapter collections.
  const classics=p.locator('.mission-links button')
  await expect(classics).toHaveCount(4)
  let count=await classics.count()
  for(let i=0;i<17;i++){
    await p.locator('.lab-canopy button').nth(i).click()
    await expect(p.locator('.lab-main')).toBeVisible()
    count+=await p.locator('.lab-options button').count()
    await p.locator('.lab-shelf header button').click()
  }
  expect(count).toBe(atlas.reduce((n,c)=>n+c.sections.length+c.labs.length,0)+27+algorithms.length+8+4)
  await p.locator('.lab-canopy button').nth(11).click()
  await p.locator('.lab-main').click()
  await expect(p).toHaveURL(/chapter_sorting\/insertion_sort#paper-voyage-11@0/)
  await expect(p.locator('.paper-spread')).toBeVisible()
  await expect(p.locator('.paper-spread')).toContainText('星港分拣赛')
})
test('progress survives reload, deduplicates, and separates accounts',async({page:p})=>{
  await p.goto(url)
  await p.locator('.book-leaf[aria-hidden=false] .orbit-right [data-field-key=node2]').click()
  await rail(p,'学习进度')
  await expect(p.locator('.journey h3')).toContainText('1 / 64')
  await expect(p.locator('.journey dd').first()).toHaveText('1 节')
  await p.reload()
  await rail(p,'学习进度')
  await expect(p.locator('.journey dd').first()).toHaveText('1 节')
  await p.locator('.journey-hero button').click()
  await expect(p.locator('.book-leaf[aria-hidden=false] [data-block=daily-letters]')).toBeVisible()
  await rail(p,'学习进度')
  await expect(p.locator('.journey h3')).toContainText('2 / 64')
  await p.evaluate(()=>sessionStorage.setItem('plex-account',JSON.stringify({id:954888})))
  await p.reload()
  await rail(p,'学习进度')
  await expect(p.locator('.journey h3')).toContainText('1 / 64')
  await expect(p.locator('.journey dd').first()).toHaveText('0 节')
})
test('real quiz result is reflected in progress',async({page:p})=>{
  await p.goto('/read/chapter_graph/exercises#quiz-chapter_graph')
  await p.locator('.book-host .chapter-quiz-entry:visible').getByRole('button',{name:'开始测试'}).click()
  await p.locator('.quiz-question').first().locator('.quiz-option').first().click()
  await expect(p.locator('.quiz-progress')).toContainText('已答 1')
  await p.keyboard.press('Escape')
  await rail(p,'学习进度')
  await expect(p.locator('.journey dd').nth(1)).toContainText('/ 1')
})
