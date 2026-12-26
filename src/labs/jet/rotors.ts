import * as T from 'three'
import { type Alloys, type Finish, Mill, grid, polar, tau } from './machining'

// Sweep and stagger vary along the span. The pressure and suction surfaces meet
// at the leading and trailing edges. A separate strip catches the highlight.
export function vanes(
  tool: Mill,
  m: Alloys,
  face: Finish,
  x: number,
  root: number,
  tip: number,
  count: number,
  chord: number,
  hand = 1,
  wide = false,
) {
  const slots = tau / count
  const compact = face.userData.compact
  const samples = compact ? (wide ? 9 : 3) : (wide ? 16 : 5)
  const columns = compact ? (wide ? 6 : 3) : (wide ? 9 : 4)
  function point(u: number, v: number, side: number) {
    const r = root + v * (tip - root)
    const stagger = wide ? 0.98 - 0.47 * v : 0.92 - 0.19 * v
    const width = wide ? 1.44 - 0.38 * v : 1.22 - 0.15 * v
    const center = wide ? 0.59 * v - 1.79 * v * v + 0.09 * Math.sin(v * 5) : -0.37 * v
    const turn = hand * slots * (center + width * (u - 0.5) + 0.22 * u * (1 - u))
    const thickness = (wide ? 0.036 : 0.013) * (1.1 - 0.43 * v) * Math.sin(Math.PI * u) ** 0.66
    const dx = chord * ((u - 0.5) * stagger + 0.21 * (v * v - 0.44) - 0.27 * u * (1 - u))
    const offset = side * thickness
    return polar(x + dx + offset, r, turn - (offset * hand * 0.32) / r)
  }
  function blades(m: Finish, g: T.BufferGeometry) {
    for (let i = 0; i < count; i++) tool.add(m, g.clone().rotateX(i * slots))
  }
  const rim = wide ? 0.044 : 0
  blades(
    face,
    grid(columns, samples, (u, v) => point(rim + u * (1 - rim), v, -1)),
  )
  blades(
    face,
    grid(columns, samples, (u, v) => point(1 - u * (1 - rim), v, 1)),
  )
  if (wide) {
    blades(
      m.bright,
      grid(4, samples, (u, v) => point(Math.abs(u - 0.5) * 2 * rim, v, u < 0.5 ? -1 : 1)),
    )
    blades(
      m.satin,
      grid(8, 1, (u, v) => point(u, 1, v * 2 - 1)),
    )
  }
}

export function fanModule(fan: T.Group, m: Alloys) {
  const b = new Mill()
  b.turn(m.carbon, [
    [-3.57, 0.001],
    [-3.568, 0.042],
    [-3.548, 0.084],
    [-3.5, 0.127],
    [-3.343, 0.213],
    [-3.145, 0.313],
    [-3.002, 0.361],
    [-2.974, 0.363],
    [-2.962, 0.352],
    [-2.962, 0.01],
  ])
  b.turn(m.dark, [
    [-2.968, 0.02],
    [-2.968, 0.36],
    [-2.955, 0.371],
    [-2.77, 0.406],
    [-2.462, 0.423],
    [-2.45, 0.419],
    [-2.42, 0.287],
    [-2.42, 0.14],
    [-2.88, 0.14],
  ])
  b.ring(m.bright, -2.957, 0.373, 0.015, 0.053)
  b.ring(m.bronze, -2.898, 0.39, 0.04, 0.025)
  b.ring(m.satin, -2.449, 0.432, 0.047, 0.184)
  b.ring(m.black, -2.41, 0.292, 0.05, 0.152)
  // A painted spiral gives a stable visual cue when the fan slows down.
  const shape = [
    [-3.57, 0.001],
    [-3.568, 0.042],
    [-3.548, 0.084],
    [-3.5, 0.127],
    [-3.343, 0.213],
    [-3.145, 0.313],
    [-3.002, 0.361],
  ]
  b.add(
    m.white,
    grid(2, 105, (u, v) => {
      const t = (v * 0.969 + 0.019) * (shape.length - 1)
      const i = Math.floor(t)
      const [x, r] = shape[i],
        [end, R] = shape[i + 1]
      const radial = T.MathUtils.lerp(r, R, t - i)
      const da = ((u - 0.5) * (0.054 - 0.033 * v)) / radial
      return polar(T.MathUtils.lerp(x, end, t - i) - 0.003, radial + 0.002, v * 8.7 + da)
    }),
  )
  for (let i = 0; i < 16; i++) b.bolt(m.bright, -2.914, 0.383, (i * tau) / 16, 0.012, 0.021)
  b.finish(fan, 'Spinner')
  vanes(b, m, m.fin, -2.663, 0.389, 1.465, 22, 0.574, 1, true)
  b.finish(fan, 'Swept blades')
}
export function statorModule(parent: T.Group, m: Alloys) {
  const b = new Mill()
  b.turn(m.dark, [
    [-2.331, 0.148],
    [-2.331, 0.399],
    [-2.308, 0.438],
    [-1.982, 0.594],
    [-1.741, 0.652],
    [-1.686, 0.606],
    [-1.686, 0.148],
    [-2.331, 0.148],
  ])
  b.ring(m.bright, -2.265, 0.476, 0.045, 0.076)
  b.ring(m.satin, -1.751, 0.676, 0.126, 0.103)
  b.ring(m.carbon, -2.104, 1.512, 0.294, 0.075)
  b.ring(m.bright, -2.232, 1.51, 0.032, 0.103)
  b.ring(m.bright, -1.988, 1.532, 0.058, 0.094)
  vanes(b, m, m.dark, -2.101, 0.481, 1.456, 33, 0.386, -1)
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12 + 0.091
    b.box(m.satin, -1.86, 1.028, a, 0.263, 0.051, 0.875, 0.02, 0.117)
    b.box(m.bronze, -1.88, 1.403, a, 0.269, 0.11, 0.063)
  }
  b.finish(parent, 'Outlet guide vanes')
}
export function shaftModule(parent: T.Group, m: Alloys, hot = false) {
  const b = new Mill()
  const stages = hot ? 3 : 6
  if (!hot) {
    b.turn(m.satin, [
      [-2.093, 0.038],
      [-2.093, 0.126],
      [-2.066, 0.14],
      [-1.71, 0.14],
      [-1.64, 0.318],
      [-1.604, 0.482],
      [-0.089, 0.61],
      [-0.041, 0.29],
      [0.39, 0.142],
      [0.39, 0.038],
      [-2.093, 0.038],
    ])
    b.ring(m.dark, -1.592, 0.524, 0.046, 0.263)
    b.ring(m.bright, -1.656, 0.27, 0.162, 0.156)
  } else {
    b.turn(m.bronze, [
      [0.336, 0.043],
      [0.336, 0.138],
      [1.09, 0.143],
      [1.181, 0.59],
      [1.991, 0.51],
      [2.11, 0.34],
      [2.52, 0.122],
      [2.543, 0.043],
      [0.336, 0.043],
    ])
  }
  for (let i = 0; i < stages; i++) {
    const x = hot ? 1.292 + i * 0.283 : -1.452 + i * 0.237
    const r = hot ? 0.592 - 0.027 * i : 0.535 + i * 0.02
    b.ring(hot ? m.bronze : m.dark, x, r, hot ? 0.251 : 0.213, 0.106)
    b.ring(m.bright, x - 0.075, r + 0.012, 0.029, 0.065)
    vanes(
      b,
      m,
      hot ? m.bronze : m.satin,
      x,
      r - 0.02,
      hot ? 0.863 + i * 0.008 : 0.998 - 0.031 * i,
      hot ? 35 : 30 + i * 2,
      hot ? 0.214 : 0.191,
      hot ? -1 : 1,
    )
  }
  b.finish(parent, hot ? 'Turbine wheels' : 'Compressor blisks')
}
