import * as T from 'three'
import plume from './plume.frag?raw'

export function afterburner(scene: T.Scene, compact: boolean, software = false) {
  const uniforms = { heat: { value: 0 }, thrust: { value: 0 }, flight: { value: 0 }, extent: { value: 1 } }
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    defines: { STEPS: software ? 8 : compact ? 14 : 24 },
    vertexShader: `varying vec3 entry;
    void main(){
      vec4 world=modelMatrix*vec4(position,1.);
      entry=world.xyz;
      gl_Position=projectionMatrix*viewMatrix*world;
    }`,
    fragmentShader: plume,
  })
  const plumeVolume = new T.Mesh(new T.BoxGeometry(1, 2.38, 2.38), mat)
  plumeVolume.name = 'Exhaust volume'
  plumeVolume.renderOrder = 2
  scene.add(plumeVolume)
  const burner = new T.PointLight(0x6cd4ff, 3, 3.7)
  const spill = new T.PointLight(0x427dff, 2, 4.1)
  burner.position.set(3.15, 0, 0)
  spill.position.set(4.18, 0, 0)
  scene.add(burner, spill)
  const halo = new T.Mesh(
    new T.PlaneGeometry(4.68, 4.68),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      vertexShader: `varying vec2 point;
    void main(){
      point=uv-.5;
      vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
      center.xy+=position.xy;
      gl_Position=projectionMatrix*center;
    }`,
      fragmentShader: `varying vec2 point;
    uniform float heat,thrust;
    void main(){
      float f=length(point);
      vec3 tint=mix(vec3(1.,.314,.06),vec3(.058,.381,1.),smoothstep(.39,.89,thrust));
      gl_FragColor=vec4(tint,heat*exp(-f*7.18)*(1.-smoothstep(.29,.5,f)));
    }`,
    }),
  )
  halo.name = 'Exhaust bloom'
  halo.position.x = 3.617
  halo.renderOrder = 3
  scene.add(halo)
  const amber = new T.Color(0xff640d),
    aqua = new T.Color(0x477aff)
  return {
    tick(t: number, thrust: number, heat: number) {
      const length = 0.44 + thrust * 5.3
      const intensity = heat * (0.981 + 0.012 * Math.cos(t * 29) + 0.007 * Math.sin(t * 32))
      plumeVolume.visible = halo.visible = heat > 0.003
      plumeVolume.position.x = 3.457 + length * 0.5
      plumeVolume.scale.x = length
      uniforms.heat.value = intensity
      uniforms.flight.value = t * 6.351
      uniforms.thrust.value = thrust
      uniforms.extent.value = length
      burner.color.lerpColors(amber, aqua, T.MathUtils.smoothstep(thrust, 0.4, 0.85))
      spill.color.copy(burner.color)
      burner.intensity = 3.95 * intensity
      spill.intensity = 5.24 * intensity
    },
  }
}
