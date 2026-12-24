import * as THREE from 'three'
import vertexShader from './nebula.vert?raw'
import fragmentShader from './nebula.frag?raw'

export const initial = { count: 30, speed: 1, attract: true, paused: false }
export const maxCount = 60

export function createField(
  canvas: HTMLCanvasElement,
  showRate: (rate: number) => void,
  failed: () => void,
) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: false, powerPreference: 'high-performance' })
  renderer.setClearColor(0x02030c)
  const scene = new THREE.Scene()
  const camera = new THREE.Camera()
  const geometry = new THREE.BufferGeometry()
  // Store three deterministic random numbers per point, then animate entirely on the GPU.
  const seeds = new Float32Array(maxCount * 10_000 * 3)
  let seed = 64813
  for (let i = 0; i < seeds.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    seeds[i] = seed / 4294967296
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(seeds, 3))
  const uniforms = {
    time: { value: 0 },
    exposure: { value: 1 },
    scale: { value: 1 },
    viewport: { value: new THREE.Vector2() },
    force: { value: new THREE.Vector3() },
  }
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
  })
  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  scene.add(points)

  let state = initial
  let active = false
  let frame = 0
  let last = performance.now()
  let start = last
  let frames = 0

  function draw(now: number) {
    frame = 0
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.08))
    last = now
    const force = uniforms.force.value
    if (!state.paused) {
      uniforms.time.value += dt * state.speed
      const target = active ? (state.attract ? 1 : -1) : 0
      force.z = THREE.MathUtils.damp(force.z, target, 12, dt)
    }
    renderer.render(scene, camera)
    frames++
    if (now - start >= 500 && !state.paused) {
      showRate(Math.round((frames * 1000) / (now - start)))
      start = now
      frames = 0
    }
    if (!state.paused) frame = requestAnimationFrame(draw)
  }

  function update(next: typeof initial, reset = false) {
    if (reset) {
      active = false
      uniforms.force.value.set(0, 0, 0)
      uniforms.time.value = 0
    }
    geometry.setDrawRange(0, next.count * 10_000)
    uniforms.exposure.value = (initial.count / next.count) ** 0.62
    if (state.paused !== next.paused || reset) {
      last = start = performance.now()
      frames = 0
    }
    state = next
    if (!frame) frame = requestAnimationFrame(draw)
  }

  function resize() {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    const pixelRatio = Math.min(2, window.devicePixelRatio)
    if (renderer.getPixelRatio() !== pixelRatio) renderer.setPixelRatio(pixelRatio)
    renderer.setSize(w, h, false)
    const size = renderer.getDrawingBufferSize(uniforms.viewport.value)
    uniforms.scale.value = Math.min(size.x * 0.72, size.y * 0.98)
    if (state.paused && !frame) frame = requestAnimationFrame(draw)
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)

  function point(x: number, y: number) {
    const rect = canvas.getBoundingClientRect()
    const { viewport, force, scale } = uniforms
    force.value.x = ((((x - rect.left) / rect.width) * 2 - 1) * viewport.value.x) / scale.value
    force.value.y = ((1 - ((y - rect.top) / rect.height) * 2) * viewport.value.y) / scale.value
    active = true
  }

  canvas.addEventListener('webglcontextlost', failed)
  return {
    update,
    point,
    release: () => {
      active = false
    },
    dispose() {
      cancelAnimationFrame(frame)
      canvas.removeEventListener('webglcontextlost', failed)
      observer.disconnect()
      geometry.dispose()
      material.dispose()
      renderer.dispose()
    },
  }
}
