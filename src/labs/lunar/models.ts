import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const white = 0xdfe5e4,
  dark = 0x222833,
  gray = 0x75818a,
  blue = 0x1e3358,
  safety = 0xed5817
const glass = 0x0b1a28,
  lamp = 0x9aefff,
  beacon = 0xff782c,
  reflector = 0xd3dce0
const quarter = Math.PI / 2
type Point = [number, number, number]

// Batch the stationary parts by finish, including the rover tyres and dish struts.
export function buildBase(scene: T.Scene) {
  const batches = new Map<number, T.BufferGeometry[]>()
  let frame = new T.Matrix4()
  function place(x: number, y: number, z: number, yaw: number, draw: () => void) {
    const previous = frame
    frame = frame.clone().multiply(new T.Matrix4().makeRotationY(yaw).setPosition(x, y, z))
    draw()
    frame = previous
  }

  function part(color: number, source: T.BufferGeometry, x: number, y: number, z: number) {
    const geom = source.index ? source.toNonIndexed() : source
    geom.translate(x, y, z).applyMatrix4(frame)
    const group = batches.get(color) ?? []
    group.push(geom)
    batches.set(color, group)
  }
  function box(color: number, size: Point, x: number, y: number, z: number, tilt = 0) {
    part(color, new T.BoxGeometry(...size).rotateX(tilt), x, y, z)
  }
  function pipe(color: number, radius: number, from: Point, to: Point, sides = 8) {
    const v = new T.Vector3(...from),
      w = new T.Vector3(...to)
    const direction = w.clone().sub(v)
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), direction.normalize())
    const tube = new T.CylinderGeometry(radius, radius, v.distanceTo(w), sides).applyQuaternion(q)
    const mid = v.lerp(w, 0.5)
    part(color, tube, mid.x, mid.y, mid.z)
  }
  function light(x: number, y: number, z: number) {
    pipe(gray, 0.036, [x, -0.1, z], [x, y, z])
    pipe(safety, 0.063, [x, y - 0.43, z], [x, y, z])
    pipe(lamp, 0.065, [x, y - 0.23, z], [x, y - 0.08, z])
  }

  function panel() {
    pipe(dark, 0.1, [0, -0.7, 0], [0, 1.55, 0])
    box(white, [4.2, 2.3, 0.12], 0, 1.55, 0, -0.58)
    box(blue, [4.11, 2.21, 0.15], 0, 1.55, 0, -0.58)
    for (let i = -4; i <= 4; i++) box(gray, [0.013, 2.23, 0.16], i / 2, 1.55, 0, -0.58)
    for (let i = -3; i <= 3; i++) box(gray, [4.1, 0.012, 0.16], 0, 1.55 + i * 0.26, -i * 0.17, -0.58)
  }

  function habitat() {
    const cylinder = (color: number, radius: number, a: number, b: number) =>
      pipe(color, radius, [0, 1.94, a], [0, 1.94, b], 24)
    cylinder(white, 1.53, -6.6, 0)
    for (let i = 0; i <= 6; i++) {
      cylinder(gray, 1.565, -i - 0.32, -i - 0.24)
      cylinder(white, 1.605, -i - 0.27, -i - 0.12)
    }
    cylinder(safety, 1.61, -1.12, -0.88)
    cylinder(safety, 1.61, -5.12, -4.88)
    cylinder(dark, 1.36, -0.1, 0.1)
    cylinder(gray, 1.24, 0.1, 0.18)
    cylinder(white, 1.14, 0.18, 0.23)
    cylinder(dark, 0.95, 0.23, 0.26)
    cylinder(glass, 0.79, 0.26, 0.32)
    cylinder(blue, 0.6, 0.32, 0.33)
    cylinder(gray, 0.59, 0.33, 0.34)
    cylinder(white, 0.54, 0.34, 0.35)
    box(dark, [0.59, 0.23, 0.05], 0, 2.07, 0.36)
    box(blue, [0.53, 0.17, 0.06], 0, 2.07, 0.365)
    box(safety, [0.32, 0.045, 0.08], 0, 1.84, 0.38)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      pipe(
        white,
        0.038,
        [0.86 * Math.cos(a), 1.94 + 0.86 * Math.sin(a), 0.24],
        [0.86 * Math.cos(a), 1.94 + 0.86 * Math.sin(a), 0.29],
      )
    }
    part(lamp, new T.TorusGeometry(1.05, 0.033, 6, 42), 0, 1.94, 0.25)
    for (const side of [1, -1]) {
      for (const z of [-0.6, -3.6, -5.6]) {
        box(dark, [0.21, 0.66, 0.71], side * 1.44, 2.37, z)
        box(glass, [0.22, 0.52, 0.58], side * 1.45, 2.37, z)
        box(lamp, [0.23, 0.05, 0.56], side * 1.45, 2.15, z)
        pipe(gray, 0.09, [side * 1.2, 1.75, z], [side * 1.7, -0.1, z])
        box(dark, [0.58, 0.48, 0.65], side * 1.7, 0, z)
      }
      pipe(safety, 0.04, [side * 0.67, 1.35, 0.3], [side * 0.67, 0.55, 2.3])
      for (const z of [0.45, 2.1]) pipe(gray, 0.035, [side * 0.67, 1.44 - z * 0.4, z], [side * 0.67, 0, z])
    }
    for (let i = 0; i < 8; i++) box(gray, [1.37, 0.13, 0.27], 0, 0.82 - i * 0.1, 0.36 + i * 0.25)
    box(white, [0.95, 0.26, 2.6], 0, 3.5, -2.5)
    pipe(gray, 0.04, [0, 3.6, -1.5], [0, 4.35, -1.5])
    box(beacon, [0.14, 0.18, 0.14], 0, 4.35, -1.5)
  }

  function dish() {
    pipe(dark, 1.57, [0, -0.3, 0], [0, 0.69, 0], 16)
    pipe(white, 1.36, [0, 0.69, 0], [0, 1.1, 0], 16)
    pipe(gray, 0.63, [0, 1.1, 0], [0, 3.8, 0], 12)
    pipe(safety, 0.76, [0, 2.45, 0], [0, 2.84, 0], 16)
    for (const side of [-1, 1]) {
      pipe(white, 0.22, [side * 0.4, 2.4, 0], [side * 1.44, 4.19, 0])
      pipe(gray, 0.12, [side * 1.44, 4.19, 0], [side * 1.44, 4.79, 0.19])
      box(safety, [0.48, 0.8, 0.59], side * 1.44, 4.23, 0.06)
    }
    const parent = frame
    frame = frame.clone().multiply(new T.Matrix4().makeRotationX(0.86).setPosition(0, 4.54, 0))
    const bowl = (r: number) => 0.118 * r * r
    const profile = Array.from({ length: 12 }, (_, i) => new T.Vector2(i / 4, bowl(i / 4)))
    part(reflector, new T.LatheGeometry(profile, 48), 0, 0, 0)
    for (const r of [0.7, 1.42, 2.12, 2.75]) {
      part(gray, new T.TorusGeometry(r, r === 2.75 ? 0.049 : 0.01, 5, 48).rotateX(quarter), 0, bowl(r), 0)
    }
    for (let i = 0; i < 24; i++) {
      place(0, 0, 0, (i * Math.PI) / 12, () => {
        for (let j = 0; j < 5; j++) {
          const r = j * 0.55,
            next = r + 0.55
          pipe(gray, 0.012, [r, bowl(r), 0], [next, bowl(next), 0], 4)
        }
        if (i % 6 === 0) pipe(dark, 0.043, [2.74, bowl(2.74), 0], [0, 2.23, 0])
      })
    }
    pipe(gray, 0.32, [0, 2.05, 0], [0, 2.43, 0], 12)
    pipe(safety, 0.22, [0, 2.43, 0], [0, 2.54, 0], 12)
    frame = parent
  }

  function rover() {
    box(gray, [1.6, 0.45, 2.65], 0, 0.78, 0)
    box(white, [1.67, 0.49, 2.17], 0, 1.02, -0.18)
    box(safety, [1.69, 0.13, 2.2], 0, 1.06, -0.18)
    for (const side of [-1, 1]) {
      for (const z of [-1, 0, 1]) {
        const wheel = (finish: number, r: number, a: number, b: number) =>
          pipe(finish, r, [a * side, 0.37, z], [b * side, 0.37, z], 16)
        wheel(dark, 0.375, 0.9, 1.21)
        wheel(gray, 0.255, 1.2, 1.22)
        wheel(dark, 0.145, 1.22, 1.26)
        wheel(safety, 0.084, 1.26, 1.27)
        for (let i = 0; i < 16; i++) {
          const a = (i * Math.PI) / 8
          box(
            0x36393d,
            [0.31, 0.026, 0.06],
            1.055 * side,
            0.37 + Math.cos(a) * 0.371,
            z + Math.sin(a) * 0.371,
            a,
          )
        }
        pipe(white, 0.065, [side * 1.28, 0.37, z], [side * 1.28, 0.82, z * 0.57])
        pipe(gray, 0.08, [side * 1.28, 0.82, z * 0.57], [side * 0.77, 0.82, z * 0.57])
      }
      box(lamp, [0.36, 0.09, 0.04], side * 0.48, 0.86, 1.34)
      box(dark, [0.29, 0.38, 1.6], side * 0.54, 1.4, -0.34)
      box(white, [0.33, 0.34, 1.5], side * 0.54, 1.43, -0.35)
    }
    pipe(gray, 0.085, [0, 1.17, 0.57], [0, 2.22, 0.57])
    box(white, [0.9, 0.34, 0.36], 0, 2.22, 0.56)
    box(glass, [0.78, 0.23, 0.04], 0, 2.22, 0.76)
    for (const x of [-0.24, 0.24]) {
      pipe(gray, 0.108, [x, 2.22, 0.75], [x, 2.22, 0.86], 16)
      pipe(blue, 0.085, [x, 2.22, 0.86], [x, 2.22, 0.88], 16)
      pipe(lamp, 0.029, [x - 0.03, 2.26, 0.88], [x - 0.03, 2.26, 0.89])
    }
    box(gray, [0.76, 0.21, 0.43], 0, 1.3, -0.95)
    for (let i = -3; i <= 3; i++) box(dark, [0.038, 0.22, 0.46], i * 0.09, 1.3, -0.95)
    for (let i = -3; i <= 3; i++) box(dark, [0.032, 0.19, 0.04], i * 0.075, 0.88, 1.33)
    for (const x of [-0.54, 0.54]) {
      pipe(dark, 0.026, [x, 1.31, -1.1], [x, 1.31, 0.78])
      box(safety, [0.32, 0.12, 0.04], x, 1.45, 0.43)
      box(blue, [0.34, 0.028, 1.23], x, 1.61, -0.38)
    }
    pipe(dark, 0.013, [-0.43, 1.58, -1], [-0.43, 2.52, -1])
    box(beacon, [0.045, 0.08, 0.045], -0.43, 2.55, -1)
  }

  place(6.6, 0, -11.75, -0.92, habitat)
  place(13, 0, -15.6, -1.16, habitat)
  place(-4.4, 0, -24, -1.03, habitat)
  place(3.65, 0, -16, -0.9, dish)
  place(-4.78, 0, -7.9, 0.22, rover)
  for (const x of [-17, -12.5, -8]) place(x, 0, -18, 0.23, panel)
  for (const x of [10, 14.5, 19]) place(x, 0, -23, -0.34, panel)
  for (const z of [-5.6, -9.2, -12.8, -16.4]) {
    light(2, 0.77, z)
    if (z !== -5.6) light(-3.9, 0.77, z)
  }
  place(10.6, 0, -14.5, 0.2, () => {
    for (let j = 0; j < 4; j++)
      place(0, 0, 0, j * quarter, () => {
        pipe(gray, 0.045, [-0.36, -0.4, 0.36], [-0.36, 7, 0.36])
        for (let i = 0; i < 7; i++) {
          pipe(white, 0.027, [-0.36, i, 0.36], [0.36, i + 1, 0.36])
          pipe(safety, 0.057, [-0.36, i, 0.36], [0.36, i, 0.36])
        }
      })
    box(white, [1.32, 0.22, 1.32], 0, 7, 0)
    pipe(dark, 0.04, [0, 7, 0], [0, 8.2, 0])
    box(beacon, [0.13, 0.21, 0.13], 0, 8.2, 0)
  })

  for (const [color, parts] of batches) {
    const material =
      color === lamp || color === beacon
        ? new T.MeshBasicMaterial({ color })
        : new T.MeshStandardMaterial({ color, side: T.DoubleSide, metalness: 0.19, roughness: 0.56 })
    const mesh = new T.Mesh(mergeGeometries(parts), material)
    mesh.castShadow = true
    mesh.receiveShadow = color !== reflector
    scene.add(mesh)
  }
}
