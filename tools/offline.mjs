// Build a portable copy from the same entry point. No server or network needed.
import { build } from 'vite'
import react from '@vitejs/plugin-react'
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises'
import { resolve, extname } from 'node:path'

const { output } = await build({
  configFile: false,
  publicDir: false,
  mode: 'offline',
  plugins: [react()],
  resolve: { alias: { '@': resolve('src') } },
  build: {
    write: false,
    assetsInlineLimit: 1024 * 1024,
    cssCodeSplit: false,
    modulePreload: false,
    rollupOptions: {
      input: resolve('src/main.tsx'),
      output: { format: 'iife', inlineDynamicImports: true },
    },
  },
})
const code = output.find((it) => it.type === 'chunk')?.code
const css = output.find((it) => it.fileName.endsWith('.css'))?.source
if (!code || !css || output.length !== 2) throw Error('Unexpected assets in portable build')

const types = {
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.pdf': 'application/pdf',
  '.mp4': 'video/mp4',
  '.glb': 'model/gltf-binary',
}
const files = ['mark.svg', 'ridge.webp', 'headset.webp', 'Lvsi-XR.pdf']
for (const name of (await readdir('public/works')).sort()) {
  if (/^[\w-]+\.(webp|mp4|png)$/.test(name)) files.push('works/' + name)
}

for (const name of (await readdir('public/room')).sort()) {
  if (/^[\w-]+\.(webp|mp4|glb)$/.test(name)) files.push('room/' + name)
}

const assets = []
let icon = ''
for (const file of files) {
  const encoded = await readFile('public/' + file, 'base64')
  const mime = types[extname(file)]
  if (file === 'mark.svg') icon = 'data:' + mime + ';base64,' + encoded
  assets.push(
    '<script type="application/octet-stream" id="asset:' +
      file +
      '" data-mime="' +
      mime +
      '">' +
      encoded +
      '</script>',
  )
}
const template = await readFile('index.html', 'utf8')
const script = '<script type="module" src="/src/main.tsx"></script>'
if (!template.includes(script)) throw Error('Cannot find the portfolio entry point')
const page = template
  .replace('%BASE_URL%mark.svg', icon)
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace(
    script,
    () => assets.join('\n') + '\n<script>' + code.replace(/<\/script/gi, '<\\/script') + '</script>',
  )
await mkdir('offline', { recursive: true })
const destination = process.env.PORTABLE_FILE || 'offline/Lvsi-XR.html'
await writeFile(destination, page)
console.log(destination, files.length, 'embedded files,', Buffer.byteLength(page), 'bytes')
