varying vec3 vxLocal;
uniform sampler2D vxWorkshop;
uniform sampler2D vxDecals;
uniform int vxFinish;
uniform float vxPower;
uniform float vxFilm;

const int VX_STEEL=0, VX_TITANIUM=1, VX_VANE=2, VX_COMPOSITE=3;
const int VX_STEEL_BLUE=4, VX_GASKET=5, VX_BRONZE=6, VX_BRASS=7;
const int VX_COAT=8, VX_TEAL=9, VX_SAFETY=10, VX_LINER=11;

float vxLine(float x, float thickness, float aa) {
  return 1.-smoothstep(thickness,thickness+aa,abs(x));
}

// Derive a tangent-space slope from view-space position. This also works
// on merged lathes without UVs and on the instanced nozzle hinges.
vec3 vxBump(vec3 n, vec3 eye, float relief) {
  vec3 dx=dFdx(eye), dy=dFdy(eye);
  vec3 a=cross(dy,n),b=cross(n,dx);
  float det=dot(a,dx);
  vec3 slope=(dFdx(relief)*a+dFdy(relief)*b)*sign(det);
  return normalize(n-clamp(slope/max(abs(det),.000001),vec3(-.16),vec3(.16)));
}

void vxCoating(inout vec3 base, inout float metal, inout float rough, inout vec3 n,
               inout vec3 emission, vec3 eye){
  vec3 p=vxLocal;
  float x=p.x;
  float r=length(p.yz);
  float angle=atan(-p.y,p.z);
  float side=p.z<0.?-1.:1.;
  float face=atan(-p.y*side,abs(p.z));
  float curve=angle*.15915494;
  // Noise in two projections avoids a radial singularity on the spinner.
  vec2 rolled=vec2(x*1.24,curve*12.);
  vec2 planeUV=p.yz*1.3+vec2(.32,.13)*x;
  #ifdef VX_PETAL
    rolled=vec2(-p.y,x)*1.28;
    planeUV=p.xy*1.87;
  #endif
  vec4 a=texture2D(vxWorkshop,rolled);
  vec4 b=texture2D(vxWorkshop,planeUV);
  vec2 detailUV=mat2(3.47,-2.1,2.1,3.47)*rolled+planeUV*1.74;
  vec4 micro=texture2D(vxWorkshop,detailUV);
  vec4 c=texture2D(vxWorkshop,rolled*vec2(.48,.41)+vec2(.71,.2));
  float grime=.56*a.r+.32*b.r+.48*c.r-.68;
  float strokes=(a.g-.5)+.58*(c.g-.5);
  float chips=max(a.a,c.a*.62);
  float sand=micro.b*.51+a.b*.31+b.b*.18-.5;
  float aa=clamp(fwidth(x),.0002,.009);
  float worn=smoothstep(.12,.43,grime+chips+.37*sand);
  float relief=.00126*grime+.00034*strokes+.00023*sand-.00072*chips;
  vec3 amber=vec3(1.,.218,.026);
  vec3 ice=vec3(.066,.676,1.);
  float on=vxPower*vxFilm;
  float sheen=1.;
  if(vxFinish==VX_STEEL){
    base*=vec3(.84,.855,.841);
    rough+=.039;
  } else if(vxFinish==VX_TITANIUM || vxFinish==VX_VANE){
    base*=vec3(.93,.938,.885);
    rough+=.027;
  } else if(vxFinish==VX_SAFETY || vxFinish==VX_TEAL){
    base=mix(base,vec3(.31),worn*.7);
    metal=mix(metal,.8,worn*.7);
    rough+=.079;
  } else if(vxFinish==VX_BRASS || vxFinish==VX_BRONZE) {
    base*=vec3(.89,.81,.72);
    rough+=.064;
  } else {
    sheen=.43;
  }
  #ifdef VX_PETAL
    // Nozzle-local coordinates survive both articulation and instancing.
    float edge=abs(p.y)-(.165-.033*x);
    float heat=x+.11*grime+.018*strokes+.07*abs(p.y);
    float temper=smoothstep(.37,.89,heat);
    vec3 tint=mix(vec3(.92,.61,.344),vec3(.39,.23,.46),smoothstep(.54,.78,heat));
    tint=mix(tint,vec3(.165,.304,.545),smoothstep(.76,.94,heat));
    base*=mix(vec3(.81),tint,temper);
    base*=.67+.33*smoothstep(-.015,.027,-edge);
    rough+=.16*temper;
    float limit=max(.0,1.074-heat);
    float contact=exp(-max(.0,-edge)*92.);
    emission+=on*amber*exp(-limit*13.6)*(.71+1.08*contact)*(.97+grime);
    emission+=on*ice*vxLine(x-1.06,.009,aa)*1.18;
    float stripe=vxLine(abs(p.y)-.068,.003,aa)*step(.194,x)*step(x,.764);
    base*=1.-stripe*.5;
    relief+=.00064*stripe;
  #else
    if(x < -1.72 && r>1.65){
      float seam=abs(fract((angle+.51)*1.27323954+.5)-.5);
      float lip=min(abs(x+2.915),abs(x+2.084));
      float dirt=.57*exp(-seam*59.)+.41*exp(-lip*57.);
      if(vxFinish==VX_COAT || vxFinish==VX_TEAL){
        if(vxFinish==VX_COAT){
          base=mix(base,vec3(.123,.16,.185),vxFilm);
          metal=mix(metal,.68,vxFilm);
        }
        base*=1.-dirt;
        base*=.92+.14*sin(floor((angle+.51)*1.27323954)*31.);
        rough+=.086+dirt*.15;
        vec2 uv=vec2(.5+side*(x+2.51)/.8,.5-side*(face+.199)*.725);
        vec4 stencil=texture2D(vxDecals,uv);
        float mask=stencil.a*(1.-worn)*vxFilm;
        mask*=step(.002,uv.x)*step(uv.x,.998)*step(.002,uv.y)*step(uv.y,.998);
        base=mix(base,stencil.rgb,mask);
        metal=mix(metal,.31,mask);
      }
      if(vxFinish==VX_COMPOSITE && r>1.72 && x> -2.885 && x< -2.107){
        base=mix(base,vec3(.83,.871,.843),vxFilm*(1.-worn*.72));
        metal=.22;
      }
      if(vxFinish==VX_SAFETY && x> -2.43 && x< -2.33){
        emission+=on*amber*3.85;
      }
      if(vxFinish==VX_TEAL && x< -2.84){
        float marks=abs(fract(curve*8.+.7)-.5);
        emission+=ice*on*vxLine(x+2.887,.005,aa)*(1.-smoothstep(.23,.245,marks))*3.21;
      }
    }
    if(vxFinish==VX_GASKET && x< -2.2 && r<1.5) {
      vec2 uv=vec2(x*46.,curve*418.);
      vec2 tile=vec2(fract(uv.x+.5*mod(floor(uv.y),2.)),fract(uv.y))-.5;
      float holes=1.-smoothstep(.15,.39,length(tile));
      float detail=1.-smoothstep(.34,.95,fwidth(uv.x));
      base=vec3(.056,.074,.085)*(1.-.86*holes*detail);
      metal=.7;
      rough=.47;
      relief-=.0015*holes*detail;
      float slots=abs(fract(curve*28.+.5)-.5);
      float band=vxLine(x+3.025,.008,aa)*(1.-smoothstep(.32,.36,slots));
      float bevel=vxLine(x+3.025,.031,aa)+vxLine(x+2.57,.014,aa);
      base*=1.-.65*bevel;
      emission+=on*ice*(band*2.32+.16*exp(-abs(x+3.025)*18.));
    }
    if(vxFinish==VX_VANE && x< -2.2) {
      base*=.74+.28*smoothstep(.37,1.3,r);
      base*=1.-.56*smoothstep(1.298,1.478,r);
      rough+=.038*sin(r*43.+curve*21.);
    }
    if(x>1.48 && x<1.937 && r>1.041){
      if(vxFinish==VX_BRONZE && x>1.55 && x<1.84 && r>1.084) emission+=amber*on*(1.57+grime);
      float vents=abs(fract(curve*24.)-.5)*.283;
      float warm=exp(-24.*max(0.,vents-.074)-14.*abs(x-1.71));
      emission+=amber*on*warm*.196;
    }
    if(vxFinish==VX_GASKET && x>2.384 && r>1.1) {
      emission+=ice*on*1.54;
    }
    if(vxFinish==VX_LINER) emission*=.86+strokes*.24;
  #endif
  base*=max(.44,1.-.62*grime+.29*sand+.132*strokes*sheen);
  base=mix(base,vec3(.43,.46,.49),chips*sheen*.7);
  rough=clamp(rough+.176*grime+.134*strokes*sheen+.097*sand-.15*chips,.159,.88);
  n=vxBump(n,eye,relief*(.46+.54*sheen));
  if(vxFilm>.5) base*=vec3(.91,.92,.92);
}
