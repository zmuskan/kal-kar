// What happens between drawing the city and seeing it. The scene is drawn in linear light, with its depth. Then come, in this order:
// shade in the corners, mist and shafts of light, focus, glow, tone, grade, and last the faults of a real lens.
// A look is plain data, and anything left out changes nothing. The tiers decide what a device is asked to do:
//   low       no extra passes. The scene is drawn straight to the screen, and only the overlay grade is added
//   standard  shade at half size, glow, tone and grade
//   high      the same with more samples, and light shafts
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

export const TIERS = {
  low: { passes: false, samples: 0 },
  standard: { passes: true, samples: 4, ao: 8, shafts: 0, glow: 4, scale: .5 },
  high: { passes: true, samples: 4, ao: 14, shafts: 20, glow: 5, scale: .5 },
};
export const NEUTRAL = { bloom: 0, threshold: 1, exposure: 1, lift: [0, 0, 0], gamma: [1, 1, 1], gain: [1, 1, 1], saturation: 1, contrast: 1, vignette: 0, grain: 0, split: 0, focus: null, ao: 1, haze: null, shafts: null };
export const lookOf = look => ({ ...NEUTRAL, ...look });
// One look turning in to another, for a change of place that should not be a cut.
export function between(a, b, t) {
  const A = lookOf(a), B = lookOf(b), out = {}; for (const k in NEUTRAL) { const x = A[k], y = B[k]; out[k] = Array.isArray(x) ? x.map((v, i) => v + (y[i] - v) * t) : typeof x === 'number' && typeof y === 'number' ? x + (y - x) * t : t < .5 ? x : y; } return out;
}

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }';
const DEPTH = `uniform sampler2D tDepth; uniform mat4 unproject; uniform vec2 near;
float metres(float d) { return near.x * near.y / (near.y - d * (near.y - near.x)); }
vec3 viewAt(vec2 uv) { vec4 p = unproject * vec4(uv * 2. - 1., texture2D(tDepth, uv).r * 2. - 1., 1.); return p.xyz / p.w; }`;
const pass = (fragmentShader, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
const u = value => ({ value });

// Shade where light has trouble reaching: a few steps out from each point, asking how much of the sky above its surface is hidden.
const SHADE = `${DEPTH} varying vec2 vUv; uniform vec2 px; uniform float reach;
void main() {
  float d = texture2D(tDepth, vUv).r; if (d >= 1.) { gl_FragColor = vec4(1., 1., 0., 1.); return; }
  vec3 p = viewAt(vUv), a = viewAt(vUv + vec2(px.x, 0.)) - p, b = p - viewAt(vUv - vec2(px.x, 0.)), c = viewAt(vUv + vec2(0., px.y)) - p, e = p - viewAt(vUv - vec2(0., px.y));
  vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(e.z) ? c : e)); float far = -p.z, r = clamp(reach / far, px.y * 3., .16), turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2831853, sum = 0.;
  for (int i = 0; i < SAMPLES; i++) { float k = (float(i) + .5) / float(SAMPLES), t = turn + float(i) * 2.3999632; vec2 q = vUv + vec2(cos(t) * px.x / px.y, sin(t)) * r * sqrt(k); if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) continue; vec3 v = viewAt(q) - p; float l = dot(v, v); sum += max(0., dot(n, v) - .02 - far * (.004 + .012 * (1. - abs(n.z)))) / (l + .012) * smoothstep(1., 0., l / (reach * reach * 2.2)); }
  gl_FragColor = vec4(clamp(1. - sum * 1.5 / float(SAMPLES) * .62, 0., 1.), min(far / 200., 1.), 0., 1.);
}`;
// Smooths the shade without letting it cross an edge.
const SOFTEN = `varying vec2 vUv; uniform sampler2D tMap; uniform vec2 step1;
void main() { vec2 c = texture2D(tMap, vUv).rg; float s = c.r, w = 1.; for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 q = texture2D(tMap, vUv + step1 * float(i)).rg; float k = exp(-float(i * i) * .14) * max(0., 1. - abs(q.g - c.g) / (c.g * .06 + .0004)); s += q.r * k; w += k; } gl_FragColor = vec4(s / w, c.g, 0., 1.); }`;
// Glow: what is brighter than white, then smaller and softer copies of it, added back up.
// One pixel that came out as infinity or as no number at all would spread in to a halo, so it is caught first.
const SAFE = 'vec3 safe(vec3 c) { return any(isnan(c)) ? vec3(0.) : min(c, vec3(64.)); }';
const BRIGHT = `${SAFE} varying vec2 vUv; uniform sampler2D tMap; uniform vec2 px; uniform float threshold;
vec3 pick(vec2 o) { vec3 c = min(safe(texture2D(tMap, vUv + o * px).rgb), vec3(24.)); float l = max(c.r, max(c.g, c.b)), s = clamp(l - threshold * .7, 0., threshold * .6); s = s * s / (threshold * 1.2 + 1e-4); return c * max(s, l - threshold) / max(l, 1e-4); }
void main() { vec3 a = pick(vec2(-1., -1.)), b = pick(vec2(1., -1.)), c = pick(vec2(-1., 1.)), d = pick(vec2(1., 1.)); vec4 w = 1. / (1. + vec4(max(a.r, a.g), max(b.r, b.g), max(c.r, c.g), max(d.r, d.g))); gl_FragColor = vec4((a * w.x + b * w.y + c * w.z + d * w.w) / dot(w, vec4(1.)), 1.); }`;
const DOWN = `varying vec2 vUv; uniform sampler2D tMap; uniform vec2 px; void main() { vec3 c = texture2D(tMap, vUv).rgb * 4.; for (int i = 0; i < 4; i++) c += texture2D(tMap, vUv + vec2(i < 2 ? -1. : 1., i == 0 || i == 2 ? -1. : 1.) * px).rgb; gl_FragColor = vec4(c / 8., 1.); }`;
const UP = `varying vec2 vUv; uniform sampler2D tMap, tOwn; uniform vec2 px; uniform float mixIn; void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += texture2D(tMap, vUv + vec2(i < 2 ? -1. : 1., i == 0 || i == 2 ? -1. : 1.) * px).rgb * 2.; for (int i = 0; i < 4; i++) c += texture2D(tMap, vUv + vec2(i == 0 ? -2. : i == 1 ? 2. : 0., i == 2 ? -2. : i == 3 ? 2. : 0.) * px).rgb; gl_FragColor = vec4(mix(texture2D(tOwn, vUv).rgb, c / 12., mixIn), 1.); }`;
// Light shafts: from each point, look back towards the sun and count how much open sky is on the way.
const SHAFTS = `varying vec2 vUv; uniform sampler2D tDepth; uniform vec2 sun; uniform float aspect;
void main() { vec2 to = (sun - vUv) * .82 / float(SAMPLES), q = vUv + to * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); float s = 0., w = 1.; for (int i = 0; i < SAMPLES; i++) { s += step(.99999, texture2D(tDepth, clamp(q, 0., 1.)).r) * w; w *= .94; q += to; } vec2 e = (sun - vUv) * vec2(aspect, 1.); gl_FragColor = vec4(vec3(s / float(SAMPLES) * exp(-dot(e, e) * 1.7)), 1.); }`;

const LAST = `${DEPTH} ${SAFE} varying vec2 vUv; uniform sampler2D tMap, tShade, tGlow, tShafts; uniform mat4 toWorld; uniform vec2 px; uniform vec3 lift, gamma, gain, hazeColour, shaftColour, eye; uniform float ao, bloom, saturation, contrast, vignette, grain, split, focus, hazeAmount, hazeHeight, shafts, time;
#include <common>
#include <tonemapping_pars_fragment>
vec3 scene(vec2 uv) {
#if defined(FOCUS)
  float f = metres(texture2D(tDepth, uv).r), r = clamp(abs(f - focus) / max(f, .1) - .12, 0., 1.) * 9.; if (r > .3) { vec3 s = safe(texture2D(tMap, uv).rgb); float w = 1.; for (int i = 0; i < 22; i++) { float a = float(i) * 2.3999632, k = sqrt((float(i) + .5) / 22.); vec2 q = uv + vec2(cos(a), sin(a)) * k * r * px; float g = metres(texture2D(tDepth, q).r), ok = g > f - .3 || abs(g - focus) > .35 * focus ? 1. : .05; s += min(safe(texture2D(tMap, q).rgb), vec3(6.)) * ok; w += ok; } return s / w; }
#endif
  return safe(texture2D(tMap, uv).rgb);
}
void main() {
  vec2 e = vUv - .5; float edge = dot(e, e); vec3 c = scene(vUv);
  if (split > 0.) { vec2 o = e * split * .035 * (.3 + edge * 3.); c.r = scene(vUv + o).r; c.b = scene(vUv - o).b; }
  float d = texture2D(tDepth, vUv).r;
#if defined(SHADED)
  float sky = step(1., d), shade = mix(texture2D(tShade, vUv).r, 1., sky); shade = mix(1., shade, ao * (1. - smoothstep(30., 70., metres(d)))); float lum = dot(c, vec3(.2126, .7152, .0722)); c *= mix(vec3(shade), vec3(1.), smoothstep(1.2, 3.5, lum)); 
#endif
  if (hazeAmount > 0. && d < 1.) { vec3 v = viewAt(vUv); vec3 w = (toWorld * vec4(v, 1.)).xyz; float l = length(v), dy = w.y - eye.y, h = hazeHeight, t = abs(dy) < .01 ? exp(-max(eye.y, 0.) / h) * l : l * h * (exp(-max(eye.y, 0.) / h) - exp(-max(w.y, 0.) / h)) / dy; c = mix(c, hazeColour, clamp(1. - exp(-hazeAmount * max(t, 0.)), 0., .85)); }
#if defined(SHINING)
  c += shaftColour * texture2D(tShafts, vUv).r * shafts;
#endif
#if defined(GLOWING)
  c += texture2D(tGlow, vUv).rgb * bloom;
#endif
  c = CustomToneMapping(c);
  c = pow(max(c * gain + lift * (1. - c), 0.), 1. / gamma); float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, saturation); c = (c - .18) * contrast + .18;
  c *= 1. - vignette * smoothstep(.12, .62, edge * 1.35);
  gl_FragColor = linearToOutputTexel(vec4(clamp(c, 0., 1.), 1.));
  float g = fract(sin(dot(gl_FragCoord.xy + fract(time) * 91.7, vec2(12.9898, 78.233))) * 43758.5453) - .5; gl_FragColor.rgb += g * (grain * .11 * (1. - .6 * l) + .0039); // the last part only hides bands in the sky
}`;

export class Film {
  constructor(renderer, { tier = 'standard' } = {}) {
    this.r = renderer; this.tier = tier; this.t = 0; this.size = new THREE.Vector2(); this.quad = new FullScreenQuad(); this.sunAt = new THREE.Vector3(); this.failed = false;
    if (TIERS[tier].passes && !renderer.extensions.has('EXT_color_buffer_float') && !renderer.extensions.has('EXT_color_buffer_half_float')) this.tier = 'low';
  }
  get on() { return TIERS[this.tier].passes && !this.failed; }
  #target(w, h, o = {}) { const t = new THREE.WebGLRenderTarget(Math.max(2, Math.round(w)), Math.max(2, Math.round(h)), { type: THREE.HalfFloatType, depthBuffer: false, ...o }); t.texture.generateMipmaps = false; return t; }
  // Everything is made again when the window changes, and the old things are given back.
  #make(w, h) {
    this.#drop(); const T = TIERS[this.tier], depth = new THREE.DepthTexture(w, h, THREE.UnsignedIntType), H = [w * T.scale, h * T.scale]; depth.minFilter = depth.magFilter = THREE.NearestFilter;
    this.main = this.#target(w, h, { depthBuffer: true, depthTexture: depth, samples: T.samples }); this.shadeA = this.#target(...H); this.shadeB = this.#target(...H); if (T.shafts) this.shaft = this.#target(w / 4, h / 4);
    this.glow = Array.from({ length: T.glow }, (_, i) => this.#target(w / 2 ** (i + 1), h / 2 ** (i + 1))); this.back = this.glow.slice(0, -1).map(g => this.#target(g.width, g.height)); this.w = w; this.h = h;
    if (!this.m) {
      const cam = this.cam = { tDepth: u(null), unproject: u(new THREE.Matrix4()), near: u(new THREE.Vector2()) };
      this.m = { shade: pass(SHADE, { ...cam, px: u(new THREE.Vector2()), reach: u(.55) }, { SAMPLES: T.ao }), soften: pass(SOFTEN, { tMap: u(null), step1: u(new THREE.Vector2()) }), bright: pass(BRIGHT, { tMap: u(null), px: u(new THREE.Vector2()), threshold: u(1) }), down: pass(DOWN, { tMap: u(null), px: u(new THREE.Vector2()) }), up: pass(UP, { tMap: u(null), tOwn: u(null), px: u(new THREE.Vector2()), mixIn: u(.6) }), shafts: pass(SHAFTS, { tDepth: cam.tDepth, sun: u(new THREE.Vector2()), aspect: u(1) }, { SAMPLES: Math.max(1, T.shafts) }) };
      const last = { ...cam, toneMappingExposure: u(1), tMap: u(null), tShade: u(null), tGlow: u(null), tShafts: u(null), toWorld: u(new THREE.Matrix4()), px: u(new THREE.Vector2()), eye: u(new THREE.Vector3()), shaftColour: u(new THREE.Vector3(1, .8, .55)), hazeColour: u(new THREE.Vector3()) }; for (const k of ['lift', 'gamma', 'gain']) last[k] = u(new THREE.Vector3()); for (const k of ['ao', 'bloom', 'saturation', 'contrast', 'vignette', 'grain', 'split', 'focus', 'hazeAmount', 'hazeHeight', 'shafts', 'time']) last[k] = u(0);
      this.last = last; this.kinds = new Map();
    }
  }
  // One finished shader for each set of effects in use, so that nothing is paid for that is not seen.
  #finish(flags) { const k = flags.join(); if (!this.kinds.has(k)) this.kinds.set(k, pass(LAST, this.last, Object.fromEntries(flags.map(f => [f, 1])))); return this.kinds.get(k); }
  #draw(m, to) { this.r.setRenderTarget(to); this.quad.material = m; this.quad.render(this.r); }
  #drop() { for (const t of [this.main, this.shadeA, this.shadeB, this.shaft, ...(this.glow || []), ...(this.back || [])]) { t?.depthTexture?.dispose(); t?.dispose(); } this.main = null; this.shaft = null; }
  setTier(tier) { if (tier === this.tier) return; this.dispose(); this.tier = tier; }
  render(scene, camera, look = {}, dt = 1 / 60) {
    const r = this.r; if (!this.on) return r.render(scene, camera);
    const L = lookOf(look), was = r.getRenderTarget(), size = r.getDrawingBufferSize(this.size), T = TIERS[this.tier]; if (!this.main || size.x !== this.w || size.y !== this.h) this.#make(size.x, size.y); this.t = (this.t + dt) % 100;
    r.setRenderTarget(this.main); r.render(scene, camera); const m = this.m, F = this.last, C = this.cam, auto = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false;
    C.tDepth.value = this.main.depthTexture; C.unproject.value.copy(camera.projectionMatrixInverse); C.near.value.set(camera.near, camera.far); const flags = [];
    if (L.ao > 0) { m.shade.uniforms.px.value.set(1 / this.shadeA.width, 1 / this.shadeA.height); this.#draw(m.shade, this.shadeA); m.soften.uniforms.tMap.value = this.shadeA.texture; m.soften.uniforms.step1.value.set(1 / this.shadeA.width, 0); this.#draw(m.soften, this.shadeB); m.soften.uniforms.tMap.value = this.shadeB.texture; m.soften.uniforms.step1.value.set(0, 1 / this.shadeA.height); this.#draw(m.soften, this.shadeA); F.tShade.value = this.shadeA.texture; flags.push('SHADED'); }
    if (L.bloom > 0) {
      m.bright.uniforms.tMap.value = this.main.texture; m.bright.uniforms.px.value.set(1 / this.w, 1 / this.h); m.bright.uniforms.threshold.value = L.threshold / Math.max(.05, r.toneMappingExposure * L.exposure); this.#draw(m.bright, this.glow[0]);
      for (let i = 1; i < this.glow.length; i++) { const a = this.glow[i - 1]; m.down.uniforms.tMap.value = a.texture; m.down.uniforms.px.value.set(1 / a.width, 1 / a.height); this.#draw(m.down, this.glow[i]); }
      let from = this.glow.at(-1); for (let i = this.back.length - 1; i >= 0; i--) { m.up.uniforms.tMap.value = from.texture; m.up.uniforms.tOwn.value = this.glow[i].texture; m.up.uniforms.px.value.set(.5 / from.width, .5 / from.height); this.#draw(m.up, this.back[i]); from = this.back[i]; } F.tGlow.value = from.texture; flags.push('GLOWING');
    }
    if (T.shafts && L.shafts?.amount > 0) { const s = this.sunAt.fromArray(L.shafts.sun).multiplyScalar(300).add(camera.position), ahead = s.clone().sub(camera.position).dot(camera.getWorldDirection(new THREE.Vector3())) > 0; s.project(camera); const near = ahead ? 1 - THREE.MathUtils.smoothstep(Math.max(Math.abs(s.x), Math.abs(s.y)), 1.1, 1.9) : 0; if (near > .01) { m.shafts.uniforms.sun.value.set(s.x * .5 + .5, s.y * .5 + .5); m.shafts.uniforms.aspect.value = camera.aspect; this.#draw(m.shafts, this.shaft); F.tShafts.value = this.shaft.texture; F.shafts.value = L.shafts.amount * near; F.shaftColour.value.fromArray(L.shafts.colour || [1, .8, .55]); flags.push('SHINING'); } }
    if (L.focus > 0) { F.focus.value = L.focus; flags.push('FOCUS'); }
    for (const k of ['lift', 'gamma', 'gain']) F[k].value.fromArray(L[k]); for (const k of ['ao', 'bloom', 'saturation', 'contrast', 'vignette', 'grain', 'split']) F[k].value = L[k]; F.time.value = this.t; F.px.value.set(1 / this.w, 1 / this.h); F.tMap.value = this.main.texture; F.toWorld.value.copy(camera.matrixWorld); F.eye.value.copy(camera.position);
    F.hazeAmount.value = L.haze?.amount || 0; F.hazeHeight.value = L.haze?.height || 3; if (L.haze) F.hazeColour.value.fromArray(L.haze.colour); F.toneMappingExposure.value = r.toneMappingExposure * L.exposure;
    this.#draw(this.#finish(flags), was); r.shadowMap.needsUpdate = auto; r.setRenderTarget(was);
  }
  // Gets every shader ready for the kind of picture it will really be drawn in to, so that the first steps don't stutter.
  async ready(scene, camera) { const r = this.r, was = r.getRenderTarget(); if (this.on) { const s = r.getDrawingBufferSize(this.size); if (!this.main) this.#make(s.x, s.y); r.setRenderTarget(this.main); } const made = r.compileAsync(scene, camera); r.setRenderTarget(was); await made; }
  dispose() { this.#drop(); for (const m of Object.values(this.m || {})) m.dispose(); for (const m of this.kinds?.values() || []) m.dispose(); this.m = null; this.w = this.h = 0; }
}
