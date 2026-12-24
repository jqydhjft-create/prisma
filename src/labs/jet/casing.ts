import { type Group } from 'three'
import { Mill, type Alloys, type Finish, type XRA, tau } from './machining'

function harness(b: Mill, m: Alloys, coat: Finish, size: number, points: XRA[], silver = false) {
  const line = b.tube(coat, size, points, points.length * 5)
  for (const t of [0.065, 0.947]) {
    b.collar(silver ? m.satin : m.brass, line, t, size * 1.64, size * 2.78, 6)
    b.collar(m.dark, line, t + 0.026, size * 1.352, size * 0.71)
  }
  b.collar(m.bright, line, 0.41, size * 1.242, size * 1.29)
}

// Each half is a separate shell. Its hardware and harness stay attached as it lifts out.
export function compressorCase(parent: Group, m: Alloys, upper: boolean) {
  const b = new Mill()
  const span = Math.PI
  const start = upper ? -span : 0
  const section = (mat: Finish, x: number, r: number, w: number, d: number) =>
    b.ring(mat, x, r, w, d, 0.013, 54, start + 0.005, span - 0.01)
  b.turn(
    m.dark,
    [
      [-1.678, 1.101],
      [-1.68, 1.221],
      [-1.386, 1.173],
      [-1.114, 1.093],
      [-0.648, 1.032],
      [-0.503, 1.039],
      [-0.04, 0.992],
      [0.156, 0.967],
      [0.156, 0.912],
      [-1.644, 1.061],
      [-1.678, 1.101],
    ],
    60,
    start + 0.005,
    span - 0.01,
  )
  section(m.carbon, -1.434, 1.22, 0.41, 0.147)
  section(m.satin, -1.623, 1.26, 0.061, 0.139)
  section(m.satin, -1.278, 1.233, 0.103, 0.133)
  section(m.bronze, -1.167, 1.165, 0.111, 0.109)
  section(m.satin, -1.071, 1.175, 0.082, 0.11)
  section(m.bronze, -0.875, 1.096, 0.32, 0.094)
  section(m.carbon, -0.668, 1.113, 0.125, 0.098)
  section(m.bright, -0.547, 1.092, 0.118, 0.079)
  section(m.dark, -0.353, 1.072, 0.199, 0.096)
  section(m.blue, -0.119, 1.055, 0.233, 0.111)
  section(m.satin, 0.04, 1.109, 0.084, 0.201)
  for (let i = 0; i < 22; i++) {
    const a = start + (span * (i + 0.5)) / 22
    b.box(m.fin, -1.45, 1.229, a, 0.276, 0.043, 0.064)
    b.bolt(m.dark, -1.272, 1.242, a, 0.022, 0.04)
    b.bolt(m.bright, -1.27, 1.263, a, 0.013, 0.012)
    b.bolt(m.bright, -1.027, 1.132, a, 0.027, 0.045, true)
    b.bolt(m.black, -0.544, 1.09, a, 0.015, 0.009)
    b.bolt(m.bright, 0.005, 1.069, a, 0.025, 0.053, true)
    b.box(m.bright, -0.871, 1.103, a, 0.272, 0.02, 0.041)
    if (i % 2 === 0) b.box(m.fin, -0.227, 1.051, a, 0.38, 0.022, 0.09)
  }
  for (const a of [start + 0.044, start + span - 0.044]) {
    b.box(m.satin, -0.619, 1.161, a, 1.169, 0.073, 0.154, 0.009)
    b.box(m.dark, -0.625, 1.246, a, 1.185, 0.079, 0.019)
    for (let i = 0; i < 9; i++) b.bolt(m.bright, -1.118 + 0.127 * i, 1.264, a, 0.034, 0.027)
  }
  b.finish(parent, 'Compression jacket')
  for (let i = 0; i < 5; i++) {
    const a = start + 0.344 + 0.61 * i
    const plate = i % 3 === 2 ? m.blue : m.dark
    b.box(m.black, -0.58, 1.112, a, 0.685, 0.366, 0.202, 0.032)
    b.box(plate, -0.567, 1.196, a, 0.629, 0.346, 0.191, 0.027)
    b.box(m.satin, -0.558, 1.294, a, 0.57, 0.314, 0.032, 0.011)
    b.box(plate, -0.582, 1.314, a, 0.523, 0.263, 0.027)
    if (i % 2) {
      b.box(m.black, -0.589, 1.338, a, 0.223, 0.175, 0.044, 0.012)
      for (let k = 0; k < 5; k++) b.box(m.satin, -0.675 + 0.042 * k, 1.359, a, 0.013, 0.154, 0.023)
      b.box(m.paint, -0.369, 1.343, a, 0.031, 0.128, 0.023)
    } else {
      const track = b.tube(
        m.satin,
        0.112,
        [
          [-0.854, 1.344, a],
          [-0.715, 1.344, a],
          [-0.396, 1.344, a],
        ],
        6,
        18,
      )
      for (const u of [0.063, 0.134, 0.774, 0.91])
        b.collar(u < 0.1 || u > 0.895 ? m.bright : m.dark, track, u, 0.125, 0.023, 18)
      b.collar(m.brass, track, 0.96, 0.082, 0.109)
    }
    for (const k of [-0.821, -0.303])
      for (const s of [-1, 1]) b.bolt(m.bright, k, 1.316, a + s * 0.089, 0.013, 0.019)
    b.box(m.satin, -1.477, 1.252, a, 0.215, 0.137, 0.124, 0.017)
    b.box(m.carbon, -1.485, 1.304, a, 0.198, 0.106, 0.083)
    harness(
      b,
      m,
      i % 2 === 0 ? m.bright : m.bronze,
      0.047,
      [
        [-1.481, 1.308, a],
        [-1.389, 1.392, a],
        [-1.155, 1.4, a + 0.054],
        [-0.963, 1.377, a + 0.189],
        [-0.54, 1.302, a + 0.192],
        [-0.214, 1.273, a + 0.194],
        [-0.055, 1.196, a + 0.126],
        [-0.058, 1.038, a + 0.119],
      ],
      true,
    )
    for (let k = 0; k < 3; k++) {
      const u = a - 0.234 + 0.039 * k
      harness(b, m, [m.carbon, i % 2 === 0 ? m.paint : m.brass, m.satin][k], k === 1 ? 0.019 : 0.014, [
        [-1.36, 1.218, u],
        [-1.259, 1.302, u],
        [-1.107, 1.344, u + 0.056],
        [-0.94, 1.343, u + 0.027],
        [-0.766, 1.286, u],
        [-0.357, 1.268, u],
        [-0.148, 1.237, u - 0.036],
        [0.12, 1.111, u - 0.042],
        [0.123, 1.01, u - 0.061],
      ])
    }
  }
  b.finish(parent, 'Pumps and wiring')
}

export function burner(parent: Group, m: Alloys) {
  const b = new Mill()
  b.turn(m.bronze, [
    [0.096, 0.391],
    [0.096, 0.857],
    [0.143, 0.978],
    [0.32, 1.015],
    [0.487, 1.038],
    [0.765, 1.049],
    [1.087, 1.01],
    [1.201, 0.972],
    [1.201, 0.859],
    [1.024, 0.794],
    [0.334, 0.513],
    [0.19, 0.391],
    [0.096, 0.391],
  ])
  b.ring(m.carbon, 0.158, 1.106, 0.157, 0.196)
  b.ring(m.bright, 0.212, 1.116, 0.049, 0.105)
  b.ring(m.satin, 0.359, 1.067, 0.055, 0.071)
  b.ring(m.dark, 0.647, 1.077, 0.444, 0.105)
  b.ring(m.bright, 0.478, 1.108, 0.044, 0.094)
  b.ring(m.blue, 0.62, 1.084, 0.112, 0.055)
  b.ring(m.satin, 0.795, 1.104, 0.049, 0.063)
  b.ring(m.carbon, 0.925, 1.099, 0.131, 0.103)
  b.ring(m.bronze, 0.963, 1.117, 0.037, 0.064)
  b.ring(m.satin, 1.098, 1.112, 0.139, 0.153)
  b.ring(m.dark, 1.173, 1.12, 0.034, 0.153)
  b.ring(m.satin, 0.114, 0.445, 0.165, 0.257)
  b.ring(m.bright, 1.088, 0.861, 0.159, 0.196)
  for (let j = 0; j < 2; j++) {
    b.ring(m.bronze, 0.359 + j * 0.404, 0.691, 0.278, 0.156)
    b.ring(m.dark, 0.468 + j * 0.404, 0.581, 0.269, 0.203)
  }
  for (let i = 0; i < 36; i++) {
    const a = (tau * i) / 36
    b.bolt(m.black, 1.092, 1.111, a, 0.028, 0.014)
    b.bolt(m.bright, 1.094, 1.122, a, 0.018, 0.014)
    b.bolt(m.dark, 0.199, 1.114, a, 0.021, 0.021)
    b.bolt(m.black, 0.099, 0.693, a, 0.045, 0.031, true, 10)
    b.bolt(m.brass, 0.078, 0.574, a, 0.047, 0.082, true)
    b.bolt(m.bright, 0.056, 0.575, a, 0.031, 0.06, true)
    b.box(m.bronze, 0.628, 1.081, a, 0.251, 0.033, 0.029)
    b.box(m.bright, 0.318, 1.047, a, 0.156, 0.035, 0.051)
  }
  b.finish(parent, 'Combustor shroud and fuel ports')
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    b.box(m.dark, 0.286, 1.119, a, 0.239, 0.261, 0.149, 0.02)
    b.bolt(m.satin, 0.279, 1.205, a, 0.087, 0.115, false, 12)
    b.bolt(m.brass, 0.28, 1.271, a, 0.061, 0.107)
    b.box(m.blue, 1.051, 1.139, a + 0.235, 0.261, 0.183, 0.125, 0.018)
    b.box(m.satin, 1.056, 1.205, a + 0.235, 0.217, 0.141, 0.022)
    harness(b, m, i % 3 === 0 ? m.brass : m.bright, 0.037, [
      [0.28, 1.272, a],
      [0.342, 1.32, a],
      [0.531, 1.333, a + 0.019],
      [0.802, 1.305, a + 0.226],
      [0.93, 1.28, a + 0.235],
      [1.064, 1.258, a + 0.235],
      [1.051, 1.163, a + 0.235],
    ])
    for (let j = 0; j < 2; j++) {
      const u = a - 0.158 - 0.047 * j
      harness(
        b,
        m,
        j ? m.carbon : m.bronze,
        0.0175,
        [
          [0.233, 1.099, u],
          [0.24, 1.173, u],
          [0.47, 1.201, u],
          [0.788, 1.154, u + 0.084],
          [1.078, 1.185, u + 0.084],
          [1.125, 1.074, u + 0.094],
        ],
        true,
      )
    }
  }
  b.finish(parent, 'Fuel manifold')
}
