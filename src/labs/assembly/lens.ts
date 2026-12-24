import * as T from 'three'

export const widths = [0.72, 0.83, 0.37, 1.3, 0.79]
export const tasks = ['调节环', '光圈组件', '对焦镜筒', '前镜组']
export const gap = 1.68

const tau = 2 * Math.PI

function metal(color: number, roughness = 0.285, metalness = 0.9) {
  return new T.MeshStandardMaterial({ color, roughness, metalness })
}

function add(group: T.Group, geo: T.BufferGeometry, mat: T.Material, y = 0) {
  const mesh = new T.Mesh(geo, mat)
  mesh.position.y = y
  group.add(mesh)
  return mesh
}

// All pieces share the local Y optical axis. Radii and offsets describe a
// cross section with two small bevels to catch the studio highlights.
function rim(
  group: T.Group,
  mat: T.Material,
  y: number,
  depth: number,
  outer: number,
  inner: number,
  bevel = 0.014,
  arc = tau,
) {
  const b = Math.min(bevel, depth / 5, (outer - inner) / 5)
  const profile = [
    [inner + b, 0],
    [inner + b * 2, 0],
    [outer - b * 2, 0],
    [outer - b, 0],
    [outer, b],
    [outer, b * 2],
    [outer, depth - b * 2],
    [outer, depth - b],
    [outer - b, depth],
    [outer - b * 2, depth],
    [inner + b * 2, depth],
    [inner + b, depth],
    [inner, depth - b],
    [inner, depth - b * 2],
    [inner, b * 2],
    [inner, b],
    [inner + b, 0],
  ].map(([x, h]) => new T.Vector2(x, h))
  const geometry = new T.LatheGeometry(profile, Math.ceil((96 * arc) / tau), 0, arc)
  return add(group, geometry, mat, y)
}

function repeat(
  group: T.Group,
  geo: T.BufferGeometry,
  material: T.Material,
  count: number,
  radius: number,
  height: number,
  start = 0,
  step = tau / count,
) {
  const batch = new T.InstancedMesh(geo, material, count)
  const placement = new T.Object3D()
  for (let i = 0; i < count; i++) {
    const angle = start + step * i
    placement.position.set(radius * Math.sin(angle), height, radius * Math.cos(angle))
    placement.rotation.y = angle
    placement.updateMatrix()
    batch.setMatrixAt(i, placement.matrix)
  }
  group.add(batch)
}

function labels(size: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#f3f4f6'
  draw(ctx)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })
}

function scale(group: T.Group, y: number, radius: number, values: string[]) {
  const map = labels(2048, 96, (ctx) => {
    ctx.font = 'bold 43px Arial'
    for (let i = 0; i < values.length * 2; i++) {
      const index = i % values.length
      const x = ((i + 0.5) * 1024) / values.length
      ctx.fillStyle = index === 0 ? '#ff9b32' : '#e9f2fc'
      ctx.fillText(values[index], x, 54)
      ctx.fillRect(x - 2, 0, 4, 21)
      for (let j = 1; j < 4; j++) ctx.fillRect(x - 1 + (j * 256) / values.length, 0, 2, 10)
    }
  })
  const marks = add(group, new T.CylinderGeometry(radius, radius, 0.349, 128, 1, true), map, y)
  marks.rotation.y = 0.3
}

function frontMarkings(group: T.Group) {
  const label = labels(1024, 1024, (ctx) => {
    ctx.translate(512, 512)
    ctx.font = 'bold 39px Arial'
    for (const [word, start] of [
      ['LVSI   OPTICS', 0],
      ['35mm   1:1.4', 2.1],
      ['ASPH.    Ø 67', 4.2],
    ] as const) {
      for (let i = 0; i < word.length; i++) {
        ctx.save()
        ctx.rotate(start + (i - word.length / 2) * 0.101)
        ctx.fillText(word[i], 0, -461)
        ctx.restore()
      }
    }
    for (let i = 0; i < 3; i++) {
      ctx.rotate(tau / 3)
      ctx.fillStyle = '#ff9032'
      ctx.fillRect(390, -244, 22, 22)
    }
  })
  add(group, new T.PlaneGeometry(2.48, 2.48), label, 0.788).rotation.x = -Math.PI / 2
}

// Procedural coating with a dark pupil, thin interference bands and two
// soft boxes reflected by the convex front surface in view space.
function optic(group: T.Group, radius: number, y: number) {
  const profile = Array.from({ length: 25 }, (_, i) => {
    const r = (24 - i) / 24
    return new T.Vector2(radius * r, 0.235 * radius * (1 - r * r))
  })
  const coating = new T.ShaderMaterial({
    uniforms: { radius: { value: radius } },
    vertexShader: `
      varying vec3 n;
      varying vec2 p;
      uniform float radius;
      void main() {
        n = normalize(normalMatrix * normal);
        p = position.xz / radius;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      varying vec3 n;
      varying vec2 p;
      float arc(float x, float width) {
        return exp(-(x * x) / (width * width));
      }
      void main() {
        vec3 normal = normalize(n);
        vec3 l = reflect(vec3(0., 0., -1.), normal);
        float r = length(p);
        float a = sin(atan(l.y, l.x) * 3.0);
        vec3 c = vec3(.002, .009, .023);
        c += vec3(.012, .026, .105) * smoothstep(.2, .8, r);
        c += vec3(.01, .085, .12) * arc(r - .82, .18) * (.6 - .5 * a);
        c *= 1. - smoothstep(.80, 1., r) * .89;
        c += vec3(.21, .035, .14) * arc(r - .62, .045) * (.5 + .5 * a);
        c += vec3(.02, .33, .51) * (arc(r - .53, .009) + arc(r - .94, .015)) * (.6 - .5 * a);
        c += vec3(.14, .29, .47) * arc(l.y + .4 * l.x - .49, .07);
        c += vec3(.64, .76, .92) * arc(l.y + .4 * l.x - .49, .018);
        c += vec3(.1, .32, .77) * arc(l.y - .79, .09) * arc(l.z + .12, .28);
        c += vec3(.38, .79, 1.25) * arc(l.z + .52, .064) * arc(l.y + .17, .17);
        c += vec3(.28, .39, .45) * arc(l.z + .12, .012) * arc(l.y + .16, .28);
        c += vec3(.052, .018, .072) * (1. + sin(64. * r)) * smoothstep(.64, .89, r);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  return add(group, new T.LatheGeometry(profile, 112), coating, y)
}

export function lensParts() {
  const parts = widths.map(() => new T.Group())
  const [mount, dial, iris, focus, front] = parts
  const aluminum = metal(0xebf1f9, 0.23)
  const titanium = metal(0x8994a5, 0.245)
  const graphite = metal(0x33373d, 0.269, 0.79)
  const rubber = metal(0x141619, 0.59, 0.09)
  const obsidian = metal(0x11151c, 0.32, 0.52)
  const amber = metal(0xff7816, 0.29, 0.56)
  const brass = metal(0xe5af59, 0.25)

  // Bayonet, retaining bolts, rear glass and electrical contacts.
  rim(mount, titanium, 0, 0.31, 0.94, 0.65)
  for (let j = 0; j < 3; j++)
    rim(mount, aluminum, 0.045, 0.117, 1.01, 0.92, 0.014, 1.19).rotation.y = (j * tau) / 3
  rim(mount, aluminum, 0.27, 0.22, 1.072, 0.65)
  rim(mount, graphite, 0.48, 0.14, 1.085, 0.64)
  rim(mount, titanium, 0.608, 0.106, 1.08, 0.65)
  rim(mount, aluminum, 0.665, 0.044, 0.825, 0.594)
  rim(mount, obsidian, 0.24, 0.459, 0.674, 0.546)
  rim(mount, amber, 0.54, 0.037, 1.09, 1.045)
  repeat(mount, new T.CylinderGeometry(0.072, 0.072, 0.01, 24), obsidian, 8, 0.948, 0.714)
  repeat(mount, new T.CylinderGeometry(0.056, 0.056, 0.018, 16), aluminum, 8, 0.948, 0.716)
  repeat(mount, new T.CylinderGeometry(0.025, 0.025, 0.021, 6), obsidian, 8, 0.948, 0.716)
  repeat(mount, new T.BoxGeometry(0.085, 0.056, 0.12), brass, 8, 0.792, 0, 2.56, 0.155)
  optic(mount, 0.56, 0.54)
  optic(mount, 0.56, 0).rotation.x = Math.PI

  // Engraved aperture dial and locating dot.
  rim(dial, graphite, 0, 0.819, 1.08, 0.87)
  rim(dial, obsidian, 0.007, 0.13, 1.09, 0.77)
  rim(dial, aluminum, 0.07, 0.036, 1.102, 0.956)
  repeat(dial, new T.BoxGeometry(0.029, 0.25, 0.05), graphite, 120, 1.09, 0.26)
  rim(dial, titanium, 0.398, 0.026, 1.084, 1)
  rim(dial, obsidian, 0.427, 0.377, 1.092, 0.98)
  scale(dial, 0.613, 1.095, ['1.4', '2', '2.8', '4', '5.6', '8', '11', '16'])
  rim(dial, aluminum, 0.807, 0.017, 1.053, 0.82)
  repeat(dial, new T.CylinderGeometry(0.027, 0.027, 0.014, 16), obsidian, 9, 0.953, 0.82)

  // Independent overlapping aperture leaves cut from one curved profile.
  rim(iris, amber, 0.007, 0.29, 1.112, 0.866)
  rim(iris, titanium, 0.086, 0.048, 1.123, 0.897)
  rim(iris, graphite, 0.205, 0.152, 1.055, 0.873)
  rim(iris, aluminum, 0.312, 0.044, 0.903, 0.86)
  repeat(iris, new T.CylinderGeometry(0.041, 0.041, 0.021, 16), brass, 10, 0.987, 0.355)
  const blade = new T.Shape()
  blade.moveTo(0.34, 0)
  blade.quadraticCurveTo(0.5, 0.39, 0.8, 0.436)
  blade.quadraticCurveTo(0.96, 0.22, 0.91, -0.29)
  blade.lineTo(0.48, -0.35)
  blade.closePath()
  const leaves = new T.ExtrudeGeometry(blade, { depth: 0.012, bevelEnabled: false })
  leaves.rotateX(-Math.PI / 2)
  leaves.rotateZ(0.17)
  repeat(iris, leaves, graphite, 10, 0, 0.17)

  // Focus barrel with machined grip, index marks and inner baffles.
  rim(focus, graphite, 0, 1.3, 1.122, 0.91)
  rim(focus, graphite, 0.014, 0.402, 1.14, 1.105)
  scale(focus, 0.215, 1.144, ['∞', '10', '5', '3', '2', '1.5', '1', '0.7', '0.4'])
  rim(focus, aluminum, 0.429, 0.072, 1.17, 1.08)
  rim(focus, rubber, 0.51, 0.626, 1.167, 1.069)
  repeat(focus, new T.BoxGeometry(0.037, 0.596, 0.057), graphite, 128, 1.163, 0.824)
  rim(focus, titanium, 1.147, 0.053, 1.162, 1.07)
  rim(focus, amber, 1.205, 0.084, 1.154, 0.936)
  for (let i = 0; i < 6; i++) rim(focus, obsidian, 0.14 + i * 0.203, 0.092, 0.924, 0.861)
  repeat(focus, new T.CylinderGeometry(0.03, 0.03, 0.016, 6), graphite, 12, 1.049, 1.299)

  // Front assembly with filter thread, lettering and coated element.
  rim(front, aluminum, 0, 0.159, 1.153, 0.925)
  rim(front, graphite, 0.145, 0.636, 1.209, 0.955)
  rim(front, titanium, 0.257, 0.076, 1.218, 1.147)
  repeat(front, new T.BoxGeometry(0.019, 0.19, 0.027), graphite, 164, 1.209, 0.45)
  rim(front, obsidian, 0.564, 0.22, 1.237, 0.954)
  rim(front, aluminum, 0.707, 0.074, 1.247, 1.195)
  rim(front, titanium, 0.562, 0.212, 0.971, 0.931)
  rim(front, obsidian, 0.016, 0.688, 0.958, 0.884)
  for (let i = 0; i < 5; i++) rim(front, graphite, 0.508 + i * 0.044, 0.029, 0.91, 0.861 + 0.01 * i)
  optic(front, 0.893, 0.496)
  optic(front, 0.895, -0.01).rotation.x = Math.PI
  frontMarkings(front)

  return parts
}
