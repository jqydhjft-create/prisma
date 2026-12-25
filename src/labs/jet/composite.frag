uniform sampler2D base;
uniform sampler2D depth;
uniform sampler2D plume;
uniform vec2 clip;
uniform vec2 viewport;
uniform float phase;
uniform float nearField;
uniform float focus;
uniform bool firing;
varying vec2 screen;

float distanceAt(vec2 uv){
  float z=textureLod(depth,uv,0.).r;
  return clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
}

// Opposing samples cancel the slope on a planar surface. Limit the world
// radius so a blade several units away cannot blacken the foreground.
float occluder(float offset, float dist){
  return offset*inversesqrt(offset*offset+dist*dist)*(1.-smoothstep(.12,.48,abs(offset)));
}
float contacts(float center, float jitter){
  vec2 dir=vec2(cos(jitter),sin(jitter));
  float pitch=center/nearField;
  float radius=clamp(.184/pitch,4.,39.);
  float shade=0.;
  for(int i=0;i<PAIRS;i++){
    float k=(float(i)+.5)/float(PAIRS);
    float stepSize=1.3+k*k*radius;
    vec2 offset=dir*stepSize/viewport;
    float a=center-distanceAt(screen+offset);
    float b=center-distanceAt(screen-offset);
    float d=stepSize*pitch;
    shade+=max(occluder(a,d)+occluder(b,d)-.13,0.);
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  return exp2(-1.62*shade/float(PAIRS));
}
// Restrict the gather to the far side of the focal plane, so the foreground
// stays crisp and a bright silhouette cannot spill across a nearer object.
vec3 lens(vec3 center, vec2 uv, float z){
  if(focus<=0.||z<focus+.45) return center;
  float radius=min(4.4, .089*viewport.y*max(0.,1./(focus+.4)-1./z));
  if(radius<.44) return center;
  vec3 sum=center;
  float weight=1.;
  vec2 dir=vec2(1.,0.);
  for(int i=0;i<12;i++){
    vec2 at=uv+radius*dir*sqrt((float(i)+.5)/12.)/viewport;
    float k=smoothstep(z-.87,z-.18,distanceAt(at));
    sum+=textureLod(base,at,0.).rgb*k;
    weight+=k;
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  return mix(center,sum/weight,smoothstep(.44,1.1,radius));
}
void main(){
  vec4 gas=firing ? texture2D(plume,screen) : vec4(0.);
  vec2 uv=screen;
  if(gas.a>.001){
    vec2 p=screen*viewport/viewport.y;
    vec2 wave=sin(87.*p.yx+phase*7.1+sin(126.*p.xy-phase*4.7));
    uv+=.0022*wave*gas.a*viewport.y/viewport;
  }
  vec3 rgb=texture2D(base,uv).rgb;
  float z=distanceAt(uv);
  if(z<clip.y*.97){
    rgb=lens(rgb,uv,z);
    float jitter=6.2831853*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float ao=contacts(z,jitter);
    rgb*=mix(ao,1.,smoothstep(.24,2.1,max(rgb.r,max(rgb.g,rgb.b))));
  }
  gl_FragColor=vec4(max(rgb+gas.rgb,vec3(0.)),1.);
}
