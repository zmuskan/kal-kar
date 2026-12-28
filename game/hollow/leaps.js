// Things that come right up to your face. They do nothing else: you keep hold of the controls, nothing is lost, and they go.
// There is always a hush first, never one in the lobby or while you are reading, and none at all when they are switched off.
import * as THREE from 'three';
import { allows } from './settings.js';
import { ART } from './horrors.js';

export const LAST = 3.5, HUSH = .9; // seconds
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
  fragmentShader: `uniform sampler2D map; uniform float uT, uGone, uGape, holes, uLit; uniform vec3 from; varying vec2 vP; varying float vD; float oh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float on(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(oh(i), oh(i + vec2(1, 0)), f.x), mix(oh(i + vec2(0, 1)), oh(i + 1.), f.x), f.y); }
vec3 at(vec2 p){ p = from.xy + p * from.z; return texture2D(map, vec2(p.x / 1536., 1. - p.y / 1280.)).rgb; } float lum(vec3 c){ return dot(c, vec3(.4, .4, .2)); }
void main(){ vec2 p = vP; if (holes > .5 && p.x > 744. && p.y < 156.) discard; p += vec2(on(p * .02 + uT * .7) - .5, on(p * .02 - uT * .6 + 5.) - .5) * 7.; vec3 c = at(clamp(p, vec2(2.), vec2(1020., 912.))); float l = lum(c), gx = lum(at(p + vec2(3., 0.))) - lum(at(p - vec2(3., 0.))), gy = lum(at(p + vec2(0., 3.))) - lum(at(p - vec2(0., 3.)));
  vec3 N = normalize(vec3(-gx * 2.4, gy * 2.4, 1.)), Ld = normalize(vec3(sin(uT * 1.9) * .6, .5 + .3 * sin(uT * 1.3), .7)); c *= .8 + .75 * max(0., dot(N, Ld)); float spec = pow(max(0., dot(N, normalize(Ld + vec3(0., 0., 1.)))), 38.) * smoothstep(.12, .4, l); c += vec3(1., .86, .74) * spec * .5;
  // It runs: thick yellow, out of some of the holes and down.
  float run = on(vec2(p.x * .045, p.y * .011 - uT * .55)), from = smoothstep(.6, .78, on(p * .013 + 3.)), pus = smoothstep(.55, .72, run) * from * smoothstep(.05, .22, l); c = mix(c, vec3(.62, .5, .2) * (.35 + l * 1.5) + spec * .7, pus * .75 * holes);
  if (holes > .5) for (int i = 0; i < 2; i++) { vec2 e = i == 0 ? vec2(218., 240.) : vec2(664., 262.); float R = i == 0 ? 38. : 50.; vec2 o = vec2(sin(floor(uT * 3.) * 5.1), sin(floor(uT * 3.) * 3.7)) * R * .1; float d = length((vP - e - o) * vec2(1., 1.06)) / R; c *= 1. - smoothstep(1., .8, d) * .8; c += vec3(.3, .08, .04) * smoothstep(.2, .0, abs(d - .56)) * .55; c += smoothstep(.13, .05, length((vP - e - o) / R + vec2(.22, .25))) * .9; }
  vec2 q = vec2((vP.x - 440.) / 450., (vP.y - 440.) / 520.); float a = smoothstep(1.35, .9, dot(q, q)); c *= smoothstep(1.3, .72, dot(q, q)); if (fract(sin(dot(floor(gl_FragCoord.xy / 3.), vec2(12.9, 78.2))) * 43758.5) < uGone) discard; gl_FragColor = vec4(c * uLit, a);\n#include <colorspace_fragment>\n}` });
  const o = new THREE.Mesh(g, m), group = new THREE.Group(); o.position.set(-.03, .53, 0); o.scale.setScalar(1.2); group.add(o); return group;
}
// How each one is staged. It is never just there: something is seen first, far off or at the edge or overhead, and then there is a wait.
// `hit` is the moment it arrives, which is also when it is heard.
export const ACTS = { far: { hit: 1.25 }, edge: { hit: 1.7 }, above: { hit: 1.95 } }, ORDER = ['far', 'edge', 'above'];
const smooth = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
// A hand that comes round the edge of what you can see. Three joints to a finger, too long.
function hand(mat, nail) {
  const g = new THREE.Group(), fingers = []; const palm = new THREE.Mesh(new THREE.SphereGeometry(.1, 18, 12).scale(.62, 1.05, .34), mat); palm.position.y = -.08; g.add(palm);
  for (let i = 0; i < 5; i++) { const thumb = i === 4, len = thumb ? .085 : [.105, .125, .118, .09][i], r = thumb ? .017 : .0145; let at = new THREE.Group(); at.position.set(thumb ? .055 : -.045 + i * .031, thumb ? -.09 : .01, 0); at.rotation.z = thumb ? -.9 : .16 - i * .1; g.add(at); const joints = [at]; for (let k = 0; k < 3; k++) { const l = len * (1 - k * .14), m = new THREE.Mesh(new THREE.CapsuleGeometry(r * (1 - k * .16), l, 4, 10).translate(0, l / 2, 0), mat), n = new THREE.Mesh(new THREE.SphereGeometry(r * (1.22 - k * .15), 10, 8), mat); at.add(m, n); if (k < 2) { const q = new THREE.Group(); q.position.y = l; at.add(q); joints.push(q); at = q; } else { const c = new THREE.Mesh(new THREE.ConeGeometry(r * .62, .05, 8).translate(0, l + .024, 0), nail); at.add(c); } } fingers.push(joints); }
  g.userData.curl = k => fingers.forEach((J, i) => J.forEach((j, n) => { j.rotation.x = -k * (n ? .85 : .5) * (1 + .12 * Math.sin(i * 2.1)); })); return g;
}
export class Leap {
  constructor({ high = true, holes = true, calm = false } = {}) {
    Object.assign(this, { high, holes, calm }); this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(58, 1, .02, 40); this.U = { uT: { value: 0 }, uGape: { value: 0 }, uGone: { value: 0 }, uLit: { value: 1 } }; this.head = new THREE.Group(); this.scene.add(this.head); this.live = false; this.count = 0; this.faces = new Map(); this.act = 'far';
    // The dark closes in from the edges, so that the room can still be seen behind it.
    this.back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { k: { value: 0 }, at: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 q; void main(){ q = position.xy; gl_Position = vec4(position.xy, 1., 1.); }', fragmentShader: 'uniform float k; uniform vec2 at; varying vec2 q; void main(){ float d = length((q - at) * vec2(.8, .7)); gl_FragColor = vec4(.008, .005, .006, k * mix(.62, .97, smoothstep(.15, 1.1, d))); }' })); this.back.frustumCulled = false; this.back.renderOrder = -1; this.scene.add(this.back);
    const skin = new THREE.MeshStandardMaterial({ color: '#8b7768', roughness: .46 }), nail = new THREE.MeshStandardMaterial({ color: '#1d1512', roughness: .3 }); this.kit = [skin, nail]; this.hands = [hand(skin, nail), hand(skin, nail)]; this.hands[1].scale.x = -1; this.scene.add(...this.hands); this.warm = new THREE.PointLight('#ffb27a', 0, 8, 1.6); this.warm.position.set(-.7, -.5, .3); this.cold = new THREE.PointLight('#7f9cc8', 0, 8, 1.6); this.cold.position.set(1.2, 1.1, -.9); this.scene.add(this.warm, this.cold);
  }
  get hit() { return this.calm ? 0 : ACTS[this.act].hit; }
  // Mostly the one with the holes, never the same way round twice, and never staged the same way twice running.
  start(want, act) { if (!ART.value) return false; const n = this.count++, i = want ?? (this.holes ? (n % 4 === 3 ? 1 : 0) : 1); if (!this.faces.has(i)) this.faces.set(i, painted(i, this.U, this.high)); this.head.clear(); this.head.add(this.faces.get(i)); this.side = n % 2 ? -1 : 1; this.head.scale.x = this.side; this.live = true; this.act = act || ORDER[n % 3]; this.which = i; this.lean = (Math.random() - .5) * .4; return true; }
  // t: seconds since it began. Something seen, a wait, one quick move, a long look, and it comes apart. The picture never flashes.
  pose(t) {
    const act = this.act, hit = this.hit, near = (this.which ? 2.5 : 1.78) * (this.camera.aspect < 1 ? 1.22 : 1), s = this.side, H = this.head, a = Math.max(0, t - hit), quick = this.calm ? 1 : 1 - (1 - Math.min(1, a / .16)) ** 3, k = t < hit ? 0 : quick, shake = this.calm ? 0 : .016 * Math.exp(-a * 1.1) * (t >= hit), jx = Math.sin(t * 41) * shake, jy = Math.sin(t * 37) * shake, mix = (p, q) => p + (q - p) * k, hold = -.12 * smooth(0, 1.6, a); let lit = 1, dark = smooth(0, .5, t);
    this.hands.forEach(h => { h.visible = false; }); H.visible = true; let x = 0, y = -.53, z = -(near + hold), rx = .13 * Math.sin(t * 2.6), ry = .22 * Math.sin(t * 1.9 + 1), rz = this.lean + .07 * Math.sin(t * 3.1);
    if (this.calm) lit = smooth(0, .8, t);
    else if (act === 'far') { // at the far end, with its back half to you; it finds you; then it is here
      const look = smooth(.45, .95, t), step = Math.floor(Math.min(1, t / 1.1) * 3) / 3; x = mix(s * .9 * (1 - step * .5), 0); y = mix(-.35, y); z = mix(-7.6 + step * 1.3, z); ry = mix(s * (1.15 - look * 1.05), ry); rx = mix(.45 - look * .4, rx); rz = mix(s * look * .5, rz); lit = mix(.16 + .3 * look, 1); }
    else if (act === 'edge') { // fingers round the edge first, one hand and then the other, and then who they belong to
      const come = smooth(.7, 1.45, t), w = Math.tan(this.camera.fov * Math.PI / 360) * this.camera.aspect; x = mix(s * (w * 2.1 + 1.5 - come * 1.37), s * .12); y = mix(-.5, y); z = mix(-2.1, z); rz = mix(s * (.5 - come * .16), rz); ry = mix(-s * .55, ry); lit = mix(.3 + .35 * come, 1); this.hands.forEach((h, i) => { h.visible = true; const u = smooth(.1 + i * .3, .5 + i * .3, t), g = smooth(1.35, 1.7, t); h.position.set(s * (w * .82 + .2 - u * .2), (i ? -.24 : .16) + jy, -.8 + k * .1); h.rotation.set(.1, -s * .5, s * (1.35 + i * .12) - s * k * .2); h.userData.curl(.55 + .4 * Math.sin(t * 3 + i) * (1 - g) * .3 + g * .5); }); }
    else { // overhead, upside down, letting itself down; it stops, level with you, and turns the right way up without moving anything else
      const down = smooth(0, 1.15, t), turn = smooth(1.35, 1.95, t); x = 0; const c = 1.62 - down * 1.5, r = Math.PI * (1 - turn); rz = mix(r * s, rz * .5); y = mix(c + .55 * -Math.cos(r) + (1 - turn) * .02, y); x = mix(.55 * Math.sin(r) * s, 0); z = mix(-2.7, z); ry = mix(0, ry); rx = mix(0, rx); lit = mix(.25 + .4 * down, 1); }
    H.position.set(x + jx, y + jy, z); H.rotation.set(rx, ry, rz); const out = Math.max(0, (t - LAST + .55) / .5); this.back.material.uniforms.k.value = dark * (.55 + .45 * k) * (1 - smooth(LAST - .5, LAST, t)); this.back.material.uniforms.at.value.set(Math.max(-.7, Math.min(.7, act === 'edge' ? s * .55 * (1 - k) : 0)), act === 'above' ? .35 * (1 - k) : 0); this.U.uLit.value = lit; this.warm.intensity = 2.6 * lit * (1 - out); this.cold.intensity = 3.4 * (1 - out); if (out > .35) for (const h of this.hands) h.visible = false;
    this.U.uT.value = this.calm ? 0 : t; this.U.uGape.value = this.calm ? .5 : t < hit ? .12 * smooth(hit * .6, hit, t) : Math.min(1, a * 5) * (1 + .25 * Math.sin(t * 9)); this.U.uGone.value = Math.max(this.calm ? 1 - smooth(0, .5, t) : 0, out);
  }
  draw(renderer, aspect) { if (!this.live) return; this.camera.aspect = aspect; this.camera.fov = aspect < 1 ? 66 : 50; this.camera.updateProjectionMatrix(); const auto = renderer.autoClear, sh = renderer.shadowMap.needsUpdate; renderer.autoClear = false; renderer.shadowMap.needsUpdate = false; renderer.clearDepth(); renderer.render(this.scene, this.camera); renderer.autoClear = auto; renderer.shadowMap.needsUpdate = sh; }
  stop() { this.live = false; }
  dispose() { this.live = false; this.back.geometry.dispose(); this.back.material.dispose(); for (const h of this.hands) h.traverse(o => o.geometry?.dispose()); for (const m of this.kit) m.dispose(); this.warm.dispose(); this.cold.dispose(); for (const g of this.faces.values()) g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); this.faces.clear(); }
}
