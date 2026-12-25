import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const root = process.argv[2] || 'http://localhost:3001/'
const browser = await chromium.launch({
  channel:
    process.env.BROWSER_CHANNEL ||
    (process.platform === 'win32' && !existsSync(chromium.executablePath()) ? 'msedge' : undefined),
})
const stills = process.env.STILLS
if (stills) await mkdir(stills, { recursive: true })
const page = await browser.newPage({
  viewport: { width: stills ? 1920 : 1600, height: stills ? 1080 : 900 },
  reducedMotion: 'reduce',
})
page.setDefaultTimeout(15000)
page.on('pageerror', console.error)
const button = (name) => page.locator('dialog').getByRole('button', { name, exact: true })
const grab = async (id, visible = false) => {
  await page.evaluate((show) => document.documentElement.classList.toggle('no-overlay', !show), visible)
  await page.waitForTimeout(230)
  const file = await page.locator('.scene-layer canvas').screenshot()
  if (stills) await writeFile(resolve(stills, id + '.png'), file)
  const webp = await page.evaluate(async (png) => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + png
    await img.decode()
    const surface = document.createElement('canvas')
    surface.width = img.width
    surface.height = img.height
    surface.getContext('2d').drawImage(img, 0, 0)
    return surface.toDataURL('image/webp', 0.934).split(',')[1]
  }, file.toString('base64'))
  await writeFile(resolve('public/works/' + id + '.webp'), Buffer.from(webp, 'base64'))
  await page.evaluate(() => document.documentElement.classList.remove('no-overlay'))
  console.log('Captured', id)
}
try {
  await page.goto(root + '#works/jet')
  await page.addStyleTag({
    content: `
    .lab-dialog {width:100vw!important; height:100vh!important; border:none!important;border-radius:0!important}
    .lab-header{display:none!important}
    .no-overlay .vx>:not(canvas),.no-overlay .isle>:not(canvas){visibility:hidden!important}
  `,
  })
  await page.locator('.vx-dock').waitFor()
  await page.locator('.vx-power input').press('End')
  await grab('jet')
  await button('尾喷口').click()
  await grab('jet-nozzle')
  await button('管线').click()
  await grab('jet-pipe')
  await button('剖视').click()
  await grab('jet-cut')
  await button('分解').click()
  await button('压气机').click()
  await page.mouse.move(800, 450)
  await page.mouse.wheel(0, -106)
  await grab('jet-detail')
  await button('全览').click()
  await grab('jet-split')
  if (process.env.LAB !== 'jet') {
    await page.goto(root + '#works/island')
    await page.locator('.isle-actions').waitFor()
    await grab('island')
    for (const goal of ['取灯油', '放下吊桥', '点亮灯塔']) {
      await button(goal).click()
      await page.locator('.isle-route button:enabled').first().waitFor()
      if (goal === '放下吊桥') {
        await button('灰盒').click()
        await grab('island-plan', true)
        await button('实景').click()
      }
    }
    await grab('island-dusk')
  }
} finally {
  await browser.close()
}
