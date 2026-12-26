import * as T from 'three'
import { sections, type turbofan } from './model'
import { setOrbit, type View } from '../stage'

type Engine = ReturnType<typeof turbofan>

// Collapse duplicate nozzle hardware for real-time drawing. Keep the export hierarchy editable.
export function instancePetals(engine: Engine) {
  const { petals } = engine
  const vector = engine.vector
  const batches = petals[0].children.filter((node) => node instanceof T.Mesh).map((piece) => {
    const { geometry, material } = piece as T.Mesh
    const batch = new T.InstancedMesh(geometry, material, petals.length)
    batch.name = piece.name
    batch.castShadow = batch.receiveShadow = true
    batch.frustumCulled = false
    vector.add(batch)
    return batch
  })
  petals.forEach((leaf) => {
    leaf.visible = false
    leaf.parent!.updateMatrix()
  })
  const local = new T.Matrix4()
  const previous = new Float64Array(petals.length).fill(NaN)
  return () => {
    if (petals.every((leaf, i) => leaf.rotation.y === previous[i])) return
    petals.forEach((leaf, i) => {
      previous[i] = leaf.rotation.y
      leaf.updateMatrix()
      local.multiplyMatrices(leaf.parent!.matrix, leaf.matrix)
      for (const batch of batches) batch.setMatrixAt(i, local)
    })
    for (const batch of batches) {
      batch.instanceMatrix.needsUpdate = true
      batch.boundingSphere = null
    }
  }
}
export const views = ['整机', '进气口', '管线', '尾喷口', '剖视']
const standard = [
  { yaw: -0.794, pitch: 0.235, zoom: 1, x: 0.36, y: -0.49, d: 11.32, w: 17.83 },
  { yaw: -1.501, pitch: 0.054, zoom: 1, x: -2.441, y: -0.164, d: 9.148, w: 9.212 },
  { yaw: -0.073, pitch: 0.16, zoom: 1, x: 0.123, y: -0.183, d: 7.419, w: 9.67 },
  { yaw: 0.747, pitch: 0.13, zoom: 1, x: 3.358, y: -0.209, d: 7.74, w: 12.17 },
  { yaw: -0.22, pitch: 0.237, zoom: 1, x: 0.087, y: -0.184, d: 9.51, w: 14.32 },
]
const exploded = [
  { yaw: -0.126, pitch: 0.136, zoom: 1, x: -0.346, y: -0.36, d: 16.12, w: 28.552 },
  ...sections.map(({ x, shift }, i) => ({
    yaw: [-0.786, -1.03, -0.585, -0.663, -0.28, 0.932][i],
    pitch: [0.216, 0.198, 0.218, 0.162, 0.228, 0.258][i],
    zoom: 1,
    x: x + shift + (i === 4 ? 0.474 : i === 2 ? -0.427 : 0),
    y: -0.154,
    d: [9.618, 8.422, 14.59, 7.936, 8.392, 6.596][i],
    w: [9.218, 7.57, 11.56, 7.196, 8.159, 6.641][i],
  })),
]
export function shot(open: boolean, part: number) {
  return (open ? exploded : standard)[part]
}

export function rig(camera: T.PerspectiveCamera) {
  const aim = new T.Vector3()
  const current = { ...standard[0] }
  let roll = 0
  let focusOffset = 1.82
  return function frame(
    dt: number,
    immediate: boolean,
    view: View,
    open: boolean,
    part: number,
    height: number,
  ) {
    const target = shot(open, part)
    const k = immediate ? 1 : 1 - Math.exp(-dt * 6.3)
    const aspect = camera.aspect
    const vertical = T.MathUtils.smoothstep(1 / aspect, 1.03, 1.85)
    const full = part === 0
    const upright = vertical * (open ? 1.018 : 0.649) * (full ? 1 : 0)
    roll += (-upright - roll) * k
    current.yaw += (view.yaw - current.yaw) * k
    current.pitch += (view.pitch - current.pitch) * k
    current.zoom += (view.zoom - current.zoom) * k
    current.x += (target.x - current.x) * k
    current.y += (target.y - current.y) * k
    current.d += (target.d - current.d) * k
    current.w += (target.w - current.w) * k
    const sideOn = full && !open ? 1 - Math.abs(Math.sin(current.yaw)) : 0
    const across = (current.w + sideOn * 2.24) * Math.pow(Math.cos(roll), open ? 0.489 : 0.777)
    const reserve = height * aspect <= 735 && height > 385 ? 1.257 : height < 486 ? 1.088 : 1
    const length = Math.max(current.d * reserve, across / aspect)
    aim.set(current.x + sideOn * 1.225, current.y, 0)
    setOrbit(camera, aim, length / current.zoom, current.yaw, current.pitch)
    camera.rotateZ(roll)
    if (open && full) {
      camera.translateY(-0.028 * vertical * length)
      camera.translateX(-0.028 * vertical * length)
    }
    camera.updateMatrixWorld()
    // Focus a little in front of the axis, on the near surface. The diagram
    // and disassembly views need full depth of field.
    focusOffset += ((open ? 0 : [1.82, 0.32, 1.19, 0.24, 0][part]) - focusOffset) * k
    camera.focus = open || part === 4 ? 0 : length / current.zoom - focusOffset
    return (
      Math.abs(current.yaw - view.yaw) +
        Math.abs(current.pitch - view.pitch) +
        Math.abs(current.zoom - view.zoom) +
        Math.abs(current.d - target.d) +
        Math.abs(roll + upright) >
      0.0004
    )
  }
}
