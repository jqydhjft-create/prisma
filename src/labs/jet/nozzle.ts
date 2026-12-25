import * as T from 'three'
import { Mill, tau, grid, assembly, type Alloys, type Finish } from './machining'

export function hotCase(parent: T.Group, m: Alloys) {
  const b = new Mill()
  b.turn(m.bronze, [
    [1.19, 0.898],
    [1.19, 1.045],
    [1.282, 1.059],
    [1.611, 1.028],
    [1.956, 1.043],
    [2.113, 1.016],
    [2.121, 0.921],
    [2.04, 0.901],
    [1.19, 0.898],
  ])
  b.ring(m.dark, 1.251, 1.115, 0.145, 0.198)
  b.ring(m.satin, 1.266, 1.125, 0.048, 0.103)
  b.ring(m.carbon, 1.397, 1.121, 0.126, 0.095)
  b.ring(m.paint, 1.393, 1.129, 0.053, 0.053)
  b.ring(m.dark, 1.706, 1.051, 0.385, 0.06)
  b.ring(m.bright, 1.511, 1.097, 0.047, 0.084)
  b.ring(m.satin, 1.926, 1.093, 0.062, 0.068)
  b.ring(m.carbon, 2.014, 1.077, 0.106, 0.054)
  b.ring(m.bright, 2.111, 1.072, 0.044, 0.116)
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24
    b.ring(i % 4 === 0 ? m.blue : m.fin, 1.716, 1.082, 0.327, 0.059, 0.015, 5, a + 0.009, tau / 24 - 0.018)
    for (let j = 0; j < 3; j++) {
      b.box(m.black, 1.623 + j * 0.079, 1.082, a + 0.13, 0.034, 0.174, 0.014, 0, 0.2)
      b.box(m.bronze, 1.634 + j * 0.079, 1.094, a + 0.13, 0.017, 0.17, 0.013, 0, 0.2)
    }
    b.bolt(m.satin, 1.324, 1.088, a, 0.021, 0.032, true)
    b.bolt(m.dark, 2.095, 1.079, a, 0.02, 0.024)
    if (i % 3 !== 0) continue
    b.box(m.satin, 1.607, 1.132, a, 0.629, 0.098, 0.082, 0.01)
    b.box(m.dark, 1.462, 1.161, a, 0.235, 0.139, 0.092, 0.015)
    b.box(m.bronze, 1.896, 1.116, a, 0.14, 0.14, 0.101, 0.014)
  }
  b.finish(parent, 'Turbine heat shields')
}

export function exhaust(parent: T.Group, m: Alloys) {
  const b = new Mill()
  b.turn(m.dark, [
    [2.116, 0.853],
    [2.117, 1.014],
    [2.276, 1.006],
    [2.6, 0.92],
    [2.696, 0.857],
    [2.621, 0.843],
    [2.15, 0.84],
    [2.116, 0.853],
  ])
  b.ring(m.bronze, 2.169, 1.074, 0.058, 0.105)
  b.ring(m.carbon, 2.283, 1.062, 0.157, 0.11)
  b.ring(m.bright, 2.37, 1.081, 0.055, 0.061)
  b.ring(m.bronze, 2.504, 0.985, 0.184, 0.139)
  b.ring(m.black, 2.227, 0.855, 0.048, 0.601)
  for (const r of [0.342, 0.589, 0.794]) {
    b.ring(m.hot, 2.324, r, 0.081, 0.052)
    b.ring(m.satin, 2.355, r + 0.023, 0.07, 0.027)
  }
  b.turn(m.dark, [
    [2.211, 0.041],
    [2.211, 0.31],
    [2.396, 0.324],
    [2.482, 0.309],
    [2.79, 0.061],
    [2.804, 0.003],
  ])
  const count = 18
  for (let i = 0; i < count; i++) {
    const a = (i * tau) / count
    b.box(m.bronze, 2.329, 0.578, a, 0.088, 0.042, 0.586)
    b.bolt(m.brass, 2.319, 1.064, a, 0.029, 0.04)
    b.box(m.dark, 2.459, 1.044, a, 0.218, 0.185, 0.124, 0.019)
    b.box(m.satin, 2.495, 1.104, a, 0.212, 0.132, 0.042, 0.015)
    b.box(m.black, 2.484, 1.129, a, 0.136, 0.035, 0.011)
    b.bolt(m.satin, 2.396, 1.03, a + 0.119, 0.028, 0.028, true)
    b.bolt(m.satin, 2.396, 1.03, a - 0.119, 0.028, 0.028, true)
  }
  b.finish(parent, 'Igniter and actuator ring')

  // A petal lives in its hinge space. All blades share these geometries.
  const prototype = new T.Group()
  function sheet(
    mat: Finish,
    x: number,
    end: number,
    h: number,
    H: number,
    z: number,
    Z: number,
    angle = 0,
  ) {
    const g = grid(5, 2, (u, v) => {
      const y = (u - 0.5) * T.MathUtils.lerp(h, H, v)
      const radius = T.MathUtils.lerp(z, Z, v) - 0.48 * y * y
      const px = T.MathUtils.lerp(x, end, v) - v * 0.061 * Math.abs(2 * u - 1) ** 6
      return new T.Vector3(px, y, radius + 1).applyAxisAngle(axis, angle).sub(origin)
    })
    b.add(mat, g)
  }
  const axis = new T.Vector3(1, 0, 0),
    origin = new T.Vector3(0, 0, 1)
  sheet(m.carbon, 0.05, 1.009, 0.374, 0.324, -0.075, -0.259, Math.PI / count)
  sheet(m.bronze, 0.098, 1.069, 0.331, 0.262, -0.058, -0.233)
  sheet(m.fin, 0.014, 1.069, 0.332, 0.263, 0.016, -0.199)
  sheet(m.satin, 0.173, 0.924, 0.286, 0.217, -0.001, -0.159)
  sheet(m.dark, 0.091, 0.805, 0.112, 0.073, 0.017, -0.109)
  sheet(m.bronze, 0.844, 1.04, 0.249, 0.252, -0.143, -0.191)
  sheet(m.bright, 1.04, 1.069, 0.252, 0.263, -0.191, -0.199)
  sheet(m.satin, 1.069, 1.069, 0.263, 0.262, -0.199, -0.233)
  for (const s of [-1, 1]) {
    const side = s * 0.153
    b.add(
      m.dark,
      grid(
        2,
        1,
        (u, v) => new T.Vector3(1.008 * u, side * (1 - 0.158 * u), 0.015 - 0.212 * u - 0.039 * v - 0.011),
      ),
    )
  }
  const rod = new T.CylinderGeometry(0.023, 0.029, 0.704, 8)
    .rotateZ(-Math.PI / 2)
    .rotateY(0.268)
    .translate(0.373, 0, -0.016)
  b.add(m.bright, rod)
  b.bolt(m.bronze, 0.725, -0.101, 0, 0.047, 0.048)
  b.finish(prototype, 'Feather')
  const petals: T.Group[] = []
  for (let i = 0; i < count; i++) {
    const base = assembly(parent, 'Hinge ' + String(i + 1).padStart(2, '0'))
    base.rotation.x = (i * tau) / count
    base.position.x = 2.465
    const leaf = prototype.clone()
    leaf.name = 'Nozzle petal ' + String(i + 1).padStart(2, '0')
    leaf.position.z = 1
    base.add(leaf)
    petals.push(leaf)
  }
  // Keep the local part coordinates intact for the coating shader while
  // adding a real articulation pivot. Direct meshes are offset by the pivot
  // in object space, so the final world transform stays unchanged at zero
  // deflection. Petal hinge groups already carry the pivot in their position.
  // Put the gimbal at the throat. The upstream heat shield ends here, so the
  // interface stays closed while the long nozzle section articulates aft.
  const pivot = 2.116
  const vector = new T.Group()
  vector.name = 'Nozzle vector gimbal'
  vector.position.x = pivot
  const children = parent.children.slice()
  parent.add(vector)
  for (const child of children) {
    child.position.x -= pivot
    vector.add(child)
  }
  return { petals, vector }
}
