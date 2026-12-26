import * as T from 'three'
import { Mill, tau, polar, assembly, type Alloys } from './machining'
import feather from './feather.json'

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
  // A fixed, stepped carrier covers the roots without following the steering
  // motion. The last lip sits outside the full sweep of the petals.
  const hingeX = 2.465
  const hingeRadius = 1
  const seatX = 2.602
  const seatRadius = 1.195
  b.turn(m.dark, [
    [2.116, 0.853],
    [2.117, 1.047],
    [2.276, 1.072],
    [2.427, 1.058],
    [2.435, 0.9],
    [2.57, 0.83],
    [2.57, 0.804],
    [2.15, 0.84],
    [2.116, 0.853],
  ])
  b.ring(m.bronze, 2.169, 1.109, 0.058, 0.105)
  b.ring(m.carbon, 2.283, 1.118, 0.157, 0.11)
  b.ring(m.bright, 2.37, 1.143, 0.055, 0.091)
  b.ring(m.dark, 2.487, 1.171, 0.193, 0.126, 0.009)
  b.ring(m.bronze, 2.421, 1.182, 0.027, 0.072, 0.005)
  b.ring(m.bright, 2.577, 1.166, 0.021, 0.049, 0.004)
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
    b.bolt(m.brass, 2.319, 1.122, a, 0.029, 0.04)
    b.box(m.dark, 2.459, 1.114, a, 0.218, 0.185, 0.124, 0.019)
    b.box(m.satin, 2.488, 1.17, a, 0.234, 0.132, 0.042, 0.015)
    b.box(m.black, 2.464, 1.195, a, 0.136, 0.035, 0.011)
    b.bolt(m.satin, 2.396, 1.096, a + 0.119, 0.028, 0.028, true)
    b.bolt(m.satin, 2.396, 1.096, a - 0.119, 0.028, 0.028, true)
  }
  b.finish(parent, 'Igniter and actuator ring')

  // A petal lives in its hinge space. All blades share these geometries.
  const prototype = new T.Group()
  // One bevelled Blender master in hinge coordinates, reused by all 18 leaves.
  for (const [finish, data] of Object.entries(feather)) {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(data.p.map(v => v / 100000), 3))
    geometry.setAttribute('normal', new T.Float32BufferAttribute(data.n.map(v => v / 10000), 3))
    geometry.normalizeNormals()
    geometry.setIndex(data.i)
    b.add(m[finish as keyof Alloys], geometry)
  }
  b.finish(prototype, 'Feather')
  // All 18 pivot brackets stay on the same bearing race, even when the
  // nozzle is detached from the other modules in the exploded view.
  const vector = assembly(parent, 'Nozzle hinge ring')
  vector.position.x = hingeX
  const petals: T.Group[] = []
  const saddleX = 0.645
  const saddleZ = -0.043
  const xAxis = new T.Vector3(1, 0, 0)
  const yAxis = new T.Vector3(0, 1, 0)
  const links = Array.from({ length: count }, (_, i) => {
    const angle = (i * tau) / count
    const id = String(i + 1).padStart(2, '0')
    const base = assembly(vector, 'Hinge ' + id)
    base.rotation.x = angle
    const leaf = prototype.clone()
    leaf.name = 'Nozzle petal ' + id
    leaf.position.z = hingeRadius
    base.add(leaf)
    petals.push(leaf)
    const target = assembly(leaf, 'Blade actuator target ' + id)
    target.position.set(saddleX, 0, saddleZ)
    return {
      leaf,
      target,
      fixed: polar(seatX, seatRadius, angle),
      hinge: polar(hingeX, hingeRadius, angle),
      rotation: base.quaternion,
      cos: Math.cos(angle),
      sin: Math.sin(angle),
    }
  })

  function instances(name: string, geometry: T.BufferGeometry, finish: T.Material, n = count) {
    const mesh = new T.InstancedMesh(geometry, finish, n)
    mesh.name = 'Blade hydraulic ' + name
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  const barrels = instances('pressure barrels', new T.CylinderGeometry(1, 1, 1, 16), m.dark)
  const rods = instances('piston rods', new T.CylinderGeometry(1, 1, 1, 12), m.bright)
  const joints = instances('spherical joints', new T.SphereGeometry(1, 12, 8), m.satin, count * 2)
  const clevises = instances('clevises', new T.BoxGeometry(0.091, 0.097, 0.077), m.carbon, count * 2)
  const pins = instances('pivot pins', new T.CylinderGeometry(0.02, 0.02, 0.176, 12), m.bright, count * 2)
  const batches = [barrels, rods, joints, clevises, pins]
  const matrix = new T.Matrix4()
  const scale = new T.Vector3()
  const pos = new T.Vector3()
  const axis = new T.Vector3()
  const rotation = new T.Quaternion()
  const leafRotation = new T.Quaternion()
  const moving = new T.Vector3()
  const unit = new T.Vector3(1, 1, 1)

  function bearing(i: number, point: T.Vector3, orientation: T.Quaternion, radius: number) {
    joints.setMatrixAt(i, matrix.compose(point, orientation, scale.setScalar(radius)))
    matrix.compose(point, orientation, unit)
    clevises.setMatrixAt(i, matrix)
    pins.setMatrixAt(i, matrix)
  }
  links.forEach(({ fixed, rotation }, i) => bearing(i, fixed, rotation, 0.05))

  // The fixed eye, hinge and saddle form a triangle in each leaf's radial
  // plane. Command the pin-to-pin distance, then solve for the leaf angle.
  const dx = seatX - hingeX
  const dz = seatRadius - hingeRadius
  const sum = dx * dx + dz * dz + saddleX * saddleX + saddleZ * saddleZ
  const product = 2 * Math.hypot(dx, dz) * Math.hypot(saddleX, saddleZ)
  const offset = Math.atan2(dz, dx) - Math.atan2(saddleZ, saddleX)
  const barrelLength = 0.314
  const overlap = 0.023
  const lipSpan = 1.069
  const exitCenter = new T.Vector3()
  const exhaustAxis = xAxis.clone()
  let previousPower = NaN,
    previousX = NaN,
    previousY = NaN
  function drive(power: number, x: number, y: number) {
    if (power === previousPower && x === previousX && y === previousY) return
    previousPower = power
    previousX = x
    previousY = y
    // Common travel adjusts aperture. Differential travel tilts the exit
    // in two axes. Limit diagonal commands to the same circular envelope.
    const neutral = 0.102 - 0.129 * power
    const common = Math.sqrt(sum - product * Math.cos(offset + neutral))
    const stroke = 0.029 / Math.max(1, Math.hypot(x, y))
    let up = 0,
      side = 0
    links.forEach((link, i) => {
      const { fixed, leaf, target, hinge, cos, sin } = link
      const length = common + stroke * (x * cos + y * sin)
      const angle = Math.acos(T.MathUtils.clamp((sum - length * length) / product, -1, 1)) - offset
      leaf.rotation.y = angle
      leafRotation.multiplyQuaternions(link.rotation, leaf.quaternion)
      moving.copy(target.position).applyQuaternion(leafRotation).add(hinge)
      bearing(i + count, moving, leafRotation, 0.046)

      // Work entirely in the exhaust module's local frame. The barrel is
      // rigid and only the exposed length of the chrome rod changes.
      axis.subVectors(moving, fixed).normalize()
      rotation.setFromUnitVectors(yAxis, axis)
      pos.copy(fixed).addScaledVector(axis, barrelLength / 2)
      barrels.setMatrixAt(i, matrix.compose(pos, rotation, scale.set(0.034, barrelLength, 0.034)))
      const exposed = length - barrelLength + overlap
      pos.copy(moving).addScaledVector(axis, -exposed / 2)
      rods.setMatrixAt(i, matrix.compose(pos, rotation, scale.set(0.019, exposed, 0.019)))

      // Recover the exit centre from the first harmonic of the actual lip
      // radii. Flame, spill light and sparks follow the same deflection.
      const radius = hingeRadius - lipSpan * Math.sin(angle) - 0.202 * Math.cos(angle)
      up -= radius * sin
      side += radius * cos
    })
    exitCenter.set(hingeX + lipSpan, (2 * up) / count, (2 * side) / count)
    exhaustAxis.set(lipSpan, exitCenter.y, exitCenter.z).normalize()
    for (const batch of batches) {
      batch.instanceMatrix.needsUpdate = true
      batch.boundingSphere = null
    }
  }
  return { petals, vector, drive, exhaustAxis, exitCenter }
}
