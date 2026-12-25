uniform sampler2D bays;
uniform float clock;
varying vec2 screen;
varying vec3 direction;

vec3 randomCell(vec2 xy){
  vec3 a=fract(xy.xyx*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yxz+33.33);
  return fract((a.xxy+a.yxx)*a.zyx);
}

float dust(vec2 p, float scale) {
  p*=scale;
  p+=clock*vec2(.18,-.053);
  vec2 cell=floor(p);
  vec3 rnd=randomCell(cell);
  vec2 uv=fract(p)-.18-.64*rnd.xy;
  float r2=dot(uv,uv);
  return smoothstep(.68,1.,rnd.z)*(.45*exp(-r2*1340.)+.065*exp(-r2*51.));
}

float cloud(vec2 uv){
  vec2 p=floor(uv);
  vec2 f=fract(uv);
  f=f*f*(3.-2.*f);
  return mix(mix(randomCell(p).z,randomCell(p+vec2(1.,0.)).z,f.x),
             mix(randomCell(p+vec2(0.,1.)).z,randomCell(p+1.).z,f.x),f.y);
}

void main(){
  vec3 dir=normalize(direction);
  float azimuth=atan(dir.x,-dir.z);
  vec2 uv=vec2(azimuth/6.283185+.421, .5+.723*dir.y/length(dir.xz));
  vec2 p=screen-.5;
  vec3 room=texture2D(bays,uv).rgb;
  vec3 color=room*vec3(.215,.221,.21);
  color+=max(room-.43,vec3(0.))*vec3(1.37,1.44,1.12);
  color=mix(vec3(dot(color,vec3(.26,.67,.07))),color,.81);
  float shaft=exp(-pow(abs((p.x-.048)-.61*p.y)*4.35,2.));
  float steam=exp(-3.6*dot(p,p)-5.2*p.y*p.y);
  color+=vec3(.018,.039,.052)*steam*(.56+.94*shaft);
  color+=vec3(.008,.017,.03)*shaft*smoothstep(.25,1.,screen.y);
  #ifndef LITE
    vec2 air=vec2(azimuth,dir.y);
    vec2 uvMist=air*vec2(4.7,8.3)-clock*vec2(.05,.01);
    float swirl=cloud(uvMist)+.53*cloud(uvMist*2.05)+.24*cloud(uvMist*5.1);
    float fog=exp(-16.*pow(abs(dir.y+.089),2.))*(.46+shaft);
    color+=vec3(.011,.028,.036)*swirl*swirl*fog;
    float rays=cloud(vec2((dir.x-.48*dir.y)*36.,.45))*smoothstep(-.18,.36,dir.y);
    color+=vec3(.023,.052,.081)*rays*shaft*swirl;
    float motes=dust(air,18.)+.4*dust(air,43.);
    color+=motes*vec3(.18,.28,.31)*(.21+shaft*.63);
  #endif
  color*=1.-.48*smoothstep(.03,.5,dot(p,p));
  gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
