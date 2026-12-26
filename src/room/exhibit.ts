import { media } from '@/data/media'
import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { orbit, setup } from '../labs/stage'
import layout from './layout.json'

type ExhibitKey = keyof typeof layout.focus
type ExhibitControls = { set(active: boolean, exploded: boolean): void }
type Stage = ReturnType<typeof setup>
interface Model {
  root: T.Object3D
  pose: (x: number, y: number, power: number, split: number, dt: number) => void
}
const minAspect = { aster: 0.66, jet: 1.28, vr: 1.16 }
const inert: ExhibitControls = { set() {} }

// Preserve each moving assembly and the emissive liner. Bake the remaining
// finishes into two tiny palette textures so each assembly draws in one call.
async function batchEngine(engine: ReturnType<typeof import('../labs/jet/model').turbofan>) {
  const { mergeGeometries } = await import('three/addons/utils/BufferGeometryUtils.js')
  const finishes = Object.values(engine.finishes)
  const palette = (pixels: number[]) => {
    const map = new T.DataTexture(new Uint8Array(pixels), finishes.length, 1)
    map.needsUpdate = true
    return map
  }
  const albedo = palette(
    finishes.flatMap((m) => {
      const rgb = m.color.getHex()
      return [rgb >> 16, (rgb >> 8) & 255, rgb & 255, 255]
    }),
  )
  albedo.colorSpace = T.SRGBColorSpace
  const surface = palette(
    finishes.flatMap((m) => [m.clearcoat, m.roughness, m.metalness, 1].map((v) => Math.round(v * 255))),
  )
  const coat = new T.MeshPhysicalMaterial({
    map: albedo,
    side: T.DoubleSide,
    clearcoat: 1,
    clearcoatRoughness: 0.18,
    metalness: 1,
    roughness: 1,
    metalnessMap: surface,
    roughnessMap: surface,
    clearcoatMap: surface,
  })
  const bodies = new Map<T.Object3D, T.Mesh<T.BufferGeometry, T.MeshPhysicalMaterial>[]>()
  engine.model.traverseVisible((node) => {
    if (
      !(node instanceof T.Mesh) ||
      node instanceof T.InstancedMesh ||
      !node.parent ||
      node.material === engine.finishes.hot ||
      !finishes.includes(node.material)
    )
      return
    const parts = bodies.get(node.parent) ?? []
    parts.push(node)
    bodies.set(node.parent, parts)
  })
  bodies.forEach((parts, parent) => {
    const geometries = parts.map((node) => {
      node.updateMatrix()
      const g = node.geometry.applyMatrix4(node.matrix)
      const index = finishes.indexOf(node.material)
      const u = Math.round((255 * (index + 0.5)) / finishes.length)
      const uv = new Uint8Array(2 * g.attributes.position.count).fill(u)
      g.setAttribute('uv', new T.BufferAttribute(uv, 2, true))
      return g
    })
    parent.remove(...parts)
    parent.add(new T.Mesh(mergeGeometries(geometries), coat))
    geometries.forEach((g) => g.dispose())
  })
}

async function load(key: ExhibitKey, signal: AbortSignal, compact: boolean): Promise<Model> {
  if (key === 'aster') {
    const [{ GLTFLoader }, { MeshoptDecoder }, { poseAster }, data] = await Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/libs/meshopt_decoder.module.js'),
      import('./aster'),
      fetch(media('room/aster-focus.glb'), { signal }).then((response) => {
        if (!response.ok) throw new Error('Unable to load ASTER 02')
        return response.arrayBuffer()
      }),
    ])
    signal.throwIfAborted()
    const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data, '')
    return { root: scene, pose: (x, y, grip) => poseAster(scene, x, y, grip) }
  }
  if (key === 'vr') {
    const [{ buildHeadset }, { mergeGeometries }] = await Promise.all([
      import('../headset/model'),
      import('three/addons/utils/BufferGeometryUtils.js'),
    ])
    signal.throwIfAborted()
    const headset = buildHeadset()
    // Every part is rigid. Keep the visor shader and woven band, but submit
    // one mesh per finish instead of one for each grille slot, screw and lens.
    const groups = new Map<T.Material, T.BufferGeometry[]>()
    headset.updateMatrixWorld()
    headset.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return
      const g: T.BufferGeometry = obj.geometry
      const parts = groups.get(obj.material) ?? []
      if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
      parts.push(g.applyMatrix4(obj.matrixWorld))
      groups.set(obj.material, parts)
    })
    headset.clear()
    groups.forEach((pieces, mat) => {
      const merged = mergeGeometries(pieces)
      headset.add(new T.Mesh(merged, mat))
      pieces.forEach((g) => g.dispose())
    })
    return {
      root: headset,
      pose(x, y, turn) {
        headset.rotation.set(-y * 0.19, x * 0.35 + turn * Math.PI, 0, 'YXZ')
      },
    }
  }

  const [{ turbofan }, { instancePetals }] = await Promise.all([
    import('../labs/jet/model'),
    import('../labs/jet/rig'),
  ])
  signal.throwIfAborted()
  const engine = turbofan(compact)
  const sync = instancePetals(engine)
  await batchEngine(engine)
  let px = NaN,
    py = NaN,
    previousPower = NaN,
    previousSplit = NaN
  return {
    root: engine.model,
    pose(x, y, power, split, dt) {
      const lit = power * (1 - T.MathUtils.smoothstep(split, 0, 0.2))
      if (px !== x || py !== y || previousPower !== lit || previousSplit !== split) {
        engine.aim(x, y, true)
        engine.pose(split, lit, y, x)
        sync()
        // These stages sit entirely inside the closed case.
        engine.compressor.visible = engine.turbine.visible = split > 0
        px = x
        py = y
        previousPower = lit
        previousSplit = split
      }
      engine.fan.rotation.x -= dt * lit * 5.8
      engine.turbine.rotation.x = engine.compressor.rotation.x = engine.fan.rotation.x * 1.76
    },
  }
}

function light(stage: Stage, night: boolean) {
  const { scene, renderer } = stage
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = night ? 0.78 : 1.01
  const windowLight = new T.DirectionalLight(night ? 0x91b7ff : 0xfff5eb, night ? 0.75 : 2.1)
  windowLight.position.set(4, 4, 1)
  const lamp = new T.DirectionalLight(0xffbd81, night ? 2.3 : 1.12)
  lamp.position.set(-2, 3, -2)
  scene.add(windowLight, lamp, new T.HemisphereLight(0xfff5ec, 0xab7551, night ? 0.55 : 0.95))

  // A small local reflection map gives the brushed metals and black plastics
  // broad highlights without shipping a separate HDR texture.
  if (!renderer.extensions.has('EXT_color_buffer_float')) return
  const room = new RoomEnvironment()
  const pmrem = new T.PMREMGenerator(renderer)
  try {
    const target = pmrem.fromScene(room, 0.03, 0.1, 100, { size: 64 })
    scene.environment = target.texture
    scene.environmentIntensity = night ? 0.33 : 0.62
    stage.signal.addEventListener('abort', () => target.dispose(), { once: true })
  } finally {
    pmrem.dispose()
    room.dispose()
  }
}

function contact(key: 'aster' | 'vr') {
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { strength: { value: 0.66 } },
      vertexShader: `
      varying vec2 v;
      void main() {
        v = 2. * uv - 1.;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
      fragmentShader: `
      varying vec2 v;
      uniform float strength;
      void main() {
        gl_FragColor = vec4(.045, .025, .018, strength * (1. - smoothstep(.02, 1., dot(v, v))));
      }`,
    }),
  )
  shadow.position.fromArray(layout.focus[key].origin)
  shadow.position.y = layout.focus[key].shadowY
  const width = key === 'vr' ? 0.135 : 0.064
  shadow.scale.set(width, width * 0.86, 1)
  shadow.rotation.x = -Math.PI / 2
  return shadow
}

// Project the shadow onto the fixed stand separately from the canvas. The
// compositor can then move the engine while WebGL sleeps between interactions.
function jetProjection(canvas: HTMLCanvasElement, shadow: HTMLElement, camera: T.PerspectiveCamera) {
  const center = new T.Vector3().fromArray(layout.focus.jet.origin)
  const base = center.clone().setY(layout.focus.jet.shadowY)
  const axis = new T.Vector3()
  let width = 0,
    height = 0,
    angle = NaN
  return (w: number, h: number, yaw: number) => {
    if (width === w && height === h && angle === yaw) return
    width = w
    height = h
    angle = yaw
    const y = axis.copy(center).project(camera).y
    const raised = axis.copy(center).setY(center.y + layout.hover.height).project(camera).y
    canvas.style.setProperty('--lift', ((raised - y) * h) / 2 + 'px')
    const { x: cx, y: cy } = axis.copy(base).project(camera)
    // Two horizontal axes of a 149 x 98 mm ellipse, mapped to a 100 px square.
    const project = (x: number, z: number) => {
      axis.set(x, 0, z).applyAxisAngle(T.Object3D.DEFAULT_UP, yaw).add(base).project(camera)
      return [((axis.x - cx) * w) / 100, ((cy - axis.y) * h) / 100]
    }
    const [a, b] = project(0.0745, 0)
    const [c, d] = project(0, 0.049)
    shadow.style.transform = `matrix(${a},${b},${c},${d},${cx * w / 2},${-cy * h / 2})`
  }
}

export async function mountExhibit(
  canvas: HTMLCanvasElement,
  shadow: HTMLElement | null,
  key: ExhibitKey,
  night: boolean,
  signal: AbortSignal,
  ready: () => void,
  fail: () => void,
  onClick: (hit: boolean) => void,
): Promise<ExhibitControls> {
  if (signal.aborted) return inert
  let current: Stage | undefined
  function dispose() {
    if (!current) return
    const old = current
    current = undefined
    if (canvas.isConnected) {
      // Three's next context initialization may upload a 3D texture. Clear
      // the pixel unpack state left by the headset's canvas texture.
      const gl = old.renderer.getContext()
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    }
    old.dispose()
    // React may immediately reuse the same canvas during a remount.
    if (!canvas.isConnected) old.renderer.forceContextLoss()
  }
  function failure() {
    dispose()
    if (!signal.aborted) fail()
  }

  try {
    // Fail before downloading geometry when the browser has no WebGL 2.
    // Nothing is rendered until the model and its camera are both ready.
    const stage = (current = setup(canvas, failure))
    signal.addEventListener('abort', dispose, { once: true })
    const compact =
      stage.software ||
      matchMedia('(pointer: coarse)').matches ||
      Math.min(canvas.clientWidth, canvas.clientHeight) < 550
    const model = await load(key, signal, compact)
    if (signal.aborted || stage.signal.aborted) return inert
    const { scene, renderer, camera, invalidate, motion, software } = stage
    const params = layout.focus[key]
    camera.position.fromArray(params.position)
    camera.lookAt(new T.Vector3().fromArray(params.aim))
    camera.near = 0.1
    camera.far = 3
    camera.updateMatrixWorld()

    const support = new T.Group()
    support.position.fromArray(params.origin)
    support.scale.setScalar(params.scale)
    support.add(model.root)
    scene.add(support)
    if (key !== 'jet') scene.add(contact(key))
    const projectJet = shadow && jetProjection(canvas, shadow, camera)
    light(stage, night)

    const view = { yaw: 0, pitch: 0, zoom: 1 }
    const cursor = new T.Vector2()
    const ray = new T.Raycaster()
    const pick = (u: number, v: number) => {
      const parts: T.Object3D[] = []
      model.root.traverseVisible((node) => {
        if (node instanceof T.Mesh) parts.push(node)
      })
      ray.setFromCamera(new T.Vector2(2 * u - 1, 1 - 2 * v), camera)
      onClick(ray.intersectObjects(parts, false).length > 0)
    }
    // Rotate the model about the stand without zooming its background.
    orbit(
      canvas,
      view,
      stage.signal,
      {
        pitch: key === 'aster' ? [-0.38, 0.38] : [-0.72, 0.72],
        zoom: [1, 1],
      },
      invalidate,
      pick,
    )
    const resetPointer = () => {
      if (!cursor.lengthSq()) return
      cursor.set(0, 0)
      invalidate()
    }
    canvas.addEventListener('pointerleave', resetPointer, { signal: stage.signal })
    canvas.addEventListener(
      'pointermove',
      (event) => {
        if (event.buttons || event.pointerType === 'touch') return
        const rect = canvas.getBoundingClientRect()
        if (!rect.width || !rect.height) return
        cursor.set(
          T.MathUtils.clamp((2 * (event.clientX - rect.left)) / rect.width - 1, -1, 1),
          T.MathUtils.clamp(1 - (2 * (event.clientY - rect.top)) / rect.height, -1, 1),
        )
        invalidate()
      },
      { signal: stage.signal },
    )

    let active = false,
      exploded = false,
      frames = 0
    let yaw = 0,
      pitch = 0,
      x = 0,
      y = 0,
      split = 0,
      power = 0
    const homeYaw = T.MathUtils.degToRad(params.yaw)
    const tanHalfFov = Math.tan(T.MathUtils.degToRad(params.fov / 2))
    stage.begin((dt) => {
      const w = canvas.clientWidth,
        h = canvas.clientHeight
      if (!w || !h) return false
      const plateH = Math.max((w * 9) / 16, Math.min(h, w / minAspect[key]))
      camera.fov = 2 * T.MathUtils.radToDeg(Math.atan((tanHalfFov * h) / plateH))
      camera.updateProjectionMatrix()

      const reduced = motion.matches
      // Limit the tail of sub-pixel motion on software rasterizers. A
      // stalled CPU otherwise keeps tiny changes rendering for seconds.
      const epsilon = software ? 0.006 : 0.001
      const ease = (value: number, goal: number, speed: number) =>
        reduced || Math.abs(goal - value) < epsilon ? goal : T.MathUtils.damp(value, goal, speed, dt)
      yaw = ease(yaw, -view.yaw, 24)
      pitch = ease(pitch, view.pitch, 24)
      x = ease(x, cursor.x, 12)
      y = ease(y, cursor.y, 12)
      // The fist already has per-joint easing. A linear playhead preserves its
      // stagger and lets a second click reverse it at the current pose.
      if (key === 'aster') {
        power = reduced ? +active : T.MathUtils.clamp(power + dt * (active ? 1 / 0.68 : -1 / 0.56), 0, 1)
      } else {
        power = ease(power, +active, key === 'jet' && !software ? 5 : 8)
      }
      split = reduced ? +exploded : T.MathUtils.clamp(split + (exploded ? 1 : -1) * dt * 1.5, 0, 1)
      support.rotation.set(pitch, homeYaw + yaw, 0, 'YXZ')
      if (key === 'jet') {
        // Keep the separated cowling and exhaust inside narrow viewports.
        const fit = Math.min(1, w / (plateH * 1.5))
        support.scale.setScalar(
          params.scale * T.MathUtils.lerp(1, fit, T.MathUtils.smoothstep(split, 0, 0.82)),
        )
        projectJet?.(w, h, homeYaw + yaw)
      }
      model.pose(x, y, power, split, reduced ? 0 : dt)
      renderer.render(scene, camera)
      canvas.dataset.calls = String(renderer.info.render.calls)
      canvas.dataset.triangles = String(renderer.info.render.triangles)
      canvas.dataset.frames = String(++frames)
      if (frames === 1) ready()
      return (
        yaw !== -view.yaw ||
        pitch !== view.pitch ||
        x !== cursor.x ||
        y !== cursor.y ||
        split !== +exploded ||
        power !== +active ||
        (key === 'jet' && active && !exploded && !reduced)
      )
    })
    return {
      set(next, open) {
        if (stage.signal.aborted) return
        active = next
        exploded = key === 'jet' && open
        invalidate()
      },
    }
  } catch {
    failure()
    return inert
  }
}
