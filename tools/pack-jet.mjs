// Run after editing the static VX-07 modules. The rig, igniter, actuators
// and Blender feather remain live and never enter these two archives.
import { build } from 'esbuild'
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gzipSync, gunzipSync } from 'node:zlib'
import { MeshPhysicalMaterial } from 'three'
import assert from 'node:assert/strict'

const dir = resolve('node_modules/.tmp')
await mkdir(dir, { recursive: true })
const file = resolve(dir, 'pack-jet-' + process.pid + '.mjs')
await build({
  stdin: {
    contents: `
      export { turbofan } from './src/labs/jet/model.ts'
      export { batchEngine, readBodies } from './src/room/jetBatches.ts'
    `,
    resolveDir: process.cwd(),
  },
  external: ['three', 'three/*'],
  format: 'esm',
  platform: 'node',
  bundle: true,
  outfile: file,
})
const { turbofan, batchEngine, readBodies } = await import(pathToFileURL(file))
await unlink(file)

function encode(name, geometry) {
  const { position, normal, uv } = geometry.attributes
  const n = position.count, indices = geometry.index.array
  const header = Buffer.alloc(40)
  assert(Buffer.byteLength(name) <= 32)
  header.write(name)
  header.writeUInt32LE(n, 32)
  header.writeUInt32LE(indices.length, 36)
  const words = new Int16Array(7 * n + indices.length)
  let angle = 0
  for (let i = 0; i < n; i++) {
    const y = position.getY(i), z = position.getZ(i)
    const a = Math.atan2(-y, z), sin = Math.sin(a), cos = Math.cos(a)
    const ny = normal.getY(i), nz = normal.getZ(i)
    const next = Math.round((a / Math.PI) * 32768)
    words[i] = Math.round(position.getX(i) * 8192)
    words[i + n] = Math.round(Math.hypot(y, z) * 16384)
    words[i + 2 * n] = next - angle
    words[i + 3 * n] = Math.round(normal.getX(i) * 32767)
    words[i + 4 * n] = Math.round((ny * cos + nz * sin) * 32767)
    words[i + 5 * n] = Math.round((-ny * sin + nz * cos) * 32767)
    words[i + 6 * n] = uv.array[2 * i]
    angle = next
  }
  for (let i = 0; i < indices.length; i++) words[7 * n + i] = indices[i] - (indices[i - 1] ?? 0)
  return Buffer.concat([header, Buffer.from(words.buffer)])
}

for (const compact of [false, true]) {
  const engine = turbofan(compact, {})
  const coat = new MeshPhysicalMaterial()
  engine.groups[5].visible = false
  batchEngine(engine, coat)
  const bodies = new Map()
  engine.model.traverseVisible((node) => {
    if (!node.isMesh) return
    assert(node.material === coat && !bodies.has(node.parent.name))
    bodies.set(node.parent.name, node.geometry)
  })
  const destination = 'src/room/jet-' + (compact ? 'compact' : 'full') + '.bin'
  const check = process.argv.includes('--check')
  const packed = check
    ? await readFile(destination)
    : gzipSync(Buffer.concat(Array.from(bodies, ([name, g]) => encode(name, g))), { level: 9 })
  const raw = gunzipSync(packed)
  const restored = readBodies(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), coat)
  assert.equal(restored.size, bodies.size)
  turbofan(compact, { bodies: restored })
  for (const [name, source] of bodies) {
    const g = restored.get(name).geometry
    assert.deepEqual(g.index.array, source.index.array)
    assert.deepEqual(g.attributes.uv.array, source.attributes.uv.array)
    for (const key of ['position', 'normal']) {
      const values = source.attributes[key].array
      assert(g.attributes[key].array.every((v, i) => Math.abs(v - values[i]) < 0.00016), name + ' ' + key)
    }
  }
  if (!check) await writeFile(destination, packed)
  console.log(destination, bodies.size, 'batches,', packed.length, 'bytes')
}
