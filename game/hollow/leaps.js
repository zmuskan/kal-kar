// Things that come right up to your face. They do nothing else: you keep hold of the controls, nothing is lost, and they go.
// There is always a hush first, never one in the lobby or while you are reading, and none at all when they are switched off.
import * as THREE from 'three';
import { allows } from './settings.js';
import { ART } from './horrors.js';

export const LAST = 2.1, HUSH = .9; // seconds
export const mayLeap = s => s.level > 0 && s.creatures !== 'none' && allows(s, 'jumps');
// When. No pictures, so it can be tested by itself.
export class Leaps {
  constructor(settings, rnd = Math.random) { this.on = mayLeap(settings); this.rnd = rnd; this.span = settings.level === 2 ? [16, 34] : [28, 60]; this.wait = settings.level === 2 ? 10 : 18; this.hush = 0; this.t = null; this.count = 0; }
  // Something you did has woken one. It still waits its turn if another has just been.
  wake() { if (this.on && this.t === null && !this.hush && this.wait < this.span[0] * .75) this.wait = Math.min(this.wait, .05); }
  // Returns 'hush' when it is about to happen, 'leap' when it does, and 'gone' when it is over.
  tick(dt, { safe = false, busy = false } = {}) {
    if (!this.on) return null; if (this.t !== null) { this.t += dt; if (this.t >= LAST || busy) { this.t = null; this.wait = this.span[0] + this.rnd() * (this.span[1] - this.span[0]); return 'gone'; } return null; }
    if (safe || busy) { this.hush = 0; return null; } if (this.hush) { if ((this.hush -= dt) <= 0) { this.hush = 0; this.t = 0; this.count++; return 'leap'; } return null; } if ((this.wait -= dt) <= 0) { this.hush = HUSH; return 'hush'; } return null;
  }
}

// The Face of Regret, from the picture in public/game/hollow-faces.webp: the picture gives the skin, and this gives it depth, a jaw, wet and eyes that find you.
// The other is from the crowd of faces, screaming; it has no holes.
const FROM = [[0, 0, 1, 560, 1], [1027, 2, .2465, 500, 0]];
function painted(i, U, high) {
  const [x, y, k, line, holes] = FROM[i];
  const g = new THREE.PlaneGeometry(1.117, 1, high ? 190 : 110, high ? 170 : 96), m = new THREE.ShaderMaterial({ transparent: true, uniforms: { ...U, map: ART, from: { value: new THREE.Vector3(x, y, k) }, line0: { value: line }, holes: { value: holes } }, vertexShader: `uniform sampler2D map; uniform float uGape, uT, line0; uniform vec3 from; varying vec2 vP; varying float vD; void main(){ vP = vec2(uv.x * 1024., (1. - uv.y) * 917.); vec2 A = vec2((from.x + vP.x * from.z) / 1536., 1. - (from.y + vP.y * from.z) / 1280.); vec3 c = textureLod(map, A, 4.).rgb; float l = dot(c, vec3(.4, .4, .2)); vec2 q = vec2((vP.x - 440.) / 420., (vP.y - 440.) / 500.); float r = dot(q, q), dome = sqrt(max(0., 1. - r)); vec3 p = position;
  float line = line0 + (vP.x - 490.) * .12, low = smoothstep(line, line + 110., vP.y) * smoothstep(1.15, .7, r), high1 = smoothstep(line, line - 170., vP.y) * smoothstep(300., 0., abs(vP.x - 480.)); p.z = dome * .42 + (l - .28) * .07 * smoothstep(1.1, .8, r); p.y -= low * uGape * .13; p.z += low * uGape * .07; p.x += low * sin(uT * 5.3) * .012 * uGape; p.y += high1 * uGape * .018; p.xy += (vec2(sin(vP.y * .03 + uT * 8.), sin(vP.x * .027 - uT * 7.)) * .0022); vD = low; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
  fragmentShader: `uniform sampler2D map; uniform float uT, uGone, uGape, holes; uniform vec3 from; varying vec2 vP; varying float vD; float oh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float on(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(oh(i), oh(i + vec2(1, 0)), f.x), mix(oh(i + vec2(0, 1)), oh(i + 1.), f.x), f.y); }
vec3 at(vec2 p){ p = from.xy + p * from.z; return texture2D(map, vec2(p.x / 1536., 1. - p.y / 1280.)).rgb; } float lum(vec3 c){ return dot(c, vec3(.4, .4, .2)); }
void main(){ vec2 p = vP; if (holes > .5 && p.x > 744. && p.y < 156.) discard; p += vec2(on(p * .02 + uT * .7) - .5, on(p * .02 - uT * .6 + 5.) - .5) * 7.; vec3 c = at(clamp(p, vec2(2.), vec2(1020., 912.))); float l = lum(c), gx = lum(at(p + vec2(3., 0.))) - lum(at(p - vec2(3., 0.))), gy = lum(at(p + vec2(0., 3.))) - lum(at(p - vec2(0., 3.)));
  vec3 N = normalize(vec3(-gx * 2.4, gy * 2.4, 1.)), Ld = normalize(vec3(sin(uT * 1.9) * .6, .5 + .3 * sin(uT * 1.3), .7)); c *= .8 + .75 * max(0., dot(N, Ld)); float spec = pow(max(0., dot(N, normalize(Ld + vec3(0., 0., 1.)))), 38.) * smoothstep(.12, .4, l); c += vec3(1., .86, .74) * spec * .5;
  // It runs: thick yellow, out of some of the holes and down.
  float run = on(vec2(p.x * .045, p.y * .011 - uT * .55)), from = smoothstep(.6, .78, on(p * .013 + 3.)), pus = smoothstep(.55, .72, run) * from * smoothstep(.05, .22, l); c = mix(c, vec3(.62, .5, .2) * (.35 + l * 1.5) + spec * .7, pus * .75 * holes);
  if (holes > .5) for (int i = 0; i < 2; i++) { vec2 e = i == 0 ? vec2(218., 240.) : vec2(664., 262.); float R = i == 0 ? 38. : 50.; vec2 o = vec2(sin(floor(uT * 3.) * 5.1), sin(floor(uT * 3.) * 3.7)) * R * .1; float d = length((vP - e - o) * vec2(1., 1.06)) / R; c *= 1. - smoothstep(1., .8, d) * .8; c += vec3(.3, .08, .04) * smoothstep(.2, .0, abs(d - .56)) * .55; c += smoothstep(.13, .05, length((vP - e - o) / R + vec2(.22, .25))) * .9; }
  vec2 q = vec2((vP.x - 440.) / 450., (vP.y - 440.) / 520.); float a = smoothstep(1.35, .9, dot(q, q)); c *= smoothstep(1.3, .72, dot(q, q)); if (fract(sin(dot(floor(gl_FragCoord.xy / 3.), vec2(12.9, 78.2))) * 43758.5) < uGone) discard; gl_FragColor = vec4(c, a);\n#include <colorspace_fragment>\n}` });
  const o = new THREE.Mesh(g, m), group = new THREE.Group(); o.position.set(-.03, .53, 0); o.scale.setScalar(1.2); group.add(o); return group;
}
export class Leap {
  constructor({ high = true, holes = true, calm = false } = {}) { Object.assign(this, { high, holes, calm }); this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(58, 1, .02, 40); this.U = { uT: { value: 0 }, uGape: { value: 0 }, uGone: { value: 0 } }; this.head = new THREE.Group(); this.scene.add(this.head); this.back = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ color: '#030202', transparent: true, opacity: 0, depthWrite: false })); this.back.position.z = -6; this.scene.add(this.back); this.live = false; this.count = 0; this.faces = new Map(); }
  // Mostly the one with the holes, never the same way round twice.
  start(want) { if (!ART.value) return false; const n = this.count++, i = want ?? (this.holes ? (n % 4 === 3 ? 1 : 0) : 1); if (!this.faces.has(i)) this.faces.set(i, painted(i, this.U, this.high)); this.head.clear(); this.head.add(this.faces.get(i)); this.head.scale.x = n % 2 ? -1 : 1; this.live = true; this.from = (Math.random() - .5) * 1.4; this.which = i; this.lean = (Math.random() - .5) * .5; return true; }
  // t: seconds since it began. One quick move in, a long look, and it comes apart. The picture never flashes.
  pose(t) { const e = Math.min(1, t / (this.calm ? .5 : .2)), k = 1 - (1 - e) ** 3, on = Math.min(1, Math.max(0, t - .2) / (LAST - .2)), sh = this.calm ? 0 : .014 * Math.exp(-t * .9), near = (this.which ? 2.5 : 1.78) - .3 * on, far = this.calm ? near : 7 + (near - 7) * k; this.head.position.set((1 - k) * this.from + Math.sin(t * 41) * sh, -.53 - (1 - k) * .5 + Math.sin(t * 37) * sh, -far); this.head.rotation.set(.13 * Math.sin(t * 2.6), .3 * Math.sin(t * 1.9 + 1) * k, this.lean * k + .09 * Math.sin(t * 3.1)); this.back.material.opacity = Math.min(1, t * 6) * Math.min(1, Math.max(0, (LAST - t) / .5)); this.U.uT.value = this.calm ? 0 : t; this.U.uGape.value = this.calm ? .5 : Math.min(1, t * 2.2) * (1 + .25 * Math.sin(t * 9)); this.U.uGone.value = Math.max(this.calm ? 1 - e : 0, (t - LAST + .55) / .5); }
  draw(renderer, aspect) { if (!this.live) return; this.camera.aspect = aspect; this.camera.fov = aspect < 1 ? 66 : 50; this.camera.updateProjectionMatrix(); const auto = renderer.autoClear, sh = renderer.shadowMap.needsUpdate; renderer.autoClear = false; renderer.shadowMap.needsUpdate = false; renderer.clearDepth(); renderer.render(this.scene, this.camera); renderer.autoClear = auto; renderer.shadowMap.needsUpdate = sh; }
  stop() { this.live = false; }
  dispose() { this.live = false; this.back.geometry.dispose(); this.back.material.dispose(); for (const g of this.faces.values()) g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); this.faces.clear(); }
}
