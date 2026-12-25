uniform float heat;
uniform float thrust;
uniform float flight;
uniform float extent;
uniform highp sampler3D voxels;
uniform mat4 nozzleWorld;
uniform mat4 nozzleInverse;
varying vec3 point;
varying vec4 projected;
#ifdef DEPTH_LIMIT
  uniform sampler2D sceneDepth;
  uniform vec2 clip;
#endif

float turbulence(vec3 p){
  return textureLod(voxels,p/48.,0.).r-.5;
}

// Intersect camera rays with a finite box. In the film path the far faces
// cover the view even when the lens crosses the back of the exhaust volume.
void main(){
  vec3 localCamera=(nozzleInverse*vec4(cameraPosition,1.)).xyz-vec3(1.418,0.,0.);
  vec3 ray=normalize(point-localCamera);
  vec3 origin=localCamera;
  vec3 inv=(2.*step(vec3(0.),ray)-1.)/max(abs(ray),vec3(.000001));
  vec3 a=(vec3(0.,-1.4,-1.4)-origin)*inv;
  vec3 b=(vec3(extent,1.4,1.4)-origin)*inv;
  vec3 lo=min(a,b), hi=max(a,b);
  float start=max(.01,max(lo.x,max(lo.y,lo.z)));
  float end=min(hi.x,min(hi.y,hi.z));
  #ifdef DEPTH_LIMIT
    vec2 screen=projected.xy/projected.w*.5+.5;
    float depth=texture2D(sceneDepth,screen).r;
    float z=clip.x*clip.y/(clip.y-depth*(clip.y-clip.x));
    vec3 worldRay=mat3(nozzleWorld)*ray;
    end=min(end,z/abs((mat3(viewMatrix)*worldRay).z));
  #endif
  if(end<=start) discard;
  float stepSize=(end-start)/float(STEPS);
  vec3 seed=fract(gl_FragCoord.xyx*vec3(.1031,.103,.0973));
  seed+=dot(seed,seed.yxz+33.33);
  float dither=fract((seed.x+seed.y)*seed.z);
  vec3 p=origin+ray*(start+stepSize*(.28+.44*dither));
  float boost=smoothstep(.36,.87,thrust);
  float aperture=.604+.13*thrust;
  vec3 coreColor=mix(vec3(3.68,1.28,.23),vec3(.014,1.32,3.24),boost);
  vec3 mantle=mix(vec3(1.,.085,.005),vec3(.081,.087,.87),boost);
  vec3 light=vec3(0.);
  float haze=0.;
  for(int i=0; i<STEPS; i++,p+=ray*stepSize){
    float r=length(p.yz)/aperture;
    if (r>1.77) continue;
    float u=clamp(p.x/extent,0.,1.);
    vec3 flow=vec3(2.08*p.x-flight,5.6*p.yz);
    float eddy=turbulence(flow);
    float fine=turbulence(flow*2.7+flight*.36);
    float filaments=turbulence(vec3(1.64*p.x-flight*.81,27.*p.yz+eddy*1.14));
    #if STEPS <= 8
    filaments*=.36;
    float thread=0.;
    #else
    float thread=turbulence(vec3(.72*p.x-flight*.43,p.yz*47.+eddy+fine));
    #endif
    float whirl=.68*eddy+.32*fine;
    float strobe=sin(18.*atan(p.y,p.z)+p.x*1.2+whirl*p.x);
    float flicker=pow(clamp(.46+1.16*filaments+.74*whirl+.31*thread,.03,1.),2.);
    float life=(1.-smoothstep(.31,.96,u-.47*whirl-.24*filaments))*smoothstep(0.,.12,1.-u);
    float x=max(0.,p.x-.084);
    float cycle=x/(1.08+.571*thrust)+.21*x*u;
    float phase=fract(cycle+.035);
    float cone=abs(2.*phase-1.);
    float spread=.21-.12*u+.37*cone;
    float distort=(.069+.391*u)*whirl+(.023+.126*u)*filaments+.061*thread*u;
    float skin=r-distort*1.8-.022*strobe;
    float margin=skin-(.896-.33*u+.096*cos(6.283*phase));
    float ramp=1.-smoothstep(-.18,.095+.16*u,margin);
    float inside=1.-smoothstep(.0,.25,skin-spread);
    float sheet=exp(-abs(margin+.025)*11.)*(.46+.54*strobe);
    float shock=abs(r-.671*cone*(1.-.49*u)-distort);
    float crossing=exp(-shock*shock*668.)*(1.-.63*u);
    float bright=exp(-22.3*r*r)*(.24+2.73*(1.-cone));
    float wake=exp(-abs(skin-.51-.109*cone)*38.)*(.46+.54*strobe);
    float sparks=max(0.,filaments+.46*thread+.42*eddy+.36*strobe);
    float fringe=exp(-abs(margin)*15.)*sparks*sparks;
    float jets=pow(max(0.,strobe),9.)*exp(-abs(margin+.017)*25.);
    vec3 color=mantle*(ramp*(.079+.817*flicker)+.59*sheet+.787*wake);
    #if STEPS <= 8
    color+=mantle*ramp*.48+coreColor*exp(-4.3*r*r)*.81;
    #endif
    color+=coreColor*(.24*inside+bright+1.61*wake)*flicker*(1.16-u);
    color+=mix(vec3(4.,.41,.035),vec3(.23,1.94,5.83),boost)*(jets+fringe*2.24)*(.38+flicker);
    color+=mix(coreColor,vec3(1.5,2.81,3.72),.38)*crossing*(.37+1.48*flicker);
    color+=vec3(4.94,1.206,.062)*(fringe*4.8+jets*.82)*exp(-1.22*x);
    color+=vec3(3.6,4.4,5.17)*exp(-6.71*x)*ramp*flicker*(.18+.82*thrust);
    color+=coreColor*(1.-smoothstep(.24,.97,r))*exp(-x*4.9);
    // Fade in just behind the nozzle lip so the volume does not read as a
    // flat luminous cap when the gimbal is tilted toward the camera.
    float rootFade=smoothstep(.015,.105,u);
    float weight=stepSize*life*exp(-1.23*u)*rootFade;
    light+=color*weight;
    haze+=exp(-abs(margin-.16)*4.)*weight;
  }
  float intensity=heat*(.33+.67*thrust);
  light*=intensity;
  #ifdef DEPTH_LIMIT
    gl_FragColor=vec4(light,clamp(haze*heat*1.84,0.,1.));
  #else
    gl_FragColor=vec4(1.-exp(-light*.94),1.);
  #endif
}
