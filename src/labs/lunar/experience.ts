import * as T from 'three'
import { sky, terrain } from './landscape'
import { buildBase } from './models'

export const sites = [
  { title: '着陆区', x: 0, z: 0, yaw: 0, pitch: 0.04 },
  { title: '月球车', x: -2.2, z: -4.9, yaw: 0.81, pitch: -0.07 },
  { title: '通信阵列', x: -0.8, z: -9.2, yaw: -0.56, pitch: 0.2 },
  { title: '观测舱', x: 3.2, z: -6.7, yaw: -0.57, pitch: 0.04 },
]

function markerMap(index: number, visited = false) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = visited ? '#128064' : '#2f71ff'
  ctx.beginPath()
  ctx.arc(64, 64, 55, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = 'white'
  ctx.lineWidth = 5
  ctx.stroke()
  ctx.fillStyle = 'white'
  ctx.font = 'bold 63px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(String(index), 64, 67)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}

export interface Status {
  site: number
  seen: number[]
  xr: 'available' | 'active' | 'unavailable' | 'waiting'
  warning: string
}

export function explore(canvas: HTMLCanvasElement, update: (status: Status) => void) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  const scene = new T.Scene()
  scene.fog = new T.FogExp2(0x63788c, 0.0105)
  const rig = new T.Group()
  const camera = new T.PerspectiveCamera(60, 1, 0.05, 180)
  camera.rotation.order = 'YXZ'
  rig.add(camera)
  scene.add(rig)

  renderer.xr.enabled = true
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  renderer.shadowMap.type = T.PCFShadowMap
  const sun = new T.DirectionalLight(0xfff8eb, 4.1)
  sun.position.set(-20, 10.5, -12)
  sun.target.position.set(0, 0, -9)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -18, right: 18, bottom: -17, top: 17, near: 1, far: 52 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.00047
  sun.shadow.normalBias = 0.027
  const bounce = new T.DirectionalLight(0xb0d4ff, 0.84)
  bounce.position.set(4, 0.1, 8)
  scene.add(sun, sun.target, bounce, new T.HemisphereLight(0xb1ccff, 0x8290aa, 0.39))

  sky(scene)
  terrain(scene)
  buildBase(scene)

  const status: Status = { site: 0, seen: [], xr: 'unavailable', warning: '' }
  const emit = () => update({ ...status })
  let disposed = false
  let frame = 0
  const targets = sites.map(({ x, z }, i) => {
    const pending = markerMap(i)
    const visited = markerMap(i, true)
    const sprite = new T.Sprite(new T.SpriteMaterial({ map: pending, depthTest: false, depthWrite: false }))
    sprite.position.set(x, 0.55, z)
    sprite.renderOrder = 5
    const ring = new T.Mesh(
      new T.RingGeometry(0.46, 0.51, 48).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ color: 0x60d9ff, side: T.DoubleSide }),
    )
    ring.position.set(x, 0.102, z)
    scene.add(ring, sprite)
    return { sprite, ring, pending, visited }
  })
  const ray = new T.Raycaster()
  const chooseTarget = () => {
    ray.camera = camera
    const hit = ray.intersectObjects(targets.filter((t) => t.sprite.visible).map((t) => t.sprite))[0]
    return hit ? targets.findIndex((t) => t.sprite === hit.object) : -1
  }
  const controllers = [0, 1].map((i) => {
    const hand = renderer.xr.getController(i)
    hand.visible = false
    const beam = new T.Mesh(
      new T.CylinderGeometry(0.005, 0.005, 1, 6).rotateX(Math.PI / 2).translate(0, 0, -0.5),
      new T.MeshBasicMaterial({ color: 0x73deff }),
    )
    hand.add(beam)
    rig.add(hand)
    function aim() {
      hand.updateWorldMatrix(true, false)
      ray.setFromXRController(hand)
      return chooseTarget()
    }
    hand.addEventListener('select', () => {
      const picked = aim()
      if (picked !== -1) visit(picked)
    })
    return { hand, aim, beam }
  })

  function render() {
    frame = 0
    const width = Math.tan(T.MathUtils.degToRad(camera.fov * 0.5)) * 2
    const factor = renderer.xr.isPresenting
      ? 0.087
      : Math.max(0.055, (36 * width) / Math.max(1, canvas.clientHeight))
    for (const { sprite } of targets) {
      const size = sprite.position.distanceTo(rig.position) * factor
      sprite.scale.setScalar(Math.max(0.29, size))
    }
    if (renderer.xr.isPresenting) {
      for (const { hand, aim, beam } of controllers) {
        if (!hand.visible) continue
        const picked = aim()
        beam.material.color.setHex(picked < 0 ? 0x73deff : 0xffae49)
        beam.scale.z = picked < 0 ? 4 : targets[picked].sprite.position.distanceTo(ray.ray.origin)
      }
    }
    renderer.render(scene, camera)
  }
  function invalidate() {
    if (!disposed && !frame && !renderer.xr.isPresenting) frame = requestAnimationFrame(render)
  }

  function visit(index: number, reset = false) {
    status.warning = ''
    status.site = index
    if (reset) status.seen = []
    if (index && !status.seen.includes(index)) status.seen = [...status.seen, index]
    const { x, z, yaw, pitch } = sites[index]
    // Translate the tracking origin only. The headset keeps full control of orientation.
    rig.position.set(x, 0, z)
    if (!renderer.xr.isPresenting) {
      camera.position.set(0, 1.56, 0)
      camera.rotation.set(pitch, yaw, 0)
    }
    targets.forEach(({ sprite, ring, pending, visited }, i) => {
      sprite.visible = ring.visible = i !== index
      sprite.material.map = status.seen.includes(i) ? visited : pending
      ring.material.color.setHex(status.seen.includes(i) ? 0x83edb7 : 0x60d9ff)
    })
    invalidate()
    emit()
  }

  function resize() {
    if (renderer.xr.isPresenting || disposed) return
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(1.65, devicePixelRatio, Math.sqrt(2_100_000 / (w * h))))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.fov = T.MathUtils.clamp(T.MathUtils.radToDeg(2 * Math.atan(0.68 / camera.aspect)), 57, 88)
    camera.updateProjectionMatrix()
    invalidate()
  }

  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  const listeners = new AbortController()
  const { signal } = listeners
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      renderer.shadowMap.needsUpdate = true
      invalidate()
    },
    { signal },
  )
  let drag: { id: number; x: number; y: number; yaw: number; pitch: number; moved: boolean } | undefined
  const pointer = new T.Vector2()
  function pick(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    pointer.set(
      (2 * (event.clientX - rect.left)) / rect.width - 1,
      1 - (2 * (event.clientY - rect.top)) / rect.height,
    )
    camera.updateWorldMatrix(true, false)
    ray.setFromCamera(pointer, camera)
    return chooseTarget()
  }
  canvas.addEventListener(
    'pointerdown',
    (event) => {
      if (drag || event.button !== 0 || renderer.xr.isPresenting) return
      canvas.setPointerCapture(event.pointerId)
      drag = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        yaw: camera.rotation.y,
        pitch: camera.rotation.x,
        moved: false,
      }
      canvas.style.cursor = 'grabbing'
    },
    { signal },
  )
  canvas.addEventListener(
    'pointermove',
    (event) => {
      if (!drag) {
        canvas.style.cursor = pick(event) >= 0 ? 'pointer' : 'grab'
        return
      }
      if (event.pointerId !== drag.id) return
      const dx = event.clientX - drag.x,
        dy = event.clientY - drag.y
      if (Math.abs(dx) + Math.abs(dy) > 5) drag.moved = true
      if (!drag.moved) return
      const speed = (T.MathUtils.degToRad(camera.fov) * 1.4) / canvas.clientHeight
      camera.rotation.y = drag.yaw + dx * speed
      camera.rotation.x = T.MathUtils.clamp(drag.pitch + dy * speed, -1.45, 1.45)
      invalidate()
    },
    { signal },
  )
  canvas.addEventListener(
    'pointerup',
    (event) => {
      if (event.pointerId !== drag?.id) return
      if (!drag.moved) {
        const target = pick(event)
        if (target >= 0) visit(target)
      }
    },
    { signal },
  )
  canvas.addEventListener(
    'lostpointercapture',
    (event) => {
      if (event.pointerId === drag?.id) {
        drag = undefined
        canvas.style.cursor = 'grab'
      }
    },
    { signal },
  )
  canvas.addEventListener(
    'keydown',
    (event) => {
      const code = event.key
      if (code === 'ArrowLeft') camera.rotation.y += 0.1
      else if (code === 'ArrowRight') camera.rotation.y -= 0.1
      else if (code === 'ArrowUp') camera.rotation.x = Math.min(camera.rotation.x + 0.1, 1.45)
      else if (code === 'ArrowDown') camera.rotation.x = Math.max(camera.rotation.x - 0.1, -1.45)
      else if (/^[0-3]$/.test(code)) visit(Number(code))
      else return
      event.preventDefault()
      invalidate()
    },
    { signal },
  )

  const xr = navigator.xr
  xr?.isSessionSupported('immersive-vr')
    .then((supported) => {
      if (supported && !disposed) {
        status.xr = 'available'
        emit()
      }
    })
    .catch(() => {})
  function endXR() {
    if (disposed) return
    renderer.setAnimationLoop(null)
    status.xr = 'available'
    resize()
    visit(status.site)
  }
  renderer.xr.addEventListener('sessionend', endXR)
  async function toggleXR() {
    if (!xr || status.xr === 'waiting') return
    const activeSession = renderer.xr.getSession()
    if (activeSession) return activeSession.end().catch(() => {})
    status.xr = 'waiting'
    status.warning = ''
    emit()
    let session: XRSession | undefined
    try {
      session = await xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'] })
      if (disposed) return void session.end().catch(() => {})
      await renderer.xr.setSession(session)
      if (disposed) return void session.end().catch(() => {})
      status.xr = 'active'
      cancelAnimationFrame(frame)
      frame = 0
      renderer.xr.setAnimationLoop(render)
      emit()
    } catch {
      if (session) void session.end().catch(() => {})
      if (!disposed) {
        status.warning = '未能进入 VR，请检查头显连接和浏览器权限'
        status.xr = 'available'
        emit()
      }
    }
  }
  resize()
  visit(0)
  function dispose() {
    disposed = true
    listeners.abort()
    observer.disconnect()
    cancelAnimationFrame(frame)
    renderer.setAnimationLoop(null)
    renderer.xr.removeEventListener('sessionend', endXR)
    void renderer.xr
      .getSession()
      ?.end()
      .catch(() => {})
    sun.shadow.dispose()
    for (const { pending, visited } of targets) {
      pending.dispose()
      visited.dispose()
    }
    scene.traverse((obj) => {
      if (obj instanceof T.InstancedMesh) obj.dispose()
      if (obj instanceof T.Mesh || obj instanceof T.Sprite) {
        obj.geometry.dispose()
        if (!(obj instanceof T.Sprite)) obj.material.map?.dispose()
        if (obj.material instanceof T.ShaderMaterial) obj.material.uniforms.coast.value.dispose()
        obj.material.dispose()
      }
    })
    renderer.dispose()
  }
  return { visit, toggleXR, dispose }
}
