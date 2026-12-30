// Creates one disposable student through the real form. No mock responses, traces or saved credentials.
import { chromium } from '@playwright/test'
import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'

const official = 'https://genius.wuyeni.cn'
const args = process.argv.slice(2)
const live = args.length === 2 && args[0] === '--live' && args[1] === official
if (args.length && !live) throw Error('Expected no arguments for the local fixture, or --live ' + official)
const base = live ? official : 'http://127.0.0.1:5199'
const username = 'plexqa' + randomBytes(8).toString('hex')
const password = 'Qa9!' + randomBytes(18).toString('base64url')
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  headless: true, args: ['--enable-unsafe-swiftshader']
})
let step = 'open sign-in'
try {
  const page = await browser.newPage({
    baseURL: base, viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce',
    serviceWorkers: 'block'
  })
  page.setDefaultTimeout(25000)
  await page.route('**/*', route => {
    const { origin, protocol } = new URL(route.request().url())
    return origin === base || !['http:', 'https:'].includes(protocol)
      ? route.continue() : route.abort()
  })
  const go = async path => page.goto(path, { waitUntil: 'domcontentloaded' })
  const error = page.locator('form [role=alert]')
  const toggle = page.locator('form button.link')
  const cover = page.locator('.pulian-universe .destination.book').first()
  const logout = page.getByRole('button', { name: '退出账号', exact: true })
  const sessionCookie = async () => (await page.context().cookies(base))
    .find(c => c.name === 'plex_book_session')
  async function submit(action, secret, expectedStatus, notice) {
    await page.locator('form input[autocomplete=username]').fill(username)
    await page.locator('form input[type=password]').fill(secret)
    const [res] = await Promise.all([
      page.waitForResponse(r => r.url() === base + '/__plex/' + action && r.request().method() === 'POST'),
      page.locator('form button.primary').click()
    ])
    if (!expectedStatus.includes(res.status())) throw Error('Unexpected HTTP ' + res.status())
    if (notice) {
      await error.waitFor()
      assert.match(await error.innerText(), notice)
      assert.equal(new URL(page.url()).pathname, '/sign-in')
      assert.ok(!await sessionCookie())
      return
    }
    step = action + ' redirect to textbook'
    await page.waitForURL(base + '/', { waitUntil: 'domcontentloaded' })
    await cover.waitFor()
    step = action + ' verify student account'
    const user = await page.evaluate(() => JSON.parse(sessionStorage.getItem('plex-account')))
    assert.equal(user.role, 'student')
    assert.equal(user.username, username)
    const cookie = await sessionCookie()
    assert.ok(cookie?.httpOnly && (!live || cookie.secure))
    return user.id
  }
  async function exitAndVerify() {
    const [result] = await Promise.all([
      page.waitForResponse(base + '/__plex/logout'), page.locator('.pid-open').click().then(()=>logout.click())
    ])
    assert.equal(result.status(), 200)
    await page.waitForURL(url => url.pathname === '/sign-in', { waitUntil: 'domcontentloaded' })
    assert.ok(!await sessionCookie())
    await go('/')
    await page.locator('.pid-open').click()
    await toggle.waitFor()
    assert.equal(new URL(page.url()).pathname, '/sign-in')
    assert.equal(await page.locator('.pid-open').innerText(),'登录')
  }
  console.log('Auth QA target', base, 'temporary username', username)
  await go('/sign-in')
  step = 'register with no email'
  await toggle.click()
  const uid = await submit('register', password, [200, 201])
  assert.ok(uid)
  console.log('PASS registration and automatic student sign-in')
  step = 'personal growth map'
  await page.getByRole('button',{name:'成长星图'}).click()
  await page.getByText('显示当前账号保存在此浏览器中的书库记录。').waitFor()
  assert.equal(await page.locator('.growth [role=alert]').count(),0)
  await page.getByRole('button',{name:'宇宙全景'}).click()
  step = 'refresh session'
  await page.reload({ waitUntil: 'domcontentloaded' })
  await cover.waitFor()
  await page.locator('.pid-open').waitFor()
  step = 'student management restriction'
  const management = await page.request.get(base + '/manage', { maxRedirects: 0 })
  assert.equal(management.status(), 403)
  console.log('PASS reload and management restriction')
  step = 'first sign-out and protected home'
  await exitAndVerify()
  console.log('PASS UI sign-out and protected home')
  step = 'duplicate registration'
  await toggle.click()
  await submit('register', password, [400, 409], /已被使用|已存在|已注册|已占用/)
  step = 'single incorrect password'
  await toggle.click()
  await submit('login', password + 'x', [401], /不正确|错误|不匹配/)
  console.log('PASS duplicate registration and incorrect password feedback')
  step = 'sign back into the same account'
  assert.equal(await submit('login', password, [200]), uid)
  step = 'second sign-out and protected home'
  await exitAndVerify()
  console.log('PASS same student re-entry and second UI sign-out')
} catch (err) {
  // Do not print Playwright call logs, password inputs, response bodies or cookies.
  const status = /^Unexpected HTTP \d+$/.test(err.message) ? err.message : err.name
  const frame = err.stack?.split('\n').find(line => line.includes('check-auth-release.mjs:'))?.match(/mjs:(\d+)/)
  console.error('FAIL', step, status, frame ? 'line ' + frame[1] : '')
  process.exitCode = 1
} finally {
  await browser.close()
}
