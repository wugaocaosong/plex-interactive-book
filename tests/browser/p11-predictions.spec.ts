import {test,expect} from '@playwright/test'
import atlas from '../../web/.vitepress/theme/reader-atlas.json' with { type:'json' }
import {readFileSync} from 'node:fs'
const keys=new Map(readFileSync('web/.vitepress/theme/forecast.ts','utf8').split('`')[1].split(/\r?\n/).map(line=>{const [n,,answer]=line.split('|');return [n,answer]}))
test('64 predictions give feedback and show reasoning',async({page})=>{
 test.setTimeout(240000)
 expect(keys.size).toBe(64)
 for(const s of atlas.slice(1,16).flatMap(c=>c.sections)){
  await page.goto('/read/'+s.id)
  const box=page.locator('.book-host .forecast[data-forecast="'+s.id+'"]')
  await expect(box).toHaveCount(1)
  const input=box.locator('input'),verify=box.locator('button').first()
  await input.evaluate((el:HTMLInputElement)=>el.value='999')
  await verify.evaluate(el=>el.click())
  await expect(box).toHaveAttribute('data-result','retry')
  const tip=box.locator('button').last()
  await tip.evaluate(el=>el.click())
  await tip.evaluate(el=>el.click())
  await expect(box.locator('output')).toContainText('答案为')
  await input.evaluate((el:HTMLInputElement,value)=>el.value=value,keys.get(s.title.split(' ')[0])!)
  await verify.evaluate(el=>el.click())
  await expect(box).toHaveAttribute('data-result','pass')
 }
})
