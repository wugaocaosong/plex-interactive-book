import {test,expect} from '@playwright/test'

for(const width of [1280,390])test('docks labs '+width,async({page})=>{
  await page.setViewportSize({width,height:width===390?844:720})
  async function lab(section:string,id:string,steps:string,result:string){
    await page.goto('/read/chapter_stack_and_queue/'+section+'#'+id+'-right@0')
    const root=page.locator('.book-leaf[aria-hidden=false] .'+id+'-right')
    await expect(root).toBeVisible()
    for(const step of steps.split(' '))await root.locator('[data-field-key='+step+']').click({timeout:4500})
    await expect(root).toContainText(result)
    expect(await root.evaluate(el=>Math.max(el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth))).toBeLessThan(4)
    await root.locator('[data-field-key=reset]').click()
    await expect(root).not.toContainText(result)
  }
  await lab('stack','repair','work work work undo undo redo','已重做「清理镜头」')
  await lab('stack','repair','work undo work','重做栈已清空')
  await lab('queue','docking','push','C 写入下标 0')
  await lab('queue','docking','push push push push push','队列已满')
  await lab('queue','docking','pop pop pop','队列为空')
  await lab('deque','conveyor','tail tail last','偏离目标')
  await lab('deque','conveyor','head tail first last','偏离目标')
  await lab('deque','conveyor','tail head last last last first','调度成功')
})
