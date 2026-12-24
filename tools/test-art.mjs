import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { unlink, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Vector3, Box3 } from 'three'

const cache = resolve('node_modules/.tmp')
await mkdir(cache, { recursive: true })
const entry = resolve(cache, 'test-art-' + process.pid + '.mjs')
await build({
  stdin: {
    contents: `
  export * from './src/labs/island/route.ts'
  export {walker, movementBuffer} from './src/labs/island/walk.ts'
  export {makeIsland,graybox} from './src/labs/island/world.ts'
  export {turbofan} from './src/labs/jet/model.ts'
  `,
    resolveDir: process.cwd(),
  },
  external: ['three', 'three/*'],
  format: 'esm',
  platform: 'node',
  bundle: true,
  outfile: entry,
})
const { turbofan, makeIsland, graybox, position, pathTo, roads, walker, movementBuffer } = await import(
  pathToFileURL(entry)
)
await unlink(entry)
const plane = new Vector3()
const manual = walker()

// The entire press takes place between frames. Consume it once and only once.
const input = movementBuffer()
input.set(0, -1, 1000)
input.set(0, 0, 1050)
const tap = input.consume(1500)
const dock = position('dock')
manual.move(dock, tap.x, tap.y, 3.23, 0, false)
assert(Math.abs(dock.z - (9.25 - 0.05 * 3.23)) < 0.0001)
assert.equal(input.consume(1520).length(), 0)
input.set(1, -1, 1600)
assert(Math.abs(input.consume(1700).length() - 0.1) < 0.0001, 'Diagonal speed must be normalized')
assert(input.consume(3500).length() < 0.161, 'A long stall must not teleport the player')
input.clear()
assert.equal(input.consume(3600).length(), 0)
assert(!input.moving())

for (const [a, b, kind] of roads) {
  const segment = position(b).sub(position(a))
  const len = Math.hypot(segment.x, segment.z)
  const n = Math.ceil(len / 0.087)
  for (const yaw of [0, 0.67, Math.PI, -1.97]) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    for (const dir of [1, -1]) {
      const p = position(dir === 1 ? a : b)
      const target = position(dir === 1 ? b : a)
      const x = (dir * (c * segment.x - s * segment.z)) / len
      const z = (dir * (s * segment.x + c * segment.z)) / len
      for (let i = 1; i <= n; i++) {
        manual.move(p, x, z, len / n, yaw, true)
        const expected = position(dir === 1 ? a : b).lerp(target, i / n)
        assert(p.distanceTo(expected) < 0.00015, [a, b, kind, p.toArray(), expected.toArray()].join(' '))
      }
    }
  }
}
for (const name of ['oil', 'mill', 'tower']) assert.equal(manual.station(position(name)).key, name)
let p = position('hinge')
for (let i = 0; i < 135; i++) manual.move(p, 1, 0, 0.105, 0, false)
assert(manual.blocked(p) && p.x < -1.97, 'The closed span must prevent manual crossing')
assert.deepEqual(pathTo('dock', 'tower', false), [])
assert.deepEqual(pathTo('gate', 'mill', false), [])
assert(pathTo('dock', 'tower', true).includes('hinge'))
assert(pathTo('oil', 'tower', true).includes('lookout'))
assert(pathTo('oil', 'mill', false).includes('west'))
assert(pathTo('dock', 'mill', false).includes('west'))
assert.deepEqual(pathTo('mill', 'mill', false), ['mill'])
let used = new Set()
for (const order of [
  ['oil', 'mill', 'tower'],
  ['mill', 'oil', 'tower'],
]) {
  const p = position('dock')
  let from = 'dock'
  let connected = false
  for (const target of order) {
    const route = pathTo(from, target, connected)
    assert(route.length >= 2)
    for (const name of route.slice(1)) {
      const to = position(name)
      plane.copy(to).sub(p).setY(0)
      const n = Math.ceil(plane.length() / 0.1)
      const stride = plane.length() / n
      plane.normalize()
      for (let i = 0; i < n; i++) manual.move(p, plane.x, plane.z, stride, 0, connected)
      assert(p.distanceTo(to) < 0.0001)
      used.add(name)
    }
    assert.equal(manual.station(p).key, target)
    from = target
    if (target === 'mill') connected = true
  }
}
assert(used.has('west') && used.has('lookout'))
const world = makeIsland()
const plan = graybox(world)
const west = world.land.getObjectByName('Hinged span'),
  east = world.land.getObjectByName('East pivot')
world.bridge.setAngle(0.685)
assert(west.rotation.z > 0 && east.rotation.z < 0)
world.bridge.setAngle(0)
assert.equal(west.rotation.z, 0)
const geometry = new Box3().setFromObject(west)
assert(Math.abs(geometry.max.x - new Box3().setFromObject(east).min.x) < 0.14)
plan.set(true)
assert(!world.decor.visible)
plan.update(false)
assert(!world.root.getObjectByName('Crossing').visible)
plan.update(true)
assert(world.root.getObjectByName('Crossing').visible)
plan.set(false)
plan.dispose()
world.oil.show(true, false)
assert(world.oil.held.visible && !world.oil.store.visible)
world.oil.show(true, true)
assert(!world.oil.held.visible && !world.oil.store.visible)
console.log('Tidewatch: both routes, manual traversal, gates, oil and blockout passed.')

const engine = turbofan()
const original = engine.groups.map((o) => o.position.clone())
assert.equal(engine.petals.length, 18)
assert.equal(engine.groups.length, 6)
const [intake, fan] = engine.groups
const first = engine.petals[0]
engine.pose(0, 1)
const wide = first.rotation.y
engine.pose(1, 0)
assert(first.rotation.y > wide)
assert(engine.compressor.parent.getObjectByName('Upper half').position.y > 1)
assert(new Box3().setFromObject(intake).max.x < new Box3().setFromObject(fan).min.x)
engine.pose(0, 1)
assert(engine.groups.every((o, i) => original[i].equals(o.position)))
for (const value of [true, false]) {
  engine.wireframe(value)
  engine.model.traverse((node) => {
    if (node.isMesh) assert.equal(node.material.wireframe, value)
  })
}
for (const root of [engine.model, world.root]) {
  const seen = new Set()
  root.traverse((obj) => {
    if (!obj.isMesh || seen.has(obj.geometry)) return
    seen.add(obj.geometry)
    for (const a of Object.values(obj.geometry.attributes)) assert(a.array.every(Number.isFinite), obj.name)
  })
}
console.log('VX-07: hierarchy, reversible separation, nozzle, wireframe and geometry passed.')
