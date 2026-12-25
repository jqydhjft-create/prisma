import * as T from 'three'
import { Brush, stream, tau, timber, wood, pale, gold, teal } from './brush'
import { roads, position, type Point } from './route'

// Six sculpted shelves leave a channel for the bridge and a sheltered basin at the pier.
// The same shoreline data also drives the bands of shallow water in the sea shader.
export const shelves = [
  [-2.35, 3.19, 5.25, 2.92, 1.26],
  [-6.5, -3, 4.61, 4.16, 3.56],
  [6.95, -1.92, 4.16, 4.26, 3.56],
  [7.91, -4.04, 3.12, 2.972, 5.4],
  [8.98, 3.41, 2.84, 2.23, 1.18],
  [-11.57, -0.12, 1.87, 2.18, 1.94],
] as const
export const groves = [
  [-7.6, -3.37, 1.42],
  [-8.87, -0.91, 1.15],
  [-4.35, -3.51, 1.47],
  [8.09, -3.48, 1.34],
  [5.92, -3.36, 1.04],
  [0.704, 4.61, 1.378],
  [0.56, 2.26, 1.23],
  [-4.88, 4.7, 1.39],
  [-5.72, 3.96, 0.9],
  [9.27, 3.17, 0.7],
]
const paths = roads.map(([a, b]) => new T.Line3(position(a).setY(0), position(b).setY(0)))
function clear(x: number, z: number, r: number) {
  const v = new T.Vector3(x, 0, z)
  const temp = new T.Vector3()
  return (
    !groves.some(([a, b, radius]) => Math.hypot(a - x, b - z) < r + radius) &&
    paths.every((path) => path.closestPointToPoint(v, true, temp).distanceTo(v) > r + 0.69)
  )
}

export function buildLand(root: T.Group, decor: T.Group) {
  const ground = new Brush(),
    plants = new Brush(),
    rim = new Brush()
  const rand = stream(13699)
  const pick = (choices: number[]) => choices[Math.floor(rand() * choices.length)]
  const stones = [0x675770, 0x7a697a, 0x8b7080, 0x876b67, 0x62566d, 0x876d71]
  const moss = [0x589742, 0x85b844, 0x79b53e, 0x629c31, 0x709f3f]
  function evergreen(x: number, y: number, z: number, h: number, light = false) {
    const darks = light ? [0x178075, 0x288566, 0x337953] : [0x1d4d56, 0x14535b, 0x16505d]
    const bases = light ? [0x5fa343, 0x64a958, 0x60a654] : [0x227469, 0x187464, 0x1c665c]
    const w = h * (0.13 + rand() * 0.13)
    plants.round(0x73463a, 0.036, 0.084, h * 0.73, x, y + h * 0.36, z, 6)
    for (let j = 0; j < 3; j++) {
      const r = w * (1 - j * 0.215)
      const geo = new T.ConeGeometry(r, h * 0.505, 7)
      const pos = geo.getAttribute('position')
      for (let i = 0; i < pos.count; i++) {
        const a = Math.atan2(pos.getX(i), pos.getZ(i))
        pos.setY(i, pos.getY(i) + r * 0.08 * Math.sin(3 * a))
      }
      geo.computeVertexNormals()
      plants.paint(
        geo,
        j === 0 ? pick(darks) : pick(bases),
        x + 0.03 * j,
        y + h * (0.47 + 0.166 * j),
        z,
        0,
        rand(),
        0,
        0.46,
      )
    }
  }
  function shrub(x: number, y: number, z: number, size: number, flower = false) {
    const c = flower ? [0xe95366, 0xff7b83, 0xffaf82] : [0x89b52f, 0x5b9936, 0x449043, 0x437f47]
    for (let k = 0; k < 4; k++) {
      const r = (0.38 + rand() * 0.54) * size
      const a = rand() * tau
      plants.ball(
        pick(c),
        x + Math.cos(a) * size * 0.45,
        y + r * 0.24,
        z + Math.sin(a) * size * 0.42,
        r,
        r * 0.83,
        r,
        0,
        0.55,
      )
    }
  }
  function blossom(x: number, y: number, z: number, h: number) {
    plants.beam(0x6f3a38, h * 0.07, [x, y, z], [x - 0.09 * h, y + h * 0.7, z], 7, h * 0.032)
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6,
        dx = 0.28 * h * Math.cos(a),
        dz = 0.28 * h * Math.sin(a)
      plants.beam(0x6f3a38, h * 0.034, [x - 0.05 * h, y + 0.4 * h, z], [x + dx, y + 0.72 * h, z + dz])
      const r = h * (0.18 + rand() * 0.17)
      plants.ball(i % 2 ? 0xfc7c73 : 0xfd9985, x + dx, y + 0.71 * h, z + dz, r, r * 0.83, r, 1, 0.46)
      plants.ball(
        0xffb49a,
        x + dx * 0.75,
        y + 0.88 * h,
        z + dz * 0.75,
        r * 0.72,
        r * 0.72,
        r * 0.76,
        0,
        0.36,
      )
    }
    plants.ball(0xffb88a, x, y + h * 0.94, z, h * 0.25, h * 0.22, h * 0.3, 1)
  }

  shelves.forEach(([cx, cz, rx, rz, h], id) => {
    const n = 24
    const outline = Array.from({ length: n }, (_, i) => {
      const a = (i * tau) / n
      const r = 1 + Math.sin(a * 4 + id) * 0.04 + Math.sin(a * 7) * 0.045 + (rand() - 0.5) * 0.07
      const ox = cx + rx * r * Math.cos(a),
        oz = cz + rz * r * Math.sin(a)
      // Clip the lip at each upper landing so no tread disappears into the rock.
      return [ox, Math.min(oz, id === 0 ? 5.92 : id === 1 ? 1.065 : id === 3 ? -1.071 : Infinity)]
    })
    function site(j: number, y: number, s: number): Point {
      const [x, z] = outline[j % n]
      return [cx + (x - cx) * s, y, cz + (z - cz) * s]
    }
    for (let j = 0; j < n; j++) {
      const strata = [
        [-0.94, 1.11],
        [h * 0.31 - 0.44, 1.065],
        [h * 0.73, 1.025],
        [h - 0.31, 0.97],
        [h - 0.2, 1.015],
        [h - 0.088, 1.01],
        [h, 0.975],
      ]
      for (let k = 0; k < strata.length - 1; k++) {
        const [base, scale] = strata[k],
          [tip, t] = strata[k + 1]
        const color = [0x313e5a, pick(stones), pick(stones), 0xa16e53, 0x528d32, pick(moss)][k]
        ground.face(color, [
          site(j, base, scale),
          site(j, tip, t),
          site(j + 1, tip, t),
          site(j + 1, base, scale),
        ])
      }
      ground.face(0x93bc4d, [[cx, h, cz], site(j + 1, h, 0.975), site(j, h, 0.975)])
      const [x, , z] = site(j, 0, 1.0)
      const w = 0.32 + rand() * 0.43,
        height = h * (0.54 + rand() * 0.4)
      if (clear(x, z, w * 0.33)) {
        rim.paint(
          new T.CylinderGeometry(w * 0.74, w, height + 0.6, 5),
          pick(stones),
          x,
          height * 0.5 - 0.3,
          z,
          rand() * 0.16,
          rand() * 4,
          rand() * 0.24 - 0.12,
          0.58,
        )
        rim.ball(pick(stones), x, 0.18, z, w * 1.2, 0.47 + rand() * 0.3, w * 1.3)
        if (rand() > 0.44) {
          rim.ball(pick(moss), x, height - 0.015, z, w * 0.82, 0.14, w * 0.77)
          shrub(x, height, z, w * 0.48)
        }
      }
    }
    for (let i = 0; i < rx * rz * 3.4; i++) {
      const a = rand() * tau,
        r = 0.96 * Math.sqrt(rand()),
        x = cx + rx * r * Math.cos(a),
        z = cz + rz * r * Math.sin(a)
      if (!clear(x, z, 0.23)) continue
      if (shelves.some(([a, b, u, v, e]) => e > h && Math.hypot((x - a) / u, (z - b) / v) < 1.04)) continue
      const k = rand()
      if (k > 0.75 && r > 0.65 && h > 1.4 && z < 0.42) evergreen(x, h, z, 1 + rand() * 2.38, rand() > 0.46)
      else if (k > 0.42) shrub(x, h, z, 0.22 + rand() * 0.39, rand() > 0.8)
      else plants.ball(pick(moss), x, h - 0.02, z, 0.26 + rand() * 0.46, 0.054, 0.2 + rand() * 0.32)
    }
    for (let i = 0; i < rx * rz * 12; i++) {
      const a = rand() * tau,
        r = 0.94 * Math.sqrt(rand())
      const x = cx + rx * r * Math.cos(a),
        z = cz + rz * r * Math.sin(a)
      if (!clear(x, z, 0)) continue
      const color = pick([0xf9e769, 0xfffcbb, 0xfffcbb, 0xffa643, 0xf98348, 0xfff8de, 0xa9cd41, 0x479637])
      if (rand() > 0.39) {
        const s = rand() * 0.047 + 0.03
        plants.ball(color, x, h + 0.07, z, s, s, s)
      } else
        for (let j = 0; j < 3; j++) {
          const u = x + (j - 1) * 0.051
          plants.face(j % 2 ? 0x4a9636 : 0xc1cf41, [
            [u - 0.036, h - 0.01, z],
            [u + 0.043, h - 0.01, z + 0.018],
            [u + (j - 1) * 0.05, h + rand() * 0.16 + 0.085, z],
          ])
        }
    }
  })
  for (const [x, y, z, h] of [
    [-10, 3.56, -3.34, 2.64],
    [-8.68, 3.56, 0.16, 2.21],
    [-3.18, 3.56, -0.67, 1.93],
    [-6.7, 1.26, 3.97, 2.13],
    [1.79, 1.26, 4.1, 2.08],
    [9.65, 5.4, -2.24, 2.51],
    [4.78, 3.56, -2.21, 2.16],
    [10.17, 1.18, 3.19, 2.06],
  ])
    blossom(x, y, z, h)
  for (const [x, y, z, h] of [
    [-5.82, 3.56, -4.3, 3.15],
    [-6.7, 3.56, -5.83, 2.6],
    [9.22, 5.4, -4.72, 2.95],
    [10.3, 5.4, -4.22, 2.12],
    [6.61, 5.4, -5.69, 2.47],
    [9.03, 3.56, 0.74, 2.41],
    [-12.25, 1.94, -0.45, 2.45],
    [-11.57, 1.94, 0.32, 3.02],
    [-10.92, 1.94, 0.21, 1.94],
    [8.09, 1.18, 3.76, 2.08],
  ])
    evergreen(x, y, z, h, true)

  // Distant tidal rocks and skerries break up the waterline and frame the main island.
  for (const [x, z, r] of [
    [-12, 5, 1.08],
    [-10, 6, 0.46],
    [-9.6, 6.5, 0.35],
    [4.35, 5.63, 0.86],
    [4.7, 6.86, 0.55],
    [13, -1.8, 0.85],
    [14, -2.6, 0.74],
    [-15, -6, 1.4],
    [-16.2, -5.52, 0.88],
    [13.4, 6, 1.1],
    [-5.6, 8, 0.46],
    [5.3, 9, 0.28],
  ]) {
    for (let i = 0; i < 5; i++) {
      const s = r * (1 - 0.14 * i)
      rim.ball(
        i % 2 ? 0x505067 : 0x444961,
        x + Math.sin(i * 4) * r * i * 0.37,
        -0.075,
        z + Math.cos(i * 2) * r * i * 0.21,
        s,
        s * (0.62 + rand()),
        s * 0.81,
      )
    }
  }
  const leaves = stream(5644)
  for (const [cx, cz, rx, rz, h] of shelves) {
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * tau
      const x = cx + rx * Math.cos(a),
        z = cz + rz * Math.sin(a)
      if (leaves() > 0.41 || !clear(x, z, 0.165)) continue
      for (let j = 0; j < 3; j++) {
        const t = a + j * 0.036
        const size = leaves() * 0.195 + 0.123
        const X = cx + rx * 0.997 * Math.cos(t),
          Z = cz + rz * 0.997 * Math.sin(t)
        if (shelves.some(([u, v, w, d, e]) => e > h && Math.hypot((X - u) / w, (Z - v) / d) < 1.09))
          continue
        for (let k = 0; k < 3; k++) {
          const s = size * (1 - k * 0.282)
          plants.ball(
            [0x97bb37, 0x67ad34, 0x388647][k],
            X,
            h - 0.038 - size * k * 0.87,
            Z,
            s * 1.15,
            s * 1.12,
            s * 1.22,
          )
        }
      }
    }
  }
  ground.finish('Cliff terraces', root)
  rim.finish('Basalt & shoreline', decor)
  plants.finish('Meadow, shrubs and trees', decor)
}

export function buildPaths(root: T.Group, decor: T.Group) {
  const walk = new Brush(),
    detail = new Brush(),
    bridge = new Brush()
  const rng = stream(711)
  const plank = [0xb86d40, 0xcc824b, 0xd68c4c, 0xb1653c, 0xc77843]
  const bridgeRoot = new T.Group()
  bridgeRoot.name = 'Hinged span'
  bridgeRoot.position.copy(position('hinge'))
  root.add(bridgeRoot)
  for (const [from, to, kind] of roads) {
    const a = position(from),
      b = position(to)
    const dir = b.clone().sub(a)
    const length = Math.hypot(dir.x, dir.z) * (kind === 'bridge' ? 0.5 : 1),
      angle = Math.atan2(dir.x, dir.z)
    const deck = kind === 'bridge' || kind === 'deck',
      stairs = kind === 'stairs'
    const width = deck ? 1.47 : stairs ? 1.11 : 1.05
    const count = deck
      ? Math.ceil(length / 0.295)
      : stairs
        ? Math.ceil(Math.abs(a.y - b.y) / 0.19)
        : Math.ceil(length / 0.32)
    const step = length / count
    const layer = kind === 'bridge' ? bridge : walk
    const trim = kind === 'bridge' ? bridge : detail
    const base = kind === 'bridge' ? new T.Vector3() : a
    const draw = () => {
      if (deck) for (const s of [-1, 1]) layer.box(timber, 0.13, 0.24, length, s * 0.53, -0.18, length / 2)
      if (stairs) {
        for (const s of [-1, 1]) {
          layer.beam(timber, 0.084, [s * 0.43, -0.17, 0], [s * 0.43, dir.y - 0.17, length], 6)
          for (let k = 1; k < 4; k++) {
            const y = base.y + (dir.y * k) / 4
            layer.round(wood, 0.074, 0.095, y, s * 0.43, -base.y + y * 0.5, (k * length) / 4)
          }
        }
      }
      if (!stairs && !deck) {
        layer.box(0xe5b66c, width, 0.047, length, 0, -0.05, length / 2)
        layer.round(0xe5b66c, 0.53, 0.53, 0.04, 0, -0.047, 0)
        layer.round(0xe5b66c, 0.53, 0.53, 0.04, 0, -0.047, length)
      }
      for (let i = 0; i < count; i++) {
        const z = (i + 0.5) * step,
          y = (dir.y * (i + 0.5)) / count
        if (deck) layer.box(plank[i % 5], width + rng() * 0.07, 0.12, step - 0.015, 0, y - 0.06, z)
        else if (stairs) {
          if (from === 'bend') {
            layer.box(plank[i % 5], width, 0.13, step + 0.03, 0, y - 0.063, z)
            for (const s of [-1, 1]) layer.round(timber, 0.027, 0.027, 0.02, s * 0.375, y, z, 6)
          } else {
            layer.box(i % 2 ? 0xcc9363 : 0xe4b477, width, 0.27, step + 0.04, 0, y - 0.135, z)
            layer.box(0xffd59a, width + 0.035, 0.054, step + 0.035, 0, y - 0.024, z)
          }
        } else {
          for (const s of [-1, 1]) {
            const u = width * (0.34 + rng() * 0.22)
            layer.box(
              i % 3 === 0 ? 0xf8d18b : 0xf6c784,
              u,
              0.018,
              step - 0.032,
              s * 0.249,
              y - 0.018 + rng() * 0.006,
              z,
              0,
              (rng() - 0.5) * 0.08,
            )
          }
        }
      }
    }
    layer.frame(base.x, base.y, base.z, angle, draw)
    trim.frame(base.x, base.y, base.z, angle, () => {
      for (const s of [-1, 1]) {
        const x = s * width * 0.43
        if (stairs || deck) {
          const n = stairs ? Math.ceil(length / 1.22) : Math.ceil(length / 1.02)
          for (let i = 0; i <= n; i++) {
            const y = (dir.y * i) / n,
              z = (length * i) / n
            const h = deck ? 0.62 : 0.51
            trim.round(wood, 0.055, 0.067, h + 0.16, x, y + h * 0.5 - 0.07, z, 6)
            trim.round(pale, 0.062, 0.062, 0.062, x, y + h - 0.095, z, 7)
            if (i === n) continue
            if (!deck)
              trim.beam(wood, 0.045, [x, y + h - 0.04, z], [x, y + dir.y / n + h - 0.04, z + length / n])
            else {
              const end: [number, number, number] = [x, y + h - 0.1, z + length / n]
              const mid: [number, number, number] = [x, y + h - 0.19, z + length / (2 * n)]
              trim.beam(timber, 0.025, [x, y + h - 0.1, z], mid)
              trim.beam(timber, 0.025, mid, end)
            }
          }
        } else
          for (let i = 0; i < count; i += 2) {
            trim.ball(0xd4975e, x * rng(), -0.003, i * step, 0.11, 0.015, 0.06)
          }
      }
    })
  }
  // A landing platform with mooring posts and a small pile of freight.
  for (let i = 0; i < 14; i++) walk.box(plank[i % 5], 0.29, 0.17, 1.22, -4.29 + 0.31 * i, 0.475, 9.64)
  for (const x of [-4.31, -2.33, -0.29])
    for (const z of [9.16, 10.15]) {
      detail.round(timber, 0.094, 0.105, 1.22, x, 0.38, z)
      detail.round(pale, 0.104, 0.105, 0.073, x, 0.848, z)
    }
  for (const x of [-3.87, -3.34, -0.86]) {
    detail.box(wood, 0.49, 0.49, 0.48, x, 0.815, 9.6)
    for (const s of [-1, 1]) detail.box(timber, 0.057, 0.49, 0.5, x + s * 0.163, 0.815, 9.6)
    detail.beam(pale, 0.021, [x - 0.21, 0.63, 9.85], [x + 0.21, 1.01, 9.85])
  }
  const leaf = bridge.finish('Drawbridge - west', bridgeRoot)
  const east = new T.Group()
  east.name = 'East pivot'
  east.position.copy(position('gate'))
  const twin = leaf.clone()
  twin.name = 'Drawbridge - east'
  twin.rotation.y = Math.PI
  east.add(twin)
  root.add(east)
  const cable = new T.CylinderGeometry(0.028, 0.028, 1, 6)
  const fibre = new T.MeshStandardMaterial({ color: timber })
  const ropes: T.Mesh[] = []
  for (const pivot of [bridgeRoot, east]) {
    const { x, y, z } = pivot.position
    for (const s of [-1, 1]) {
      const side = z + s * 0.773
      detail.round(timber, 0.146, 0.229, y + 0.46, x, y / 2 - 0.166, side)
      detail.round(wood, 0.128, 0.171, 1.98, x, y + 0.843, side)
      detail.round(0x4e4555, 0.238, 0.29, 0.521, x, 0.21, side)
      for (const h of [-0.38, 0.25, 1.55]) {
        detail.round(teal, 0.165, 0.171, 0.115, x, y + h, side)
        detail.round(gold, 0.17, 0.17, 0.05, x, y + h + 0.083, side)
      }
      detail.beam(timber, 0.216, [x, y + 1.725, side - 0.14], [x, y + 1.725, side + 0.14], 12)
      detail.beam(gold, 0.148, [x, y + 1.725, side - 0.157], [x, y + 1.725, side + 0.157], 12)
      detail.beam(wood, 0.078, [x, y + 1.725, side - 0.183], [x, y + 1.725, side + 0.183], 8)
      detail.beam(wood, 0.09, [x, y - 1, side], [x + (pivot === east ? 0.53 : -0.53), y - 0.09, side])
      const rope = new T.Mesh(cable, fibre)
      rope.name = 'Tension cable'
      rope.castShadow = true
      decor.add(rope)
      ropes.push(rope)
    }
  }
  walk.finish('Harbor, paths and steps', root)
  detail.finish('Posts, ropes and cargo', decor)
  const up = new T.Vector3(0, 1, 0),
    diff = new T.Vector3()
  let last = -1
  function setAngle(angle: number) {
    if (last === angle) return
    last = angle
    ropes.forEach((rope, i) => {
      const pivot = i < 2 ? bridgeRoot : east
      const sign = i < 2 ? 1 : -1
      const side = i % 2 ? 1 : -1
      pivot.rotation.z = sign * angle
      const { x, y, z } = pivot.position
      diff.set(sign * 2.66, -0.04, side * 0.676).applyAxisAngle(axis, sign * angle)
      diff.y -= 1.794
      diff.z -= side * 0.773
      rope.position.set(x, y + 1.794, z + side * 0.773).addScaledVector(diff, 0.5)
      rope.scale.y = diff.length()
      rope.quaternion.setFromUnitVectors(up, diff.normalize())
    })
  }
  const axis = new T.Vector3(0, 0, 1)
  setAngle(0.685)
  return { setAngle }
}
