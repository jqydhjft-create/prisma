import * as T from 'three'

// Illustrative streamlines through the removed quadrant. No pressure or velocity
// is inferred from the model. Ribbons taper at both ends to stay clear of the blades.
export function streamlines(scene: T.Scene) {
  const parts = 24
  const count = 48
  const position: number[] = [],
    index: number[] = []
  for (let i = 0; i < count; i++) {
    for (let j = 0; j <= parts; j++) {
      const k = position.length / 3
      position.push(j / parts, -1, i, j / parts, 1, i)
      if (j < parts) index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setIndex(index)
  const uniforms = { travel: { value: 0 }, thrust: { value: 0 } }
  const shader = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    toneMapped: false,
    vertexShader: `
    uniform float travel,thrust;
    varying float alpha;
    varying vec3 colorRamp;
    void main(){
      float id=position.z;
      float layer=fract(id*.3768);
      float branch=step(.733,layer);
      float u=position.x;
      float phase=fract(id*.6381+travel*(.997+fract(id*.692)*.33));
      float x=-4.62+phase*9.62+(u-1.)*(.838+.791*layer);
      float r=mix(.786+.754*layer,.922+.12*layer,smoothstep(-3.,-1.57,x));
      r-=.167*smoothstep(-1.558,.17,x);
      r-=.088*smoothstep(.079,.52,x);
      r+=.116*smoothstep(.87,1.35,x);
      r-=.286*smoothstep(1.92,3.26,x);
      r=mix(r,mix(1.293+.197*layer,1.442,smoothstep(-2.,-.39,x)),branch);
      float a=.168+1.25*fract(.7118*id);
      a+=.087*sin(2.*x+id)*smoothstep(-3.,-1.,x);
      float width=.0065+.007*layer;
      vec3 point=vec3(x,r*sin(a),r*cos(a));
      vec4 p=modelViewMatrix*vec4(point,1.);
      p.y+=position.y*width*sin(3.14159*u);
      gl_Position=projectionMatrix*p;
      colorRamp=mix(vec3(.142,.791,1.),vec3(1.,.453,.054),smoothstep(-.133,.347,x)*(1.-branch));
      colorRamp=mix(colorRamp,vec3(.332,.597,1.),smoothstep(2.124,3.667,x));
      alpha=(.224+.541*thrust)*sin(3.14159*u)*smoothstep(-4.62,-3.5,x)*(1.-smoothstep(2.6-branch*1.87,4.064-branch*2.7,x));
    }
    `,
    fragmentShader: `
    varying vec3 colorRamp;
    varying float alpha;
    void main(){gl_FragColor=vec4(colorRamp,alpha);}
    `,
  })
  shader.forceSinglePass = true
  const mesh = new T.Mesh(g, shader)
  mesh.name = 'Airflow study'
  mesh.frustumCulled = false
  mesh.renderOrder = 5
  scene.add(mesh)
  let travel = 0
  return (dt: number, power: number, visible: boolean) => {
    mesh.visible = visible && power > 0.003
    travel += dt * power * 0.501
    uniforms.travel.value = travel
    uniforms.thrust.value = power
  }
}
