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

  // Four hydraulic actuators bridge the fixed engine frame and the vectoring
  // nozzle. Their barrels stay mounted to the aft casing while the polished
  // piston rods follow the gimbal's moving hardpoints.
  const mounts = new Mill()
  const hardpoints = [0, 1, 2, 3].map((i) => (i * tau) / 4)
  for (const angle of hardpoints) {
    mounts.box(m.carbon, 2.105, 1.16, angle, 0.2, 0.16, 0.13, 0.025)
    mounts.box(m.dark, 2.112, 1.18, angle, 0.14, 0.11, 0.12, 0.018)
    mounts.bolt(m.bright, 2.101, 1.163, angle, 0.045, 0.056)
  }
  mounts.finish(parent, 'Vector actuator fixed hardpoints')

  // Seat each of the four larger actuators between two neighbouring leaf hinges.
  const gapAngle = (angle: number) => (Math.floor((angle / tau) * count) + 0.5) * tau / count
  const movingMounts = new Mill()
  for (const angle of hardpoints) {
    const x = 2.66 - pivot
    const a = gapAngle(angle)
    movingMounts.box(m.dark, x - 0.044, 1.037, a, 0.16, 0.103, 0.211, 0.014)
    movingMounts.box(m.carbon, x, 1.13, a, 0.17, 0.15, 0.13, 0.024)
    movingMounts.box(m.satin, x + 0.025, 1.15, a, 0.08, 0.11, 0.14, 0.018)
    movingMounts.bolt(m.bright, x + 0.04, 1.16, a, 0.041, 0.05)
  }
  movingMounts.finish(vector, 'Vector actuator moving clevises')

  const actuatorAxis = new T.Vector3(0, 1, 0)
  const mainActuatorCount = hardpoints.length
  const mainBarrels = new T.InstancedMesh(
    new T.CylinderGeometry(1, 1, 1, 20),
    m.dark,
    mainActuatorCount,
  )
  mainBarrels.name = 'Hydraulic pressure barrels'
  const mainShoulders = new T.InstancedMesh(
    new T.CylinderGeometry(1, 1, 1, 20),
    m.satin,
    mainActuatorCount,
  )
  mainShoulders.name = 'Hydraulic barrel shoulders'
  const mainGlands = new T.InstancedMesh(
    new T.CylinderGeometry(1, 1, 1, 20),
    m.bright,
    mainActuatorCount,
  )
  mainGlands.name = 'Hydraulic rod glands'
  const mainRibs = new T.InstancedMesh(
    new T.TorusGeometry(1, 0.09, 7, 24).rotateX(Math.PI / 2),
    m.black,
    mainActuatorCount * 3,
  )
  mainRibs.name = 'Hydraulic barrel ribs'
  const mainRods = new T.InstancedMesh(
    new T.CylinderGeometry(1, 1, 1, 16),
    m.bright,
    mainActuatorCount,
  )
  mainRods.name = 'Chrome piston rod'
  const mainSeals = new T.InstancedMesh(
    new T.CylinderGeometry(1, 1, 1, 18),
    m.black,
    mainActuatorCount,
  )
  mainSeals.name = 'Hydraulic piston seals'
  const mainEyes = new T.InstancedMesh(
    new T.CylinderGeometry(1, 1, 1, 16),
    m.satin,
    mainActuatorCount,
  )
  mainEyes.name = 'Hydraulic rod eyes'
  const mainHoses = new T.InstancedMesh(
    new T.CylinderGeometry(1, 1, 1, 10),
    m.black,
    mainActuatorCount,
  )
  mainHoses.name = 'Flexible hydraulic lines'
  const mainFerrules = new T.InstancedMesh(
    new T.CylinderGeometry(1, 1, 1, 12),
    m.brass,
    mainActuatorCount * 2,
  )
  mainFerrules.name = 'Hydraulic line ferrules'
  const mainJoints = new T.InstancedMesh(
    new T.SphereGeometry(1, 16, 12),
    m.dark,
    mainActuatorCount * 2,
  )
  mainJoints.name = 'Spherical bearing'
  for (const batch of [
    mainBarrels,
    mainShoulders,
    mainGlands,
    mainRibs,
    mainRods,
    mainSeals,
    mainEyes,
    mainHoses,
    mainFerrules,
    mainJoints,
  ]) {
    batch.castShadow = batch.receiveShadow = true
    parent.add(batch)
  }

  const mainFixed = hardpoints.map((angle) => ({
    angle,
    fixed: polar(2.105, 1.16, angle),
    moving: polar(2.66 - pivot, 1.13, gapAngle(angle)),
    tangent: new T.Vector3(0, -Math.cos(angle), -Math.sin(angle)).multiplyScalar(0.078),
  }))
  const mainTempMatrix = new T.Matrix4()
  const mainTempQuaternion = new T.Quaternion()
  const mainTempPosition = new T.Vector3()
  const mainTempDirection = new T.Vector3()
  const mainTempScale = new T.Vector3()
  const parentWorldInverse = new T.Matrix4()
  const prepareActuatorMatrices = () => {
    parent.updateWorldMatrix(true, false)
    vector.updateWorldMatrix(true, true)
    parentWorldInverse.copy(parent.matrixWorld).invert()
  }

  function setMainCylinder(
    mesh: T.InstancedMesh,
    index: number,
    from: T.Vector3,
    to: T.Vector3,
    radius: number,
    length?: number,
  ) {
    mainTempDirection.copy(to).sub(from)
    const segmentLength = length ?? mainTempDirection.length()
    mainTempPosition.copy(from).add(to).multiplyScalar(0.5)
    mainTempQuaternion.setFromUnitVectors(actuatorAxis, mainTempDirection.normalize())
    mainTempScale.set(radius, segmentLength, radius)
    mainTempMatrix.compose(mainTempPosition, mainTempQuaternion, mainTempScale)
    mesh.setMatrixAt(index, mainTempMatrix)
  }

  function setMainRib(index: number, position: T.Vector3, orientation: T.Quaternion) {
    mainTempMatrix.compose(position, orientation, mainTempScale.setScalar(0.066))
    mainRibs.setMatrixAt(index, mainTempMatrix)
  }

  function setMainJoint(index: number, position: T.Vector3) {
    mainTempMatrix.compose(position, new T.Quaternion(), mainTempScale.setScalar(0.054))
    mainJoints.setMatrixAt(index, mainTempMatrix)
  }

  const updateHydraulics = (prepared = false) => {
    if (!prepared) prepareActuatorMatrices()
    mainFixed.forEach(({ fixed, moving, tangent }, i) => {
      const transformed = moving.clone().applyMatrix4(vector.matrixWorld).applyMatrix4(parentWorldInverse)
      const transition = fixed.clone().lerp(transformed, 0.66)
      const barrelAxis = transition.clone().sub(fixed).normalize()
      const rodAxis = transformed.clone().sub(transition).normalize()
      setMainCylinder(mainBarrels, i, fixed, transition, 0.064)
      setMainCylinder(mainShoulders, i, transition.clone().sub(barrelAxis.clone().multiplyScalar(0.035)), transition.clone().add(barrelAxis.clone().multiplyScalar(0.035)), 0.069, 0.07)
      setMainCylinder(mainGlands, i, transition.clone().sub(barrelAxis.clone().multiplyScalar(0.042)), transition.clone().add(barrelAxis.clone().multiplyScalar(0.042)), 0.059, 0.084)
      for (let rib = 0; rib < 3; rib++) {
        const position = fixed.clone().lerp(transition, 0.2 + rib * 0.11)
        setMainRib(i * 3 + rib, position, mainTempQuaternion.setFromUnitVectors(actuatorAxis, barrelAxis))
      }
      setMainCylinder(mainRods, i, transition, transformed, 0.029)
      const sealCenter = transition.clone().add(rodAxis.clone().multiplyScalar(0.038))
      setMainCylinder(mainSeals, i, sealCenter.clone().sub(rodAxis.clone().multiplyScalar(0.0225)), sealCenter.clone().add(rodAxis.clone().multiplyScalar(0.0225)), 0.039, 0.045)
      const eyeCenter = transformed.clone().sub(rodAxis.clone().multiplyScalar(0.04))
      setMainCylinder(mainEyes, i, eyeCenter.clone().sub(rodAxis.clone().multiplyScalar(0.04)), eyeCenter.clone().add(rodAxis.clone().multiplyScalar(0.04)), 0.044, 0.08)
      setMainCylinder(mainHoses, i, fixed.clone().add(tangent), transformed.clone().add(tangent), 0.013)
      for (let end = 0; end < 2; end++) {
        const anchor = (end ? transformed : fixed).clone().add(tangent)
        const axis = end ? rodAxis : barrelAxis
        setMainCylinder(
          mainFerrules,
          i * 2 + end,
          anchor.clone().sub(axis.clone().multiplyScalar(0.0225)),
          anchor.clone().add(axis.clone().multiplyScalar(0.0225)),
          0.021,
          0.045,
        )
      }
      setMainJoint(i, fixed)
      setMainJoint(mainActuatorCount + i, transformed)
    })
    for (const batch of [
      mainBarrels,
      mainShoulders,
      mainGlands,
      mainRibs,
      mainRods,
      mainSeals,
      mainEyes,
      mainHoses,
      mainFerrules,
      mainJoints,
    ]) {
      batch.instanceMatrix.needsUpdate = true
      batch.computeBoundingSphere()
    }
  }

  // Each feather now has its own small cylinder and piston. Repeated parts
  // share one geometry/material batch, while the target groups remain children
  // of their corresponding leaves so each piston follows leaf articulation.
  const bladeAngles = Array.from({ length: count }, (_, i) => (i * tau) / count)
  const bladeTargets = petals.map((leaf, i) => {
    const target = new T.Group()
    target.name = 'Blade actuator target ' + String(i + 1).padStart(2, '0')
    target.position.set(0.645, 0, -0.043)
    leaf.add(target)
    return target
  })
  const barrelInstances = new T.InstancedMesh(
    new T.CylinderGeometry(1, 1, 1, 16),
    m.dark,
    count,
  )
  barrelInstances.name = 'Blade hydraulic pressure barrels'
  barrelInstances.castShadow = barrelInstances.receiveShadow = true
  parent.add(barrelInstances)

  const pistonInstances = new T.InstancedMesh(
    new T.CylinderGeometry(1, 1, 1, 12),
    m.bright,
    count,
  )
  pistonInstances.name = 'Blade hydraulic piston rods'
  pistonInstances.castShadow = pistonInstances.receiveShadow = true
  parent.add(pistonInstances)

  const jointInstances = new T.InstancedMesh(new T.SphereGeometry(1, 12, 8), m.satin, count * 2)
  jointInstances.name = 'Blade hydraulic spherical joints'
  jointInstances.castShadow = jointInstances.receiveShadow = true
  parent.add(jointInstances)

  const clevisGeometry = new T.BoxGeometry(0.091, 0.097, 0.077)
  const clevisInstances = new T.InstancedMesh(clevisGeometry, m.carbon, count * 2)
  clevisInstances.name = 'Blade hydraulic clevises'
  clevisInstances.castShadow = clevisInstances.receiveShadow = true
  parent.add(clevisInstances)

  const pinInstances = new T.InstancedMesh(
    new T.CylinderGeometry(1, 1, 1, 12),
    m.bright,
    count * 2,
  )
  pinInstances.name = 'Blade hydraulic pivot pins'
  pinInstances.castShadow = pinInstances.receiveShadow = true
  parent.add(pinInstances)

  // Seat both collars on the hinge race, in front of the variable aperture.
  const collars = new Mill()
  collars.ring(m.dark, 2.48 - pivot, 1.108, 0.133, 0.087, 0.009)
  collars.ring(m.bronze, 2.421 - pivot, 1.116, 0.027, 0.072, 0.005)
  collars.ring(m.bright, 2.545 - pivot, 1.102, 0.021, 0.048, 0.004)
  collars.finish(vector, 'Blade actuator bearing race')

  const yAxis = new T.Vector3(0, 1, 0)
  const xAxis = new T.Vector3(1, 0, 0)
  const tempMatrix = new T.Matrix4()
  const tempQuaternion = new T.Quaternion()
  const tempScale = new T.Vector3()
  const tempPosition = new T.Vector3()
  const tempDirection = new T.Vector3()
  const tempWorld = new T.Vector3()
  const parentQuaternion = new T.Quaternion()
  const inverseParentQuaternion = new T.Quaternion()
  const leafQuaternion = new T.Quaternion()
  function setCylinder(
    mesh: T.InstancedMesh,
    index: number,
    from: T.Vector3,
    to: T.Vector3,
    radius: number,
  ) {
    tempDirection.copy(to).sub(from)
    const length = Math.max(tempDirection.length(), 0.001)
    tempPosition.copy(from).add(to).multiplyScalar(0.5)
    tempQuaternion.setFromUnitVectors(yAxis, tempDirection.normalize())
    tempScale.set(radius, length, radius)
    tempMatrix.compose(tempPosition, tempQuaternion, tempScale)
    mesh.setMatrixAt(index, tempMatrix)
  }

  function setJoint(index: number, position: T.Vector3, radius: number) {
    tempMatrix.compose(position, new T.Quaternion(), tempScale.setScalar(radius))
    jointInstances.setMatrixAt(index, tempMatrix)
  }

  function setClevis(index: number, position: T.Vector3, quaternion: T.Quaternion) {
    tempMatrix.compose(position, quaternion, tempScale.set(1, 1, 1))
    clevisInstances.setMatrixAt(index, tempMatrix)
  }

  function setPin(index: number, point: T.Vector3, direction: T.Vector3) {
    tempPosition.copy(point)
    tempDirection.copy(direction).normalize().multiplyScalar(0.088)
    setCylinder(pinInstances, index, tempPosition.clone().sub(tempDirection), tempPosition.clone().add(tempDirection), 0.02)
  }

  const bladeActuators = bladeAngles.map((angle, i) => {
    const fixed = polar(2.514 - pivot, 1.12, angle)
    const fixedTangent = new T.Vector3(0, -Math.cos(angle), -Math.sin(angle))
    const fixedQuaternion = new T.Quaternion().setFromAxisAngle(xAxis, angle)
    return { fixed, fixedTangent, fixedQuaternion, target: bladeTargets[i], leaf: petals[i] }
  })

  const gimbalToParent = new T.Matrix4()
  const gimbalRotation = new T.Quaternion()
  const updateBladeActuators = (prepared = false) => {
    if (!prepared) prepareActuatorMatrices()
    parent.matrixWorld.decompose(tempPosition, parentQuaternion, tempScale)
    inverseParentQuaternion.copy(parentQuaternion).invert()
    gimbalToParent.multiplyMatrices(parentWorldInverse, vector.matrixWorld)
    gimbalRotation.setFromRotationMatrix(gimbalToParent)
    bladeActuators.forEach(({ fixed: anchor, fixedTangent, fixedQuaternion, target, leaf }, i) => {
      const fixed = anchor.clone().applyMatrix4(gimbalToParent)
      tempWorld.setFromMatrixPosition(target.matrixWorld).applyMatrix4(parentWorldInverse)
      const moving = tempWorld
      const gland = fixed.clone().lerp(moving, 0.51)
      const rodStart = gland.clone().lerp(fixed, 0.06)
      setCylinder(barrelInstances, i, fixed, gland, 0.034)
      setCylinder(pistonInstances, i, rodStart, moving, 0.019)
      setJoint(i, fixed, 0.05)
      setJoint(count + i, moving, 0.046)

      setClevis(i, fixed, tempQuaternion.copy(gimbalRotation).multiply(fixedQuaternion))
      leaf.matrixWorld.decompose(tempPosition, leafQuaternion, tempScale)
      tempQuaternion.copy(inverseParentQuaternion).multiply(leafQuaternion)
      setClevis(count + i, moving, tempQuaternion)


      setPin(i, fixed, fixedTangent.clone().applyQuaternion(gimbalRotation))
      tempDirection.set(0, -1, 0).applyQuaternion(leafQuaternion).applyQuaternion(inverseParentQuaternion)
      setPin(count + i, moving, tempDirection)
    })
    barrelInstances.instanceMatrix.needsUpdate = true
    pistonInstances.instanceMatrix.needsUpdate = true
    jointInstances.instanceMatrix.needsUpdate = true
    clevisInstances.instanceMatrix.needsUpdate = true
    pinInstances.instanceMatrix.needsUpdate = true
    barrelInstances.computeBoundingSphere()
    pistonInstances.computeBoundingSphere()
    jointInstances.computeBoundingSphere()
    clevisInstances.computeBoundingSphere()
    pinInstances.computeBoundingSphere()
  }

  const updateActuators = () => {
    prepareActuatorMatrices()
    updateHydraulics(true)
    updateBladeActuators(true)
  }
  updateActuators()
  return { petals, vector, updateHydraulics, updateBladeActuators, updateActuators }
}
