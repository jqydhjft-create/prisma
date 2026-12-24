uniform float time;
uniform float exposure;
uniform float scale;
uniform vec2 viewport;
uniform vec3 force;
varying vec3 tint;
varying float haze;

const float TAU = 6.2831853;

mat2 rotate(float a) {
  return mat2(cos(a), sin(a), -sin(a), cos(a));
}

void main() {
  // One random seed per particle. Compress a rotating sheet into spiral filaments.
  float seed = position.x;
  float star = position.y;
  float phase = position.z;
  float group = floor(star * 96.);
  float band = fract(group * .61803399);
  float arm = floor(band * 3.);
  float travel = fract(seed - time * (.022 + .007 * band));
  float f = .5 - .5 * cos(travel * TAU);
  float ripple = TAU * (band * 3. - arm);
  float relative = phase * 2. - 1.;
  float jitter = relative * relative * relative;
  float angle = arm * TAU / 3. + .58 * sin(ripple) + 5.2 * sqrt(f)
              + .19 * sin(9. * f + .7 * time + ripple) + time * .13;
  float wave = angle * 2. - f * 5. + .38 * time;
  float radius = .34 + 1.27 * f + .07 * sin(ripple * 2. + f * 10. + time * .37)
               + .055 * cos(wave * 2. + ripple) + (.065 + .20 * f) * jitter;
  float z = .093 * sin(wave + ripple * .32) + .06 * sin(f * 21. - ripple + time * .5)
          + .065 * jitter + .022 * sin(group * 197.2);
  vec3 p = vec3(radius * vec2(cos(angle), sin(angle)), z);
  p.yz = rotate(.91 + .1 * sin(.36 * time)) * p.yz;
  p.xy = rotate(.38) * p.xy;

  // Perspective projection, in units of the shorter side.
  float depth = 4.5 / (5. - p.z);
  vec2 q = p.xy * depth;
  vec3 ice = vec3(.13, .43, 1.);
  vec3 violet = vec3(.45, .093, 1.);
  vec3 rose = vec3(1., .20, .44);
  float hue = sin(2. * angle + .94 * radius + 1.6 * band - .28 * time);
  tint = mix(ice, violet, smoothstep(-.6,.55,hue));
  tint = mix(tint, rose, smoothstep(.58,1.,hue) * (.28 + .72 * (1.-f)));
  tint = mix(tint,vec3(1.,.58,.26),smoothstep(.8,.98,band) * (1.-f));
  tint = mix(tint,vec3(1.),.035 + .26 * pow(phase,18.));
  tint *= (.53 + .55 * band) * (1. - smoothstep(.54,1.,f) * .95);
  float shine = fract(star * 96.);
  haze = step(.93, shine);
  float size = (1.15 + 1.2 * phase + 2.7 * pow(shine,16.)) * depth;
  if (haze > .5) {
    size = 22. + 33. * phase;
    tint *= .032;
  } else {
    tint *= .34 + pow(shine,14.) * 5.;
  }

  // A sparse star field in the same point batch.
  if (group < 5.) {
    q = (position.xz * 2. - 1.) * vec2(2.7, 2.1);
    haze = 0.;
    float flare = pow(shine,15.);
    size = 1. + 4. * flare;
    tint = mix(ice,vec3(1.),phase) * (.16 + flare * 1.6) * (.68+.32*sin(phase*100.+time));
  }

  // force.xy is the pointer, force.z encodes the sign and eased magnitude.
  vec2 delta = force.xy - q;
  float weight = force.z * exp(-5. * dot(delta,delta));
  q += weight * rotate(-.45) * delta;
  tint += .62 * abs(weight) * tint.bgr;
  // Avoid clipping in dense clouds and when points hit the one pixel minimum.
  tint *= exposure * clamp(scale / 490., .46, 1.);
  gl_Position = vec4((q * scale) / viewport, 0., 1.);
  gl_PointSize = max(1.,size * scale / 715.);
}
