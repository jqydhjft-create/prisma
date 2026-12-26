import * as T from 'three'
import { hangar } from './hangar'
import type { Alloys } from './machining'

// Supply the same line settings used by the renderer's mesh wireframe path.
export class CapturedFinish extends T.MeshMatcapMaterial {
  wireframe = false
  wireframeLinewidth = 1
}

// On a CPU renderer, shade a reference sphere once per finish instead of
// evaluating all studio lights at every pixel of the moving assembly.
export function captureFinishes(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  model: T.Group,
  alloys: Alloys,
  lights: ReturnType<typeof studio>,
) {
  const original = new Map<T.Mesh, T.MeshStandardMaterial>()
  const finishes = new Map<T.MeshStandardMaterial, CapturedFinish>()
  const targets: T.WebGLRenderTarget[] = []
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 15)
  camera.position.set(-2.5, 1, 5)
  camera.lookAt(0, 0, 0)
  const geometry = new T.SphereGeometry(1, 48, 32)
  const previous = renderer.getRenderTarget()
  const power = { value: 0 },
    cinema = { value: false }
  const maps = new Map<T.MeshStandardMaterial, T.Texture[]>()
  for (const film of [false, true]) {
    lights.set(film, 0)
    for (const mat of Object.values(alloys)) {
      if (mat.emissive.getHex() !== 0) continue
      const target = new T.WebGLRenderTarget(128, 128, { type: T.HalfFloatType })
      targets.push(target)
      renderer.setRenderTarget(target)
      const sphere = new T.Mesh(geometry, mat)
      scene.add(sphere)
      renderer.render(scene, camera)
      scene.remove(sphere)
      const pair = maps.get(mat) ?? []
      pair.push(target.texture)
      maps.set(mat, pair)
    }
  }
  model.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh)) return
    const mat = mesh.material
    // The ignition liner changes colour with throttle and must stay live.
    if (!(mat instanceof T.MeshStandardMaterial) || mat.emissive.getHex() !== 0) return
    original.set(mesh, mat)
    let finish = finishes.get(mat)
    if (!finish) {
      const [plain, dock] = maps.get(mat)!
      finish = new CapturedFinish({ matcap: plain, side: mat.side })
      finish.name = mat.name
      const kinds: T.MeshStandardMaterial[] = [
        alloys.white,
        alloys.carbon,
        alloys.black,
        alloys.bronze,
        alloys.blue,
      ]
      const kind = kinds.indexOf(mat)
      finish.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, {
          vxPower: power,
          vxFilm: cinema,
          vxDock: { value: dock },
          vxPart: { value: kind },
        })
        shader.vertexShader =
          'varying vec3 vxLocal;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\n vxLocal = position;',
          )
        shader.fragmentShader =
          'varying vec3 vxLocal; uniform sampler2D vxDock; uniform bool vxFilm; uniform float vxPower; uniform int vxPart;\n' +
          shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
            if (vxFilm) {
              outgoingLight = texture2D(vxDock,uv).rgb;
              float pos=vxLocal.x, radius=length(vxLocal.yz);
              if(vxPart==0 && radius>1.65) outgoingLight*=vec3(.19,.25,.288);
              if(vxPart==1 && radius>1.72 && pos> -2.885 && pos< -2.107) outgoingLight=vec3(.55);
              if(vxPart==2 && pos>2.38 && radius>1.1) outgoingLight+=vec3(.11,.91,1.77)*vxPower;
              if(vxPart==2 && abs(pos+3.025)<.014 && radius<1.5) outgoingLight+=vec3(.08,1.,1.6)*vxPower;
              if(vxPart==3 && pos>1.55 && pos<1.84 && radius>1.084) outgoingLight+=vec3(1.77,.34,.05)*vxPower;
              if(vxPart==4 && abs(pos+2.887)<.011 && radius>1.72) outgoingLight+=vec3(.08,1.,1.6)*vxPower;
            }
            #include <opaque_fragment>
          `,
          )
      }
      finish.customProgramCacheKey = () => 'vx-matcap-1'
      finishes.set(mat, finish)
    }
    mesh.material = finish
  })
  renderer.setRenderTarget(previous)
  geometry.dispose()
  return {
    update(film: boolean, heat: number, wire: boolean) {
      cinema.value = film
      power.value = heat
      for (const material of finishes.values()) material.wireframe = wire
    },
    dispose() {
      original.forEach((mat, mesh) => (mesh.material = mat))
      finishes.forEach((mat) => mat.dispose())
      targets.forEach((target) => target.dispose())
    },
  }
}

// Off-camera HDR cards create continuous bands of light along machined edges.
export function studio(renderer: T.WebGLRenderer, scene: T.Scene, software = false) {
  const cyc = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader: `varying vec2 v;
    void main(){
      vec2 p=v-vec2(.48,.68);
      float pool=exp(-3.84*dot(p,p));
      float rim=smoothstep(.09,.89,v.y)*(1.-smoothstep(.0,.48,abs(v.x-.67+.315*v.y)));
      float line=exp(-58.*abs(v.y-.21))*.36;
      float glint=exp(-67.*pow(abs(v.y-.216),2.));
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
      vec3 c=mix(vec3(.017,.029,.051),vec3(.131,.185,.257),pool);
      c+=vec3(.041,.056,.074)*rim;
      c+=vec3(.025,.039,.047)*(line+glint)*smoothstep(.05,.53,v.x);
      c-=vec3(.045,.063,.084)*exp(-17.*pow(abs(v.x-.418),2.)-236.*pow(abs(v.y-.162),2.));
      gl_FragColor=vec4(c+grain*.014,1.);
    }`,
    }),
  )
  cyc.name = 'Studio cyclorama'
  cyc.renderOrder = -1
  cyc.frustumCulled = false
  scene.add(cyc)
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.1
  const env = new T.Scene()
  env.background = new T.Color(0x394559)
  const plane = new T.PlaneGeometry(1, 1)
  const cards: T.MeshBasicMaterial[] = []
  function softbox(x: number, y: number, z: number, w: number, h: number, tint: number, intensity: number) {
    const mat = new T.MeshBasicMaterial({ color: tint, side: T.DoubleSide })
    mat.color.multiplyScalar(intensity)
    const mesh = new T.Mesh(plane, mat)
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, 1)
    mesh.lookAt(0, 0, 0)
    env.add(mesh)
    cards.push(mat)
  }
  softbox(0, 5, 1, 12, 3.1, 0xfcfcff, 4.84)
  softbox(-5, 1, 1.5, 2.1, 7, 0xbde4ff, 3.79)
  softbox(-1, 2.2, -4, 11, 1.1, 0x9dd5ff, 7.18)
  softbox(-5, -2, -2, 1.3, 5, 0xffffff, 1.82)
  softbox(0, -3, 4, 12, 0.7, 0x92cbff, 2.76)
  softbox(3, 0, 4, 2.35, 5.3, 0xffdfc8, 2.341)
  softbox(2, -3, -4, 9, 1.76, 0x5896f4, 3.142)
  softbox(5, 0.22, -2, 0.625, 8.35, 0xffbd83, 4.728)
  const pmrem = new T.PMREMGenerator(renderer)
  const target = pmrem.fromScene(env, 0.015, 0.1, 20, { size: 128 })
  // Strip lights and large unlit gaps produce distinct, moving reflections
  // across the cylindrical nacelle. Avoid baking the exhaust into this map.
  env.clear()
  env.background = new T.Color(0x101c2b)
  softbox(-1.9, 5, 1.15, 5.6, 1.24, 0xe3f6ff, 4.36)
  softbox(2.5, 5, 1.15, 2.33, 1.24, 0xd2f3ff, 2.76)
  softbox(-4.97, 1.24, 0.34, 0.627, 4.72, 0x97dcff, 4.45)
  softbox(-4.22, -1.38, -3.04, 0.55, 3.21, 0xffab64, 4.25)
  softbox(0.13, 2.56, -4, 13.2, 1.24, 0x72dcff, 10.18)
  softbox(-0.15, 1.53, -4, 12, 0.14, 0xe2fcff, 12.32)
  softbox(-2.67, -3.24, 4, 3.11, 0.44, 0x69cfff, 3.8)
  softbox(1.21, -3.24, 4, 3.7, 0.44, 0xff8b42, 3.19)
  softbox(3.24, 0.13, 4, 0.84, 4.38, 0xffb979, 2.85)
  softbox(-2, -0.4, 5.11, 0.34, 3.32, 0xd4edf5, 1.72)
  softbox(2, -3, -4, 5.2, 1.64, 0x5a83fa, 3.044)
  softbox(5, 0.22, -2, 0.58, 8.35, 0xff9950, 7.8)
  const dock = pmrem.fromScene(env, 0.009, 0.1, 20, { size: software ? 64 : 128 })
  cards.forEach((m) => m.dispose())
  plane.dispose()
  pmrem.dispose()
  scene.environment = target.texture
  scene.environmentIntensity = 0.785
  function spot(x: number, y: number, z: number, color: number, intensity: number) {
    const key = new T.DirectionalLight(color, intensity)
    key.position.set(x, y, z)
    scene.add(key)
    return key
  }
  const key = spot(-3.6, 6, 3.7, 0xffedd7, 1.897)
  const rim = spot(1, 3, -5, 0x93d6ff, 2.485)
  const fill = spot(-6, -0.2, 1.8, 0x9ecbff, 1.173)
  const bounce = spot(3, -4, 2, 0x508ddd, 0.66)
  renderer.shadowMap.enabled = !software
  renderer.shadowMap.type = T.PCFSoftShadowMap
  key.castShadow = !software
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: 0.3, far: 18 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.bias = -0.000117
  key.shadow.normalBias = 0.011
  const bay = hangar(software)
  scene.add(bay.mesh)
  let cinema: boolean | undefined
  function set(film: boolean, time: number) {
    bay.clock.value = time
    if (cinema === film) return
    cinema = film
    bay.mesh.visible = film
    cyc.visible = !film
    renderer.toneMappingExposure = film ? 0.914 : 1.1
    scene.environment = film ? dock.texture : target.texture
    scene.environmentIntensity = film ? 0.628 : 0.785
    key.color.setHex(film ? 0xe0f6ff : 0xffedd7)
    key.intensity = film ? 0.97 : 1.897
    rim.color.setHex(film ? 0x81dfff : 0x93d6ff)
    rim.intensity = film ? 3.02 : 2.485
    fill.color.setHex(film ? 0x87cdff : 0x9ecbff)
    fill.intensity = film ? 0.442 : 1.173
    bounce.color.setHex(film ? 0xff9852 : 0x508ddd)
    bounce.intensity = film ? 0.247 : 0.66
  }
  set(false, 0)
  return {
    set,
    dispose() {
      scene.environment = null
      target.dispose()
      dock.dispose()
      bay.dispose()
    },
  }
}
