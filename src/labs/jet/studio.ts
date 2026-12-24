import * as T from 'three'

// Supply the same line settings used by the renderer's mesh wireframe path.
export class CapturedFinish extends T.MeshMatcapMaterial {
  wireframe = false
  wireframeLinewidth = 1
}

// On a CPU renderer, shade a reference sphere once per finish instead of
// evaluating all studio lights at every pixel of the moving assembly.
export function captureFinishes(renderer: T.WebGLRenderer, scene: T.Scene, model: T.Group) {
  const original = new Map<T.Mesh, T.MeshStandardMaterial>()
  const finishes = new Map<T.MeshStandardMaterial, CapturedFinish>()
  const targets: T.WebGLRenderTarget[] = []
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 15)
  camera.position.set(-2.5, 1, 5)
  camera.lookAt(0, 0, 0)
  const geometry = new T.SphereGeometry(1, 64, 48)
  const previous = renderer.getRenderTarget()
  model.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh)) return
    const mat = mesh.material
    // The ignition liner changes colour with throttle and must stay live.
    if (!(mat instanceof T.MeshStandardMaterial) || mat.emissive.getHex() !== 0) return
    original.set(mesh, mat)
    let finish = finishes.get(mat)
    if (!finish) {
      const target = new T.WebGLRenderTarget(128, 128, { type: T.HalfFloatType })
      targets.push(target)
      renderer.setRenderTarget(target)
      const sphere = new T.Mesh(geometry, mat)
      scene.add(sphere)
      renderer.render(scene, camera)
      scene.remove(sphere)
      finish = new CapturedFinish({ matcap: target.texture, side: mat.side })
      finish.name = mat.name
      finishes.set(mat, finish)
    }
    mesh.material = finish
  })
  renderer.setRenderTarget(previous)
  geometry.dispose()
  return {
    wireframe(active: boolean) {
      for (const material of finishes.values()) material.wireframe = active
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
  spot(1, 3, -5, 0x93d6ff, 2.485)
  spot(-6, -0.2, 1.8, 0x9ecbff, 1.173)
  spot(3, -4, 2, 0x508ddd, 0.66)
  renderer.shadowMap.enabled = !software
  renderer.shadowMap.type = T.PCFSoftShadowMap
  key.castShadow = !software
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: 0.3, far: 18 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.bias = -0.000117
  key.shadow.normalBias = 0.011
  return {
    dispose() {
      scene.environment = null
      target.dispose()
    },
  }
}
