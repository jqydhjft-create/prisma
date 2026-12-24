import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { buildHeadset } from './model'

export function createScene(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  const scene = new T.Scene()
  const env = new RoomEnvironment()
  const pmrem = new T.PMREMGenerator(renderer)
  const map = pmrem.fromScene(env, 0.04)
  scene.environment = map.texture
  scene.environmentIntensity = 0.46
  env.dispose()
  pmrem.dispose()
  const camera = new T.PerspectiveCamera(29, 1, 0.1, 50)
  const model = buildHeadset()
  scene.add(model)
  function light(c: number, power: number, x: number, y: number, z: number) {
    const source = new T.DirectionalLight(c, power)
    source.position.set(x, y, z)
    scene.add(source)
  }
  light(0xc4d5ff, 1.65, 3, 6, 4)
  light(0x4678ff, 4.2, -2, -3, -4)
  light(0x91baff, 3.2, 2, 2, -4)
  light(0x6589ff, 0.9, 5, -2, 1)

  const materials = new Map<T.Mesh, T.Material>()
  model.traverse((obj) => {
    if (obj instanceof T.Mesh) materials.set(obj, obj.material)
  })
  const wire = new T.MeshBasicMaterial({
    color: 0x75bfff,
    wireframe: true,
    transparent: true,
    opacity: 0.15,
    depthWrite: false,
  })
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  let yaw = -0.57,
    pitch = 0.29,
    roll = 0.255
  let dstYaw = yaw,
    dstPitch = pitch,
    dstRoll = roll
  let paused = false,
    dragging = false,
    visible = false,
    raf = 0,
    previous = 0,
    elapsed = 0

  function requestRender() {
    if (!paused && visible && !document.hidden && !raf) raf = requestAnimationFrame(render)
  }
  function render(now: number) {
    raf = 0
    const dt = Math.min(50, now - previous) / 1000
    previous = now
    if (!dragging && !reduced.matches) elapsed += dt
    const blend = reduced.matches ? 1 : 1 - Math.exp(-dt * (dragging ? 35 : 10))
    yaw += (dstYaw - yaw) * blend
    pitch += (dstPitch - pitch) * blend
    roll += (dstRoll - roll) * blend
    // Keep the strap inside the frame even when looking down from above.
    const scale = 1 - Math.max(0, Math.abs(Math.sin(pitch)) - 0.34) * 0.31
    model.scale.setScalar(scale)
    model.position.y = Math.sin(elapsed * 1.05) * 0.055
    model.rotation.set(
      pitch + Math.sin(0.7 * elapsed) * 0.028,
      yaw + Math.sin(elapsed * 0.6) * 0.052,
      roll,
      'ZXY',
    )
    renderer.render(scene, camera)
    if (!reduced.matches) requestRender()
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, 1700 / w))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.position.z = Math.max(9.5, 13.9 / camera.aspect)
    camera.updateProjectionMatrix()
    requestRender()
  }
  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(canvas)
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    requestRender()
  })
  io.observe(canvas)
  const handleVisibility = () => requestRender()
  document.addEventListener('visibilitychange', handleVisibility)
  reduced.addEventListener('change', handleVisibility)
  function rotate(dx: number, dy: number) {
    dstYaw += dx
    dstPitch = T.MathUtils.clamp(dstPitch + dy, -1.45, 1.45)
    dstRoll = 0.08
    requestRender()
  }
  function reset() {
    dstYaw = -0.57
    dstPitch = 0.29
    dstRoll = 0.255
    yaw -= Math.round((yaw - dstYaw) / (Math.PI * 2)) * Math.PI * 2
    requestRender()
  }
  let x = 0,
    y = 0
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    x = e.clientX
    y = e.clientY
    canvas.setPointerCapture(e.pointerId)
    dragging = true
  }
  canvas.onpointermove = (e) => {
    if (!dragging || !canvas.hasPointerCapture(e.pointerId)) return
    const scale = 5 / canvas.clientWidth
    rotate((e.clientX - x) * scale, (e.clientY - y) * scale)
    x = e.clientX
    y = e.clientY
  }
  canvas.onlostpointercapture = () => {
    dragging = false
  }
  canvas.onkeydown = (e) => {
    if (e.key === 'Home') reset()
    else if (e.key === 'ArrowLeft') rotate(-0.22, 0)
    else if (e.key === 'ArrowRight') rotate(0.22, 0)
    else if (e.key === 'ArrowDown') rotate(0, 0.16)
    else if (e.key === 'ArrowUp') rotate(0, -0.16)
    else return
    e.preventDefault()
  }
  return {
    reset,
    pause(value: boolean) {
      paused = value
      requestRender()
    },
    toggleWire(active: boolean) {
      materials.forEach((material, mesh) => (mesh.material = active ? wire : material))
      requestRender()
    },
    dispose() {
      cancelAnimationFrame(raf)
      io.disconnect()
      resizeObserver.disconnect()
      document.removeEventListener('visibilitychange', handleVisibility)
      reduced.removeEventListener('change', handleVisibility)
      canvas.onpointerdown = canvas.onpointermove = canvas.onlostpointercapture = canvas.onkeydown = null
      materials.forEach((material, mesh) => {
        mesh.geometry.dispose()
        if (material instanceof T.MeshStandardMaterial) material.map?.dispose()
        material.dispose()
      })
      wire.dispose()
      map.dispose()
      renderer.dispose()
    },
  }
}
