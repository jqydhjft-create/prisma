import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// A continuous rounded profile is reused for the visor, gaskets and shell.
// The extra bend around the temples and the central nose arch are applied in 3D.
const TAU = 2 * Math.PI
function profile(t: number) {
  const c = Math.cos(t),
    s = Math.sin(t)
  return [Math.sign(c) * Math.pow(Math.abs(c), 0.67), Math.sign(s) * Math.pow(Math.abs(s), 0.84)]
}
function visorPoint(t: number, a: number, b: number, z: number, wrap = 0.53) {
  const [u, v] = profile(t)
  const x = u * a
  const y = v * b * (1 - 0.085 * u * u) + 0.3 * Math.exp(-x * x * 2.45) * Math.pow(Math.max(-v, 0) * b, 3)
  return new T.Vector3(x, y, z - wrap * (x / 2.2) ** 2 - 0.115 * y * y)
}

function surface(width: number, height: number, get: (u: number, v: number) => T.Vector3, loop = true) {
  const geom = new T.BufferGeometry()
  const verts: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  const stride = width + (loop ? 0 : 1)
  for (let j = 0; j <= height; j++) {
    for (let i = 0; i < stride; i++) {
      const p = get(i / width, j / height)
      verts.push(p.x, p.y, p.z)
      uv.push(i / width, j / height)
      if (j < height && i < width) {
        const k = j * stride + i,
          next = j * stride + ((i + 1) % stride)
        indices.push(k, k + stride, next, next, k + stride, next + stride)
      }
    }
  }
  geom.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geom.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geom.setIndex(indices)
  geom.computeVertexNormals()
  return geom
}

// Studio softboxes reflected in a curved dielectric. Use the actual view vector
// to keep highlights moving across the glass when the headset turns.
function glassMaterial() {
  return new T.ShaderMaterial({
    vertexShader: `
      varying vec3 n, v;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.);
        v = -mv.xyz; n = normalMatrix * normal;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 n, v;
      float band(float q, float w){return exp(-q*q/(w*w));}
      void main(){
        vec3 N=normalize(n), V=normalize(v), r=reflect(-V,N);
        float rim=pow(1.0-abs(dot(N,V)),3.0);
        vec3 col=vec3(.009,.018,.042)+rim*vec3(.22,.4,.62);
        float a = r.y + .15*r.x + .05;
        float x = r.x-.18*r.y;
        col += vec3(.07,.19,.44)*band(a-.13,.27);
        col += vec3(.09,.15,.32)*smoothstep(-.02,.01,a)*band(a-.04,.26);
        col += vec3(.15,.34,.68)*band(x+.72,.28)*smoothstep(-.04,.03,a);
        col += vec3(.55,.71,.95)*band(a-.51,.07)*band(x+.45,.45);
        col += vec3(.35,.5,.74)*band(x-.27,.17)*smoothstep(.05,.65,r.y);
        col += vec3(.015,.075,.25)*band(a+.55,.22);
        col += vec3(.02,.16,.56)*band(a+.76,.16)*band(x+.42,.6);
        col += vec3(.05,.09,.15)*band(x-.67,.21);
        col += vec3(.13,.27,.6)*band(r.x+.95,.044);
        col += vec3(.4,.58,.91)*band(r.z-.09,.032)*smoothstep(-.75,.3,r.y);
        col += vec3(.22,.26,.38)*band(r.z+.32,.04);
        gl_FragColor = vec4(col,1.);
      }`,
    side: T.DoubleSide,
  })
}

function weave() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const pixels = ctx.createImageData(256, 256)
  for (let i = 0; i < 256 * 256; i++) {
    const x = i % 256,
      y = i >> 8
    const k =
      162 + 30 * Math.sin((x * Math.PI) / 4) + 26 * Math.sin(((y + x) * Math.PI) / 2) + 32 * Math.random()
    pixels.data.set([k, k, k, 255], i * 4)
  }
  ctx.putImageData(pixels, 0, 0)
  const map = new T.CanvasTexture(canvas)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(8, 1)
  map.anisotropy = 4
  return map
}

export function buildHeadset() {
  const model = new T.Group()
  const finish = (color: number, metalness = 0.25, roughness = 0.38) =>
    new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide })
  const silver = finish(0xdde2ed, 0.56, 0.26)
  const edge = finish(0xd2dbea, 0.82, 0.17)
  const porcelain = finish(0xf3f5fa, 0.18, 0.33)
  const graphite = finish(0x222633, 0.32, 0.3)
  const black = finish(0x070910, 0.07, 0.4)
  const rubber = finish(0x272730, 0.03, 0.76)
  const accent = new T.MeshBasicMaterial({ color: 0x71dcff })
  const cloth = finish(0x444b60, 0.04, 0.8)
  cloth.map = weave()
  cloth.bumpMap = cloth.map
  cloth.bumpScale = 0.019
  const glass = glassMaterial()

  function add(geometry: T.BufferGeometry, material: T.Material, x = 0, y = 0, z = 0) {
    const part = new T.Mesh(geometry, material)
    part.position.set(x, y, z)
    model.add(part)
    return part
  }
  function box(
    w: number,
    h: number,
    d: number,
    r: number,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
  ) {
    return add(new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z)
  }
  function dial(
    r: number,
    h: number,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    axis: 'x' | 'y' | 'z' = 'y',
  ) {
    const part = add(new T.CylinderGeometry(r, r, h, 48), mat, x, y, z)
    if (axis === 'x') part.rotation.z = Math.PI / 2
    if (axis === 'z') part.rotation.x = Math.PI / 2
    return part
  }
  // A lathed curved shield, each entry describes the next section from front to rear.
  function shell(mat: T.Material, rings: number[][]) {
    return add(
      surface(128, rings.length - 1, (u, v) => {
        const [a, b, z, curve] = rings[Math.round(v * (rings.length - 1))]
        return visorPoint(u * TAU, a, b, z, curve)
      }),
      mat,
    )
  }

  const panels = Array.from({ length: 28 }, (_, i) => {
    const r = i / 27
    return [2.13 * r, 1.018 * r, 2.43 - 0.07 * r * r, 0.61]
  })
  // Reversing the start and end normal on an open, two-sided surface has no
  // effect on the reflected vector; use the same contour for the chrome lip.
  shell(glass, [...panels, [2.16, 1.04, 2.34, 0.61], [2.18, 1.054, 2.31, 0.61], [2.19, 1.058, 2.26, 0.61]])
  shell(black, [
    [2.19, 1.058, 2.27, 0.61],
    [2.196, 1.062, 2.227, 0.61],
    [2.196, 1.062, 2.19, 0.61],
  ])
  shell(edge, [
    [2.195, 1.061, 2.21, 0.61],
    [2.21, 1.077, 2.19, 0.61],
    [2.217, 1.086, 2.158, 0.61],
  ])
  shell(silver, [
    [2.217, 1.086, 2.158, 0.61],
    [2.221, 1.09, 2.1, 0.6],
    [2.218, 1.09, 1.92, 0.57],
    [2.19, 1.08, 1.57, 0.48],
    [2.174, 1.066, 1.49, 0.45],
    [2.143, 1.04, 1.45, 0.44],
    [2.1, 1, 1.44, 0.44],
  ])
  shell(graphite, [
    [2.12, 1.03, 1.45, 0.44],
    [2.11, 1.02, 1.37, 0.44],
    [2.055, 0.99, 1.3, 0.47],
  ])
  shell(rubber, [
    [2.06, 0.99, 1.31, 0.47],
    [2.082, 1, 1.21, 0.48],
    [2.075, 1, 0.985, 0.6],
    [2.03, 0.985, 0.92, 0.63],
    [1.98, 0.958, 0.89, 0.64],
    [1.88, 0.87, 0.91, 0.63],
    [1.82, 0.82, 0.98, 0.58],
    [1.8, 0.795, 1.32, 0.47],
    [0, 0, 1.32, 0.47],
  ])
  const optics = finish(0x102751, 0.65, 0.08)
  for (const s of [-1, 1]) {
    for (const [r, z, mat] of [
      [0.758, 1.17, black],
      [0.69, 1.115, graphite],
      [0.635, 1.06, black],
      [0.58, 1.01, optics],
    ] as const) {
      dial(r, 0.14, mat, s * 0.88, 0, z, 'z')
    }
    // Hinges, spring-loaded arms, power / status indicators.
    box(0.235, 0.56, 2.18, 0.115, porcelain, s * 2.213, 0.02, 0.585)
    box(0.24, 0.599, 0.63, 0.119, silver, s * 2.21, 0.02, 1.35)
    dial(0.242, 0.047, graphite, s * 2.32, 0.02, 1.34, 'x')
    dial(0.222, 0.06, edge, s * 2.344, 0.02, 1.34, 'x')
    dial(0.193, 0.035, porcelain, s * 2.372, 0.02, 1.34, 'x')
    box(0.035, 0.105, 0.53, 0.017, graphite, s * 2.33, 0.019, -0.015)
    box(0.036, 0.041, 0.38, 0.017, accent, s * 2.333, 0.018, 0.009)
    for (let i = 0; i < 9; i++) {
      box(0.016, 0.147, 0.027, 0.007, graphite, s * 2.33, 0.022, 0.515 + i * 0.049)
    }
    // Narrow speaker grilles over the brow.
    for (let i = 0; i < 17; i++) {
      const x = 0.52 + i * 0.047
      const y = visorPoint(Math.acos(Math.pow(x / 2.22, 1 / 0.67)), 2.22, 1.09, 1.87).y
      const slot = box(0.026, 0.02, 0.166, 0.009, black, s * x, y, 1.77 - 0.1 * x * x)
      slot.rotation.z = -s * 0.25
    }
    // Forward tracking cameras set into the shield.
    for (const [x, y, r] of [
      [1.72, -0.35, 0.108],
      [1.37, -0.55, 0.047],
    ]) {
      const lens = new T.Group()
      const z = 2.43 - 0.61 * (x / 2.2) ** 2 - 0.115 * y * y - 0.043
      for (const [radius, d, mat] of [
        [r, 0, graphite],
        [r * 0.87, 0.007, black],
        [r * 0.61, 0.013, optics],
        [r * 0.25, 0.02, black],
      ] as const) {
        const circle = dial(radius, 0.014, mat, 0, 0, d, 'z')
        lens.add(circle)
      }
      lens.position.set(s * x, y, z)
      lens.rotation.y = s * 0.44
      lens.rotation.x = 0.09
      model.add(lens)
    }
  }
  dial(0.176, 0.061, black, 1.455, 0.843, 1.54)
  dial(0.163, 0.079, edge, 1.455, 0.897, 1.54)
  dial(0.143, 0.018, porcelain, 1.455, 0.94, 1.54)
  box(0.48, 0.09, 0.165, 0.044, graphite, -1.29, 0.889, 1.592).rotation.z = 0.245

  // An oval knitted band loops around the back of the head. Model ribbing
  // in the silhouette as well as in the fabric displacement.
  for (const outside of [true, false]) {
    const strap = surface(
      432,
      26,
      (u, v) => {
        const t = Math.PI * u,
          mid = Math.sin(t)
        const ripple = Math.cos(u * TAU * 108) * 0.013
        const r = (outside ? 0.075 : -0.075) + ripple
        const h = 0.275 + 0.33 * mid
        return new T.Vector3(
          (2.19 + r) * Math.cos(t),
          0.02 + (v * 2 - 1) * h + 0.1 * mid,
          -0.28 - (2.01 + r) * mid,
        )
      },
      false,
    )
    add(strap, cloth)
  }
  for (const sign of [-1, 1]) {
    const path = new T.CatmullRomCurve3(
      Array.from({ length: 81 }, (_, i) => {
        const t = (Math.PI * i) / 80
        return new T.Vector3(
          2.19 * Math.cos(t),
          0.02 + sign * (0.266 + 0.33 * Math.sin(t)) + 0.1 * Math.sin(t),
          -0.28 - 2.01 * Math.sin(t),
        )
      }),
    )
    add(new T.TubeGeometry(path, 96, 0.077, 10, false), rubber)
  }
  for (const s of [-1, 1]) {
    box(0.26, 0.62, 0.155, 0.071, graphite, s * 2.19, 0.02, -0.372)
    box(0.282, 0.643, 0.071, 0.035, edge, s * 2.19, 0.02, -0.307)
    dial(0.36, 0.13, black, s * 2.036, 0.01, 0.027, 'x')
    dial(0.32, 0.09, graphite, s * 1.954, 0.01, 0.027, 'x')
  }
  return model
}
