import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { gap, lensParts, widths } from './lens'

type Feedback = '' | 'early' | 'wrong' | 'snap' | 'drag'
export type View = { step: number; message: Feedback }

const tolerance = 0.19

export function createStage(
  canvas: HTMLCanvasElement,
  label: HTMLElement,
  update: (view: View) => void,
  onError: () => void,
) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-6, 6, 3, -3, 0.1, 50)
  camera.position.z = 15
  const room = new RoomEnvironment()
  const pmrem = new T.PMREMGenerator(renderer)
  const env = pmrem.fromScene(room, 0.035)
  scene.environment = env.texture
  scene.environmentIntensity = 0.86
  scene.environmentRotation.set(0.13, -0.8, -0.27)
  pmrem.dispose()
  room.dispose()
  const key = new T.DirectionalLight(0xfff7ea, 2.75)
  key.position.set(-3, 5, 4)
  const edge = new T.DirectionalLight(0xa8ceff, 3)
  edge.position.set(1, 3, -3)
  scene.add(key, edge)

  const lens = new T.Group()
  scene.add(lens)
  const parts = lensParts()
  lens.add(...parts)
  // One solid picking cylinder per piece gives reliable touch targets even
  // on the open bore. A separate layer keeps them out of the beauty pass.
  const pickTargets = widths.map((width, i) => {
    const target = new T.Mesh(
      new T.CylinderGeometry(1.15, 1.15, Math.max(0.6, width), 32),
      new T.MeshBasicMaterial(),
    )
    target.position.y = width / 2
    target.layers.set(1)
    parts[i].add(target)
    return target
  })
  const outline = Array.from(
    { length: 129 },
    (_, i) => new T.Vector3(1.19 * Math.cos((i * Math.PI) / 64), 0, 1.19 * Math.sin((i * Math.PI) / 64)),
  )
  const ghost = new T.Line(
    new T.BufferGeometry().setFromPoints(outline),
    new T.LineDashedMaterial({
      color: 0x8acaff,
      dashSize: 0.09,
      gapSize: 0.061,
      transparent: true,
      opacity: 1,
      toneMapped: false,
    }),
  )
  ghost.computeLineDistances()
  lens.add(ghost)

  const observer = new ResizeObserver(resize)
  const ray = new T.Raycaster()
  ray.layers.set(1)
  const positions = widths.map((_, i) => widths.slice(0, i).reduce((a, b) => a + b, 0))
  const slot = (i: number, step: number) => positions[i] + gap * Math.max(0, i - step)
  let width = 1,
    height = 1,
    unit = 1
  let yaw = 0.66,
    roll = 0,
    zoom = 1
  let index = 0
  let frame = 0
  let timer: number | undefined
  let message: Feedback = ''
  let drag:
    | { id: number; x: number; y: number; yaw: number; roll: number; piece: number; moved: boolean }
    | undefined
  const axis = new T.Vector3()
  const offsets = widths.map((_, i) => slot(i, 0))
  let compact = false

  function resize() {
    width = Math.max(1, canvas.clientWidth)
    height = Math.max(1, canvas.clientHeight)
    compact = width / height < 0.95
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(width, height, false)
    paint()
  }

  function paint() {
    const angle = roll - (compact ? 1.01 : 0.238)
    const x = Math.cos(angle),
      y = Math.sin(angle)
    axis.set(x * Math.cos(yaw), y * Math.cos(yaw), Math.sin(yaw))
    lens.quaternion.setFromEuler(new T.Euler(0, -yaw, -Math.PI / 2, 'YZX'))
    lens.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), angle))
    const length = offsets.at(-1)! + widths.at(-1)!
    parts.forEach((part, i) => (part.position.y = offsets[i] - length / 2))
    const span = (a: number) => length * Math.abs(a) + 2.48 * Math.sqrt(1 - a * a)
    unit =
      zoom *
      Math.min(
        (width * 0.89) / span(axis.x),
        Math.max(height * 0.48, height - 165) / span(axis.y),
        Math.min(width, height) * 0.241,
      )
    camera.right = (width * 0.5) / unit
    camera.left = -camera.right
    camera.position.y = (-0.5 * Math.min(26, height * 0.055)) / unit
    camera.top = (height * 0.5) / unit
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    const active = index + 1
    ghost.visible = active < parts.length && !frame
    if (ghost.visible) {
      ghost.position.y = positions[active] - length / 2 + widths[active] * 0.52
      ghost.material.color.set(message === 'snap' ? 0x65ffcb : 0x8acaff)
      const offset = offsets[active] - length / 2 + widths[active] * 0.5
      const hintX = width / 2 + unit * axis.x * offset - y * (1.2 * unit + 44)
      const hintY = height / 2 + unit * camera.position.y - unit * axis.y * offset - x * (1.2 * unit + 24)
      label.style.left = Math.max(50, Math.min(width - 50, hintX)) + 'px'
      label.style.top = Math.max(72, Math.min(height - 92, hintY)) + 'px'
    }
    label.hidden = !ghost.visible || message === 'drag' || message === 'snap'
    renderer.render(scene, camera)
  }

  function feedback(text: Feedback) {
    if (text === message) return
    clearTimeout(timer)
    message = text
    update({ step: index, message })
    if (text === 'wrong' || text === 'early') timer = window.setTimeout(() => feedback(''), 1750)
  }

  function move(step: number) {
    if (drag) {
      const id = drag.id
      drag = undefined
      canvas.releasePointerCapture(id)
    }
    clearTimeout(timer)
    cancelAnimationFrame(frame)
    index = T.MathUtils.clamp(step, 0, parts.length - 1)
    message = ''
    update({ step: index, message })
    const from = [...offsets]
    const then = performance.now()
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 440
    function animate(now: number) {
      const t = duration ? Math.min(1, (now - then) / duration) : 1
      const f = T.MathUtils.smoothstep(t, 0, 1)
      for (let i = 0; i < offsets.length; i++) offsets[i] = T.MathUtils.lerp(from[i], slot(i, index), f)
      frame = t < 1 ? requestAnimationFrame(animate) : 0
      paint()
    }
    animate(then)
  }

  function pick(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    const ndc = new T.Vector2(
      (2 * (event.clientX - rect.left)) / width - 1,
      1 - (2 * (event.clientY - rect.top)) / height,
    )
    ray.setFromCamera(ndc, camera)
    const hit = ray.intersectObjects(pickTargets, false)[0]
    return hit ? pickTargets.findIndex((p) => p === hit.object) : -1
  }

  function down(event: PointerEvent) {
    if (drag || frame || event.button !== 0) return
    canvas.setPointerCapture(event.pointerId)
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      piece: pick(event),
      yaw,
      roll,
      moved: false,
    }
    canvas.style.cursor = 'grabbing'
  }

  function pointerMove(event: PointerEvent) {
    if (!drag) {
      if (event.pointerType === 'mouse')
        canvas.style.cursor = pick(event) === index + 1 ? 'pointer' : 'grab'
      return
    }
    if (drag.id !== event.pointerId) return
    const dx = event.clientX - drag.x
    const dy = event.clientY - drag.y
    if (!drag.moved && Math.hypot(dx, dy) < 4) return
    drag.moved = true
    if (drag.piece === index + 1) {
      // In an orthographic camera the projected optical axis is a line.
      // Project cursor motion onto it and divide by its squared screen length.
      const distance = (dx * axis.x - dy * axis.y) / (unit * (axis.x ** 2 + axis.y ** 2))
      const offset = T.MathUtils.clamp(gap + distance, 0, gap)
      offsets[drag.piece] = positions[drag.piece] + offset
      feedback(offset <= tolerance ? 'snap' : 'drag')
    } else {
      yaw = T.MathUtils.clamp(drag.yaw + dx * 0.008, -1.31, 1.31)
      roll = T.MathUtils.clamp(drag.roll - dy * 0.006, -0.6, 0.6)
    }
    paint()
  }

  function up(event: PointerEvent) {
    if (event.pointerId !== drag?.id) return
    const { piece, moved } = drag
    drag = undefined
    canvas.style.cursor = 'grab'
    if (piece === index + 1) {
      const cancelled = event.type !== 'pointerup'
      if (!cancelled && (!moved || offsets[piece] - positions[piece] <= tolerance)) move(index + 1)
      else {
        move(index)
        if (!cancelled) feedback('early')
      }
    } else if (!moved && piece > index) feedback('wrong')
  }

  function resetView() {
    yaw = 0.66
    zoom = 1
    roll = 0
    paint()
  }

  function wheel(event: WheelEvent) {
    event.preventDefault()
    zoom = T.MathUtils.clamp(zoom - event.deltaY * 0.001, 0.7, 1.55)
    paint()
  }

  function fail(event: Event) {
    event.preventDefault()
    onError()
  }

  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', pointerMove)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  canvas.addEventListener('lostpointercapture', up)
  canvas.addEventListener('wheel', wheel, { passive: false })
  canvas.addEventListener('webglcontextlost', fail)
  observer.observe(canvas)
  resize()
  return {
    next: () => move(index + 1),
    previous: () => move(index - 1),
    home: resetView,
    reset() {
      resetView()
      move(0)
    },
    dispose() {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      observer.disconnect()
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', pointerMove)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      canvas.removeEventListener('lostpointercapture', up)
      canvas.removeEventListener('wheel', wheel)
      canvas.removeEventListener('webglcontextlost', fail)
      const materials = new Set<T.Material>()
      scene.traverse((node) => {
        if (!(node instanceof T.Mesh || node instanceof T.Line)) return
        node.geometry.dispose()
        if (node instanceof T.InstancedMesh) node.dispose()
        materials.add(node.material)
      })
      materials.forEach((mat) => {
        if (mat instanceof T.MeshBasicMaterial) mat.map?.dispose()
        mat.dispose()
      })
      env.dispose()
      // StrictMode can remount on the same WebGL context after a flipped
      // CanvasTexture upload. Restore the unpack state for the next mount.
      const gl = renderer.getContext()
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      renderer.dispose()
    },
  }
}
