import * as T from 'three'

function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

const rand = random(305)
const values = Float32Array.from({ length: 256 * 256 }, () => rand() * 2 - 1)
const sample = (x: number, y: number) => values[(x & 255) + (y & 255) * 256]
const ease = (x: number) => x * x * (3 - 2 * x)

function noise(x: number, y: number) {
  const i = Math.floor(x),
    j = Math.floor(y)
  const a = ease(x - i),
    b = ease(y - j)
  return (
    (1 - b) * ((1 - a) * sample(i, j) + a * sample(i + 1, j)) +
    b * ((1 - a) * sample(i, j + 1) + a * sample(i + 1, j + 1))
  )
}

function height(x: number, z: number) {
  const r = Math.hypot(x, z + 6)
  const mountain = ease(T.MathUtils.smoothstep(r, 18, 52))
  let h = 0.04 * noise(x * 1.4, z * 1.4) + 0.015 * noise(x * 5, z * 5)
  h += (0.06 + mountain * 0.8) * noise(x * 0.58, z * 0.58)
  h += T.MathUtils.smoothstep(r, 8, 19) * (0.6 * noise(x * 0.14, z * 0.14) + 0.2)
  h += mountain * (4.8 + 5 * noise(x * 0.07, z * 0.07) + 2.2 * noise(x * 0.21, z * 0.21))
  for (const [px, pz, size] of craters) {
    const d = Math.hypot(x - px, z - pz) / size
    if (d < 1.4)
      h += size * (Math.exp(-36 * (d - 1) ** 2) * 0.08 - 0.23 * (1 - T.MathUtils.smoothstep(d, 0, 1)))
  }
  return h
}

const craters = [
  [-1.9, -3.2, 0.9],
  [2.6, -3.8, 1.35],
  [0.2, -2.8, 0.3],
  [-8, -12, 2],
  [-5.6, 3.5, 3],
  [12, 3, 5],
  [3, 10, 4],
]

function dust() {
  const n = 512
  const data = new Uint8Array(n * n * 4)
  const randomDust = random(34)
  for (let i = 0; i < n * n; i++) {
    const x = i % n,
      y = Math.floor(i / n)
    const grain = 179 + randomDust() * 68 + noise(x / 5, y / 5) * 22 + noise(x / 16, y / 16) * 16
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = Math.min(255, grain)
    data[i * 4 + 3] = 255
  }
  const texture = new T.DataTexture(data, n, n)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

export function terrain(scene: T.Scene) {
  const segments = 300
  const ground = new T.PlaneGeometry(1, 1, segments, segments).rotateX(-Math.PI / 2)
  const { position, uv } = ground.attributes
  const colors = []
  const stretch = (v: number) => 39 * v + 540 * v ** 3
  for (let i = 0; i < position.count; i++) {
    const x = stretch(position.getX(i)),
      z = stretch(position.getZ(i)) - 6
    position.setXYZ(i, x, height(x, z), z)
    uv.setXY(i, x / 7, z / 7)
    let v = 0.36 + noise(x * 0.7, z * 0.7) * 0.07 + noise(x * 0.19, z * 0.19) * 0.12
    v += noise(x * 2, z * 2) * 0.04 + noise(x * 8, z * 8) * 0.04
    colors.push(v * 0.86, v * 0.91, v)
  }
  ground.computeVertexNormals()
  ground.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const grain = dust()
  const surface = new T.Mesh(
    ground,
    new T.MeshStandardMaterial({
      map: grain,
      bumpMap: grain,
      bumpScale: 0.35,
      vertexColors: true,
      roughness: 1,
    }),
  )
  surface.receiveShadow = true
  surface.castShadow = true
  scene.add(surface)

  const seeded = random(825)
  const rocks = new T.InstancedMesh(
    new T.DodecahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ roughness: 1, flatShading: true }),
    1800,
  )
  const rock = new T.Object3D()
  for (let i = 0; i < rocks.count; i++) {
    const angle = seeded() * 2 * Math.PI,
      r = 1 + 30 * seeded() ** 1.9
    const x = r * Math.cos(angle),
      z = r * Math.sin(angle) - 4
    const s = (0.016 + 0.27 * seeded() ** 6) * (0.6 + r / 14) * (Math.abs(x) < 3 ? 0.4 : 1)
    rock.position.set(x, height(x, z), z)
    rock.scale.set(s * 1.2, s * 0.62, s)
    rock.rotation.set(seeded() * 0.9, angle, seeded() - 0.5)
    rock.updateMatrix()
    rocks.setMatrixAt(i, rock.matrix)
    rocks.setColorAt(i, new T.Color(0x9da1a9).multiplyScalar(0.18 + seeded() * 0.7))
  }
  rocks.receiveShadow = rocks.castShadow = true
  scene.add(rocks)
}

// A small painted land mask supplies coastlines. The shader adds the atmosphere and clouds.
function continents() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  const land = [
    [
      [-18, 15],
      [-11, 26],
      [-5, 35],
      [11, 37],
      [20, 32],
      [32, 31],
      [44, 11],
      [51, 12],
      [48, 4],
      [41, -1],
      [39, -11],
      [34, -21],
      [24, -34],
      [17, -34],
      [10, -22],
      [13, -12],
      [9, -3],
      [10, 4],
      [-7, 5],
      [-15, 10],
    ],
    [
      [-10, 36],
      [-9, 44],
      [-1, 44],
      [-5, 49],
      [2, 51],
      [9, 54],
      [18, 54],
      [22, 59],
      [9, 57],
      [5, 60],
      [18, 70],
      [27, 71],
      [36, 67],
      [55, 69],
      [73, 73],
      [101, 77],
      [126, 71],
      [139, 72],
      [175, 66],
      [145, 59],
      [138, 49],
      [119, 38],
      [122, 29],
      [110, 19],
      [106, 8],
      [99, 14],
      [94, 23],
      [87, 21],
      [78, 8],
      [73, 17],
      [67, 25],
      [57, 27],
      [56, 17],
      [45, 12],
      [37, 23],
      [31, 37],
      [26, 41],
      [17, 40],
      [12, 46],
      [7, 43],
      [1, 40],
    ],
    [
      [-82, 8],
      [-76, 11],
      [-68, 12],
      [-59, 7],
      [-51, 4],
      [-49, -2],
      [-35, -7],
      [-42, -21],
      [-50, -27],
      [-64, -44],
      [-66, -55],
      [-75, -49],
      [-71, -31],
      [-76, -12],
      [-81, -5],
    ],
    [
      [-169, 65],
      [-135, 70],
      [-103, 74],
      [-84, 69],
      [-64, 60],
      [-56, 50],
      [-73, 42],
      [-80, 33],
      [-82, 26],
      [-90, 31],
      [-95, 25],
      [-89, 20],
      [-83, 14],
      [-80, 9],
      [-90, 12],
      [-105, 18],
      [-117, 33],
      [-125, 49],
      [-140, 60],
      [-153, 56],
    ],
    [
      [-53, 59],
      [-62, 72],
      [-73, 80],
      [-34, 84],
      [-21, 78],
      [-35, 67],
    ],
    [
      [49, -12],
      [50, -18],
      [45, -26],
      [44, -19],
    ],
    [
      [-6, 50],
      [-9, 54],
      [-4, 59],
      [1, 51],
    ],
    [
      [113, -23],
      [122, -16],
      [135, -12],
      [142, -16],
      [153, -27],
      [150, -36],
      [135, -34],
      [113, -35],
    ],
  ]
  for (const polygon of land) {
    ctx.beginPath()
    for (const [lon, lat] of polygon) ctx.lineTo(((lon + 180) / 360) * 1024, ((90 - lat) / 180) * 512)
    ctx.fill()
  }
  return new T.CanvasTexture(canvas)
}

export function sky(scene: T.Scene) {
  const material = new T.ShaderMaterial({
    uniforms: { coast: { value: continents() } },
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 direction;
      uniform sampler2D coast;
      float hash(vec2 p){
        vec3 q = fract(p.xyx * vec3(.1031,.1030,.0973));
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }
      float noise(vec2 p) {
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                   mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
      }
      float clouds(vec2 p) {
        float v=0.;
        float amp=.5;
        for(int i=0; i<7; i++) {
          v += amp * noise(p);
          p = mat2(1.73,-1.14,1.14,1.73)*p+7.6;
          amp *= .52;
        }
        return v;
      }
      float stars(vec2 uv, float size) {
        vec2 p = uv * size;
        float seed = hash(floor(p));
        vec2 d = fract(p)-.12-.76*vec2(hash(floor(p)+11.),hash(floor(p)+42.));
        return smoothstep(.86,1.,seed)*(.12*exp(-68.*dot(d,d))+.78*exp(-320.*dot(d,d)));
      }
      void main() {
        vec3 dir = normalize(direction);
        vec2 uv = vec2(atan(dir.z,dir.x),asin(dir.y));
        vec3 col = vec3(.0008,.002,.008) + vec3(.012,.038,.084) * exp(-5.*abs(dir.y));
        float band = exp(-6.0*abs(dir.x*.43+dir.y-.32));
        col += vec3(.01,.027,.065)*band*noise(uv*9.);
        col += vec3(.74,.89,1.) * (stars(uv,62.)+stars(uv+45.,135.)*.55);
        vec3 axis=normalize(vec3(-.274,.346,-1.));
        vec3 right = normalize(cross(axis,vec3(0.,1.,0.)));
        vec3 up = cross(right,axis);
        vec2 xy = vec2(dot(dir,right), dot(dir,up))/.152;
        float r = length(xy);
        if(dot(dir,axis)>0.){
          float glow = max(.0,1.-.8*xy.x+.26*xy.y);
          col += glow*vec3(.006,.034,.102)*exp(-max(r-1.,0.)*2.8);
          col += glow*vec3(.066,.33,.58)*exp(-abs(r-1.)*44.);
          if(r<1.) {
            vec3 n = vec3(xy,sqrt(1.-r*r));
            vec2 geo = vec2(.524+atan(n.x,n.z)/6.283,.539+asin(n.y)/3.142);
            float details = clouds(geo*105.);
            float ground = texture2D(coast,geo+vec2(details-.5,noise(geo*94.)-.5)*.012).a;
            float sun = dot(n, normalize(vec3(-.84,.38,.35)));
            float scatter = pow(1.-n.z,3.);
            vec3 ocean = mix(vec3(.002,.043,.235),vec3(.016,.29,.61),details);
            vec3 terrain = mix(vec3(.033,.103,.085),vec3(.52,.41,.25),smoothstep(.47,.61,geo.y+details*.06));
            vec3 world = mix(ocean,terrain*(.48+details),ground);
            vec2 p = geo*vec2(31.,58.);
            p.y += 1.3*sin(p.x*.68+p.y*.32);
            float vapor = clouds(p+clouds(p*.71)*2.1);
            float cloud = smoothstep(.47,.71,vapor);
            world = mix(world,vec3(.89,.95,1.)*(.65+details),cloud*.94);
            world = mix(world, vec3(.07,.41,.95), scatter*.87 + .09);
            world *= smoothstep(-.19,.56,sun)*1.38+.006;
            world += vec3(.17,.62,1.) * scatter * glow * .76;
            world += vec3(.002,.009,.026);
            col = mix(col,world,smoothstep(0.,.012,1.-r));
          }
        }
        gl_FragColor = vec4(col,1.);
        #include <colorspace_fragment>
      }
    `,
  })
  const dome = new T.Mesh(new T.SphereGeometry(110, 36, 24), material)
  dome.frustumCulled = false
  dome.renderOrder = -1
  scene.add(dome)
}
