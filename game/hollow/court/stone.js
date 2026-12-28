// What the Court is made of. One shader for black stone, bad gold, cloth, porcelain, eyes and water, and one builder that
// makes everything in it out of a few shapes. Nothing here uses the game's lights: there would be far too many.
import * as THREE from 'three';
import { ringAt, ringPoint } from '../../skin.js';

export const STONE = 0, GOLD = 1, CLOTH = 2, KING = 3, CHINA = 4, GLOW = 5, BONE = 6, FALL = 7, FLOOR = 8, HAIR = 9, EYE = 10, GEM = 11;
export const SPOTS = 7;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const light = () => ({ t: { value: 0 }, you: { value: V() }, torch: { value: 1 }, flick: { value: 1 }, dark: { value: 1 }, fog: { value: new THREE.Color('#0a0706') }, thick: { value: .012 }, high: { value: new THREE.Color('#0b1220') }, spot: { value: Array.from({ length: SPOTS }, () => new THREE.Vector4(0, -99, 0, 1)) }, tone: { value: Array.from({ length: SPOTS }, () => V()) }, row: { value: new THREE.Vector4(8, 3.4, 12, 0) }, ends: { value: new THREE.Vector2(0, 100) }, gold: { value: V(1.5, .85, .32) }, breath: { value: 0 }, shake: { value: 0 }, mirror: { value: 0 } });

const VERT = `
#include <common>
#include <skinning_pars_vertex>
attribute vec3 kind; uniform float t, breath, shake; varying vec3 vP, vN, vO, vM, vC, vK; varying float vD;
#ifdef FIGURE
attribute vec4 part, act, base; varying float vPh;
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
#endif
void main(){ vec3 transformed = position, objectNormal = normal; vO = position; vM = normal; vC = color; vK = kind;
#ifdef FIGURE
  // act: head turn, arms up, bow, phase. base: hip height, walking, nod, size of sway.
  float id = part.x, ph = act.w; vPh = ph; vec3 q = transformed - part.yzw; float a;
  if (id > .5 && id < 1.5) { a = act.x; q.xz = rot(-a) * q.xz; objectNormal.xz = rot(-a) * objectNormal.xz; q.yz = rot(base.z) * q.yz; q.xy = rot(.05 * sin(t * .5 + ph)) * q.xy; }
  else if (id > 1.5 && id < 3.5) { a = -act.y * (id < 2.5 ? 1. : .92) - .05 * sin(t * .9 + ph + id) - base.y * .35 * sin(t * 4. + ph + id * 3.14); q.yz = rot(-a) * q.yz; objectNormal.yz = rot(-a) * objectNormal.yz; }
  else if (id > 3.5 && id < 4.5) { a = .22 * sin(t * 1.4 + ph + part.y * 3.) * base.w; q.xy = rot(a) * q.xy; }
  else if (id > 4.5 && id < 5.5) { a = -act.y - .1 * sin(t * 5. + ph) * step(.05, act.y); q.yz = rot(-a) * q.yz; objectNormal.yz = rot(-a) * objectNormal.yz; }
  transformed = q + part.yzw; float up = smoothstep(base.x * .75, base.x * 1.15, transformed.y), b = act.z * up; vec3 h = transformed - vec3(0., base.x, 0.); h.yz = rot(b) * h.yz; objectNormal.yz = rot(b) * objectNormal.yz; transformed = h + vec3(0., base.x, 0.);
  transformed.x += .012 * transformed.y * sin(t * .6 + ph) * base.w; transformed.y += base.y * .05 * abs(sin(t * 4. + ph));
#endif
  if (kind.x > 1.5 && kind.x < 2.5) transformed += objectNormal * breath * .1 * sin(position.y * .5 + t * .4);
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
  vec4 w = vec4(transformed, 1.); vec3 n = objectNormal;
#ifdef USE_INSTANCING
  w = instanceMatrix * w; n = mat3(instanceMatrix) * n;
#endif
  w = modelMatrix * w; w.y += shake * .02 * sin(w.x * 3. + t * 40.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * n); vec4 v = viewMatrix * w; vD = -v.z; gl_Position = projectionMatrix * v; }`;
const FRAG = `
uniform float t, torch, flick, dark, thick, mirror; uniform vec3 you, fog, high, gold; uniform vec4 spot[${SPOTS}], row; uniform vec3 tone[${SPOTS}]; uniform vec2 ends; varying vec3 vP, vN, vO, vM, vC, vK; varying float vD;
#ifdef FIGURE
varying float vPh;
#endif
float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float seg(vec2 p, vec2 a, vec2 b){ vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }
// Writing nobody can read: a few strokes in every square, the same strokes every time.
float glyph(vec2 q){ vec2 i = floor(q), f = fract(q) - .5; float d = 9., k = h2(i); for (int n = 0; n < 3; n++) { float a = h2(i + float(n) * 7.1), b = h2(i + float(n) * 3.7 + 2.); vec2 A = vec2(floor(a * 3.) - 1., floor(fract(a * 9.) * 3.) - 1.) * .3, B = vec2(floor(b * 3.) - 1., floor(fract(b * 9.) * 3.) - 1.) * .3; d = min(d, seg(f, A, B + vec2(.001))); } if (k > .8) d = min(d, abs(length(f) - .26)); float w = fwidth(q.x) + fwidth(q.y); return smoothstep(.075 + w, .045, d) * smoothstep(.9, .3, w); }
// A long procession, cut into the wall: some kneel, some carry, some are far too tall.
float crowd(vec2 q){ vec2 i = floor(q), f = fract(q) - vec2(.5, 0.); float k = h2(i), T = .5 + .42 * k, b = fract(k * 7.), l = .13 * sin(k * 40.); float d = seg(f, vec2(0., .06), vec2(l, T * .72)) - .1 - .05 * b * (1. - f.y); d = min(d, length(f - vec2(l * 1.2, T * .9)) - .075 - .03 * b); d = min(d, seg(f, vec2(l, T * .62), vec2(l + (b > .5 ? .28 : -.26), T * (b > .7 ? 1.05 : .45))) - .025); float w = fwidth(q.x) + fwidth(q.y); return smoothstep(.02 + w, -.01, d) * smoothstep(1.2, .3, w); }
#ifdef FINE
// The way a carved or beaten thing faces, from its height; and a rough idea of the hall round it, for anything that shines.
vec3 raised(vec3 n, float h){ vec3 a = dFdx(vP), b = dFdy(vP), r = cross(b, n), s = cross(n, a); float d = dot(a, r); return normalize(abs(d) * n - sign(d) * (dFdx(h) * r + dFdy(h) * s) + 1e-9 * n); }
vec3 around(vec3 R, float soft){ vec3 e = high * (.7 + .9 * R.y) + gold * .1 * smoothstep(-.5, .1, R.y) * smoothstep(.75, .0, R.y) * (.55 + .45 * sin(atan(R.x, R.z) * 18. + R.y * 6.)) * flick; for (int s = 0; s < 5; s++) { vec3 L = spot[s].xyz - vP; float l = length(L), k = spot[s].w; e += tone[s] * pow(max(0., dot(R, L / l)), soft) * 1.6 / (1. + l * l / (k * k) * 3.); } return e; }
#endif
void main(){
  float K = floor(vK.x + .5), par = vK.y, f = vK.z, pl_ = 0.; vec3 N = normalize(vN), E = normalize(cameraPosition - vP), M = abs(vM), c = vC, add = vec3(0.); if (!gl_FrontFacing) N = -N; vec3 o = vO * f;
#ifdef FIGURE
  o += vPh;
#endif
  vec2 uv = M.y > .7 ? vO.xz : M.x > M.z ? vO.zy : vO.xy; float shine = .12, rough = 24., ink = 0., a = vn(o * .9), b = vn(o * 3.3 + 7.), g = a * .6 + b * .4;
  if (K < .5) { float crack = 1. - smoothstep(0., .035, abs(vn(o * .55 + 4.) + .35 * b - .62)); c *= .45 + .9 * g; c *= 1. - .8 * crack; shine = .35 * smoothstep(.3, .7, a) + .1; if (par > .5) { float m = par > 1.5 ? crowd(uv * f * .5) : glyph(uv * f * 1.1), m2 = par > 1.5 ? crowd((uv + vec2(.05, .07) / f) * f * .5) : glyph((uv + vec2(.035, .05) / f) * f * 1.1); c *= 1. + (m - m2) * 2.2 + m * .5; if (par > 2.5) add += vec3(1., .2, .06) * m * (.12 + .5 * smoothstep(.45, .8, vn(vec3(floor(uv * f * 1.1), t * .35)))) * flick; } }
  else if (K < 1.5) { float rot = smoothstep(.62 - par * .4, .8 - par * .3, g); c = mix(c * (.55 + .8 * b), vec3(.014, .008, .008), rot); shine = mix(1.4, .3, rot); rough = 34.; }
  else if (K < 2.5) { float weave = .8 + .2 * sin(uv.x * f * 60.) * sin(uv.y * f * 60.) * smoothstep(1., 0., fwidth(uv.x) * f * 60.); c *= (.5 + .8 * a) * weave; shine = .1; rough = 9.; if (par > .01) { vec2 w = M.y > .8 ? vO.xz * f * 1.6 : vec2(atan(vO.x, vO.z + .001) * max(.4, length(vO.xz)), vO.y) * f * 1.6; float bd = abs(fract(w.y * (.12 + par * .3) + par * 7.) - .5) * 2., m = glyph(vec2(w.x * 2., w.y) * 1.4) * step(1. - par, fract(floor(w.y * 1.4) * .37)) + smoothstep(.05, .02, abs(bd - .5)) * .7 * step(.25, par); m *= smoothstep(.3, .55, a + .25 * b); float live = .6 + .4 * sin(t * .4 + w.y * 2. + w.x * 3.); c = mix(c, vec3(.34, .22, .08) * live, clamp(m, 0., 1.) * .85); shine += m * .9; } }
  else if (K < 3.5) { // the King: old black stone, plates of cracked china, and something moving underneath
    float pl = pl_ = smoothstep(.45, .6, vn(o * .7 + 11.)), cr = 1. - smoothstep(0., .04, abs(vn(o * 1.6 + 3.) + .25 * b - .6)); vec3 st = vec3(.055, .05, .052) * (.6 + g), ch = vec3(.42, .385, .33) * (.6 + .55 * b); c = mix(st, ch, pl * .8 * (.35 + .65 * c.r)) * (.45 + .75 * c.g); c *= 1. - cr * .9; float flow = vn(vec3(o.x * 2.2, o.y * .9 - t * .13, o.z * 2.2) + vn(o * 1.7 + t * .05) * 1.4), line = 1. - smoothstep(0., .03, abs(flow - .5)); c *= 1. - line * .6 * par; add += vec3(.5, .09, .03) * line * par * .13 * (.6 + .4 * sin(t * .7 + o.y)); shine = .5; rough = 18.; ink = .12; }
  else if (K < 4.5) { float cr = 1. - smoothstep(0., .02 + .02 * par, abs(vn(o * 1.3 + 5.) + .3 * vn(o * 4.) - .66)); c *= .9 + .14 * a; c = mix(c, vec3(.02, .012, .014), cr * par); shine = .8; rough = 60.; }
  else if (K < 5.5) { add = c * par * mix(1., flick, .6); c = vec3(0.); shine = 0.; }
  else if (K < 6.5) { c *= .5 + .8 * g; ink = 1.; shine = .15; }
  else if (K < 7.5) { float s = vn(vec3(uv.x * f * 3., uv.y * f * .5 + t * par, 1.)), s2 = vn(vec3(uv.x * f * 9., uv.y * f * 1.2 + t * par * 1.7, 5.)); c *= .3 + 1.3 * s * s2 * 2.; shine = 1.2; rough = 12.; N = normalize(N + vec3(s - .5, s2 - .5, 0.) * .9); }
  else if (K < 8.5) { vec2 q = vP.xz; float tile = max(smoothstep(.47, .5, abs(fract(q.x * .25) - .5)), smoothstep(.47, .5, abs(fract(q.y * .25) - .5))); c *= .5 + .8 * a; c *= 1. - tile * .7; if (par > .5) { float m = glyph(q * .5); c = mix(c, vec3(.32, .2, .07), m * .5 * step(.7, abs(fract(q.x / 7. + .5) - .5) * 2.)); } N = normalize(N + (vec3(b, 0., vn(o * 3.3 + 31.)) - vec3(.5, 0., .5)) * .1); shine = 1.7; rough = 46.; }
  else if (K < 9.5) { c *= .4 + .9 * vn(vec3(o.x * 6., o.y * .3, o.z * 6.)); shine = .5; rough = 14.; }
  else if (K < 10.5) { shine = 2.6; rough = 90.; add = c * par; }
  else { shine = 3.; rough = 70.; add = c * .25 * (.6 + .4 * sin(t + vO.x)); c *= .3; }
#ifdef FINE
  float near = smoothstep(34., 8., vD), relief_ = 0.; if (near > 0.) {
    if (K < .5) relief_ = (b * .05 + (par > .5 ? .09 * (par > 1.5 ? crowd(uv * f * .5) : glyph(uv * f * 1.1)) : 0.)) / f;
    else if (K < 1.5) { float w = sin(uv.x * f * 9. + 2.4 * sin(uv.y * f * 5.)) * sin(uv.y * f * 9. + 2.4 * sin(uv.x * f * 5.)); relief_ = (.02 * smoothstep(-.1, .25, w) + .03 * vn(o * 7.)) / f; c *= .8 + .35 * smoothstep(-.1, .25, w); }
    else if (K < 2.5) { relief_ = (.014 * sin(uv.x * f * 60.) * sin(uv.y * f * 60.) * smoothstep(12., 3., vD) + .05 * vn(vec3(o.x * 2.6, o.y * .5, o.z * 2.6))) / f; }
    else if (K < 3.5) relief_ = (.05 * b + .02 * vn(o * 9.) + .06 * pl_) / f; else if (K < 4.5) relief_ = .008 * vn(o * 11.) / f; else if (K > 5.5 && K < 6.5) relief_ = .04 * vn(vec3(o.x * 8., o.y * 1.2, o.z * 8.)) / f; else if (K > 8.5 && K < 9.5) relief_ = .03 * vn(vec3(o.x * 14., o.y * .5, o.z * 14.)) / f;
    N = raised(N, relief_ * near); if (dot(N, E) < .02) N = normalize(N + E * .1); }
#endif
  // Lamps in two endless rows, then a handful placed by hand, then the little light you carry.
  vec3 dif = vec3(0.), spc = vec3(0.); float z = clamp(floor((vP.z - row.w) / row.z + .5) * row.z + row.w, ends.x, ends.y);
  for (int s = 0; s < 2; s++) { vec3 L = vec3(s == 0 ? row.x : -row.x, row.y, z) - vP; float l = length(L); L /= l; float at = flick / (1. + l * l * .035); dif += gold * at * max(0., dot(N, L) * .8 + .2); spc += gold * at * pow(max(0., dot(N, normalize(L + E))), rough); }
  for (int s = 0; s < ${SPOTS}; s++) { vec3 L = spot[s].xyz - vP; float l = length(L), R = spot[s].w; L /= l; float at = 1. / (1. + (l * l) / (R * R) * 6.); dif += tone[s] * at * max(0., dot(N, L) * .75 + .25); spc += tone[s] * at * pow(max(0., dot(N, normalize(L + E))), rough); }
  { vec3 L = you + vec3(0., 1.7, 0.) - vP; float l = length(L); L /= l; float at = torch / (1. + l * l * .12); dif += vec3(.9, .84, .72) * at * max(0., dot(N, L) * .7 + .3); spc += vec3(.9, .84, .72) * at * .4 * pow(max(0., dot(N, normalize(L + E))), rough); }
  dif += high * (.5 + .5 * N.y) * (1. + vP.y * .02); float edge = pow(1. - max(0., dot(N, E)), 3.); vec3 L0 = c * dif + spc * shine * .5 * (c * 2. + .04) + high * edge * .9;
#ifdef FINE
  { float fr = .06 + .94 * pow(1. - max(0., dot(N, E)), 5.); vec3 R = reflect(-E, N); if (K > .5 && K < 1.5) L0 += around(R, 14.) * c * 2.6 * min(1.4, shine); else if (K > 3.5 && K < 4.5 || K > 7.5 && K < 8.5) L0 += around(R, 30.) * fr * shine * .8; else if (K > 9.5) { L0 += around(R, 60.) * (fr + .12) * 1.6; if (K > 10.5) { float g2 = pow(max(0., dot(refract(-E, N, .5), normalize(vec3(sin(t * .3), .6, cos(t * .3))))), 6.); L0 += vC * g2 * 2.4 * flick; } } else L0 += around(R, 8.) * fr * shine * .5; }
#endif
  if (ink > 0.) { float tn = clamp(dot(L0, vec3(.4, .4, .2)) * 4.5, 0., 1.), q = vO.y * f * 9. + vn(o * 1.5) * 5. + vO.x * f * 3., w = fwidth(q), h = smoothstep(.75 - tn * .9, 1.05 - tn * .7, abs(fract(q) - .5) * 2.); L0 *= mix(1., mix(.3, 1.2, mix(h, .7, clamp(w * 1.5, 0., 1.))), ink); }
  L0 = L0 * dark + add * mix(1., dark, .9); float fd = 1. - exp(-vD * vD * thick * thick); fd = max(fd, smoothstep(26., 95., vP.y) * .85 * smoothstep(20., 60., vD)); gl_FragColor = vec4(mix(L0, fog * dark, fd), 1.); if (any(isnan(gl_FragColor))) gl_FragColor = vec4(0., 0., 0., 1.); gl_FragColor.rgb = min(gl_FragColor.rgb, 24.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export function stone(U, { figure = false, fine = false, side = THREE.FrontSide } = {}) { return new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, vertexColors: true, side, defines: { ...(figure && { FIGURE: '' }), ...(fine && { FINE: '' }) } }); }

// Shapes, gathered into one mesh. Positions are in metres where the thing stands; `f` is how fine its surface is.
export class Mason {
  constructor({ fine = 1 } = {}) { this.fine = fine; this.parts = []; this.m = new THREE.Matrix4(); this.f = .5; this.part = [0, 0, 0, 0]; this.stack = []; this.solids = []; }
  within(x, y, z, turn, f, tilt = 0, lean = 0) { const old = this.m.clone(); this.m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt, turn, lean, 'YXZ')).setPosition(x, y, z)); f(); this.m.copy(old); return this; }
  geo(kind, g, colour, m, par = 0, f = this.f) {
    const n = g.attributes.position.count, C = new THREE.Color(), p = V(); const col = new Float32Array(n * 3); if (typeof colour === 'function') for (let i = 0; i < n; i++) { p.fromBufferAttribute(g.attributes.position, i); C.set(colour(p, i)).toArray(col, i * 3); } else { C.set(colour); for (let i = 0; i < n; i++) C.toArray(col, i * 3); }
    if (m) g.applyMatrix4(m); g.applyMatrix4(this.m); this.parts.push({ pos: g.attributes.position.array, nor: g.attributes.normal.array, idx: g.index ? g.index.array : Uint32Array.from({ length: n }, (_, i) => i), col, kind, par, f, part: [...this.part], n }); g.dispose(); return this;
  }
  box(kind, x, y, z, w, h, d, c, par, f) { return this.geo(kind, new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), c, null, par, f); }
  ball(kind, x, y, z, rx, ry, rz, c, par, f, seg = 14) { return this.geo(kind, new THREE.SphereGeometry(1, Math.max(6, seg * this.fine | 0), Math.max(5, seg * .75 * this.fine | 0)).scale(rx, ry ?? rx, rz ?? rx).translate(x, y, z), c, null, par, f); }
  lathe(kind, x, y, z, line, c, seg = 18, par, f) { return this.geo(kind, new THREE.LatheGeometry(line.map(([r, h]) => new THREE.Vector2(r, h)), Math.max(5, Math.round(seg * (this.fine < 1 ? .7 : 1)))).translate(x, y, z), c, null, par, f); }
  tube(kind, pts, r, c, sides = 6, n = pts.length * 4, par, f) { const curve = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), g = new THREE.TubeGeometry(curve, Math.max(2, n * this.fine | 0), 1, sides), P = g.attributes.position, seg = sides + 1, at = V(), v = V(), N = P.count / seg; for (let j = 0; j < N; j++) { curve.getPointAt(Math.min(1, j / (N - 1)), at); const R = typeof r === 'function' ? r(j / (N - 1)) : r; for (let i = 0; i < seg; i++) { v.fromBufferAttribute(P, j * seg + i).sub(at).multiplyScalar(R).add(at); P.setXYZ(j * seg + i, v.x, v.y, v.z); } } return this.geo(kind, g, c, null, par, f); }
  // A stack of rings, as in skin.js. bump(a, v) adds to the radius.
  loft(kind, rings, c, { seg = 24, rows = rings.length * 4, bump, par, f, caps = true } = {}) { seg = Math.max(8, seg * this.fine | 0); rows = Math.max(rings.length, rows * this.fine | 0); const pos = [], idx = [], p = V(); for (let j = 0; j <= rows; j++) { const v = j / rows, r = ringAt(rings, v); for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2; ringPoint(r, a, p); if (bump) { const b = bump(a, v, r); p.x += Math.cos(a) * b; p.z += Math.sin(a) * b; } pos.push(p.x, p.y, p.z); } } const down = rings[0].y > rings.at(-1).y, tri = (a, b, d) => down ? idx.push(a, b, d) : idx.push(a, d, b); for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const k = (i + 1) % seg, A = j * seg + i, B = j * seg + k; tri(A, B, B + seg); tri(A, B + seg, A + seg); } if (caps) for (const j of [0, rows]) { const r = ringAt(rings, j / rows), at = pos.length / 3; pos.push(r.x, r.y, r.z); for (let i = 0; i < seg; i++) { const A = j * seg + i, B = j * seg + (i + 1) % seg; j ? tri(A, B, at) : tri(B, A, at); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return this.geo(kind, g, c, null, par, f); }
  // Any surface you can say in numbers: at(u, v) gives a point, u and v from 0 to 1.
  sheet(kind, at, nu, nv, c, { par, f, flip } = {}) { nu = Math.max(2, nu * this.fine | 0); nv = Math.max(2, nv * this.fine | 0); const pos = [], idx = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...at(i / nu, j / nv)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1, e = d + 1; flip ? idx.push(a, d, e, a, e, b) : idx.push(a, e, d, a, b, e); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return this.geo(kind, g, c, null, par, f); }
  // An open arch: two piers and the curve over them.
  arch(kind, x, z, w, h, t, c, par, turn = 0) { return this.within(x, 0, z, turn, () => { const R = w / 2, y = h - R * 1.25; for (const s of [-1, 1]) this.box(kind, s * (R + t / 2), 0, 0, t, y, t * 1.2, c, par); this.sheetArch(kind, R, y, t, c, par); }); }
  sheetArch(kind, R, y, t, c, par) { const n = 14, P = i => { const a = Math.PI * i / n; return [Math.cos(a), Math.pow(Math.sin(a), .8) * 1.25]; }; for (let i = 0; i < n; i++) { const [x0, y0] = P(i), [x1, y1] = P(i + 1), mx = (x0 + x1) / 2 * (R + t / 2), my = y + (y0 + y1) / 2 * (R + t / 2), dx = (x1 - x0) * (R + t), dy = (y1 - y0) * (R + t); this.within(mx, my, 0, 0, () => this.box(kind, 0, -t / 2, 0, Math.hypot(dx, dy) * 1.08, t, t * 1.2, c, par), 0, Math.atan2(dy, dx) + Math.PI); } }
  solid(x0, z0, x1, z1, y1 = 40, y0 = -2, o = {}) { this.solids.push({ x0, x1, z0, z1, y0, y1, kind: 'wall', ...o }); return this; }
  round(x, z, r, y1 = 40) { return this.solid(x - r, z - r, x + r, z + r, y1, -2, { round: true }); }
  get triangles() { return this.parts.reduce((n, p) => n + p.idx.length / 3, 0); }
  merge() { const n = this.parts.reduce((k, p) => k + p.n, 0), m = this.parts.reduce((k, p) => k + p.idx.length, 0), g = new THREE.BufferGeometry(), A = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), color: new Float32Array(n * 3), kind: new Float32Array(n * 3), part: new Float32Array(n * 4) }, idx = new Uint32Array(m); let at = 0, i0 = 0; for (const p of this.parts) { A.position.set(p.pos, at * 3); A.normal.set(p.nor, at * 3); A.color.set(p.col, at * 3); for (let i = 0; i < p.n; i++) { A.kind[(at + i) * 3] = p.kind; A.kind[(at + i) * 3 + 1] = p.par || 0; A.kind[(at + i) * 3 + 2] = p.f; A.part.set(p.part, (at + i) * 4); } for (let i = 0; i < p.idx.length; i++) idx[i0 + i] = p.idx[i] + at; at += p.n; i0 += p.idx.length; } for (const [k, a] of Object.entries(A)) g.setAttribute(k, new THREE.BufferAttribute(a, k === 'part' ? 4 : 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); this.parts = []; return g; }
  mesh(mat) { const m = new THREE.Mesh(this.merge(), mat); m.matrixAutoUpdate = false; return m; }
}
export const many = (g, mat, list) => { const m = new THREE.InstancedMesh(g, mat, list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = V(), P = V(); list.forEach((q, i) => { Q.setFromEuler(E.set(q.tilt || 0, q.turn || 0, q.lean || 0)); const s = q.s || 1; m.setMatrixAt(i, M.compose(P.set(q.x, q.y || 0, q.z), Q, S.set(s * (q.w || 1), s * (q.h || 1), s * (q.w || 1)))); }); m.frustumCulled = false; return m; };
