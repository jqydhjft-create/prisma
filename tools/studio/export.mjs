import { build } from 'esbuild'
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mkdir, writeFile, unlink } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const destination = resolve(process.argv[2] || '../Lvsi-studio')
await mkdir(destination, { recursive: true })
const script = resolve('node_modules/.tmp/studio-' + process.pid + '.mjs')
await build({
  stdin: {
    contents:
      "export {turbofan} from './src/labs/jet/model.ts'; export {makeIsland} from './src/labs/island/world.ts'; export * from './src/labs/island/route.ts'",
    resolveDir: process.cwd(),
  },
  external: ['three', 'three/*'],
  outfile: script,
  format: 'esm',
  platform: 'node',
  bundle: true,
})
const { turbofan, makeIsland, pathTo, position } = await import(pathToFileURL(script))
await unlink(script)

globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((data) => {
      this.result = data
      this.onloadend?.()
    })
  }
}

// Bake local object transforms at 24 fps. Only animated channels get stored.
function capture(seconds, pose, channels) {
  const times = Array.from({ length: seconds * 24 + 1 }, (_, i) => i / 24)
  const data = channels.map(() => [])
  times.forEach((t) => {
    pose(t)
    channels.forEach(([obj, key], i) => data[i].push(...obj[key].toArray()))
  })
  pose(0)
  return channels.map(([obj, key], i) => {
    const Track = key === 'quaternion' ? T.QuaternionKeyframeTrack : T.VectorKeyframeTrack
    return new Track(obj.uuid + '.' + key, times, data[i])
  })
}
async function save(root, name, tracks) {
  const clip = new T.AnimationClip(name + ' - study', -1, tracks)
  let faces = 0
  root.traverse((o) => {
    if (!o.isMesh) return
    faces += (o.geometry.index?.count || o.geometry.attributes.position.count) / 3
    for (const attribute of Object.values(o.geometry.attributes))
      assert(attribute.array.every(Number.isFinite), o.name)
  })
  const glb = await new GLTFExporter().parseAsync(root, { binary: true, animations: [clip] })
  const data = Buffer.from(glb)
  assert.equal(data.toString('ascii', 0, 4), 'glTF')
  const json = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)))
  assert.equal(json.animations[0].channels.length, tracks.length)
  console.log(name, faces, 'triangles,', tracks.length, 'tracks,', data.length, 'bytes')
  await writeFile(resolve(destination, name + '.glb'), data)
}

const { smoothstep } = T.MathUtils
async function jet() {
  const engine = turbofan()
  const { model, groups, fan, turbine, compressor, petals } = engine
  const byName = (name) => model.getObjectByName(name)
  const moving = [
    ...groups,
    byName('Stator'),
    byName('Upper half'),
    byName('Lower half'),
    byName('Exhaust casing'),
  ]
  const tracks = capture(
    12,
    (t) => {
      const split = smoothstep(t, 2.85, 5.37) - smoothstep(t, 7.07, 9.59)
      const run = t < 3 ? 2.8 * (1 - (1 - t / 3) ** 2) : 2.8 + 2.2 * Math.max(0, (t - 9.5) / 2.5) ** 2
      engine.pose(split, 1 - smoothstep(t, 1.42, 2.827) + smoothstep(t, 9.59, 11.582))
      fan.rotation.x = -run * Math.PI * 2
      turbine.rotation.x = compressor.rotation.x = -run * Math.PI * 2.8
    },
    [
      ...moving.map((o) => [o, 'position']),
      ...[fan, compressor, turbine, ...petals].map((o) => [o, 'quaternion']),
    ],
  )
  model.getObjectByName('Igniter and actuator ring | Ignition liner').material.emissiveIntensity = 0.32
  await save(model, 'VX-07', tracks)
}
async function island() {
  const world = makeIsland()
  const { root, avatar, boats, architecture, bridge } = world
  const { figure, legs } = avatar
  const { store, held } = world.oil
  store.visible = held.visible = true
  const moving = []
  root.traverse((o) => {
    if (o.name === 'Tension cable') moving.push([o, 'position'], [o, 'quaternion'], [o, 'scale'])
    else if (['Hinged span', 'East pivot'].includes(o.name)) moving.push([o, 'quaternion'])
  })
  assert.equal(moving.length, 14)
  const waypoints = ['dock', 'oil', 'mill', 'tower']
  const times = [
    [0.4, 3.54],
    [4.12, 8.57],
    [10.33, 18.75],
  ]
  const paths = times.map((_, i) => pathTo(waypoints[i], waypoints[i + 1], i === 2).map(position))
  const tracks = capture(
    20,
    (t) => {
      store.scale.setScalar(t < 3.54 ? 1 : 0.0001)
      held.scale.setScalar(t >= 3.54 && t < 18.75 ? 0.714 : 0.0001)
      const index = t <= 4.12 ? 0 : t <= 10.33 ? 1 : 2
      const path = paths[index]
      const [start, end] = times[index]
      const speed = T.MathUtils.clamp((t - start) / (end - start), 0, 1)
      let progress = speed * path.reduce((sum, v, i) => (i ? sum + v.distanceTo(path[i - 1]) : sum), 0)
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1],
          b = path[i],
          d = a.distanceTo(b)
        if (progress <= d || i === path.length - 1) {
          figure.position.lerpVectors(a, b, Math.min(progress / d, 1))
          figure.rotation.y = Math.atan2(b.x - a.x, b.z - a.z)
          break
        }
        progress -= d
      }
      const stride = speed > 0 && speed < 1 ? Math.sin(t * 12.3) : 0
      figure.position.y += 0.067 * Math.abs(stride)
      legs[0].rotation.x = 0.54 * stride
      legs[1].rotation.x = -0.54 * stride
      bridge.setAngle(0.685 * (1 - smoothstep(t, 8.57, 10.27)))
      architecture.blades.rotation.z = 0.47 - 0.134 * t - 0.857 * Math.max(0, t - 8.57)
      boats.forEach((boat, i) => {
        boat.position.y = 0.117 + Math.sin(t * 1.72 + i * 1.89) * 0.049
        boat.rotation.z = Math.sin(t * 1.291 + i * 1.538) * 0.039
        boat.rotation.x = Math.cos(t * 1.271 - i) * 0.047
      })
    },
    [
      ...moving,
      [store, 'scale'],
      [held, 'scale'],
      [figure, 'position'],
      [figure, 'quaternion'],
      [architecture.blades, 'quaternion'],
      ...legs.map((o) => [o, 'quaternion']),
      ...boats.flatMap((o) => [
        [o, 'position'],
        [o, 'quaternion'],
      ]),
    ],
  )
  await save(root, 'Tidewatch', tracks)
}
await jet()
await island()
