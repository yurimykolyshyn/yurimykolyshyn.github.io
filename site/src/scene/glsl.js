// Shared GLSL for the city. All colours are linear; tone mapping happens in the post chain.
export const HASH = /* glsl */ `
float h1(vec2 p){ p = fract(p * vec2(0.1031, 0.1030) + 0.137); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.31 + p.y * 3.17); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
// antialiased box: 1 between a and b, edges softened by w
float bx(float x, float a, float b, float w){ w = max(w, 1e-4); return smoothstep(a - w, a + w, x) * (1.0 - smoothstep(b - w, b + w, x)); }
vec3 neon(float s){
  s = fract(s * 7.13);
  if (s < 0.2) return vec3(0.02, 0.85, 0.91);
  if (s < 0.4) return vec3(1.0, 0.16, 0.43);
  if (s < 0.6) return vec3(1.0, 0.69, 0.0);
  if (s < 0.8) return vec3(0.62, 0.42, 1.0);
  return vec3(0.22, 1.0, 0.62);
}
`

export const FOG = /* glsl */ `
uniform vec3 uFog; uniform float uFogDen; uniform vec3 uCam;
vec3 applyFog(vec3 c, vec3 w){
  float d = length(w - uCam);
  float f = 1.0 - exp(-uFogDen * uFogDen * d * d);
  // haze glows warmer near the street
  float low = 1.0 - smoothstep(0.0, 60.0, w.y);
  vec3 fc = uFog * (1.0 + 0.6 * low) + vec3(0.016, 0.007, 0.003) * low;
  return mix(c, fc, clamp(f, 0.0, 1.0));
}
`

// Cheap night lighting for solid props: sky haze from above, sodium glow from the street, rim from the haze.
export const LIT = /* glsl */ `
vec3 litProp(vec3 alb, vec3 n, vec3 w, vec3 v){
  vec3 sky = uFog * 2.4 + vec3(0.02, 0.026, 0.034);
  float up = n.y * 0.5 + 0.5;
  vec3 L = sky * (0.5 + 1.7 * up + 0.9 * max(0.0, dot(n, vec3(0.5, 0.0, 0.86))));
  L += vec3(1.0, 0.48, 0.2) * 0.5 * exp(-max(w.y, 0.0) * 0.1) * (1.0 - 0.6 * up);
  float rim = pow(1.0 - clamp(abs(dot(n, v)), 0.0, 1.0), 3.0);
  return alb * L + sky * rim * 0.5;
}
`
