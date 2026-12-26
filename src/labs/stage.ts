import * as T from 'three'

export interface View {
  yaw: number
  pitch: number
  zoom: number
}
export function setOrbit(
  camera: T.PerspectiveCamera,
  focus: T.Vector3,
  distance: number,
  yaw: number,
  pitch: number,
) {
  const d = distance * Math.cos(pitch)
  camera.position.set(
    focus.x + d * Math.sin(yaw),
    focus.y + distance * Math.sin(pitch),
    focus.z + d * Math.cos(yaw),
  )
  camera.lookAt(focus)
  camera.updateMatrixWorld()
}

// A shared orbit and touch handler keeps dragging separate from clicking a hotspot.
// Pinch uses distances in CSS pixels, independently of drawing-buffer resolution.
export function orbit(
  canvas: HTMLCanvasElement,
  view: View,
  signal: AbortSignal,
  bounds: { pitch: [number, number]; zoom: [number, number] },
  onChange: () => void,
  onPick?: (u: number, v: number) => void,
) {
  const active = new Map<number, T.Vector2>()
  let moved = false,
    origin = new T.Vector2()
  const pinch = () => {
    const [a, b] = [...active.values()]
    return b ? Math.max(1, a.distanceTo(b)) : 1
  }
  const rotate = (dx: number, dy: number) => {
    onChange()
    view.yaw -= dx
    view.pitch = T.MathUtils.clamp(view.pitch + dy, ...bounds.pitch)
  }
  const zoom = (factor: number) => {
    onChange()
    view.zoom = T.MathUtils.clamp(view.zoom * factor, ...bounds.zoom)
  }
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0) return
      canvas.setPointerCapture(e.pointerId)
      active.set(e.pointerId, new T.Vector2(e.clientX, e.clientY))
      moved = active.size > 1
      if (!moved) origin = new T.Vector2(e.clientX, e.clientY)
    },
    { signal },
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      const last = active.get(e.pointerId)
      if (!last) return
      const span = pinch()
      const dx = e.clientX - last.x,
        dy = e.clientY - last.y
      last.set(e.clientX, e.clientY)
      if (active.size >= 2) {
        zoom(pinch() / span)
        return
      }
      if (!moved && last.distanceTo(origin) < 4) return
      moved = true
      const k = 4.6 / Math.max(450, canvas.clientWidth)
      rotate(dx * k, dy * k)
    },
    { signal },
  )
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (!moved && active.has(e.pointerId)) {
        const r = canvas.getBoundingClientRect()
        onPick?.((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)
      }
      active.delete(e.pointerId)
    },
    { signal },
  )
  canvas.addEventListener('lostpointercapture', (e) => active.delete(e.pointerId), { signal })
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      zoom(Math.exp(-e.deltaY * 0.001))
    },
    { passive: false, signal },
  )
  canvas.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'ArrowLeft') rotate(0.148, 0)
      else if (e.key === 'ArrowRight') rotate(-0.148, 0)
      else if (e.key === 'ArrowUp') rotate(0, 0.09)
      else if (e.key === 'ArrowDown') rotate(0, -0.09)
      else if (e.key === '+' || e.key === '=') zoom(1.14)
      else if (e.key === '-') zoom(0.877)
      else return
      e.preventDefault()
    },
    { signal },
  )
}

export function setup(canvas: HTMLCanvasElement, fail: () => void, fullQuality = false) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true })
  if (!gl) throw new Error('WebGL 2 unavailable')
  // Keep CPU rasterizers interactive. No renderer names leave this function.
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const software =
    !fullQuality &&
    /swiftshader|llvmpipe|softpipe|lavapipe|basic render driver|software rasterizer/i.test(
      gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER),
    )
  const budget = software ? 300000 : 2250000
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
  const camera = new T.PerspectiveCamera(33, 1, 0.085, 245)
  const scene = new T.Scene()
  const events = new AbortController()
  const { signal } = events
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let frame = 0,
    active = true,
    previous = 0,
    lost = false
  // A continuous animation can request a slower cadence. Explicit input
  // invalidates the deadline so the next refresh is always available.
  let draw: ((dt: number) => boolean | void | '60fps') | undefined
  const interval = 1000 / 60
  let nextDraw = 0
  let drawing = false
  function visible() {
    return active && !lost && !signal.aborted && !document.hidden
  }
  function tick(now: number) {
    frame = 0
    if (!visible() || !draw) return
    if (now + 0.5 < nextDraw) {
      frame = requestAnimationFrame(tick)
      return
    }
    const dt = previous ? Math.min((now - previous) / 1000, software ? 0.12 : 0.065) : 0
    previous = now
    drawing = true
    const playing = draw(dt)
    drawing = false
    // Carry the fractional interval on displays such as 144 Hz. Skip missed
    // deadlines after a stall, and keep dt measured between actual renders.
    if (playing === '60fps') {
      if (!nextDraw || now >= nextDraw + interval) nextDraw = now
      nextDraw += interval
    } else nextDraw = 0
    if (playing !== false && visible()) frame = requestAnimationFrame(tick)
  }
  function restart() {
    nextDraw = 0
    if (draw && !drawing && !frame && visible()) {
      previous = 0
      frame = requestAnimationFrame(tick)
    }
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h || lost) return
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(budget / (w * h))))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    restart()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  motion.addEventListener('change', restart, { signal })
  document.addEventListener('visibilitychange', restart, { signal })
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault()
      lost = true
      fail()
    },
    { signal },
  )
  return {
    scene,
    renderer,
    camera,
    software,
    signal,
    motion,
    invalidate: restart,
    begin(cb: NonNullable<typeof draw>) {
      draw = cb
      resize()
      restart()
    },
    suspend(hidden: boolean) {
      active = !hidden
      restart()
    },
    dispose() {
      events.abort()
      observer.disconnect()
      cancelAnimationFrame(frame)
      const geometry = new Set<T.BufferGeometry>(),
        materials = new Set<T.Material>(),
        textures = new Set<T.Texture>()
      scene.traverse((node) => {
        if (node instanceof T.InstancedMesh) node.dispose()
        if (node instanceof T.Light && node.shadow) node.shadow.dispose()
        if (
          node instanceof T.Mesh ||
          node instanceof T.Line ||
          node instanceof T.Points ||
          node instanceof T.Sprite
        ) {
          geometry.add(node.geometry)
          for (const mat of [node.material].flat()) materials.add(mat)
        }
      })
      geometry.forEach((g) => g.dispose())
      materials.forEach((m) => {
        for (const value of Object.values(m)) {
          if (value instanceof T.Texture) textures.add(value)
        }
        m.dispose()
      })
      textures.forEach((t) => t.dispose())
      renderer.dispose()
    },
  }
}
