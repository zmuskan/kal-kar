// Mirrors. Each sheet of glass is drawn from the far side of the wall, with a double of you standing where you stand.
// What the double does, and which room the glass opens on to, is up to the panel you are in front of.
import * as THREE from 'three';
import { self } from './creatures.js';
import { silhouette } from './beasts.js';

const LOOK = 1, DOUBLE = 2; // layers: you, seen directly; and your double, seen only in glass
export const onlyDirect = group => group.traverse(o => { if (o.isMesh || o.isSkinnedMesh) o.layers.set(LOOK); });
export const seesYou = camera => camera.layers.enable(LOOK);
const FRAG = `uniform sampler2D tex; uniform vec3 tone; uniform float time, crackle, stretch, fade, still; uniform vec2 grid; uniform float deep; varying vec4 vP; varying vec2 vUv; varying float vD;
float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } vec2 h2(vec2 p){ return vec2(h(p), h(p + 7.7)); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ vec2 s = mix(vP.xy / vP.w, vec2(.2 + vUv.x * .6, .12 + vUv.y * .76), deep), m = vUv * grid; float line = 0.;
  if (crackle > 0.) { vec2 g = m * 1.15 + n(m * .7) * .9, i = floor(g), f = fract(g); float a = 9., b = 9.; vec2 c = vec2(0.); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 o = vec2(float(x), float(y)), r = o + h2(i + o) - f; float d = dot(r, r); if (d < a) { b = a; a = d; c = i + o; } else if (d < b) b = d; } line = smoothstep(.05, .0, sqrt(b) - sqrt(a)); s += (h2(c) - .5) * .13 * crackle; }
  s.x += stretch * .022 * sin(m.y * 3.1 + time * .5 * still) ; s.y += stretch * .012 * sin(m.x * 4. + time * .37 * still);
  vec3 c = texture2D(tex, clamp(s, .002, .998)).rgb + deep * vec3(.014, .02, .02); float age = n(m * 1.7 + 3.) * .45 + n(mat2(.8,.6,-.6,.8) * m * 4.1) * .28 + n(mat2(.6,-.8,.8,.6) * m * 11.) * .17 + n(m * 29.) * .1, e = min(min(vUv.x, 1. - vUv.x) * grid.x, min(vUv.y, 1. - vUv.y) * grid.y), rot = smoothstep(.34, .0, e - (age - .42) * .7);
  c = mix(c * tone, vec3(.012, .011, .008) + age * .018, clamp(rot * .92 + smoothstep(.7, .9, age) * .4, 0., 1.)); c = mix(c, vec3(.32, .36, .36) * .35, line * .9); c = mix(c, vec3(.004, .005, .006), 1. - exp(-vD * vD * .0011)); gl_FragColor = vec4(c * fade, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// `deep` is 1 while drawing glass that is itself seen in other glass: it shows its own last picture instead.
const VERT = 'uniform mat4 M; varying vec4 vP; varying vec2 vUv; varying float vD; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = M * w; vec4 v = viewMatrix * w; vD = length(v.xyz); gl_Position = projectionMatrix * v; }';

export class Glass {
  constructor(renderer, scene, { high = true, calm = false, body } = {}) {
    this.r = renderer; this.scene = scene; this.high = high; this.calm = calm; this.planes = []; this.past = []; this.cam = new THREE.PerspectiveCamera(); this.cam.layers.enable(DOUBLE); this.cam.matrixAutoUpdate = false; this.body = body; this.budget = high ? 2 : 1; this.group = new THREE.Group(); scene.add(this.group); this.time = { value: 0 }; this.deep = { value: 0 };
    if (body) { this.group.add(body.group); this.sky = scene.children.find(o => o.isHemisphereLight); body.group.traverse(o => { if (o.isMesh) { o.layers.set(DOUBLE); o.castShadow = false; o.userData.was = o.material; } }); this.dark = new THREE.MeshBasicMaterial({ color: '#020203', fog: false }); }
    const g = silhouette(), n = high ? 34 : 14; this.crowd = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: '#0c0d0e' }), n); this.crowd.layers.set(DOUBLE); this.crowd.frustumCulled = false; this.crowd.userData.own = true; this.group.add(this.crowd); this.crowd.visible = false;
  }
  // point and normal of a wall of glass; panels: { a, b, y0, y1, mode, shift, crackle, stretch, tone, id } along the wall.
  wall({ axis, at, out, panels }) {
    const P = { axis, at, out, panels: [], target: null, last: -9, normal: new THREE.Vector3(axis === 'x' ? out : 0, 0, axis === 'z' ? out : 0), M: { value: new THREE.Matrix4() } }, turn = axis === 'x' ? (out > 0 ? Math.PI / 2 : -Math.PI / 2) : out > 0 ? 0 : Math.PI;
    for (const q of panels) { const w = q.b - q.a, h = q.y1 - q.y0, mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { tex: { value: null }, deep: this.deep, M: P.M, time: this.time, tone: { value: new THREE.Color(q.tone || '#e2ecea') }, crackle: { value: q.crackle || 0 }, stretch: { value: q.stretch || 0 }, fade: { value: 1 }, still: { value: this.calm ? 0 : 1 }, grid: { value: new THREE.Vector2(w, h) } } }), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.userData.own = true; m.position.set(axis === 'x' ? at : (q.a + q.b) / 2, (q.y0 + q.y1) / 2, axis === 'z' ? at : (q.a + q.b) / 2); m.rotation.y = turn; m.updateMatrixWorld(); this.group.add(m); P.panels.push({ ...q, mesh: m, box: new THREE.Box3().setFromObject(m) }); }
    P.mode = P.panels[0].mode; this.planes.push(P); return P;
  }
  // The panel you are standing in front of, or the nearest one.
  facing(P, p) { const t = P.axis === 'x' ? p.z : p.x; let best = null, d = 1e9; for (const q of P.panels) { if (!q.mesh.visible) continue; const e = Math.max(q.a - t, t - q.b, 0); if (e < d) { d = e; best = q; } } return best; }
  side(P, p) { return ((P.axis === 'x' ? p.x : p.z) - P.at) * P.out; }
  remember(p, now) { this.past.push({ t: now, ...p }); while (this.past.length > 2 && now - this.past[0].t > 2) this.past.shift(); }
  // Draws up to `budget` sheets of glass that can be seen from here. Shadows are left as they were.
  draw(camera, you, now, dt, solids) {
    if (!this.past.length) return; this.time.value = now; const f = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), eye = camera.position;
    const list = []; for (const P of this.planes) { const s = this.side(P, eye); for (const q of P.panels) q.mesh.material.uniforms.fade.value = s < .05 ? 0 : 1; if (s < .05 || s > 24) continue; let near = 1e9; for (const q of P.panels) if (q.mesh.visible && f.intersectsBox(q.box)) { const c = q.box.clampPoint(eye, new THREE.Vector3()), d = c.distanceTo(eye); if (d < near && solids(eye, c)) near = d; } if (near < 22) list.push([near - (now - P.last) * 3, P]); }
    list.sort((a, b) => a[0] - b[0]); const chosen = list.slice(0, this.budget), size = this.r.getDrawingBufferSize(new THREE.Vector2()), k = this.high ? .7 : .6, shadows = this.r.shadowMap.needsUpdate, target = this.r.getRenderTarget(); this.r.shadowMap.needsUpdate = false; this.drawn = chosen.length;
    for (const [, P] of chosen) {
      const w = Math.max(64, Math.round(size.x * k)), h = Math.max(64, Math.round(size.y * k)); if (!P.target) { P.target = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 0 }); for (const q of P.panels) q.mesh.material.uniforms.tex.value = P.target.texture; } else if (P.target.width !== w || P.target.height !== h) P.target.setSize(w, h); P.last = now;
      const q = this.facing(P, you), from = q !== P.now ? (P.now = q, P.from = { ...this.past.at(-1) }) : P.from; P.mode = q?.mode || 'true'; this.#double(P, q, from, now, dt);
      // The eye, reflected in the glass. A panel that opens on another room looks from the same place in that room.
      const R = new THREE.Matrix4(); if (P.axis === 'x') R.set(-1, 0, 0, 2 * P.at, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); else R.set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 2 * P.at, 0, 0, 0, 1);
      const flip = new THREE.Matrix4().makeScale(-1, 1, 1), W = R.clone().multiply(camera.matrixWorld).multiply(flip), c = this.cam; c.projectionMatrix.copy(camera.projectionMatrix); const V = W.clone().invert(); P.M.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(V);
      const S = q?.shift || [0, 0]; c.matrixWorld.copy(new THREE.Matrix4().makeTranslation(S[0], 0, S[1]).multiply(W)); c.matrix.copy(c.matrixWorld); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.position.setFromMatrixPosition(c.matrixWorld);
      // Nothing between the reflected eye and the glass may be drawn.
      const pt = new THREE.Vector3(P.axis === 'x' ? P.at + S[0] : 0, 0, P.axis === 'z' ? P.at + S[1] : 0), pl = new THREE.Plane().setFromNormalAndCoplanarPoint(P.normal, pt).applyMatrix4(c.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant - .005), M = c.projectionMatrix, e = M.elements, v = new THREE.Vector4((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(v)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w; c.projectionMatrixInverse.copy(M).invert();
      // Your torch points away from your double, so the glass brings its own light: your face must look like your face.
      const auto = c.matrixWorldAutoUpdate; c.matrixWorldAutoUpdate = false; for (const o of this.planes) for (const x of o.panels) x.show = x.mesh.visible, x.mesh.visible = o !== P && x.show && !!o.target && o.at !== P.at; const tone = this.r.toneMapping; this.r.toneMapping = THREE.NoToneMapping; const sky = this.sky?.intensity; if (this.sky) this.sky.intensity = Math.max(1.5, sky); this.deep.value = 1; this.r.setRenderTarget(P.target); this.r.clear(); this.r.render(this.scene, c); this.deep.value = 0; if (this.sky) this.sky.intensity = sky; this.r.toneMapping = tone; for (const o of this.planes) for (const x of o.panels) x.mesh.visible = x.show; c.matrixWorldAutoUpdate = auto;
    }
    this.r.setRenderTarget(target); this.r.shadowMap.needsUpdate = shadows; if (this.body) this.body.group.visible = false; this.crowd.visible = false;
  }
  #double(P, q, from, now, dt) {
    const b = this.body; if (!b) return; const out = Math.atan2(P.normal.x, P.normal.z), d = this.double = self(P.mode, this.past, now, { axis: P.axis, out, from }), S = q?.shift || [0, 0], g = b.group; g.visible = d.seen && (S[0] === 0 && S[1] === 0 || q.with !== false); g.position.set(d.x + S[0], this.past.at(-1).y || 0, d.z + S[1]); g.rotation.y = d.turn; g.scale.set(d.wide, d.tall, d.wide); if (P.mode === 'other') g.scale.x *= 1; b.update(Math.min(.05, dt), now, { speed: d.speed || 0, turning: 0 }); const m = d.dark ? this.dark : null; for (const o of b.meshes) o.material = m || o.userData.was; g.updateMatrixWorld(true);
    this.crowd.visible = !!d.crowd; if (d.crowd) { const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0); for (let i = 0; i < this.crowd.count; i++) { const a = i * 2.4, r = 1 + Math.sqrt(i) * .62, x = d.x + Math.cos(a) * r * (P.axis === 'x' ? .5 : 1), z = d.z + Math.sin(a) * r * (P.axis === 'x' ? 1 : .5), k = .86 + (i * 37 % 10) * .02; Q.setFromAxisAngle(Y, Math.atan2(d.x - x, d.z - z) + (this.calm ? 0 : Math.sin(now * .3 + i) * .15)); this.crowd.setMatrixAt(i, M.compose(new THREE.Vector3(x, 0, z), Q, new THREE.Vector3(k, k, k))); } this.crowd.instanceMatrix.needsUpdate = true; }
  }
  dispose() { for (const P of this.planes) { P.target?.dispose(); for (const q of P.panels) { q.mesh.geometry.dispose(); q.mesh.material.dispose(); } } this.crowd.geometry.dispose(); this.crowd.material.dispose(); this.crowd.dispose(); this.dark?.dispose(); if (this.body) { for (const o of this.body.meshes) o.material = o.userData.was; this.body.group.removeFromParent(); } this.group.removeFromParent(); this.planes = []; }
}
