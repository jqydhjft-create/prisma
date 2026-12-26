// Run against the built files under the repository's actual Pages prefix.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { preview } from 'vite'

const base = '/prisma/'
const host = '127.0.0.1'
const portable = process.argv.includes('--offline')
const server = portable
  ? null
  : await preview({
      base,
      build: { outDir: process.env.PREVIEW_DIR || 'dist' },
      preview: { host, port: 4179, open: false },
    })
const url = portable
  ? pathToFileURL(process.env.PORTABLE_FILE || 'offline/Lvsi-XR.html').href
  : 'http://' + host + ':' + server.httpServer.address().port + base
const { profile, revision, email } = JSON.parse(readFileSync('src/data/public-links.json', 'utf8'))
assert.match(revision, /^[0-9a-f]{40}$/)
const errors = []
const browser = await chromium.launch({
  channel:
    process.env.BROWSER_CHANNEL ||
    (process.platform === 'win32' && !existsSync(chromium.executablePath()) ? 'msedge' : undefined),
  args: process.env.CI ? ['--enable-unsafe-swiftshader'] : [],
})
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 820 }, reducedMotion: 'reduce' })
  if (portable) await page.context().setOffline(true)
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (value) => {
          window.testShare = value
        },
      },
    })
  })
  // CPU-only runners can take longer to compile a new WebGL shader variant.
  page.setDefaultTimeout(process.env.CI ? 45000 : 15000)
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
  await page.goto(url + '#archive')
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
  assert.equal(await select('a[href^="mailto:"]').first().getAttribute('href'), 'mailto:' + email)
  assert.equal(download.suggestedFilename(), 'Lvsi-XR.pdf')
  await text('查看作品').click()
  assert.equal(await select('.project').count(), 5)
  assert.equal(
    await select('.project img').evaluateAll((list) =>
      list.every((el) => el.complete && el.naturalWidth > 400),
    ),
    true,
  )
  await btn('三维美术').click()
  assert.equal(await select('.project').count(), 2)
  await select('.project[href="#works/jet"]').click()
  const jet = select('.vx canvas')
  await select('.vx-dock').waitFor()
  const filmMode=btn('电影光效')
  assert.equal(await filmMode.getAttribute('aria-pressed'), 'true')
  const filmShot=await jet.screenshot()
  await filmMode.click()
  assert.equal(await filmMode.getAttribute('aria-pressed'), 'false')
  assert(!filmShot.equals(await jet.screenshot()), 'Lighting should change a frozen shot')
  await jet.press('l')
  assert.equal(await filmMode.getAttribute('aria-pressed'), 'true')
  await btn('尾喷口').click()
  const throttle = select('.vx-power input')
  await throttle.press('Home')
  assert.equal(await throttle.inputValue(), '0')
  const off = await jet.screenshot()
  await throttle.press('End')
  assert.equal(await throttle.inputValue(), '100')
  assert(!off.equals(await jet.screenshot()), 'Power should alter the jet picture')
  await btn('剖视').click()
  const flow = btn('气流示意')
  assert.equal(await flow.getAttribute('aria-pressed'), 'true')
  await flow.click()
  assert.equal(await flow.getAttribute('aria-pressed'), 'false')
  await flow.click()
  await btn('播放转子动画').click()
  await btn('暂停转子动画').click()
  await btn('播放转子动画').waitFor()
  await jet.press('e')
  await btn('组装').waitFor()
  for (const name of ['进气罩', '风扇', '压气机', '燃烧室', '涡轮', '喷口']) {
    await btn(name).click()
    assert.equal(await btn(name).getAttribute('aria-pressed'), 'true')
    assert((await select('.vx-bottom p').innerText()).length > 8)
  }
  await jet.press('w')
  assert(await filmMode.isDisabled())
  assert.equal(await select('.vx-actions button[aria-label="线框模式"]').getAttribute('aria-pressed'), 'true')
  await jet.press('Home')
  await btn('单独查看压气机').click()
  await btn('组装').click()
  await btn('自动演示').click()
  await btn('结束演示').waitFor()
  await jet.press('ArrowRight')
  await btn('自动演示').waitFor()
  await btn('播放转子动画').waitFor()
  assert.equal(await throttle.inputValue(), '100', 'Stop restores the original throttle')

  async function gallery(id, slug) {
    await btn('复制 GitHub 项目链接').click()
    assert.equal(
      await page.evaluate(() => window.testShare),
      profile + '/prisma/blob/' + revision + '/src/labs/' + id + '/README.md',
    )
    await btn('实现说明').click()
    assert.equal(
      await select('.lab-source').getAttribute('href'),
      profile + '/prisma/tree/' + revision + '/src/labs/' + id,
    )
    assert.equal(await select('.lab-gallery div button').count(), id==='jet'?6:5)
    for (const thumb of await select('.lab-gallery div button').all()) {
      await thumb.click()
      assert.equal(await thumb.getAttribute('title'), await select('.lab-gallery figcaption').innerText())
      await select('.lab-gallery a img').evaluate((img) => img.decode())
    }
    const play = select('.lab-play')
    const playable = await page.evaluate(() =>
      document.createElement('video').canPlayType('video/mp4; codecs="avc1.64001f"'),
    )
    await play.click()
    if (playable) {
      const video = await select('video').getAttribute('src')
      if (portable) assert.match(video, /^blob:/)
      else assert.equal(video, './works/' + id + '.mp4')
      await page.waitForFunction(() => document.querySelector('video')?.currentTime > 0)
      const seconds = await select('video').evaluate((v) => v.duration)
      assert(Math.abs(seconds - (id === 'jet' ? 23 : 24)) < 0.15)
    }
    await play.click()
    assert.equal(await select('.lab-note').getAttribute('href'), '#notes/' + slug)
    await btn('返回体验').click()
  }
  await gallery('jet', 'vx-07-breakdown')
  await close()
  await select('.project[href="#works/island"]').click()
  await select('.isle-actions').waitFor()
  const islandHint = select('.isle-bottom [role="status"]')
  const step = async (name) => {
    await btn(name).click()
    await select('.isle-route button:enabled').first().waitFor({ timeout: 30000 })
  }
  await btn('手动行走').click()
  const manualCanvas = select('.isle canvas')
  const fromPier = await manualCanvas.screenshot()
  await manualCanvas.focus()
  await page.keyboard.down('w')
  try {
    // Wait for rendered frames rather than assuming a fixed CPU/GPU speed.
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
        }),
    )
  } finally {
    await page.keyboard.up('w')
  }
  assert(!fromPier.equals(await manualCanvas.screenshot()), 'W should move the keeper away from the dock')
  await btn('自动寻路').click()
  await btn('点亮灯塔').click()
  assert.match(await islandHint.innerText(), /尚未放下/)
  await btn('灰盒').click()
  assert.match(await select('.isle-key').innerText(), /未接通/)
  await step('放下吊桥')
  assert.match(await select('.isle-key').innerText(), /已接通/)
  await btn('点亮灯塔').click()
  assert.match(await islandHint.innerText(), /还缺灯油/)
  await btn('实景').click()
  await btn('跟随角色').click()
  await step('取灯油')
  await step('点亮灯塔')
  assert.match(await islandHint.innerText(), /灯塔已点亮/)
  assert.equal(await btn('切换昼夜').getAttribute('aria-pressed'), 'true')
  await btn('切换昼夜').click()
  await btn('重新出发').click()
  assert.match(await select('.isle-goal').innerText(), /0 \/ 3/)
  await step('前往渔村')
  await step('前往风车')
  await step('前往灯塔')
  assert.match(await select('.isle-goal').innerText(), /3 \/ 3/)
  await btn('手动行走').click()
  assert.match(await select('.isle-help p').innerText(), /引航完成/)
  await btn('自动寻路').click()
  await gallery('island', 'tidewatch-layout')
  await close()
  console.log('Three-dimensional art: controls, six modules, both routes, dusk and galleries passed.')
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
  assert.equal(articles.length, 9)
  for (const [href, heading] of articles) {
    await page.goto(href)
    await page.getByRole('heading', { level: 1, name: heading, exact: true }).waitFor()
  }
  for (const [slug, lab] of [
    ['vx-07-breakdown', 'jet'],
    ['tidewatch-layout', 'island'],
  ]) {
    console.log('Reviewing article', slug)
    await page.goto(url + '#notes/' + slug)
    const figures = select('article figure img')
    await figures.first().waitFor()
    for (const img of await figures.all()) {
      await img.scrollIntoViewIfNeeded()
      await page.waitForFunction((el) => el.complete && el.naturalWidth > 400, await img.elementHandle())
    }
    await select('article a[href="#works/' + lab + '"]').click()
    await btn('实现说明').click()
    await select('.lab-note').click()
    await page.waitForURL(url + '#notes/' + slug)
    await select('article h1').waitFor()
  }
  await page.goto(url + '#notes/assembly-projection')
  await text('体验镜头装配训练').click()
  await select('.assembly-lab canvas').waitFor()
  await close()
  await page.waitForURL(url + '#notes/assembly-projection')
  console.log('Desktop: header, download, project filters, five demos and nine notes passed.')
  const mobile = await browser.newPage({
    viewport: { width: 375, height: 812 },
    isMobile: true,
    hasTouch: true,
  })
  if (portable) await mobile.context().setOffline(true)
  mobile.on('pageerror', (e) => errors.push(e.message))
  await mobile.goto(url + '#archive')
  await mobile.getByRole('button', { name: '展开导航' }).tap()
  await mobile.getByRole('link', { name: '精选作品' }).tap()
  assert(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  for (const [name, scene] of [
    ['jet', '.vx-dock'],
    ['island', '.isle-bottom'],
    ['lunar', '.lunar-nav'],
    ['assembly', '.assembly-tools'],
    ['particles', '.particle-controls'],
  ]) {
    await mobile.goto(url + '#works/' + name)
    const box = await mobile.locator(scene).boundingBox()
    assert(box && box.x >= 0 && box.x + box.width <= 375 && box.y + box.height <= 812, name)
    if (name === 'jet') {
      await mobile.locator('.vx-switch').tap()
      const expanded = await mobile.locator('.vx-dock').boundingBox()
      assert(expanded.x >= 0 && expanded.x + expanded.width <= 375)
      await mobile.getByRole('button', { name: '燃烧室', exact: true }).tap()
      await mobile.locator('.vx-switch').tap()
    }
    if (name === 'island') {
      await mobile.getByRole('button', { name: '手动行走', exact: true }).tap()
      const stick = mobile.locator('.isle-stick')
      const bounds = await stick.boundingBox()
      assert(bounds.x >= 0 && bounds.y + bounds.height < 812)
      await stick.tap({ position: { x: 39, y: 12 } })
      await mobile.getByRole('button', { name: '自动寻路', exact: true }).tap()
      await mobile.getByRole('button', { name: '灰盒', exact: true }).tap()
      await mobile.locator('.isle-key').waitFor()
    }
    await mobile.getByRole('button', { name: '关闭作品' }).tap()
  }
  console.log('Mobile: navigation and direct links passed.')
  await mobile.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : get.call(this, type, ...args)
    }
  })
  await mobile.goto(url + '#archive')
  await mobile.reload()
  await mobile.locator('.display-model img').waitFor()
  await mobile.waitForLoadState('networkidle')
  assert(await mobile.locator('.display-model img').evaluate((img) => img.naturalWidth > 400))
  for (const name of ['jet', 'island']) {
    await mobile.goto(url + '#works/' + name)
    await mobile.locator('.lab-fallback video').waitFor()
    const poster = await mobile.locator('.lab-fallback video').getAttribute('poster')
    if (portable) assert.match(poster, /^blob:/)
    else assert.equal(poster, './works/' + name + '.webp')
    await mobile.getByRole('button', { name: '实现说明' }).tap()
    await mobile.locator('.lab-gallery a img').waitFor()
    await mobile.getByRole('button', { name: '关闭作品' }).tap()
  }
  await mobile.locator('.project[href="#works/lunar"]').tap()
  await mobile.getByText(/无法加载月面场景/).waitFor()
  await mobile.getByRole('button', { name: '实现说明' }).tap()
  await mobile.locator('.lab-copy').waitFor()
  console.log('WebGL fallback and project details passed.')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server?.close()
}
