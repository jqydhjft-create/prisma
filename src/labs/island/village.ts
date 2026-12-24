import * as T from 'three'
import { Brush, tau, timber, wood, red, pale, slate, navy, teal, copper, gold } from './brush'
import type { Point } from './route'

export function buildVillage(root: T.Group, decor: T.Group) {
  const blocks = new Brush(),
    trim = new Brush(),
    windows = new Brush()
  const roofs = [0xc13d28, 0xe85830, 0xf36d36, 0xf15a28, 0xe6532c]
  function place(x: number, y: number, z: number, yaw: number, scale: number, draw: (b: Brush) => void) {
    for (const b of [blocks, trim, windows]) b.frame(x, y, z, yaw, () => draw(b), scale)
  }
  function cottage(
    x: number,
    y: number,
    z: number,
    yaw: number,
    scale: number,
    palette: number,
    extra = false,
  ) {
    place(x, y, z, yaw, scale, (b) => {
      const wall = [0xffe5aa, 0xffbd56, 0xfff4db][palette % 3]
      const tile = palette === 2 ? 0x228286 : red
      const green = palette === 2
      const shutter = green ? red : teal
      if (b === blocks) {
        b.box(wall, 2, 1.58, 1.75, 0, 0.73, 0, 0, 0, 0, 0.28)
        for (const s of [-1, 1]) {
          b.face(wall, [
            [-1, 1.515, 0.873 * s],
            [1, 1.515, 0.873 * s],
            [0, 2.34, 0.873 * s],
          ])
          b.box(tile, 1.51, 0.13, 2.22, s * 0.575, 1.933, 0, 0, 0, -s * 0.663)
        }
        if (extra) b.box(pale, 0.84, 1.19, 1.3, 1.25, 0.58, 0.13)
        return
      }
      if (b === windows) {
        for (const X of [-0.68, 0.68]) b.box(0x5296a1, 0.341, 0.49, 0.041, X, 0.88, 0.902)
        for (const side of [-1, 1]) b.box(0x5f8f97, 0.025, 0.5, 0.46, side * 1.02, 0.9, 0.04)
        return
      }
      b.box(0xb5734a, 2.05, 0.17, 1.8, 0, 0.086, 0)
      for (const X of [-0.68, 0.68]) {
        for (const s of [-1, 1]) {
          b.box(shutter, 0.086, 0.525, 0.062, X + s * 0.206, 0.89, 0.91)
          b.box(pale, 0.48, 0.061, 0.13, X, 0.9 + s * 0.268, 0.922)
        }
        b.box(pale, 0.025, 0.49, 0.08, X, 0.9, 0.935)
        b.box(pale, 0.36, 0.032, 0.08, X, 0.9, 0.938)
        b.box(wood, 0.51, 0.15, 0.165, X, 0.578, 1)
        for (let j = 0; j < 7; j++)
          b.ball(
            j % 3 ? 0x60a83a : 0xff595c,
            X - 0.2 + j * 0.066,
            0.684 + (j % 2) * 0.048,
            1,
            0.086,
            0.071,
            0.064,
          )
      }
      for (const side of [-1, 1]) {
        for (const s of [-1, 1]) {
          b.box(pale, 0.061, 0.55, 0.042, side * 1.039, 0.9, 0.04 + s * 0.22)
          b.box(pale, 0.061, 0.04, 0.48, side * 1.039, 0.9 + s * 0.266, 0.04)
        }
        b.box(pale, 0.061, 0.04, 0.48, side * 1.039, 0.9, 0.04)
        b.box(timber, 1.56, 0.105, 0.102, side * 0.58, 1.917, 1.086, 0, 0, -side * 0.663)
        for (let j = 0; j < 12; j++) {
          const shade = green ? [0x236579, 0x3e9d99, 0x307475, 0x398b96][j % 4] : roofs[j % 5]
          b.beam(shade, 0.055, [0, 2.448, j * 0.185 - 1.03], [side * 1.18, 1.535, j * 0.185 - 1.03], 6)
        }
      }
      b.beam(tile, 0.106, [0, 2.46, -1.125], [0, 2.46, 1.125])
      b.box(0xe5b481, 0.297, 0.68, 0.339, -0.59, 2.19, -0.39)
      b.box(timber, 0.358, 0.16, 0.38, -0.59, 2.54, -0.39)
      b.box(timber, 0.57, 1.07, 0.093, 0, 0.56, 0.902)
      b.box(shutter, 0.445, 1, 0.11, 0, 0.52, 0.916)
      b.box(pale, 0.54, 0.079, 0.13, 0, 1.12, 0.95)
      b.ball(gold, 0.127, 0.54, 0.981, 0.045)
      b.beam(timber, 0.158, [0, 1.845, 0.879], [0, 1.845, 0.915], 10)
      b.beam(0x3b6d79, 0.11, [0, 1.845, 0.915], [0, 1.845, 0.935], 10)
      for (let j = 0; j < 7; j++) {
        b.box(j % 2 ? red : pale, 0.118, 0.055, 0.52, -0.354 + j * 0.118, 1.27, 1.085, 0.28)
        b.box(j % 2 ? red : pale, 0.117, 0.118, 0.05, -0.354 + j * 0.118, 1.15, 1.339)
      }
      for (const s of [-1, 1]) b.round(timber, 0.032, 0.046, 1.22, 0.4 * s, 0.61, 1.31)
      b.box(0xc98758, 0.7, 0.145, 0.52, 0, 0.048, 1.122)
      if (extra) b.box(tile, 1.14, 0.152, 1.62, 1.24, 1.23, 0.111, 0, 0, -0.32)
    })
  }
  cottage(0.704, 1.27, 4.61, 0.13, 0.801, 0)
  cottage(0.54, 1.27, 1.96, 0.08, 0.819, 2, true)
  cottage(-4.88, 1.27, 4.7, 0.53, 0.944, 1)
  cottage(-6.63, 1.27, 3.98, 0.58, 0.54, 0)
  cottage(-8.87, 3.57, -0.91, 0.49, 0.646, 2)
  cottage(-4.35, 3.57, -3.51, 0.23, 0.88, 0)
  cottage(6.06, 5.41, -3.42, -0.34, 0.678, 1)
  cottage(9.27, 1.19, 3.17, -0.48, 0.61, 2)

  const sails = new Brush(),
    mill = new T.Group()
  mill.name = 'Windmill hub'
  mill.position.set(-7.6, 3.55, -3.37)
  mill.rotation.y = 0.315
  root.add(mill)
  place(-7.6, 3.55, -3.37, 0.315, 1, (b) => {
    if (b === blocks) {
      b.round(pale, 0.72, 1.16, 3.65, 0, 1.8, 0, 14)
      b.round(red, 0, 1.06, 1.21, 0, 4.22, 0, 14)
    } else if (b === trim) {
      b.round(timber, 0.78, 0.815, 0.13, 0, 3.565, 0, 14)
      b.round(timber, 0.877, 0.904, 0.12, 0, 2.306, 0, 14)
      b.round(wood, 1.146, 1.17, 0.26, 0, 0.148, 0, 14)
      b.box(teal, 0.6, 1.16, 0.15, 0, 0.58, 1.11)
      b.box(wood, 0.73, 0.097, 0.36, 0, 1.19, 1.15, 0.178)
      b.round(copper, 0.068, 0.11, 0.46, 0, 4.903, 0)
      b.beam(wood, 0.152, [0, 3.58, 0.15], [0, 3.58, 1.38], 10)
      for (let i = 0; i < 10; i++) {
        const a = (tau * i) / 10
        b.box(teal, 0.258, 0.5, 0.113, Math.sin(a) * 0.96, 1.856, Math.cos(a) * 0.96, 0, a)
      }
    }
  })
  const blades = new T.Group()
  blades.name = 'Linen sails'
  blades.position.set(0, 3.58, 1.36)
  mill.add(blades)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    const origin = (x: number, y: number, z: number): Point => [
      x * Math.cos(a) - y * Math.sin(a),
      x * Math.sin(a) + y * Math.cos(a),
      z,
    ]
    sails.beam(timber, 0.07, [0, 0, 0], origin(0, 2.54, 0), 7, 0.052)
    sails.face(0xffe9b1, [
      origin(0.02, 0.65, 0),
      origin(0.365, 0.72, 0.02),
      origin(0.61, 2.48, 0.072),
      origin(0.02, 2.48, 0),
    ])
    sails.beam(wood, 0.037, origin(0.38, 0.64, 0), origin(0.65, 2.56, 0.068))
    for (let j = 0; j < 7; j++) {
      const y = 0.68 + j * 0.306
      sails.beam(
        j === 6 ? red : wood,
        j === 6 ? 0.068 : 0.02,
        origin(-0.05, y, 0.037),
        origin(0.457 + j * 0.038, y, 0.09),
        5,
      )
    }
  }
  sails.beam(teal, 0.224, [0, 0, -0.05], [0, 0, 0.184], 10)
  sails.beam(gold, 0.137, [0, 0, 0.168], [0, 0, 0.28], 10)
  sails.finish('Wooden rotor', blades)

  const towerPos = new T.Vector3(8.09, 5.4, -3.48)
  place(towerPos.x, towerPos.y, towerPos.z, -0.365, 1, (b) => {
    if (b === blocks) {
      for (let j = 0; j < 5; j++)
        b.round(
          j % 2 ? 0xe63524 : 0xfff1d4,
          1.121 - 0.082 * (j + 1),
          1.121 - 0.082 * j,
          1.081,
          0,
          0.535 + j * 1.08,
          0,
          22,
          0.075,
        )
      b.round(navy, 1.202, 1.185, 0.21, 0, 5.47, 0, 24)
      b.round(0xdc3726, 0.08, 0.862, 0.72, 0, 7.015, 0, 18)
    } else if (b === trim) {
      b.round(0xa29279, 1.142, 1.194, 0.43, 0, 0.21, 0, 22)
      b.round(0xf0cd8e, 1.143, 1.156, 0.122, 0, 0.45, 0, 22)
      b.box(0xe6b469, 0.726, 1.36, 0.175, 0, 0.723, 1.06)
      b.box(teal, 0.55, 1.24, 0.174, 0, 0.67, 1.09)
      b.box(timber, 0.805, 0.131, 0.31, 0, 1.418, 1.099)
      b.ball(gold, 0.133, 0.75, 1.185, 0.056)
      for (let j = 0; j < 3; j++) {
        const a = j * 0.76 - 0.815
        const r = 0.971 - 0.061 * j
        b.box(navy, 0.26, 0.47, 0.099, r * Math.sin(a), 2.036 + j * 1.14, r * Math.cos(a), 0, a)
        b.box(pale, 0.315, 0.066, 0.155, r * Math.sin(a), 1.806 + j * 1.14, r * Math.cos(a), 0, a)
      }
      for (const y of [5.795, 6.022])
        b.paint(new T.TorusGeometry(1.133, 0.027, 6, 32).rotateX(tau / 4), navy, 0, y, 0)
      for (let i = 0; i < 18; i++) {
        const a = (i * tau) / 18
        b.round(navy, 0.027, 0.033, 0.56, Math.cos(a) * 1.138, 5.773, Math.sin(a) * 1.138, 6)
        if (i % 2 === 0) b.round(navy, 0.042, 0.051, 1.13, Math.cos(a) * 0.66, 6.11, Math.sin(a) * 0.66, 6)
      }
      b.round(navy, 0.747, 0.826, 0.179, 0, 5.68, 0, 18)
      b.round(navy, 0.834, 0.791, 0.12, 0, 6.634, 0, 18)
      b.round(gold, 0.054, 0.074, 0.752, 0, 7.641, 0, 7)
      b.ball(gold, 0, 8.031, 0, 0.108)
      b.face(red, [
        [0, 7.702, 0],
        [0.854, 7.832, 0.046],
        [0, 7.954, 0],
      ])
    }
  })

  function flags(a: Point, c: Point, count: number) {
    const u = new T.Vector3(...a),
      v = new T.Vector3(...c)
    const point = (t: number, dy = 0): Point => {
      const q = u.clone().lerp(v, t)
      return [q.x, q.y - 0.28 * Math.sin(t * Math.PI) + dy, q.z]
    }
    for (let i = 0; i < count; i++) {
      trim.beam(timber, 0.013, point(i / count), point((i + 1) / count), 5)
      trim.face([red, pale, teal, gold][i % 4], [
        point((i + 0.04) / count),
        point((i + 0.49) / count, -0.276),
        point((i + 0.86) / count),
      ])
    }
  }
  trim.beam(timber, 0.038, [-4.143, 2.92, 4.872], [-4.143, 4.236, 4.872])
  trim.beam(timber, 0.038, [0.48, 2.747, 4.85], [0.48, 4.12, 4.85])
  flags([-4.143, 4.218, 4.872], [0.48, 4.06, 4.85], 9)
  flags([-8.38, 5.4, -0.61], [-7.08, 5.47, -2.4], 6)
  for (const [x, y, z, angle] of [
    [-3.156, 1.255, 3.717, 0.21],
    [-5.26, 3.555, -0.98, -0.29],
    [6.657, 5.4, -1.395, 0.19],
  ]) {
    trim.frame(x, y, z, angle, () => {
      trim.box(timber, 0.097, 0.84, 0.096, 0, 0.42, 0)
      trim.box(wood, 0.74, 0.222, 0.054, 0, 0.697, 0.046)
      trim.face(pale, [
        [0.202, 0.784, 0.077],
        [0.322, 0.7, 0.077],
        [0.202, 0.616, 0.077],
      ])
      trim.box(pale, 0.34, 0.044, 0.036, -0.031, 0.701, 0.065)
    })
  }

  trim.round(wood, 0.294, 0.293, 0.496, -0.435, 1.532, 3.494, 12)
  for (const y of [1.338, 1.721]) trim.round(timber, 0.303, 0.303, 0.061, -0.435, y, 3.494, 12)
  trim.round(0xe8af67, 0.294, 0.294, 0.053, -0.435, 1.812, 3.494, 12)
  // Posts mark intersections, with hanging lanterns that reveal the return path after dusk.
  const lanterns: T.Vector3[] = []
  for (const [x, y, z] of [
    [-3.055, 0.55, 8.05],
    [-1.48, 1.25, 5.67],
    [-3.35, 1.25, 3.18],
    [-6.09, 3.55, -0.545],
    [-4.96, 3.55, 0.37],
    [-3.25, 3.55, -2.3],
    [4.69, 3.55, -0.667],
    [6.39, 5.39, -1.5],
    [9.32, 1.17, 4.33],
  ]) {
    trim.round(timber, 0.052, 0.072, 1.38, x, y + 0.63, z, 7)
    trim.round(teal, 0.127, 0.076, 0.126, x, y + 1.18, z, 8)
    windows.round(0xffc463, 0.135, 0.103, 0.275, x, y + 1.38, z, 8)
    trim.round(navy, 0.056, 0.189, 0.166, x, y + 1.607, z, 8)
    trim.ball(gold, x, y + 1.704, z, 0.058)
    lanterns.push(new T.Vector3(x, y + 1.38, z))
  }
  for (const [cx, y, cz, r, a0, a1] of [
    [8.09, 5.4, -3.48, 2.014, -0.062, 1.39],
    [6.95, 3.56, -1.92, 3.4, 0.22, 1.31],
    [-6.5, 3.56, -3, 3.72, -1.45, -0.58],
  ]) {
    const count = Math.ceil((r * (a1 - a0)) / 0.86)
    const at = (i: number, h: number): Point => {
      const a = a0 + ((a1 - a0) * i) / count
      return [cx + r * Math.sin(a), y + h, cz + r * Math.cos(a)]
    }
    for (let i = 0; i <= count; i++) {
      trim.beam(wood, 0.052, at(i, -0.08), at(i, 0.52))
      trim.beam(pale, 0.061, at(i, 0.44), at(i, 0.51))
      if (i === count) break
      for (const h of [0.185, 0.39]) trim.beam(wood, 0.033, at(i, h), at(i + 1, h))
    }
  }
  blocks.finish('Buildings and landmarks', root)
  trim.finish('Roofs, flags and trim', decor)
  const glass = new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.37 })
  windows.finish('Glass', decor, glass)
  const lampMat = new T.MeshStandardMaterial({
    color: 0xffc13b,
    emissive: 0xff9a2e,
    emissiveIntensity: 0.1,
  })
  const lamp = new T.Mesh(new T.CylinderGeometry(0.384, 0.42, 0.757, 13), lampMat)
  lamp.position.copy(towerPos).add(new T.Vector3(0, 6.14, 0))
  lamp.name = 'Beacon'
  root.add(lamp)
  const rotating = new T.Group()
  rotating.position.copy(lamp.position)
  const beam = new T.Mesh(
    new T.ConeGeometry(1.23, 11, 28, 1, true).rotateZ(-Math.PI / 2).translate(-5.5, 0, 0),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      vertexShader: `varying vec2 tex;void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 tex;void main(){gl_FragColor=vec4(1.,.86,.48,.18*tex.y*tex.y);}`,
    }),
  )
  rotating.add(beam)
  rotating.visible = false
  decor.add(rotating)
  return { blades, lamp, rotating, glass, lanterns }
}

export function boat(scene: T.Group, x: number, z: number, size: number, angle: number, bright: boolean) {
  const sail = new Brush()
  const vessel = new T.Group()
  vessel.name = 'Fishing sloop'
  vessel.position.set(x, 0.11, z)
  vessel.scale.setScalar(size)
  vessel.rotation.y = angle
  const hull = bright ? red : teal
  sail.paint(new T.CylinderGeometry(0.724, 0.47, 0.48, 9).scale(1.984, 1, 0.755), hull, 0, 0.1, 0)
  sail.paint(new T.CylinderGeometry(0.765, 0.742, 0.134, 9).scale(1.989, 1, 0.762), pale, 0, 0.34, 0)
  sail.paint(new T.CylinderGeometry(0.678, 0.683, 0.094, 9).scale(1.992, 1, 0.707), wood, 0, 0.402, 0)
  sail.beam(timber, 0.05, [0, 0.3, 0], [0, 3.31, 0], 7, 0.031)
  sail.beam(timber, 0.047, [-1.24, 0.674, 0], [0.19, 0.674, 0])
  sail.face(0xffebc4, [
    [-1.19, 0.718, 0],
    [-0.072, 0.718, 0],
    [-0.072, 3.15, 0],
  ])
  sail.face(bright ? 0xffba55 : pale, [
    [0.085, 0.75, 0.016],
    [1.25, 0.786, 0.016],
    [0.084, 2.826, 0.016],
  ])
  sail.face(hull, [
    [-0.68, 1.84, 0.013],
    [-0.071, 1.84, 0.013],
    [-0.071, 2.204, 0.013],
    [-0.509, 2.204, 0.013],
  ])
  sail.face(red, [
    [0, 3.26, 0],
    [0.568, 3.164, 0],
    [0, 3.01, 0],
  ])
  for (let j = -1; j <= 1; j++) sail.ball(slate, j * 0.454, 0.187, 0.456, 0.091)
  sail.finish('Hull and sail', vessel)
  scene.add(vessel)
  return vessel
}

export function oilSupply(parent: T.Group, person: T.Group) {
  const b = new Brush()
  b.round(copper, 0.156, 0.142, 0.244, 0, 0.152, 0, 10)
  b.round(gold, 0.092, 0.159, 0.079, 0, 0.309, 0, 10)
  b.round(navy, 0.082, 0.082, 0.072, 0, 0.376, 0, 10)
  for (const h of [0.041, 0.254]) b.round(navy, 0.167, 0.167, 0.042, 0, h, 0, 10)
  for (const s of [-1, 1]) b.beam(timber, 0.017, [s * 0.144, 0.26, 0], [s * 0.106, 0.468, 0])
  b.beam(timber, 0.024, [-0.106, 0.468, 0], [0.106, 0.468, 0])
  b.round(pale, 0.16, 0.16, 0.069, 0, 0.157, 0)
  const store = b.finish('Lamp oil / village', parent)
  store.position.set(-0.435, 1.837, 3.494)
  const held = store.clone()
  held.name = 'Lamp oil / carried'
  held.scale.setScalar(0.714)
  held.position.set(-0.283, 0.062, 0.094)
  person.add(held)
  function show(taken: boolean, used: boolean) {
    store.visible = !taken
    held.visible = taken && !used
  }
  show(false, false)
  return { store, held, show }
}

export function keeper() {
  const figure = new T.Group(),
    body = new Brush()
  figure.name = 'Keeper'
  body.round(0xe5532c, 0.155, 0.232, 0.394, 0, 0.482, 0)
  body.ball(timber, 0, 0.832, 0.011, 0.216, 0.22, 0.214, 1)
  body.ball(0xffc596, 0, 0.846, 0.097, 0.19, 0.168, 0.181, 1)
  body.round(gold, 0.23, 0.292, 0.073, 0, 0.976, 0)
  body.round(gold, 0.155, 0.211, 0.15, 0, 1.072, 0)
  body.box(0x146376, 0.309, 0.297, 0.183, 0, 0.55, -0.201)
  body.round(pale, 0.19, 0.184, 0.077, 0, 0.699, 0)
  const legs: T.Group[] = []
  for (const s of [-1, 1]) {
    body.ball(navy, s * 0.081, 0.835, 0.267, 0.028, 0.034, 0.027)
    body.beam(red, 0.079, [s * 0.131, 0.619, 0], [s * 0.226, 0.396, 0.076])
    const leg = new Brush(),
      joint = new T.Group()
    joint.name = s < 0 ? 'Left hip' : 'Right hip'
    leg.box(navy, 0.121, 0.28, 0.14, 0, -0.129, 0)
    leg.box(timber, 0.15, 0.112, 0.229, 0, -0.28, 0.047)
    leg.finish('Boot', joint)
    joint.position.set(0.098 * s, 0.336, 0)
    figure.add(joint)
    legs.push(joint)
  }
  body.finish('Raincoat and hat', figure)
  return { figure, legs }
}
