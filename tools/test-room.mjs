import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { preview } from 'vite'

const offline = process.argv.includes('--offline')
const base = '/prisma/'
const server = offline
  ? null
  : await preview({ base, preview: { host: '127.0.0.1', port: 4186, open: false } })
const url = offline
  ? pathToFileURL(process.env.PORTABLE_FILE || 'offline/Lvsi-XR.html').href
  : 'http://127.0.0.1:' + server.httpServer.address().port + base
const browser = await chromium.launch({
  channel:
    process.env.BROWSER_CHANNEL ||
    (process.platform === 'win32' && !existsSync(chromium.executablePath()) ? 'msedge' : undefined),
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
const shot = (page, name) =>
  process.env.DESK_SHOTS
    ? page.screenshot({ path: process.env.DESK_SHOTS + '/' + name + '.jpg', quality: 91 })
    : undefined
async function create(options) {
  const page = await browser.newPage(options)
  if (offline) await page.context().setOffline(true)
  page.on('pageerror', (err) => {
    console.log('Error', err.message)
    errors.push(err.message)
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.log('Console error', m.text())
      errors.push(m.text())
    }
  })
  page.setDefaultTimeout(20000)
  return page
}
const item = (page, id) => page.locator('[data-item="' + id + '"]:not([aria-hidden="true"])')
const button = (page, name) => page.getByRole('button', { name, exact: true })
// Sample the real compositor animations at both turning points, independently
// of page load time or the speed of the WebGL renderer on the test machine.
async function checkHover(page, focus = false) {
  const sample = await page.evaluate((focus) => {
    const target = document.querySelector(focus ? '.ex-jet canvas' : '.desk-jet')
    const base = document.querySelector(focus ? '.jet-shadow' : '[data-item="jet"][aria-hidden="true"]')
    const animations = [...target.getAnimations(), ...base.getAnimations({ subtree: true })]
      .filter((a) => ['jet-hover', 'jet-shade'].includes(a.animationName))
    const playing = animations.every((a) => a.playState === 'running')
    const at = (progress) => {
      for (const a of animations) a.currentTime = progress * a.effect.getTiming().duration
      return {
        engine: target.getBoundingClientRect().top,
        base: base.getBoundingClientRect().top,
        opacity: +getComputedStyle(base, '::before').opacity,
      }
    }
    return { count: animations.length, playing, high: at(0), low: at(0.5) }
  }, focus)
  assert.equal(sample.count, focus ? 2 : 1)
  assert(sample.playing)
  const travel = sample.low.engine - sample.high.engine
  assert(focus ? travel > 15 && travel < 30 : travel > 4 && travel < 8)
  assert.equal(sample.high.base, sample.low.base)
  if (focus) assert(sample.low.opacity > sample.high.opacity)
}
async function checkFixedDesk(page) {
  const { width, height } = page.viewportSize()
  const backdrop = page.locator('.desk-depth > img:not(.desk-jet)')
  assert.equal(await backdrop.count(), 1)
  const before = await backdrop.boundingBox()
  const screen = await item(page, 'island').boundingBox()
  await page.mouse.move(screen.x + screen.width / 2, screen.y + screen.height / 2)
  await page.mouse.down()
  await page.mouse.move(width * .78, height * .83, { steps: 8 })
  await page.waitForTimeout(620)
  assert.deepEqual(await backdrop.boundingBox(), before)
  await page.mouse.up()
  assert.equal(await page.locator('.desk.zoomed').count(), 0)
  await page.mouse.move(width * .07, height * .12)
  await page.waitForTimeout(620)
  assert.deepEqual(await backdrop.boundingBox(), before)
}
async function checkSteam(page) {
  const steam = page.locator('.desk-steam')
  const rim = await steam.boundingBox()
  const desk = await page.locator('.desk-depth').boundingBox()
  assert(rim && Math.abs(rim.x + rim.width / 2 - desk.x - desk.width * 0.4177) < 1)
  assert(Math.abs(rim.y + rim.height - desk.y - desk.height * 0.5241) < 1)
  const wisp = steam.locator('svg').first()
  const first = await wisp.boundingBox()
  await page.waitForTimeout(240)
  assert.notDeepEqual(await wisp.boundingBox(), first)
  assert.equal(await steam.evaluate((node) => getComputedStyle(node).pointerEvents), 'none')
}
// Sample the diffuser on the uncropped camera plate. Verify the actual baked
// light, including the single-image path, independently of the UI label.
async function checkLamp(page, on) {
  const plate = page.locator('.desk-depth > img:not(.desk-jet)').last()
  const brightness = await plate.evaluate(async (image) => {
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const ctx = canvas.getContext('2d')
    ctx.drawImage(image, image.naturalWidth * 0.583 - 3, image.naturalHeight * 0.251 - 3, 6, 6, 0, 0, 1, 1)
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
    return (r + g + b) / 3
  })
  assert(on ? brightness > 185 : brightness < 145, 'Unexpected desk lamp brightness ' + brightness)
}
try {
  const page = await create({ viewport: { width: 1280, height: 800 } })
  await page.goto(url)
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(550)
  const resources = await page.evaluate(() =>
    performance.getEntriesByType('resource').map((r) => [r.name.split('/').pop(), r.encodedBodySize]),
  )
  console.log(
    'Desktop',
    resources,
    'Total',
    resources.reduce((sum, r) => sum + r[1], 0),
  )
  assert(resources.reduce((sum, r) => sum + r[1], 0) < 1000000, 'Keep compressed home assets under 1 MB')
  assert(!resources.some(([name]) => /three|\.glb|\.bin|^night|exhibit-|^aster-|^jet-|^vr-/.test(name)))
  if (!offline) {
    assert.equal(resources.filter(([name]) => name === 'day-base.webp').length, 1)
    assert(!resources.some(([name]) => /day-(room|desk)\.webp/.test(name)))
  }
  assert.equal(await page.locator('canvas').count(), 0)
  await checkHover(page)
  await checkSteam(page)
  await checkLamp(page, false)
  await shot(page, 'desk')
  await checkFixedDesk(page)
  await page.setViewportSize({ width: 639, height: 697 })
  await page.waitForTimeout(800)
  await checkFixedDesk(page)
  await checkSteam(page)
  await shot(page, 'narrow-tablet')
  await page.setViewportSize({ width: 1280, height: 800 })
  await button(page, '标出可互动的物件').click()
  // Projected camera lens is the only assembly target, even on a wide crop.
  assert.equal(await page.locator('[data-item="assembly"]').count(), 1)
  const camera = item(page, 'assembly')
  for (const [width, height] of [
    [1920, 1080],
    [2520, 1080],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(800)
    const rect = await camera.boundingBox()
    assert(rect && rect.y > 0 && rect.y + rect.height < height && rect.x > 0)
    const journal = await item(page, 'journal').boundingBox()
    assert(journal && journal.y + journal.height < height)
  }
  await camera.hover()
  await page.waitForTimeout(600)
  await shot(page, 'camera')
  const wall = await page.locator('.desk-depth').boundingBox()
  await page.mouse.click(wall.x + 0.645 * wall.width, wall.y + 0.155 * wall.height)
  assert.equal(await page.locator('.desk.zoomed').count(), 0)
  await camera.click()
  await page.locator('.lab-dialog.large .assembly-tools').waitFor()
  await page.keyboard.press('Escape')
  await item(page, 'particles').click()
  await page.locator('.lab-dialog.large .particle-controls').waitFor()
  await page.keyboard.press('Escape')
  await button(page, '标出可互动的物件').click()
  await item(page, 'note').hover()
  await page.waitForTimeout(550)
  await shot(page, 'hints')
  await item(page, 'note').click()
  await page.locator('.paper.note').waitFor()
  await page.waitForTimeout(750)
  await shot(page, 'paper')
  await page.keyboard.press('Escape')
  const jetBase = page.locator('[data-item="jet"][aria-hidden="true"]')
  const armBase = page.locator('[data-item="aster"][aria-hidden="true"]')
  await page.waitForTimeout(840)
  const engineBox = await item(page, 'jet').boundingBox()
  const armBox = await item(page, 'aster').boundingBox()
  const baseBox = await jetBase.boundingBox()
  const otherBase = await armBase.boundingBox()
  assert(engineBox.x + engineBox.width < armBox.x)
  assert(engineBox.y + engineBox.height < baseBox.y)
  assert(Math.abs(engineBox.x + engineBox.width / 2 - baseBox.x - baseBox.width / 2) < 9)
  assert(Math.abs(armBox.x + armBox.width / 2 - otherBase.x - otherBase.width / 2) < 9)
  await jetBase.click()
  await page.locator('.exhibit.ex-jet.ready').waitFor()
  await page.keyboard.press('Escape')
  await armBase.click()
  await page.locator('.exhibit.ex-aster.ready').waitFor()
  await page.keyboard.press('Escape')
  for (const key of ['aster', 'jet', 'vr']) {
    await item(page, key).click()
    const canvas = page.locator('.exhibit.ready canvas')
    await canvas.waitFor()
    await page.waitForTimeout(850)
    await shot(page, key)
    console.log(key, await canvas.evaluate((el) => ({ ...el.dataset, width: el.width, height: el.height })))
    assert(Number(await canvas.getAttribute('data-calls')) <= 36)
    assert(await page.locator('.desk-screen').evaluate((el) => el.paused))
    const f = () => canvas.evaluate((el) => Number(el.dataset.frames))
    const n = await f()
    if (key === 'jet') await checkHover(page, true)
    await page.waitForTimeout(260)
    assert.equal(await f(), n)
    await page.mouse.move(888, 330)
    await page.waitForFunction((n) => Number(document.querySelector('canvas')?.dataset.frames) > n, n)
    const controls = page.locator('.ex-controls button')
    await controls.first().click()
    assert.equal(await controls.first().getAttribute('aria-pressed'), 'true')
    if (key === 'jet') {
      const rate = await canvas.evaluate(async (el) => {
        const start = performance.now()
        const initial = Number(el.dataset.frames)
        await new Promise((resolve) => setTimeout(resolve, 650))
        return ((Number(el.dataset.frames) - initial) * 1000) / (performance.now() - start)
      })
      console.log('Running jet', rate.toFixed(1), 'draws/s')
      assert(rate > 0 && rate <= 65, 'Running jet should draw at most about 60 times per second')
      await controls.nth(1).click()
    }
    await page.waitForTimeout(1100)
    await shot(page, key + '-active')
    if (key === 'jet') {
      const state = () => canvas.evaluate((el) => getComputedStyle(el).animationPlayState)
      assert.equal(await state(), 'paused')
      await controls.nth(1).click()
      assert.equal(await state(), 'running')
    }
    if (key === 'aster') {
      await controls.first().click()
      await page.waitForTimeout(180)
      await controls.first().click()
      await page.waitForTimeout(950)
      assert.equal(await controls.first().getAttribute('aria-pressed'), 'true')
      await controls.first().click()
      await page.waitForTimeout(950)
      assert.equal(await controls.first().getAttribute('aria-pressed'), 'false')
      const last = await f()
      await page.waitForTimeout(200)
      assert.equal(await f(), last)
    }
    if (key === 'vr') await page.mouse.click(100, 315)
    else await page.keyboard.press('Escape')
    await canvas.waitFor({ state: 'detached' })
    assert.equal(await page.locator('canvas').count(), 0)
  }
  await item(page, 'lamp').click()
  await page.locator('.desk.night').waitFor()
  await page.mouse.move(600, 700)
  await page.waitForTimeout(600)
  await checkHover(page)
  await checkSteam(page)
  await checkLamp(page, true)
  await shot(page, 'night')
  await page.locator('[data-item="lamp"][aria-hidden="true"]').click()
  await page.locator('.desk:not(.night)').waitFor()
  await checkLamp(page, false)
  await item(page, 'lamp').click()
  await page.locator('.desk.night').waitFor()
  for (const kind of ['books', 'journal']) {
    await item(page, kind).click()
    const content = page.locator('.paper h2')
    const before = await content.innerText()
    await button(page, '下一页').click()
    assert.notEqual(await content.innerText(), before)
    await page.locator('.paper-leaf a').click()
    await page.locator('article h1').waitFor()
    await button(page, '返回书桌').first().click()
    await page.locator('.desk.night').waitFor()
  }
  await item(page, 'island').click()
  await page.locator('.lab-dialog.large .isle-bottom').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('.desk.night').waitFor()
  await button(page, '书桌目录').click()
  await page.locator('.desk-nav a[href="#archive"]').click()
  await page.locator('.viewer-tools').waitFor()
  await page.locator('.brand').click()
  await page.locator('.desk').waitFor()
  await page.close()
  const mobile = await create({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  })
  await mobile.goto(url)
  await mobile.waitForLoadState('networkidle')
  await shot(mobile, 'portrait')
  assert(await mobile.locator('.desk-steam').isHidden())
  console.log(
    'Mobile (reduced motion)',
    await mobile.evaluate(() =>
      performance.getEntriesByType('resource').map((r) => [r.name.split('/').pop(), r.encodedBodySize]),
    ),
  )
  await checkLamp(mobile, false)
  await item(mobile, 'lamp').tap()
  await mobile.locator('.desk.night').waitFor()
  await checkLamp(mobile, true)
  await item(mobile, 'lamp').tap()
  await mobile.locator('.desk:not(.night)').waitFor()
  await checkLamp(mobile, false)
  const cam = await item(mobile, 'assembly').boundingBox()
  assert(cam && cam.x > 0 && cam.y > 0 && cam.x + cam.width < 390)
  await item(mobile, 'assembly').tap()
  await mobile.locator('.assembly-tools').waitFor()
  await button(mobile, '关闭作品').tap()
  await mobile.locator('.desk').waitFor()
  await button(mobile, '书桌目录').tap()
  await mobile.locator('.desk-nav button').nth(2).tap()
  await mobile.locator('.exhibit.ready').waitFor()
  await shot(mobile, 'portrait-jet')
  assert.equal(await mobile.locator('.ex-jet canvas').evaluate((el) => el.getAnimations().length), 0)
  const data = await mobile.locator('.ex-stage canvas').evaluate((c) => ({ ...c.dataset }))
  console.log('Mobile jet', data)
  assert(Number(data.calls) <= 36 && Number(data.triangles) < 250000)
  await button(mobile, '拆解').tap()
  await mobile.waitForFunction(
    (n) => Number(document.querySelector('canvas').dataset.triangles) > n,
    Number(data.triangles),
  )
  await shot(mobile, 'portrait-split')
  await button(mobile, '书桌').tap()
  await item(mobile, 'island').tap()
  await mobile.locator('.lab-dialog.large .isle-bottom').waitFor()
  await button(mobile, '关闭作品').tap()
  await mobile.locator('.desk').waitFor()
  // A quick tap directly after dragging must still select the touched object.
  const touch = await mobile.context().newCDPSession(mobile)
  const finger = (type, x) =>
    touch.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: x ? [{ x, y: 460 }] : [],
    })
  async function revealJet() {
    await finger('touchStart', 38)
    for (let x = 60; x < 375; x += 28) await finger('touchMove', x)
    await finger('touchEnd')
    const rect = await item(mobile, 'jet').boundingBox()
    assert(rect && rect.x > 0 && rect.x + rect.width < 390)
  }
  await revealJet()
  await shot(mobile, 'portrait-base')
  await item(mobile, 'jet').tap()
  await mobile.locator('.exhibit.ex-jet.ready').waitFor()
  await button(mobile, '书桌').tap()
  await mobile.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (k, ...args) {
      return k === 'webgl2' ? null : get.call(this, k, ...args)
    }
  })
  await mobile.reload()
  await mobile.locator('.desk-tools').waitFor()
  await revealJet()
  await item(mobile, 'jet').tap()
  await mobile.getByText(/无法开启实时预览/).waitFor()
  await button(mobile, '书桌').tap()
  await mobile.locator('.desk-tools').waitFor()
  assert.deepEqual(errors, [])
  console.log('Desk, controls, navigation, idle rendering, mobile and fallback passed')
} finally {
  await browser.close()
  await server?.close()
}
