varying vec3 tint;
varying float haze;
void main() {
  vec2 p = gl_PointCoord * 2. - 1.;
  float r = dot(p,p);
  if (r > 1.) discard;
  float glow = exp(-r * (haze > .5 ? 4.5 : 3.)) - .01;
  gl_FragColor = vec4(tint * glow, 1.);
}
