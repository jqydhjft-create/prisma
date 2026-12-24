// Run against the built files under the repository's actual Pages prefix.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { preview } from 'vite'

const base = '/prisma/'
const host = '127.0.0.1'
const server = await preview({ base, preview: { host, port: 4179, open: false } })
const url = 'http://' + host + ':' + server.httpServer.address().port + base
const errors = []
const browser = await chromium.launch({
  channel:
    process.env.BROWSER_CHANNEL ||
    (process.platform === 'win32' && !existsSync(chromium.executablePath()) ? 'msedge' : undefined),
  args: process.env.CI ? ['--enable-unsafe-swiftshader'] : [],
})
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 820 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(15000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push([r.status(), r.url()])
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const select = (s) => page.locator(s)
  const btn = (name) => page.getByRole('button', { name, exact: true })
  const text = (s) => page.getByText(s, { exact: true })
  const close = async () => {
    await btn('关闭作品').click()
    await select('dialog').waitFor({ state: 'detached' })
  }
  await page.goto(url)
  await select('.viewer-tools').waitFor()
  const display = select('.display-model canvas')
  const before = await display.screenshot()
  await display.press('ArrowRight')
  assert(!before.equals(await display.screenshot()))
  await btn('线框模式').click()
  await btn('实体模式').click()
  await btn('头显视角复位').click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    select('.actions a[download]').click(),
  ])
  assert.equal(
    readFileSync(await download.path())
      .subarray(0, 4)
      .toString(),
    '%PDF',
  )
  assert.equal(await select('a[href^="mailto:"]').first().getAttribute('href'), 'mailto:3302688297@qq.com')
  await text('查看作品').click()
  assert.equal(await select('.project').count(), 3)
  await btn('空间交互').click()
  assert.equal(await select('.project').count(), 2)
  await select('.project').first().click()
  await select('.lunar-nav').waitFor()
  for (const i of [1, 2, 1, 3]) await select('.lunar-nav button').nth(i).click()
  assert.match(await select('.lunar-info').innerText(), /3\/3/)
  await btn('重置探索').click()
  assert.match(await select('.lunar-info').innerText(), /0\/3/)
  await btn('实现说明').click()
  await text('技术实现').waitFor()
  await btn('返回体验').click()
  await btn('放大').click()
  await page.keyboard.press('Escape')
  await select('dialog:not(.large)').waitFor()
  await close()
  await select('.project').last().click()
  for (let i = 0; i < 4; i++) await select('.assembly-next').click()
  await text('镜头装配完成').waitFor()
  await btn('撤销上一步').click()
  await text('3 / 4').waitFor()
  await btn('重新开始').click()
  await text('0 / 4').waitFor()
  await close()
  await btn('实时渲染').click()
  await select('.project').click()
  await btn('扰动').click()
  await select('.particle-field input').first().press('Home')
  await text('5 万').waitFor()
  await btn('暂停动画').click()
  await text('已暂停').waitFor()
  await btn('重置星云').click()
  await text('30 万').waitFor()
  await close()
  await btn('应用开发').click()
  assert.equal(await select('.archive a').count(), 4)
  await select('.archive a[href^="#notes/"]').click()
  await page.getByRole('heading', { level: 1, name: /图生视频/ }).waitFor()
  await text('返回笔记列表').first().click()
  await page.waitForURL(url + '#notes')
  await select('.toggle').click()
  const articles = await select('.rows a').evaluateAll((links) =>
    links.map((a) => [a.href, a.querySelector('h3').textContent]),
  )
  assert.equal(articles.length, 7)
  for (const [href, heading] of articles) {
    await page.goto(href)
    await page.getByRole('heading', { level: 1, name: heading, exact: true }).waitFor()
  }
  await page.goto(url + '#notes/assembly-projection')
  await text('体验镜头装配训练').click()
  await select('.assembly-lab canvas').waitFor()
  await close()
  await page.waitForURL(url + '#notes/assembly-projection')
  console.log('Desktop: header, download, project filters, three demos and seven notes passed.')
  const mobile = await browser.newPage({
    viewport: { width: 375, height: 812 },
    isMobile: true,
    hasTouch: true,
  })
  mobile.on('pageerror', (e) => errors.push(e.message))
  await mobile.goto(url)
  await mobile.getByRole('button', { name: '展开导航' }).tap()
  await mobile.getByRole('link', { name: '精选作品' }).tap()
  assert(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  for (const [name, scene] of [
    ['lunar', '.lunar-nav'],
    ['assembly', '.assembly-tools'],
    ['particles', '.particle-controls'],
  ]) {
    await mobile.goto(url + '#works/' + name)
    const box = await mobile.locator(scene).boundingBox()
    assert(box && box.x >= 0 && box.x + box.width <= 375 && box.y + box.height <= 812, name)
    await mobile.getByRole('button', { name: '关闭作品' }).tap()
  }
  console.log('Mobile: navigation and direct links passed.')
  await mobile.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : get.call(this, type, ...args)
    }
  })
  await mobile.goto(url)
  await mobile.reload()
  await mobile.locator('.display-model img').waitFor()
  await mobile.waitForLoadState('networkidle')
  assert(await mobile.locator('.display-model img').evaluate((img) => img.naturalWidth > 400))
  await mobile.locator('.project').first().tap()
  await mobile.getByText(/无法加载月面场景/).waitFor()
  await mobile.getByRole('button', { name: '实现说明' }).tap()
  await mobile.locator('.lab-copy').waitFor()
  console.log('WebGL fallback and project details passed.')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
