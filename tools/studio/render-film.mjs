import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { writeFile, mkdir } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { resolve, join } from 'node:path'

const draft = process.argv.includes('--proof')
const wide = process.argv.includes('--cinematic')
const width = wide ? (draft ? 960 : 2560) : draft ? 832 : 1920,
  height = wide ? (draft ? 406 : 1080) : (width * 9) / 16
const out = resolve(process.env.OUTPUT || '../Lvsi-studio')
await mkdir(out, { recursive: true })
const ffmpeg = process.env.FFMPEG || 'ffmpeg'
const fps = draft ? 10 : wide ? 24 : 30
const base = process.env.SITE || 'http://localhost:3001/'
const browser = await chromium.launch({
  channel:
    process.env.BROWSER_CHANNEL ||
    (process.platform === 'win32' && !existsSync(chromium.executablePath()) ? 'msedge' : undefined),
})
const results = []
const proofKeys = {
  wide: [0.7, 1.8, 3.2, 3.3, 4.9, 6.4, 6.5, 7.8, 8.9, 9, 10.8, 12.2, 12.3, 13.7, 15.2, 15.3, 17.6, 19.2],
  jet: [1, 3.6, 4.9, 7.1, 8.1, 10.3, 11.2, 13.3, 15.4, 17.2, 19.3, 21.7],
  island: [1.8, 3.7, 5.2, 6.6, 7.8, 9.6, 10.6, 12.9, 14.5, 15.9, 17.3, 19, 22.2],
}
try {
  for (const [name, duration] of wide
    ? [['wide', 20]]
    : [
        ['jet', 23],
        ['island', 24],
      ]) {
    if (!wide && process.env.LAB && process.env.LAB !== name) continue
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'no-preference' })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 1080))
    })
    await page.goto(base + 'tools/studio/film.html?project=' + name)
    await page.waitForFunction(() => typeof window.grabFrame === 'function', null, { timeout: 12000 })
    const file = join(out, wide ? 'VX-07-Scope.mp4' : name + '-1080.mp4')
    const proc = draft
      ? null
      : spawn(
          ffmpeg,
          [
            '-loglevel',
            'error',
            '-y',
            '-f',
            'image2pipe',
            '-framerate',
            String(fps),
            '-vcodec',
            'mjpeg',
            '-i',
            'pipe:0',
            '-an',
            '-vf',
            'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
            '-c:v',
            'libx264',
            '-threads',
            '8',
            '-crf',
            '15',
            '-preset',
            'medium',
            '-color_range',
            'tv',
            '-colorspace',
            'bt709',
            '-color_primaries',
            'bt709',
            '-color_trc',
            'bt709',
            '-movflags',
            '+faststart',
            file,
          ],
          { windowsHide: true, stdio: ['pipe', 'ignore', 'inherit'] },
        )
    const finished = proc ? once(proc, 'close') : null
    try {
      for (let frame = 0; frame < duration * fps; frame++) {
        const t = frame / fps
        const keep = !draft || proofKeys[name].includes(t)
        if (wide && !keep) continue
        const sample = await page.evaluate(
          ([t, dt, on]) => window.grabFrame(t, dt, on),
          [t, frame === 0 ? 0 : 1 / fps, keep],
        )
        if (!keep) continue
        if (errors.length) throw Error(errors.join('\n'))
        const data = Buffer.from(sample.jpg, 'base64')
        if (draft) {
          console.log(name, t, sample.debug?.[1] || '')
          await writeFile(join(out, name + '-' + String(frame).padStart(3, '0') + '.jpg'), data)
        } else {
          if (!proc.stdin.write(data)) await once(proc.stdin, 'drain')
          if (frame % (5 * fps) === 0) console.log(name, t + 's')
        }
      }
    } finally {
      if (proc) {
        proc.stdin.end()
        const [code] = await finished
        if (code) throw Error('FFmpeg ' + code)
      }
      await page.close()
    }
    results.push(file)
  }
} finally {
  await browser.close()
}
if (!draft && results.length === 2) {
  const temp = join(out, 'reel-inputs.txt')
  await writeFile(temp, "file 'jet-1080.mp4'\nfile 'island-1080.mp4'\n")
  const proc = spawn(
    ffmpeg,
    [
      '-y',
      '-loglevel',
      'error',
      '-f',
      'concat',
      '-safe',
      '1',
      '-i',
      temp,
      '-c',
      'copy',
      '-movflags',
      '+faststart',
      join(out, 'Lvsi-Reel.mp4'),
    ],
    { stdio: 'inherit', windowsHide: true },
  )
  const [code] = await once(proc, 'close')
  if (code) throw Error('FFmpeg concat ' + code)
}
