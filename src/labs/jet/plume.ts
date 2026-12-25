import * as T from 'three'
import plume from './plume.frag?raw'
import { embers } from './embers'

// A repeating 3D lattice lets hardware interpolate the noise between samples.
// All frequencies are advected in engine space, independent of the camera.
function turbulence() {
  const size = 48
  const voxels = new Uint8Array(size ** 3)
  let random = 4189
  for (let i = 0; i < voxels.length; i++) {
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0
    voxels[i] = random >>> 24
  }
  const field = new T.Data3DTexture(voxels, size, size, size)
  field.format = T.RedFormat
  field.wrapS = field.wrapT = field.wrapR = T.RepeatWrapping
  field.minFilter = field.magFilter = T.LinearFilter
  field.needsUpdate = true
  return field
}

export function afterburner(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  compact: boolean,
  software: boolean,
  depth?: T.DepthTexture,
) {
  const noise = turbulence()
  const uniforms = {
    heat: { value: 0 },
    thrust: { value: 0 },
    flight: { value: 0 },
    extent: { value: 1 },
    voxels: { value: noise },
    sceneDepth: { value: depth ?? null },
    clip: { value: new T.Vector2(camera.near, camera.far) },
    nozzleWorld: { value: new T.Matrix4() },
    nozzleInverse: { value: new T.Matrix4() },
  }
  const vertexShader = `
    varying vec3 point;
    varying vec4 projected;
    uniform mat4 nozzleInverse;
    void main(){
      vec4 world=modelMatrix*vec4(position,1.);
      point=(nozzleInverse*world).xyz-vec3(1.418,0.,0.);
      projected=projectionMatrix*viewMatrix*world;
      gl_Position=projected;
    }`
  const direct = new T.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader: plume,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    defines: { STEPS: software ? 8 : compact ? 16 : 30 },
  })
  const volume = new T.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader: plume,
    side: T.BackSide,
    depthTest: false,
    depthWrite: false,
    defines: { DEPTH_LIMIT: 1, STEPS: compact ? 20 : 44 },
  })
  const geometry = new T.BoxGeometry(1, 2.8, 2.8)
  const layer = new T.Scene()
  const pivot = 2.116
  const plumeStart = 3.534
  const directVector = new T.Group()
  const filmVector = new T.Group()
  directVector.position.x = filmVector.position.x = pivot
  const filmJet = new T.Mesh(geometry, volume)
  filmVector.add(filmJet)
  const glow = depth && !compact ? embers(uniforms) : null
  if (glow) filmVector.add(glow)
  const jet = new T.Mesh(geometry, direct)
  jet.name = 'Exhaust volume'
  jet.renderOrder = 2
  directVector.add(jet)
  layer.add(filmVector)
  scene.add(directVector)
  const burner = new T.PointLight(0x6cd4ff, 3, 3.7)
  const spill = new T.PointLight(0x427dff, 2, 4.1)
  burner.position.set(3.15 - pivot, 0, 0)
  spill.position.set(4.18 - pivot, 0, 0)
  directVector.add(burner, spill)
  const amber = new T.Color(0xff640d),
    aqua = new T.Color(0x4bc4ff)
  return {
    layer,
    tick(t: number, thrust: number, heat: number, hdr: boolean) {
      const length = 0.64 + thrust * 5.99
      const intensity = heat * (0.981 + 0.012 * Math.cos(t * 29) + 0.007 * Math.sin(t * 32))
      const firing = heat > 0.003
      jet.visible = !hdr && firing
      if (jet.visible) {
        const { x, y, z } = camera.position
        const inside = x >= plumeStart && x <= plumeStart + length && Math.abs(y) <= 1.4 && Math.abs(z) <= 1.4
        const side = inside ? T.BackSide : T.FrontSide
        if (direct.side !== side) {
          direct.side = side
          direct.depthTest = !inside
          direct.needsUpdate = true
        }
      }
      jet.position.x = filmJet.position.x = plumeStart + length * 0.5 - pivot
      jet.scale.x = filmJet.scale.x = length
      uniforms.heat.value = intensity
      uniforms.flight.value = t * 6.351
      uniforms.thrust.value = thrust
      uniforms.extent.value = length
      burner.color.lerpColors(amber, aqua, T.MathUtils.smoothstep(thrust, 0.4, 0.85))
      spill.color.copy(burner.color)
      burner.intensity = 3.12 * intensity
      spill.intensity = 3.92 * intensity
      return firing
    },
    vector(horizontal: number, vertical: number) {
      const yaw = T.MathUtils.clamp(horizontal, -1, 1) * 0.14
      const pitch = T.MathUtils.clamp(vertical, -1, 1) * 0.14
      directVector.rotation.set(0, yaw, pitch)
      filmVector.rotation.copy(directVector.rotation)
      directVector.updateMatrixWorld(true)
      uniforms.nozzleWorld.value.copy(directVector.matrixWorld)
      uniforms.nozzleInverse.value.copy(directVector.matrixWorld).invert()
    },
    dispose() {
      scene.remove(directVector)
      direct.dispose()
      noise.dispose()
      geometry.dispose()
      volume.dispose()
      if (glow) {
        glow.dispose()
        glow.geometry.dispose()
        glow.material.dispose()
      }
    },
  }
}
