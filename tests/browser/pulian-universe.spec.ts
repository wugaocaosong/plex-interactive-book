import { test, expect } from '@playwright/test'

for (const [width, height] of [[1440, 850], [390, 844], [320, 568], [844, 390]]) {
  test(`four destinations and return from the shelf at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const errors: string[] = []
    page.on('pageerror', err => errors.push(err.message))
    const external: string[] = []
    page.on('request', req => {
      if (req.url().startsWith('https:')) external.push(req.url())
    })
    await page.goto('/')
    await expect(page.getByRole('heading', {name:'谱联宇宙'})).toBeVisible()
    const map = page.getByRole('navigation', { name: '星系导航' })
    await expect(map.locator('.destination')).toHaveCount(4)
    const link = map.getByRole('link', {name:/LINK/})
    await expect(link).toHaveAttribute('href','https://link.wuyeni.cn/')
    await expect(link).toHaveAttribute('rel','noopener noreferrer')
    for (const node of await map.locator('.destination strong, .destination i, .jump').all()) {
      expect(await node.evaluate(el => {
        const {x, y, width, height} = el.getBoundingClientRect()
        return el.closest('.destination') === document.elementFromPoint(x + width/2, y + height/2)?.closest('.destination')
      })).toBeTruthy()
    }
    const omnia = map.getByRole('link', {name:/Omnia/})
    await expect(omnia).toHaveAttribute('href','https://omnia.wuyeni.cn/')
    await expect(map.locator('.destination strong')).toHaveText(['星轨书库','LINK 星系','PLEX 编程星系','Omnia 万象志'])
    await expect(omnia).toHaveAttribute('rel','noopener noreferrer')
    await expect(omnia).not.toContainText('筹备中')
    expect(external).toEqual([])
    await map.getByRole('link', {name:/星轨书库/}).click()
    await expect(page.locator('.planet-0')).toBeEnabled()
    await expect(page.locator('.library-index li')).toHaveCount(7)
    await page.getByRole('link', {name:/谱联宇宙/}).click()
    await expect(map).toBeVisible()
    expect(errors).toEqual([])
  })
}

test('PLEX only offers the HTTPS link after an explicit successful connection', async ({page}) => {
  const endpoint = 'https://106.15.77.40/'
  await page.route(endpoint, route => route.abort('connectionfailed'))
  await page.goto('/')
  await page.getByRole('button',{name:/PLEX 编程/}).click()
  const panel = page.getByRole('dialog')
  await expect(panel).toContainText('暂时无法安全连接')
  await expect(panel.getByRole('link')).toHaveCount(0)
  await page.route(endpoint, route => route.fulfill({status:200}))
  await panel.getByRole('button',{name:'重试'}).click()
  await expect(panel.getByRole('link')).toHaveAttribute('href',endpoint)
  await panel.getByRole('button',{name:'返回星图'}).click()
  await expect(panel).toBeHidden()
})

test('flight can be cancelled and skipped, with accessible navigation',async({page})=>{
  await page.goto('/')
  const map=page.locator('.pulian-universe')
  await expect(map).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(map.locator('.book')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(map.locator('.pulian-flight')).toContainText('星轨书库')
  await page.keyboard.press('Escape')
  await expect(map.locator('.pulian-flight')).toHaveCount(0)
  await page.waitForTimeout(1250)
  await expect(map).toBeVisible()
  await page.keyboard.press('Enter')
  await page.getByRole('button',{name:'跳过'}).click()
  await expect(page.locator('.planet-0')).toBeEnabled()
})

test('the handbook companion watches the name and covers for both password fields',async({page})=>{
  await page.addInitScript(()=>Object.assign(window,{__PID_LOCAL__:true}))
  await page.route('**/__pid/me',route=>route.fulfill({json:{user:null,roots:{}}}))
  await page.goto('/')
  await page.locator('.pid-open').click()
  const robot=page.locator('.greeter .handbook-robot')
  const username=page.locator('[autocomplete=username]')
  await username.fill('test')
  await expect(robot).toHaveAttribute('data-state','watch')
  await page.locator('[autocomplete=current-password]').focus()
  await expect(robot).toHaveAttribute('data-state','cover')
  await page.getByRole('button',{name:'显示密码'}).click()
  await username.focus()
  await expect(robot).toHaveAttribute('data-state','cover')
  await page.getByRole('button',{name:'隐藏密码'}).click()
  await expect(robot).not.toHaveAttribute('data-state','cover')
  await page.locator('.toggle').click()
  await page.locator('[autocomplete=new-password]').fill('example-test')
  await expect(robot).toHaveAttribute('data-state','cover')
  await page.keyboard.press('Escape')
  await expect(page.locator('.greeter')).toHaveCount(0)
})
