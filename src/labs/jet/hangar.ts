import * as T from 'three'
import hangarShader from './hangar.frag?raw'

// Draw a seamless ring of service bays once. The camera samples it as a
// cylindrical panorama with a separate foreground layer of drifting dust.
function serviceBays() {
  const canvas = document.createElement('canvas')
  canvas.width = 4096
  canvas.height = 896
  const g = canvas.getContext('2d')!
  let seed = 7461
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function rect(x: number, y: number, w: number, h: number, color: string | CanvasGradient) {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  function line(x: number, y: number, dx: number, dy: number, width: number, color: string) {
    g.strokeStyle = color
    g.lineWidth = width
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + dx, y + dy)
    g.stroke()
  }
  function haze(x: number, y: number, w: number, h: number, rgb: string) {
    g.save()
    g.translate(x, y)
    g.scale(w, h)
    const light = g.createRadialGradient(0, 0, 0, 0, 0, 1)
    light.addColorStop(0, '#' + rgb + 'ff')
    light.addColorStop(0.28, '#' + rgb + '71')
    light.addColorStop(1, '#' + rgb + '00')
    g.globalCompositeOperation = 'lighter'
    rect(-1, -1, 2, 2, light)
    g.restore()
  }
  function lamp(x: number, y: number, w: number, h: number, warm = false) {
    haze(x, y, 22 + w, 12 + h, warm ? '73320c' : '2e6fa1')
    rect(x - w * 0.5, y - h * 0.5, w, h, warm ? '#ffc887' : '#adddff')
    rect(x - w * 0.45, y - h * 0.36, w * 0.9, h * 0.72, warm ? '#ffe6a3' : '#e0fbff')
  }

  const room = g.createLinearGradient(0, 120, 0, 640)
  room.addColorStop(0, '#06101b')
  room.addColorStop(0.39, '#12202c')
  room.addColorStop(0.76, '#375674')
  room.addColorStop(1, '#07101a')
  rect(0, 0, canvas.width, canvas.height, room)
  for (let i = 0; i < 16; i++) {
    const x = i * 256
    haze(x + 128, 392, 130, 242, i % 3 ? '234f60' : '152e44')
    for (let j = 0; j < 36; j++) {
      const y = 175 + random() * 357
      rect(x + random() * 240, y, 6 + random() * 12, 9 + random() * 31, '#07142242')
    }
    for (let j = 0; j < 11; j++) {
      const a = x + 23 * j
      const y = 476 + random() * 45
      rect(a, y, 23, 560 - y, '#0e1b27')
      for (let k = 0; k < 4; k++)
        rect(
          a + random() * 18,
          y + random() * 22,
          2 + random() * 4,
          2,
          random() > 0.86 ? '#db6c27' : '#1e3447',
        )
    }
    for (const y of [213, 361, 498]) {
      rect(x, y, 256, 13, '#0b1825')
      rect(x, y, 256, 1, '#47708c')
      for (let j = 0; j < 256; j += 17) rect(x + j, y - 12, 1.6, 12, '#0b1825')
      rect(x, y - 12, 256, 1.6, '#0b1825')
      rect(x, y - 7, 256, 0.9, '#0b1825')
      for (let j = 0; j < 4; j++) {
        const u = x + j * 64
        line(u, y + 13, 32, 19, 4, '#0b1825')
        line(u + 32, y + 32, 32, -19, 4, '#0b1825')
      }
      rect(x, y + 30, 256, 4, '#122433')
    }
    rect(x + 5, 118, 68, 444, '#0a1421')
    rect(x + 213, 110, 36, 452, '#091522')
    rect(x + 86, 117, 6, 420, '#0e1d2b')
    rect(x + 196, 117, 4, 433, '#0e1d2b')
    for (const direction of [-1, 1]) {
      const u = x + 140 + direction * 22
      line(u, 181, direction * 76, 133, 21, '#0b1926')
      line(u, 199, direction * 76, 133, 3, '#365167')
      line(u, 512, direction * 51, -90, 7, '#0b1926')
    }
    for (let j = 0; j < 7; j++) {
      const y = 120 + 62 * j
      rect(x + 12, y, 53, 56, '#0f2033')
      rect(x + 21, y, 45, 42, '#0d1821')
      rect(x + 22, y + 41, 43, 2, '#192c42')
      rect(x + 230, y, 12, 49, '#132d3e')
      if (random() > 0.45) lamp(x + 29, y + 46, 14, 2, true)
    }
    if (i % 3 !== 1) {
      lamp(x + 128, 265, 74, 6)
      lamp(x + 128, 274, 74, 2)
      haze(x + 125, 276, 112, 100, '32688a')
      g.save()
      g.transform(1, 0, -0.35, 1, 95, 0)
      const shaft = g.createLinearGradient(0, 268, 0, 570)
      shaft.addColorStop(0, '#84d7ff42')
      shaft.addColorStop(1, '#84d7ff00')
      rect(x + 88, 268, 78, 312, shaft)
      g.restore()
    }
    if (i % 4 === 2) lamp(x + 217, 378, 4, 79)
    for (let j = 0; j < 5; j++) {
      if (random() > 0.5) lamp(x + 94 + j * 20, 391, 15, 2)
    }
    if (i % 2 === 0) lamp(x + 180, 473, 31, 4, true)
    rect(x, 548, 256, 23, '#122331')
    rect(x, 556, 256, 7, '#07101c')
    for (let j = 0; j < 6; j++) {
      if (j === 1 || j === 4) lamp(x + j * 43, 547, 11, 2, j === 1)
      else if (random() > 0.55) lamp(x + j * 43, 543, 4, 4, true)
    }
    haze(x + 128, 478, 127, 101, '1c3545')
  }
  const deck = g.createLinearGradient(0, 568, 0, 815)
  deck.addColorStop(0, '#122532')
  deck.addColorStop(1, '#060b10')
  rect(0, 568, 4096, 328, deck)
  for (let i = 0; i < 16; i++) {
    const x = i * 256
    haze(x + 175, 576, 76, 138, '164263')
    haze(x + 42, 576, 39, 96, '401903')
    for (let j = 0; j < 155; j++) {
      const a = random()
      const w = 4 + random() * 48
      const u = x + 55 + random() * 159
      rect(u - w / 2, 568 + a * 108, w, random() * 3, random() > 0.33 ? '#5289a818' : '#05091472')
    }
    line(x + 6, 568, -36, 242, 4, '#01060d')
    line(x + 11, 568, -36, 242, 2, '#334964')
    for (const y of [576, 598, 627, 684, 759]) {
      rect(x, y, 256, 3, '#01080f')
      rect(x, y + 3, 256, 1, '#334357')
    }
    lamp(x + 128, 598, 33, 2)
    if (i % 2 === 1) lamp(x + 176, 684, 42, 2, true)
  }
  // Blur behind the plane of focus. Repeat the edge while filtering.
  const plate = document.createElement('canvas')
  plate.width = canvas.width
  plate.height = canvas.height
  const lens = plate.getContext('2d')!
  lens.filter = 'blur(1.45px)'
  for (const offset of [-4096, 0, 4096]) lens.drawImage(canvas, offset, 0)
  const map = new T.CanvasTexture(plate)
  map.wrapS = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter
  return map
}

export function hangar(software: boolean) {
  const bays = serviceBays()
  const clock = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: { bays: { value: bays }, clock },
    defines: software ? { LITE: 1 } : {},
    depthWrite: false,
    depthTest: false,
    vertexShader: `
      varying vec2 screen;
      varying vec3 direction;
      void main(){
        vec3 local=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
        vec3 gaze=vec3(0.,0.,-1.)*mat3(viewMatrix);
        vec3 right=normalize(cross(gaze,vec3(0.,1.,0.)));
        vec3 up=cross(right,gaze);
        vec3 ray=local*mat3(viewMatrix);
        float pitch=.29*asin(clamp(gaze.y,-1.,1.));
        vec3 front=normalize(vec3(gaze.x,0.,gaze.z));
        direction=front*(cos(pitch)-dot(ray,up)*sin(pitch))+right*dot(ray,right);
        direction.y=sin(pitch)+dot(ray,up)*cos(pitch);
        screen=uv;
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader: hangarShader,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  mesh.frustumCulled = false
  mesh.renderOrder = -2
  mesh.name = 'VX / test bay'
  return { mesh, clock, dispose: () => bays.dispose() }
}
