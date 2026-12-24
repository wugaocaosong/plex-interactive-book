import {test,expect} from '@playwright/test'
import {expeditions} from '../../web/.vitepress/theme/paper/leaves'
import {lessons} from '../../web/.vitepress/theme/paper/lessons'
const route=(kind:string)=>'/read/'+Object.keys(expeditions).find(id=>expeditions[id as keyof typeof expeditions]===kind)
for(const width of [1440,390]){
  test('four illustrated spreads at '+width,async({page})=>{
    await page.setViewportSize({width,height:width===390?844:900})
    const errors:string[]=[]
    page.on('pageerror',e=>errors.push(e.message))
    const stage=page.locator('.field')
    const status=stage.getByRole('status')
    await page.goto(route('dock'))
    await stage.getByRole('button',{name:'栈1号箱'}).click()
    await expect(status).toContainText('最上面')
    for(const n of [3,2,1])await stage.locator('.f-stack .f-output button').nth(n-1).click()
    for(const n of [1,2,3])await stage.locator('.f-queue .f-output button').nth(n-1).click()
    await expect(status).toContainText('同样的入舱顺序')
    await page.locator('.paper-read').click()
    await expect(page.locator('.book-leaf[aria-hidden=false] .field-question')).toBeVisible()
    await page.locator('.return-paper').click()
    await expect(stage.locator('.f-stack .f-output')).toContainText('3 → 2 → 1')
    await page.goto(route('atlas'))
    const tree=stage.locator('.f-map button')
    await tree.nth(2).click()
    await expect(status).toContainText('先记下根')
    for(const [i,nodes] of [[5,3,6,7],[4,2,5,1,6,3,7],[4,5,2,6,7,3,1]].entries()){
      if(i)await stage.locator('.f-modes button').nth(i).click()
      for(const n of nodes)await tree.nth(n-1).click()
      await expect(status).toContainText('七颗星')
    }
    await page.goto(route('steps'))
    const input=stage.locator('input')
    await input.fill('5')
    await input.press('Enter')
    await expect(status).toContainText('再试试')
    for(const n of [8,13,21]){
      if(n!==8)await stage.getByText('下一阶',{exact:true}).click()
      await input.fill(String(n))
      await stage.getByText('验证',{exact:true}).click()
      await expect(input).toHaveJSProperty('readOnly',true)
    }
    await page.goto(route('mint'))
    for(const [i,optimal] of [2,2,2,3].entries()){
      if(i)await stage.locator('.f-exchange').click()
      await stage.locator('.f-reveal').click()
      await expect(stage.locator('.f-night .f-coins span')).toHaveCount(optimal)
    }
    await page.locator('.paper-zoom').click()
    await stage.getByText('看代码').click()
    await expect(stage.locator('.f-script')).toContainText('n = 10')
    await page.keyboard.press('Escape')
    await expect(page.locator('.paper-expanded')).toHaveCount(0)
    expect(errors).toEqual([])
  })
}
test('chapter index and transfer tasks',async({page})=>{
  test.setTimeout(240000)
  await page.goto(route('dock'))
  await page.locator('.reader-rail-right button').filter({hasText:'实验舱'}).click()
  await page.locator('.field-switch button').click()
  const index=page.locator('.field-index button')
  await expect(index).toHaveCount(17)
  await index.nth(9).click()
  await expect(page.locator('.field-graph')).toBeVisible()
  await page.setViewportSize({width:390,height:844})
  for(const [kind,lesson] of Object.entries(lessons)){
    await page.goto(route(kind))
    const f=page.locator('.field-'+kind)
    await expect(f).toBeVisible()
    await f.locator('.f-frame button').click()
    await f.locator('.f-frame button').click()
    await expect(f.locator('.f-frame .f-eq')).toHaveText(lesson.frames[2][0])
    for(const [i,trial] of lesson.trials.entries()){
      if(i)await f.locator('.f-test div button').click()
      const options=f.locator('.f-test > button')
      await options.nth((trial[2]+1)%trial[1].length).click()
      await expect(f.locator('.wrong')).toHaveCount(1)
      await options.nth(trial[2]).click()
      await expect(f.getByRole('status')).toContainText('答对了')
    }
    await f.locator('.f-tools .f-primary').click()
    await expect(f.locator('.f-script')).toBeVisible()
  }
})
test('study article can read, enlarge and return to the calculation',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('plex:preferences',JSON.stringify({mode:'study'})))
  await page.goto(route('steps'))
  const paper=page.locator('.paper-steps')
  await paper.locator('.paper-zoom').click()
  await paper.locator('input').fill('8')
  await paper.locator('input').press('Enter')
  await paper.locator('.paper-read').click()
  await expect(page.locator('.study-article[data-section$="intro_to_dynamic_programming"] .field-question')).toBeInViewport()
})
