import * as T from 'three'
import type { Alloys } from './machining'
import surface from './surface.glsl?raw'

// One tile, packed as mottling, lathe marks, fine grain and scratches.
// It stays in part space while the rotor turns or a module is removed.
function workshop() {
  const size = 512
  let seed = 8043
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const field = new Float32Array(size * size)
  for (let n = 4; n <= 256; n *= 2) {
    const lattice = Float32Array.from({ length: n * n }, () => random() - 0.5)
    const weight = 97 * (n / 4) ** -0.29
    for (let y = 0; y < size; y++) {
      const v = (y * n) / size
      const a = Math.floor(v) * n
      const b = (a + n) % lattice.length
      const ty = v - Math.floor(v)
      const fy = ty * ty * (3 - 2 * ty)
      for (let x = 0; x < size; x++) {
        const u = (x * n) / size
        const s = Math.floor(u)
        const t = (s + 1) % n
        const tx = u - s
        const fx = tx * tx * (3 - 2 * tx)
        const low = lattice[a + s] * (1 - fx) + lattice[a + t] * fx
        const high = lattice[b + s] * (1 - fx) + lattice[b + t] * fx
        field[y * size + x] += weight * (low * (1 - fy) + high * fy)
      }
    }
  }
  const tile = new Uint8ClampedArray(size * size * 4)
  const bands = Float32Array.from({ length: size }, () => random() - 0.5)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const j = y * size + x
      tile[j * 4] = 128 + field[j]
      tile[j * 4 + 1] = 128 + bands[x] * 166 + field[j] * 0.34 + 47 * (random() - 0.5)
      tile[j * 4 + 2] = random() * 255
    }
  }
  for (let i = 0; i < 420; i++) {
    const x = random() * size,
      y = random() * size
    const a = (i % 4 ? 0 : 1.1) + random() * 0.52
    const len = 2 + random() ** 4 * 104
    const strength = 52 + random() * 201
    for (let j = 0; j < len; j++) {
      const u = Math.floor(x + Math.sin(a) * j) % size
      const v = Math.floor(y + Math.cos(a) * j) % size
      tile[(v * size + u) * 4 + 3] = strength * Math.sin((Math.PI * j) / len) ** 0.45
    }
  }
  const map = new T.DataTexture(new Uint8Array(tile.buffer), size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

function markings() {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 2304
  const g = canvas.getContext('2d')!
  const ink = '#e3e6dd',
    orange = '#fc7433',
    dark = '#11161a'
  function type(copy: string, x: number, y: number, size: number, color = ink) {
    g.fillStyle = color
    g.font = 'bold ' + size + 'px Arial, sans-serif'
    g.fillText(copy, x, y)
  }
  function line(x: number, y: number, w: number, h: number, color = ink) {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  function label(x: number, y: number, text: string) {
    line(x, y, 208, 41, orange)
    type(text, x + 8, y + 31, 30, dark)
    for (let k = 0; k < 5; k++) {
      line(x, y + 56 + 11 * k, 196 - ((k * 19) % 96), 4)
      line(x, y + 56 + 11 * k, 35, 4, orange)
    }
  }
  g.strokeStyle = '#0d161c'
  g.lineWidth = 5
  for (const side of [19, 748]) {
    g.beginPath()
    g.moveTo(side, 169)
    g.lineTo(side, 594)
    g.lineTo(side === 19 ? 45 : 722, 620)
    g.lineTo(side === 19 ? 45 : 722, 779)
    g.stroke()
    for (let y = 138; y < 2176; y += 148) line(side - 6, y, 12, 6, dark)
  }
  type('07', 467, 231, 175)
  type('COLD   //   SECTION', 475, 266, 22)
  label(77, 168, 'CAUTION')
  line(77, 476, 597, 4)
  line(77, 485, 597, 2)
  for (let i = 0; i < 21; i++) line(86 + 26 * i, 494, 9, i % 5 ? 8 : 25)
  type('VECTOR    /    PROPULSION', 62, 973, 31)
  line(60, 985, 655, 4)
  line(60, 990, 68, 8, orange)
  for (let i = 0; i < 26; i++) line(491 + i * 8, 945, 3 + ((i * 7) % 5), 29)
  type('INLET     01     /     06', 66, 1407, 29)
  type('A-17', 615, 1407, 32)
  line(61, 1423, 655, 3)
  for (let i = 0; i < 17; i++) line(60 + i * 40, 1432, 17, 4, i < 5 ? orange : ink)
  label(102, 1823, 'NO STEP')
  for (let i = 0; i < 6; i++) {
    line(438, 1845 + i * 13, 178 - ((i * 43) % 110), 6)
  }
  type('DANGER   INTAKE', 103, 2082, 49, orange)
  line(108, 2106, 534, 7, orange)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}

export function coatings(alloys: Alloys) {
  const grain = workshop(),
    decals = markings()
  const power = { value: 0 },
    film = { value: 1 }
  const kinds: (keyof Alloys)[] = [
    'bright',
    'satin',
    'fin',
    'carbon',
    'dark',
    'black',
    'bronze',
    'brass',
    'white',
    'blue',
    'paint',
    'hot',
  ]
  kinds.forEach((key, index) => {
    const material = alloys[key]
    // Preserve Three's lighting, shadows and local clipping. One shared
    // program uses a finish index instead of compiling one variant per metal.
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, {
        vxWorkshop: { value: grain },
        vxDecals: { value: decals },
        vxFinish: { value: index },
        vxPower: power,
        vxFilm: film,
      })
      shader.vertexShader =
        'varying vec3 vxLocal;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n vxLocal = position;',
        )
      // Three defines USE_INSTANCING only for the vertex stage.
      const nozzle = shader.instancing ? '#define VX_PETAL\n' : ''
      shader.fragmentShader =
        nozzle +
        surface +
        '\n' +
        shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `
        #include <emissivemap_fragment>
        vxCoating(diffuseColor.rgb, metalnessFactor, roughnessFactor, normal, totalEmissiveRadiance, -vViewPosition);
      `,
        )
    }
    material.customProgramCacheKey = () => 'vx-surface-1'
  })
  return {
    update(heat: number, cinema: boolean) {
      power.value = heat
      film.value = cinema ? 1 : 0
    },
    dispose() {
      grain.dispose()
      decals.dispose()
    },
  }
}
