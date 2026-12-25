uniform sampler2D beauty;
uniform sampler2D glow[5];
uniform sampler2D glints;
uniform vec2 viewport;
varying vec2 screen;

void main(){
  vec2 p=screen-.5;
  vec2 spread=p*dot(p,p)*1.5/viewport;
  vec3 c=texture2D(beauty,screen).rgb;
  c.r=texture2D(beauty,screen+spread).r;
  c.b=texture2D(beauty,screen-spread).b;
  vec3 veil=texture2D(glow[0],screen).rgb*.048
           +texture2D(glow[1],screen).rgb*.062
           +texture2D(glow[2],screen).rgb*.082
           +texture2D(glow[3],screen).rgb*.102
           +texture2D(glow[4],screen).rgb*.124;
  vec3 streak=texture2D(glints,screen).rgb;
  c+=veil+streak*vec3(.12,.187,.278);
  c*=1.-.61*smoothstep(.033,.55,dot(p,p));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  vec3 color=gl_FragColor.rgb;
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  gl_FragColor.rgb=color+vec3(.008,.014,.021)*(1.-color)+grain*.015;
}
