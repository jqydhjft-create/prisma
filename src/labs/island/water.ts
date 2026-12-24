import * as T from 'three'
import { Brush, navy, pale, stream, tau } from './brush'
import { shelves } from './coast'

// The contours of a distance field drive the breakers around the coast.
function coastMap() {
  const size = 512,
    data = new Uint8Array(size * size)
  const land: number[][] = shelves.map(([x, z, rx, rz]) => [x, z, rx, rz])
  for (const [x, z, r] of [
    [-12, 5, 1.08],
    [-10, 6, 0.46],
    [-9.6, 6.5, 0.35],
    [4.35, 5.63, 0.86],
    [4.7, 6.86, 0.55],
    [13, -1.8, 0.85],
    [14, -2.6, 0.74],
    [-15, -6, 1.4],
    [-16.2, -5.52, 0.88],
    [13.4, 6, 1.1],
    [-5.6, 8, 0.46],
    [5.3, 9, 0.28],
  ])
    land.push([x, z, r, r])
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = (i / size - 0.5) * 48,
        z = (j / size - 0.5) * 48
      let d = 10
      for (const [cx, cz, rx, rz] of land) {
        const u = (x - cx) / rx,
          v = (z - cz) / rz
        const k = Math.sqrt(u * u + v * v)
        d = Math.min(d, (k - 1.099) * Math.min(rx, rz))
      }
      data[j * size + i] = Math.round(T.MathUtils.clamp(1 + d, 0, 10) * 25.5)
    }
  const tex = new T.DataTexture(data, size, size, T.RedFormat)
  tex.minFilter = tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

export function ocean(scene: T.Scene, decor: T.Group) {
  const map = coastMap()
  const uniforms = {
    mist: { value: new T.Color() },
    shore: { value: map },
    time: { value: 0 },
    dusk: { value: 0 },
    plan: { value: 0 },
  }
  const waterMat = new T.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec3 world;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      world=p.xyz;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader: `uniform float time, dusk, plan;
    uniform vec3 mist;
    uniform sampler2D shore;
    varying vec3 world;
    float hash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.103,.0973)); q+=dot(q,q.zyx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p), a=fract(p); a=a*a*(3.-2.*a);
      return mix(mix(hash(i),hash(i+vec2(1,0)),a.x),mix(hash(i+vec2(0,1)),hash(i+1.),a.x),a.y);
    }
    void main(){
      vec2 p=world.xz;
      float t=time;
      float fog=smoothstep(14.,64.,length(p));
      float d=texture2D(shore,p/48.+.5).r*10.-1.;
      float f=noise(p*1.6+t*.21);
      float n=noise(p*.37+f*.17);
      d+=.31*(f-.5)+.42*(n-.5)+.073*sin(5.*p.x+t)+.057*cos(5.6*p.y-t);
      float deep=clamp((d+n*2.)/8.,0.,1.);
      vec3 c=mix(vec3(.37,.91,.816),vec3(.046,.718,.756),smoothstep(-.5,2.7,d));
      c=mix(c,vec3(.048,.45,.704),smoothstep(.04,1.,deep));
      c+=vec3(.05,.032,.014)*(n-.4+smoothstep(.46,.61,f)*.37);
      float bands=sin(d*6.4-2.*t+2.*n);
      float foam=max(1.-smoothstep(.12,.26,d),smoothstep(.87,.985,bands)*smoothstep(.35,.65,f)*(1.-smoothstep(.38,1.65,d)));
      float rip=noise(p*vec2(1.8,13.)+vec2(t*.23,t*.9)+f*1.45);
      float glint=smoothstep(.841,.956,rip)*(.11+.63*smoothstep(.38,.83,n))*(1.-fog);
      c+=glint*vec3(.86,.65,.51)+.046*(rip-.5);
      c=mix(c,vec3(.944,1.,.964),foam*.96);
      c=mix(c,vec3(.576,.909,.934),fog);
      vec3 night=c*vec3(.42,.38,.68)+vec3(.074,.016,.131);
      night+=glint*vec3(.52,.29,.14)+fog*vec3(.181,.13,.092);
      float streak=exp(-.14*pow(abs(p.x-8.1+.12*p.y+1.38*(f-.5)),2.)) * smoothstep(-1.,7.,p.y);
      night+=streak*(.14+.35*smoothstep(.62,.89,rip))*vec3(1.,.42,.06);
      c=mix(mix(c,night,dusk),mist,smoothstep(29.,74.,length(p)));
      vec2 grid=abs(fract(p+.5)-.5)/max(fwidth(p),vec2(.003));
      vec3 blueprint=vec3(.065,.121,.187)+vec3(.069,.14,.155)*(1.-smoothstep(.0,1.,min(grid.x,grid.y)));
      gl_FragColor=vec4(mix(c,blueprint,plan),1.);
    }`,
  })
  const sky = new T.Mesh(
    new T.SphereGeometry(173, 36, 20),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 ray;
    void main(){
      ray=normalize(position);
      gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);
    }`,
      fragmentShader: `varying vec3 ray;
    uniform vec3 mist;
    uniform float dusk;
    void main(){
      vec3 dir=normalize(ray);
      vec3 top=mix(vec3(.142,.531,.884),vec3(.154,.168,.433),dusk);
      float y=smoothstep(.0,.36,max(0.,dir.y));
      vec3 tint=mix(mist,top,y);
      tint+=vec3(.131,.062,.029)*dusk*exp(-abs(dir.y-.045)*19.);
      gl_FragColor=vec4(tint,1.);
    }`,
    }),
  )
  sky.name = 'Horizon'
  sky.frustumCulled = false
  sky.renderOrder = -2
  scene.add(sky)
  const geometry = new T.PlaneGeometry(410, 410).rotateX(-Math.PI / 2)
  const sea = new T.Mesh(geometry, waterMat)
  sea.name = 'Water'
  const shadows = new T.Mesh(
    geometry,
    new T.ShadowMaterial({ opacity: 0.243, color: 0x063346, transparent: true, depthWrite: false }),
  )
  shadows.position.y = 0.009
  shadows.receiveShadow = true
  scene.add(sea, shadows)

  const background = new Brush(),
    rand = stream(3622)
  for (let i = 0; i < 28; i++) {
    const a = (tau * i) / 28
    const r = 39 + rand() * 21
    for (let j = 0; j < 4; j++) {
      const width = 1 + rand() * 3.22
      background.ball(
        i % 3 === 0 ? 0x76b0ac : 0x6f99b0,
        Math.cos(a) * r + j * 1.45,
        -0.58,
        Math.sin(a) * r + j * 0.77,
        width,
        0.93 + rand() * 5.65,
        width * 0.932,
        1,
      )
    }
    for (let j = 0; j < 4; j++)
      background.ball(
        0xfff6df,
        Math.cos(a) * r - j * 1.38,
        4.64 + (i % 4) + rand() * 0.34,
        Math.sin(a) * r,
        1.35 + rand(),
        0.37 + rand(),
        1.63,
        1,
      )
  }
  const trees = stream(45191)
  for (let i = 0; i < 28; i++) {
    const a = (tau * i) / 28
    const x = Math.cos(a) * (39 + trees() * 14),
      z = Math.sin(a) * 43
    if (i % 3 === 0) continue
    background.ball(0x397e78, x, -0.45, z, 3.7, 1.52, 2.2, 1)
    for (let j = 0; j < 9; j++) {
      const h = trees() * 1.91 + 1.2
      background.round(
        j % 2 ? 0x257e7f : 0x367d71,
        0,
        h * 0.235,
        h,
        x + trees() * 4.1 - 1.95,
        h * 0.5 + 0.51,
        z + trees() - 0.5,
        7,
      )
    }
  }
  background.finish('Distant rocks', decor).castShadow = false
  const birds = Array.from({ length: 9 }, (_, i) => {
    const bird = new T.Group()
    bird.name = 'Gull ' + (i + 1)
    const body = new Brush()
    body.ball(pale, 0, 0, 0, 0.059, 0.052, 0.173)
    body.beam(0xffb639, 0.032, [0, 0, 0.123], [0, 0.02, 0.227], 5, 0.006)
    body.finish('Body', bird)
    const wings = [-1, 1].map((s) => {
      const wing = new Brush()
      wing.face(pale, [
        [0, 0.02, 0.067],
        [s * 0.216, 0.09, 0.06],
        [s * 0.356, 0.062, -0.064],
        [s * 0.174, 0.043, -0.053],
        [0, 0.031, -0.095],
      ])
      wing.face(navy, [
        [s * 0.254, 0.08, 0.044],
        [s * 0.452, 0, -0.103],
        [s * 0.31, 0.056, -0.083],
      ])
      return wing.finish('Wing', bird)
    })
    decor.add(bird)
    return { bird, wings }
  })
  return {
    tick(time: number, dusk: number, plan: boolean, mist: T.Color) {
      uniforms.mist.value.copy(mist).convertLinearToSRGB()
      uniforms.time.value = time
      uniforms.dusk.value = dusk
      uniforms.plan.value = plan ? 1 : 0
      birds.forEach(({ bird, wings }, i) => {
        const a = time * 0.192 + i * 1.21
        const radius = 10 + (i % 3) * 1.91
        bird.position.set(
          Math.cos(a) * radius,
          4.7 + Math.sin(a * 2 + i) * 0.6 + (i % 3) * 1.16,
          Math.sin(a) * radius * 0.582 - 1,
        )
        bird.rotation.y = -a
        wings[0].rotation.z = -0.365 * Math.sin(5 * time + i * 1.44)
        wings[1].rotation.z = -wings[0].rotation.z
      })
    },
    dispose: () => map.dispose(),
  }
}
