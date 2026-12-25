import * as T from 'three'

// Subpixel incandescent flecks stream out from the petal gaps. The projected
// length follows their own velocity, not the frame rate or the screen axes.
export function embers(uniforms: Record<string, T.IUniform>) {
  const strip = new T.PlaneGeometry(1, 1)
  const material = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    premultipliedAlpha: true,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float heat, thrust, flight, extent;
      varying vec2 trail;
      varying float brightness;
      varying vec4 projected;
      float random(float k){
        return fract(sin(k*7.194+6.81)*2345.47);
      }
      void main(){
        float id=float(gl_InstanceID);
        float seed=random(id*3.+2.);
        float birth=random(id*2.+1.);
        float phase=flight*(.13+.13*seed)+birth;
        float age=fract(phase);
        float cycle=floor(phase);
        float angle=(floor(18.*random(id+cycle))+ .5)*.34906585;
        float speed=.53+.51*random(cycle+id*2.);
        float distance=age*speed*extent;
        float spin=(seed-.5)*distance*.22;
        float radius=.636+.134*thrust+distance*(.014+.147*birth);
        vec2 radial=vec2(-sin(angle+spin),cos(angle+spin));
        vec2 slope=radial*(.014+.147*birth)+vec2(-radial.y,radial.x)*radius*(seed-.5)*.22;
        vec3 p=vec3(3.548+distance,radial*radius);
        // The particle mesh lives under the same nozzle gimbal as the flame.
        // Convert the engine-space sample to the gimbal's local coordinates
        // before applying its world transform.
        p=(modelMatrix*vec4(p-vec3(2.116,0.,0.),1.)).xyz;
        vec3 velocity=mat3(modelMatrix)*vec3(1.,slope);
        vec3 center=(viewMatrix*vec4(p,1.)).xyz;
        vec3 axis=mat3(viewMatrix)*velocity;
        vec2 rot=normalize(axis.xy+axis.z*center.xy/max(-center.z,.001)+vec2(1e-4));
        center+=axis*position.x*(.032+.211*seed)*(.37+thrust);
        center.xy+=vec2(-rot.y,rot.x)*position.y*(.007+seed*.012);
        projected=projectionMatrix*vec4(center,1.);
        gl_Position=projected;
        trail=uv;
        brightness=heat*(.62+1.56*seed)*smoothstep(.01,.09,age)*(1.-smoothstep(.14,.92,age));
        brightness*=smoothstep(.48,.87,random(1.61*id+cycle*2.38));
      }`,
    fragmentShader: `
      uniform sampler2D sceneDepth;
      varying vec2 trail;
      varying float brightness;
      varying vec4 projected;
      void main(){
        vec3 ndc=projected.xyz/projected.w*.5+.5;
        if(ndc.z>texture2D(sceneDepth,ndc.xy).r) discard;
        float weight=smoothstep(.0,.84,trail.x)*(1.-smoothstep(.84,1.,trail.x));
        float edge=abs(trail.y-.5)*2.;
        weight*=exp(-edge*edge*5.);
        // Add radiance without writing a rectangle to the heat-haze mask.
        gl_FragColor=vec4(vec3(3.88,1.16,.22)*weight*brightness,0.);
      }`,
  })
  material.forceSinglePass = true
  const flecks = new T.InstancedMesh(strip, material, 96)
  flecks.frustumCulled = false
  flecks.renderOrder = 3
  flecks.name = 'Exhaust / incandescent flecks'
  return flecks
}
