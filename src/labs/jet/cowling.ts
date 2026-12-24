import { type Group } from 'three'
import { type Alloys, type Finish, Mill, tau } from './machining'

function stencil(b: Mill, mat: Finish, x: number, a: number) {
  // Stroke lettering follows the curvature of the nacelle, including the far side.
  const side = Math.cos(a) < 0 ? -1 : 1
  function stroke(x1: number, y1: number, x2: number, y2: number, w = 0.026) {
    const dx = (x2 - x1) * side * 0.891,
      dy = (y2 - y1) * side
    b.box(
      mat,
      x + side * (x1 + x2) * 0.4455,
      1.737,
      a - (side * (y1 + y2)) / 3.474,
      Math.hypot(dx, dy) + 0.008,
      w,
      0.012,
      0,
      Math.atan2(dy, dx),
    )
  }
  stroke(-0.373, 0.114, -0.298, -0.105, 0.043)
  stroke(-0.299, -0.105, -0.214, 0.114, 0.042)
  stroke(-0.174, 0.115, -0.024, -0.111, 0.042)
  stroke(-0.166, -0.111, -0.027, 0.115, 0.041)
  stroke(0.006, 0.001, 0.092, 0.001)
  stroke(0.141, 0.086, 0.141, -0.086)
  stroke(0.244, 0.086, 0.244, -0.086)
  for (const y of [-0.099, 0.099]) stroke(0.147, y, 0.241, y)
  stroke(0.296, 0.101, 0.408, 0.101)
  stroke(0.408, 0.101, 0.339, -0.111)
  for (let i = 0; i < 8; i++) stroke(-0.37 + i * 0.06, -0.188, -0.338 + i * 0.06, -0.153, 0.015)
  stroke(0.147, -0.174, 0.415, -0.174, 0.026)
}

export function inlet(parent: Group, m: Alloys) {
  const b = new Mill()
  // Rounded lip with a distinct rolled edge, backed by a dark acoustic liner.
  b.turn(m.bright, [
    [-3.095, 1.5],
    [-3.201, 1.507],
    [-3.292, 1.522],
    [-3.357, 1.549],
    [-3.386, 1.583],
    [-3.391, 1.614],
    [-3.38, 1.644],
    [-3.349, 1.67],
    [-3.284, 1.696],
    [-3.135, 1.722],
    [-3.112, 1.719],
    [-3.105, 1.689],
  ])
  b.turn(m.carbon, [
    [-2.242, 1.48],
    [-2.93, 1.48],
    [-3.073, 1.494],
    [-3.185, 1.507],
    [-3.19, 1.554],
    [-2.25, 1.554],
    [-2.242, 1.48],
  ])
  b.ring(m.black, -2.523, 1.695, 1.211, 0.244, 0.047, 128)
  for (const [x, r] of [
    [-3.118, 1.497],
    [-3.054, 1.491],
    [-2.96, 1.485],
    [-2.855, 1.481],
    [-2.314, 1.479],
  ]) {
    b.ring(x === -3.118 ? m.satin : m.dark, x, r + 0.027, 0.012, 0.033, 0.005, 128)
  }
  for (let i = 0; i < 52; i++) {
    const a = (i * tau) / 52
    b.box(m.dark, -2.915, 1.481, a, 0.248, 0.01, 0.006)
    b.bolt(m.bright, -3.115, 1.495, a, 0.012, 0.005)
  }
  b.finish(parent, 'Bellmouth and intake liner')
  const start = -3.092,
    end = -1.756
  for (let i = 0; i < 8; i++) {
    const da = tau / 8,
      a = -0.51 + i * da
    b.turn(
      i === 2 || i === 6 ? m.blue : m.white,
      [
        [start, 1.546],
        [start, 1.714],
        [-3.076, 1.726],
        [-2.821, 1.735],
        [-2.124, 1.738],
        [-2.06, 1.735],
        [-1.798, 1.675],
        [end, 1.656],
        [end, 1.548],
        [start, 1.546],
      ],
      20,
      a + 0.005,
      da - 0.01,
    )
    for (const x of [-3.014, -2.812, -2.547, -2.212, -2.095]) {
      b.bolt(m.satin, x, x < -2.96 ? 1.728 : 1.737, a + 0.036, 0.016, 0.01, false, 9)
    }
    for (let j = 0; j < 8; j++) {
      const u = a + 0.061 + j * 0.094
      b.bolt(m.dark, -1.824, 1.682, u, 0.014, 0.008)
    }
    // Lapped access panel and flush latch.
    const h = a + 0.632
    b.box(m.dark, -2.333, 1.735, h, 0.333, 0.112, 0.015, 0.007)
    b.box(m.satin, -2.334, 1.741, h, 0.303, 0.089, 0.015, 0.007)
    b.box(m.black, -2.41, 1.749, h, 0.116, 0.047, 0.008)
    b.box(m.paint, -2.38, 1.751, h, 0.065, 0.041, 0.01)
    b.box(m.dark, -2.85, 1.736, h, 0.158, 0.025, 0.01)
  }
  b.ring(m.carbon, -3.109, 1.725, 0.029, 0.127)
  b.ring(m.paint, -2.974, 1.738, 0.093, 0.057)
  b.ring(m.blue, -2.891, 1.74, 0.039, 0.047)
  b.ring(m.blue, -2.043, 1.747, 0.094, 0.073)
  b.ring(m.bright, -1.953, 1.718, 0.045, 0.083)
  b.ring(m.paint, -1.901, 1.708, 0.023, 0.052)
  for (const a of [-0.199, Math.PI - 0.199]) stencil(b, m.carbon, -2.51, a)
  for (const side of [0, Math.PI]) {
    for (let j = 0; j < 9; j++) {
      const a = side + 0.398 + j * 0.04
      b.box(m.black, -2.539, 1.739, a, 0.431, 0.039, 0.019, 0, -0.099)
      b.box(m.satin, -2.526, 1.749, a + 0.009, 0.418, 0.014, 0.016, 0, -0.099)
    }
    for (let j = 0; j < 3; j++)
      b.box(m.paint, -2.717 + j * 0.099, 1.739, side - 1.06, 0.042, 0.211, 0.014, 0, -0.32)
  }
  b.finish(parent, 'Split ceramic panels')
  b.turn(m.dark, [
    [-2.21, 1.48],
    [-2.21, 1.624],
    [-1.783, 1.65],
    [-1.624, 1.586],
    [-1.615, 1.527],
    [-1.662, 1.511],
    [-2.083, 1.48],
    [-2.21, 1.48],
  ])
  b.ring(m.satin, -1.762, 1.667, 0.094, 0.112)
  b.ring(m.bright, -1.611, 1.621, 0.055, 0.102)
  b.ring(m.black, -1.714, 1.621, 0.026, 0.079)
  for (let i = 0; i < 48; i++) {
    const a = (i * tau) / 48
    b.bolt(m.dark, -1.771, 1.668, a, 0.023, 0.013)
    b.bolt(m.bright, -1.769, 1.675, a, 0.012, 0.012)
    b.bolt(m.satin, -1.582, 1.562, a, 0.024, 0.03, true)
    b.box(m.satin, -1.686, 1.605, a, 0.112, 0.034, 0.07)
  }
  b.finish(parent, 'Aft flange')
}
