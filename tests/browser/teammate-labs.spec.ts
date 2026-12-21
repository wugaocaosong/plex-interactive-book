import {test,expect,type Page} from '@playwright/test';
import {readFileSync} from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
const lab='/read/unit/lab/';
async function mode(page:Page,mode:'flip'|'study'){
 await page.addInitScript(mode=>localStorage.setItem('plex:preferences',JSON.stringify({mode,fontSize:18,lineHeight:1.8,theme:'light',width:'standard',split:40})),mode);
}
async function ready(page:Page,mode:'flip'|'study'){
 if(mode==='flip')await expect(page.locator('.book-holder')).not.toHaveClass(/loading/);
 else await expect(page.locator('.study-reader')).toBeVisible();
}
async function records(page:Page){return page.evaluate(()=>new Promise<any[]>((resolve,reject)=>{const r=indexedDB.open('plex-learning',1);r.onsuccess=()=>{const d=r.result,q=d.transaction('records').objectStore('records').getAll();q.onsuccess=()=>{resolve(q.result);d.close()};q.onerror=()=>reject(q.error)};r.onerror=()=>reject(r.error)}));}
async function seed(page:Page,id:string,value:unknown){await page.evaluate(({id,value})=>new Promise<void>((resolve,reject)=>{const r=indexedDB.open('plex-learning',1);r.onsuccess=()=>{const d=r.result,t=d.transaction('records','readwrite');t.objectStore('records').put({id,value,updatedAt:new Date().toISOString()});t.oncomplete=()=>{d.close();resolve()};t.onerror=()=>reject(t.error)}}),{id,value});}
async function openCard(page:Page,slug:string,key:string){
 await page.goto(lab+slug);await ready(page,'study');
 const card=page.locator(`.study-reader .lab-editor[data-lab-key="${key}"]`);
 await expect(card.locator('.lab-editor-code')).toBeVisible()
 return card
}
for(const width of [390,820,1440])for(const reading of ['flip','study'] as const)test(`teammate lab levels and editor ${width} ${reading}`,async({page})=>{
 await page.setViewportSize({width,height:1000});await mode(page,reading);await page.goto(lab+'graph');await ready(page,reading);
 const root=page.locator(reading==='flip'?'.book-host':'.study-reader');
 await root.locator('[data-lab-level="advanced"]:visible').first().click();
 const source=page.locator(reading==='flip'?'.source-stage':'.study-article').first();
 await expect(source.locator('[data-level="basic"]')).toHaveCount(0);await expect(source.locator('[data-level="advanced"]')).not.toHaveCount(0);
 await root.locator('[data-lab-level="basic"]:visible').first().click();
 if(reading==='flip'){await page.evaluate(()=>location.hash='blk-lab-graph-008@0');}
 const area=root.locator('.lab-editor[data-lab-key="lab-graph-b1"]:visible .lab-editor-code')
 await area.fill('print("saved draft")')
 await area.blur()
 await expect.poll(async()=> (await records(page)).find(r=>r.id==='draft:lab-editor:lab-graph-b1')?.value.code).toBe('print("saved draft")')
 await page.reload();await ready(page,reading)
 await expect(area).toHaveValue('print("saved draft")')
 await page.screenshot({path:`output/teammate/lab-${width}-${reading}.png`});
});

test('all basic cards run in actual Pyodide; errors, reset, stop and timeout persist honestly',async({page})=>{
 test.setTimeout(300000);await mode(page,'study');
 const cards=[['graph','lab-graph-b1','总站'],['graph','lab-graph-b2','边数 = 10'],['traversal','lab-traversal-b1','4 跳'],['sort-search','lab-sort-b1','12, 9, 8'],['sort-search','lab-sort-b2','应为 -1'],['dispatch','lab-dispatch-b1','0, 4, 2, 7'],['report','lab-report-full','配送顺序建议']];
 for(const [slug,key,text] of cards){
   const card=await openCard(page,slug,key)
   await card.locator('.lab-editor-run').click()
   await expect(card.locator('.lab-editor-status')).toHaveText('运行完成',{timeout:95000})
   await expect(card.locator('.lab-editor-out')).toContainText(text)
   await expect(card.locator('.lab-editor-run')).toBeEnabled()
   await page.reload()
   await expect(card.locator('.lab-editor-status')).toContainText('最近运行完成')
 }
 const card=await openCard(page,'graph','lab-graph-b1')
 const editor=card.locator('.lab-editor-code'),run=card.locator('.lab-editor-run')
 const initial=await editor.inputValue()
 await editor.fill('raise ValueError("LAB_ERROR")');await run.click()
 await expect(card.locator('.lab-editor-out')).toContainText('LAB_ERROR',{timeout:95000})
 await page.reload();await expect(card.locator('.lab-editor-status')).toContainText('运行出错')
 await card.locator('[data-action="lab-reset"]').click();await expect(editor).toHaveValue(initial)
 await editor.fill('while True: pass');await run.click()
 await expect(card.locator('.lab-editor-out')).toContainText('运行超过 15 秒',{timeout:115000})
 await run.click();await card.locator('[data-action="lab-stop"]').click()
 await expect(card.locator('.lab-editor-status')).toHaveText('已停止')
 await page.reload();await expect(card.locator('.lab-editor-status')).toContainText('未计为完成')
});

test('legacy lab draft migrates, backup restores it and accounts remain isolated',async({page,browser})=>{
 await mode(page,'study');await page.goto(lab+'graph');await ready(page,'study');
 await seed(page,'draft:lab-editor:lab-graph-b1',{code:'print("legacy teammate draft")'});
 await openCard(page,'graph','lab-graph-b1');await expect(page.locator('.study-reader [data-lab-key="lab-graph-b1"] .lab-editor-code')).toHaveValue('print("legacy teammate draft")');
 await seed(page,'lab-run:lab-graph-b1',{key:'lab-graph-b1',state:'done',codeVersion:'test',updatedAt:new Date().toISOString()});
 await page.locator('.reader-rail-left').getByText('我的笔记').click();const downloaded=page.waitForEvent('download');await page.getByRole('button',{name:'导出全部学习备份'}).click();const buffer=readFileSync((await (await downloaded).path())!);const backup=JSON.parse(buffer.toString());expect(backup.records.some((r:any)=>r.id==='draft:lab-editor:lab-graph-b1')).toBeTruthy();expect(backup.records.some((r:any)=>r.id==='lab-run:lab-graph-b1')).toBeTruthy();
 const context=await browser.newContext();const restored=await context.newPage();await mode(restored,'study');await restored.goto(new URL(lab+'graph',page.url()).href);await ready(restored,'study');await restored.locator('.reader-rail-left').getByText('我的笔记').click();await restored.locator('input[type=file]').setInputFiles({name:'backup.json',mimeType:'application/json',buffer});await restored.getByRole('button',{name:'确认导入',exact:true}).click();await expect(restored.locator('.backup-preview')).toHaveCount(0);await restored.reload();await ready(restored,'study');await expect(restored.locator('.study-reader [data-lab-key="lab-graph-b1"] .lab-editor-status')).toContainText('最近运行完成');await context.close();
 await page.evaluate(()=>{sessionStorage.setItem('plex-account',JSON.stringify({id:936}));localStorage.setItem('plex:user:936:preferences',JSON.stringify({mode:'study'}));});await openCard(page,'graph','lab-graph-b1');await expect(page.locator('.study-reader [data-lab-key="lab-graph-b1"] .lab-editor-code')).not.toHaveValue(/legacy teammate draft/);await expect(page.locator('.study-reader [data-lab-key="lab-graph-b1"] .lab-editor-status')).toContainText('就绪');
 await page.evaluate(()=>sessionStorage.removeItem('plex-account'));await openCard(page,'graph','lab-graph-b1');await expect(page.locator('.study-reader [data-lab-key="lab-graph-b1"] .lab-editor-code')).toHaveValue('print("legacy teammate draft")');
});

test('reader preferences, explorer entry and supplementary glossary retain the current UI',async({page})=>{
 await mode(page,'study');await page.goto('/read/chapter_graph/graph');await ready(page,'study');await expect(page.locator('.study-reader .explorer-card')).toContainText('本章探险路线');await page.locator('.study-reader .explorer-go').click();await expect(page).toHaveURL(/graph_operations/);
 await page.locator('.bottom-navigation [aria-label="设置"]').click();await page.getByRole('button',{name:'阅读设置',exact:true}).click();await page.getByRole('button',{name:'衬线 · 书卷',exact:true}).click();await page.getByRole('button',{name:'沉浸阅读',exact:true}).click();await page.getByRole('button',{name:'关闭',exact:true}).click();await expect(page.locator('.bottom-navigation')).toBeHidden();await expect(page.getByRole('button',{name:'退出沉浸阅读',exact:true})).toBeVisible();await page.reload();await ready(page,'study');await expect(page.locator('.reader')).toHaveAttribute('data-font','serif');await page.getByRole('button',{name:'退出沉浸阅读',exact:true}).click();await expect(page.locator('.bottom-navigation')).toBeVisible();
 await page.goto(lab+'graph');await ready(page,'study');const axe=await new AxeBuilder({page}).include('.study-reader').analyze();expect(axe.violations).toEqual([]);
});
