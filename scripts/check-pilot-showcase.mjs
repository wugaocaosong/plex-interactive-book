// Run against the local, access-controlled PLEX preview. No student activity is submitted.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chromium } from '@playwright/test'

const base = process.env.PLEX_TEST_URL || 'http://127.0.0.1:5190'
const out = 'output/p26'
const labs = [
  [6, 'chapter_hashing/hash_collision', '.dc-berth'],
  [7, 'chapter_tree/binary_search_tree', '.w-cabin'],
  [13, 'chapter_backtracking/n_queens_problem', '[data-voyage-act="queen-0"]'],
  [14, 'chapter_dynamic_programming/knapsack_problem', '[data-voyage-act="load-1"]'],
  [4, 'chapter_array_and_linkedlist/josephus', '.ring-paper'],
]
const report = { clicked: [], keys: [], errors: [] }
fs.mkdirSync(out, { recursive: true })
const installed = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || (fs.existsSync(installed) ? installed : undefined),
})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
page.setDefaultTimeout(15000)
// The demo account and its indexed data are used in an isolated context. Mask read events.
await page.route('**/api/v1/ebook/events', route => route.fulfill({ json: { code: 0, data: {} } }))
page.on('pageerror', err => report.errors.push(err.name))
const tab = page.locator('.pilot-tab')
const buttons = page.locator('button[data-pilot-lab]:visible')
const press = key => page.keyboard.press('Alt+Shift+' + key)
async function shot(label) {
  await page.mouse.move(1, 1)
  await page.evaluate(() => document.fonts.ready.then(() => true))
  await page.waitForTimeout(240)
  await page.screenshot({ path: out + '/' + label + '.png' })
}
async function verifyOpen() {
  await buttons.first().waitFor()
  assert.deepEqual(await buttons.evaluateAll(bs => bs.map(b => Number(b.dataset.pilotLab))), labs.map(([id]) => id))
}
async function verifyPage(index, via) {
  const [id, path, target] = labs[index]
  const kind = id === 4 ? 'ring' : 'voyage-' + id
  const route = '/read/' + path + '#paper-' + kind + '@0'
  await page.waitForURL(base + route, { waitUntil: 'domcontentloaded' })
  const spread = page.locator('.paper-ready.paper-' + kind + ':visible > .paper-live:not([inert])')
  await spread.locator(target).first().waitFor()
  await tab.waitFor()
  await buttons.first().waitFor({ state: 'hidden' })
  assert.ok((await tab.innerText()).includes((index + 1) + '/5'))
  if (id === 4) {
    assert.equal(await spread.locator('.voyage').count(), 0)
    const tools = spread.locator('.workbench-key')
    await tools.click()
    assert.equal(await spread.locator('.paper-advanced').getAttribute('aria-pressed'), 'false')
    await tools.click()
    await spread.locator('.workbench-drop').waitFor({state:'hidden'})
  } else {
    assert.equal(await spread.locator('[data-voyage-chapter="' + id + '"]').count(), 1)
  }
  assert.equal(page.url(), base + route)
  report[via === 'click' ? 'clicked' : 'keys'].push({ id, via, route })
  console.log(via, id, route)
}
let loggedIn = false
try {
  const { username, login, password } = JSON.parse(fs.readFileSync('output/p12-account.json', 'utf8'))
  assert.ok(username === 'GeniusPilot' && password, 'Missing local demonstration account')
  await page.goto(base + '/sign-in', { waitUntil: 'domcontentloaded' })
  assert.equal(await tab.count(), 0)
  const anonymous = await page.request.get(base + '/__plex/demo-records', { maxRedirects: 0 })
  report.anonymousStatus = anonymous.status()
  assert.equal(report.anonymousStatus, 401)
  await page.locator('[autocomplete=username]').fill(login || username)
  await page.locator('[type=password]').first().fill(password)
  await page.locator('.primary').click()
  await tab.waitFor({ timeout: 30000 })
  loggedIn = true
  await tab.click()
  await verifyOpen()
  await shot('pilot-home')
  assert.equal(await page.locator('.pilot-tools:visible').count(), 0)
  await page.locator('.pilot-warm').click()
  await page.locator('.pilot-warm').filter({ hasText: '已预加载' }).waitFor({timeout:30000})
  report.preloaded = true
  for (const i of labs.keys()) {
    await buttons.nth(i).hover()
    await page.locator('.pilot-print img').evaluate(img => img.decode())
    assert.equal(await page.locator('.pilot-caption b').innerText(), await buttons.nth(i).locator('b').innerText())
  }
  for (const i of labs.keys()) {
    if (i) {
      await tab.click()
      await verifyOpen()
    }
    await buttons.nth(i).click()
    await verifyPage(i, 'click')
    await shot('pilot-lab-' + labs[i][0])
  }
  for (const [key, index] of [['ArrowRight', 0], ['ArrowLeft', 4], ...labs.map((_, i) => ['Digit' + (i + 1), i])]) {
    await press(key)
    await verifyPage(index, key)
  }
  await press('KeyP')
  await verifyOpen()
  await shot('pilot-reader')
  await press('KeyP')
  await buttons.first().waitFor({ state: 'hidden' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(850)
  await tab.click()
  await verifyOpen()
  await shot('pilot-mobile')
  const bounds = await buttons.first().evaluate(el => {
    const panel = el.closest('section') || el.closest('.pilot')
    const r = panel.getBoundingClientRect()
    return { left: r.left, right: r.right, width: panel.clientWidth, scrollWidth: panel.scrollWidth, viewport: innerWidth }
  })
  report.mobile = bounds
  assert.ok(bounds.left >= -1 && bounds.right <= bounds.viewport + 1)
  assert.ok(bounds.scrollWidth <= bounds.width + 1)
  const stop = page.locator('.pilot-toggle[aria-pressed=true]')
  await stop.click()
  await page.locator('.pilot-toggle[aria-pressed=false]').waitFor()
  if (await buttons.first().isVisible()) await page.locator('.pilot-x').click()
  const here = page.url()
  await press('Digit1')
  await page.waitForTimeout(900)
  assert.equal(page.url(), here)
  report.exitStopsKeys = true
  assert.deepEqual(report.errors, [])
  console.log('PASS showcase', report.clicked.length, report.keys.length, report.mobile)
} catch (error) {
  process.exitCode = 1
  const msg = loggedIn ? error.message.slice(0, 480) : 'Local demo sign-in failed. Check the preview and test fixture.'
  report.errors.push(msg)
  console.error('FAIL', msg)
  if (loggedIn) await shot('pilot-failure').catch(() => {})
} finally {
  fs.writeFileSync(out + '/pilot-report.json', JSON.stringify(report, null, 2))
  await browser.close()
}
