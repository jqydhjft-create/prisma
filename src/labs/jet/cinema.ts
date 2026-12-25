import * as T from 'three'
import optics from './optics.frag?raw'
import composite from './composite.frag?raw'

const vertexShader = `
varying vec2 screen;
void main(){
  screen = uv;
  gl_Position = vec4(position.xy, 0., 1.);
}`

// Low-pass before each decimation. Otherwise the tiny specular highlights
// on the pipes turn into flashing pixels in the larger bloom levels.
const downsample = `
uniform sampler2D source;
uniform vec2 stride;
uniform bool extract;
varying vec2 screen;
vec3 tap(float x, float y) {
  return texture2D(source, screen + vec2(x,y)*stride).rgb;
}
void main() {
  vec3 c = tap(0.,0.)*.125;
  c += (tap(-1.,-1.)+tap(1.,-1.)+tap(1.,1.)+tap(-1.,1.))*.125;
  c += (tap(-2.,0.)+tap(2.,0.)+tap(0.,2.)+tap(0.,-2.))*.0625;
  c += (tap(-2.,-2.)+tap(2.,-2.)+tap(2.,2.)+tap(-2.,2.))*.03125;
  if (extract) {
    float peak = max(c.r, max(c.g,c.b));
    c *= smoothstep(.29,1.21,peak) * min(1., 9./max(peak,.001));
  }
  gl_FragColor = vec4(c,1.);
}`

const streaks = `
uniform sampler2D source;
uniform vec2 stride;
varying vec2 screen;
void main() {
  vec3 c = vec3(0.);
  for(int i=-12;i<=12;i++) {
    float t = float(i)/12.;
    vec2 uv = screen+vec2(t*abs(t)*stride.x,0.);
    vec3 light = texture2D(source, clamp(uv,0.,1.)).rgb;
    c += light * (1.-abs(t)) * smoothstep(.0,.045, min(uv.x,1.-uv.x));
  }
  gl_FragColor = vec4(c/12.,1.);
}`

// Keep the renderer's default framebuffer for inspection and software mode.
// The film path stays in linear scene units until the final display transform.
export function cinema(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera, compact: boolean) {
  const gl = renderer.getContext() as WebGL2RenderingContext
  const levels = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) as Int32Array
  const depth = new T.DepthTexture(1, 1)
  const target = () => new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false })
  const base = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthTexture: depth,
    samples: compact ? 0 : levels?.includes(4) ? 4 : 0,
  })
  const gas = target()
  const lit = target()
  const mips = Array.from({ length: 5 }, target)
  const flare = target()
  const viewport = new T.Vector2()
  const clip = new T.Vector2(camera.near, camera.far)
  const step = new T.Vector2()
  const gather = new T.ShaderMaterial({
    vertexShader,
    fragmentShader: composite,
    depthTest: false,
    depthWrite: false,
    defines: { PAIRS: compact ? 4 : 8 },
    uniforms: {
      base: { value: base.texture },
      depth: { value: depth },
      plume: { value: gas.texture },
      viewport: { value: viewport },
      clip: { value: clip },
      phase: { value: 0 },
      nearField: { value: 1 },
      firing: { value: false },
      focus: { value: 0 },
    },
  })
  const pyramid = new T.ShaderMaterial({
    vertexShader,
    fragmentShader: downsample,
    depthTest: false,
    depthWrite: false,
    uniforms: { source: { value: lit.texture }, stride: { value: step }, extract: { value: false } },
  })
  const flareStep = new T.Vector2()
  const streak = new T.ShaderMaterial({
    vertexShader,
    fragmentShader: streaks,
    depthTest: false,
    depthWrite: false,
    uniforms: { source: { value: mips[1].texture }, stride: { value: flareStep } },
  })
  const grade = new T.ShaderMaterial({
    vertexShader,
    fragmentShader: optics,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      beauty: { value: lit.texture },
      glints: { value: flare.texture },
      glow: { value: mips.map((m) => m.texture) },
      viewport: { value: viewport },
    },
  })
  const full = new T.BufferGeometry()
  full.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  full.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))
  const triangle = new T.Mesh(full, grade)
  triangle.frustumCulled = false
  const post = new T.Scene()
  post.add(triangle)
  const lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  function draw(material: T.ShaderMaterial, dest: T.WebGLRenderTarget | null) {
    triangle.material = material
    renderer.setRenderTarget(dest)
    renderer.render(post, lens)
  }
  const scale = compact ? 0.63 : 0.86
  return {
    depth,
    render(scene: T.Scene, exhaust: T.Scene, time: number, firing: boolean) {
      renderer.getDrawingBufferSize(viewport)
      const { x: w, y: h } = viewport
      if (base.width !== w || base.height !== h) {
        base.setSize(w, h)
        lit.setSize(w, h)
        gas.setSize(Math.ceil(w * scale), Math.ceil(h * scale))
        mips.forEach((m, i) => m.setSize(Math.max(1, w >> (i + 1)), Math.max(1, h >> (i + 1))))
        flare.setSize(mips[2].width, mips[1].height)
        flareStep.set((0.43 * h) / w, 0)
      }
      renderer.setRenderTarget(base)
      renderer.render(scene, camera)
      if (firing) {
        renderer.setRenderTarget(gas)
        renderer.render(exhaust, camera)
      }
      gather.uniforms.phase.value = time
      gather.uniforms.focus.value = compact ? 0 : camera.focus
      gather.uniforms.firing.value = firing
      gather.uniforms.nearField.value = 0.5 * h * camera.projectionMatrix.elements[5]
      draw(gather, lit)
      let source = lit
      for (const dest of mips) {
        step.set(1 / source.width, 1 / source.height)
        pyramid.uniforms.source.value = source.texture
        pyramid.uniforms.extract.value = source === lit
        draw(pyramid, dest)
        source = dest
      }
      draw(streak, flare)
      draw(grade, null)
    },
    dispose() {
      for (const resource of [base, depth, lit, ...mips, flare, gas, full, gather, pyramid, streak, grade])
        resource.dispose()
    },
  }
}
