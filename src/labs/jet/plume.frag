uniform float heat;
uniform float thrust;
uniform float flight;
uniform float extent;
varying vec3 entry;

// The bounding box clips the rays before the expensive work. Ray distances are
// in model units, so the profile remains circular even from a rear view.
float hash(vec3 p){
  p=fract(p*vec3(.1031,.103,.0973));
  p+=dot(p,p.yxz+33.33);
  return fract((p.x+p.y)*p.z);
}
float turbulence(vec3 p){
  vec3 cell=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec2 a=mix(vec2(hash(cell),hash(cell+vec3(0,0,1))),
             vec2(hash(cell+vec3(1,0,0)),hash(cell+vec3(1,0,1))),f.x);
  vec2 b=mix(vec2(hash(cell+vec3(0,1,0)),hash(cell+vec3(0,1,1))),
             vec2(hash(cell+vec3(1,1,0)),hash(cell+vec3(1))),f.x);
  vec2 c=mix(a,b,f.y);
  return mix(c.x,c.y,f.z);
}
void main(){
  vec3 ray=normalize(entry-cameraPosition);
  vec3 p=entry-vec3(3.457,0.,0.);
  vec3 edge=vec3(extent*.5,1.19,1.19);
  vec3 inverse=(2.*step(vec3(0.),ray)-1.)/max(abs(ray),vec3(.000001));
  vec3 high=max((-p+edge+vec3(extent*.5,0.,0.))*inverse,(-p-edge+vec3(extent*.5,0.,0.))*inverse);
  float travel=min(min(high.x,high.y),high.z);
  if(travel<.0001) discard;
  float stepSize=travel/float(STEPS);
  float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  p+=ray*(stepSize*(.2+.6*dither));
  vec3 light=vec3(0.);
  float base=.632+.121*thrust;
  float boost=smoothstep(.39,.94,thrust);
  for(int i=0;i<STEPS;i++){
    float u=clamp(p.x/extent,0.,1.);
    float radius=length(p.yz);
    if(radius<1.15){
      vec3 coords=vec3(1.62*p.x-flight,5.13*p.yz);
      float v=turbulence(coords);
      float w=turbulence(coords*2.38+vec3(flight*.514,-3.12,4.36));
      float eddy=v*.67+w*.33;
      float r=radius/base;
      float flow=eddy-.47;
      float stream=turbulence(vec3(.66*p.x-flight*1.87,p.yz*14.12));
      float cell=p.x/(.893+.45*thrust)+.129*p.x*u;
      float phase=abs(fract(cell+.025)-.5)*2.;
      float wave=sin(6.2831*cell+.74);
      float envelope=1.-.324*u+.073*wave+(.26+.52*u)*flow+.112*(stream-.5);
      float range=r/envelope;
      float end=1.-smoothstep(.443,1.,u+.32*flow+.135*(stream-.5));
      float edgeGlow=1.-smoothstep(.012,.167,abs(range-.86+.315*flow));
      float rim=(1.-smoothstep(.182,1.14,range+.262*flow))*end;
      float shock=abs(r-.681*phase+.084*flow);
      float cells=exp(-shock*shock*97.)*(1.-u)*(.716+1.267*(1.-phase));
      float core=exp(-r*r*6.49)*(1.12+.521*wave+1.1*flow)*end;
      vec3 tint=mix(vec3(.68,.125,.036),vec3(.019,.18,.925),boost);
      vec3 fringe=mix(vec3(.93,.388,.115),vec3(.364,.14,1.),boost);
      vec3 color=tint*rim*(.12+1.51*eddy)*(.45+1.038*stream);
      color+=fringe*edgeGlow*end*(1.-u)*(.083+1.03*eddy);
      color+=mix(vec3(.938,.53,.112),vec3(.091,.812,1.71),boost)*core;
      color+=mix(vec3(1.,.578,.21),vec3(.571,.982,1.13),boost)*cells*end;
      color+=mix(vec3(1.,.696,.298),vec3(.68,.87,1.),boost)*exp(-p.x*2.61)*end*(1.-smoothstep(.45,1.,range));
      light+=color*stepSize;
    }
    p+=ray*stepSize;
  }
  float intensity=heat*(.52+.47*thrust);
  light=1.-exp(-light*intensity*vec3(.91,.96,1.24));
  gl_FragColor=vec4(light,1.);
}
