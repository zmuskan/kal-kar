// The parts of the town that change with the hour and the weather: shutters, covered stalls and rain.
import * as THREE from 'three';
import { canvas, texture } from './materials.js';
import { isOpen } from './hours.js';
const COLOURS = ['#7d8482', '#8a7f6e', '#6f7a72', '#8d8577', '#74706a'];

// One mesh for every shutter in the city. `list` is what buildings.js noted down: { sign, m, w, h }.
export class Shutters {
  constructor(scene, list, hour) {
    const face = canvas(64, 256, g => { for (let i = 0; i < 16; i++) { const q = g.createLinearGradient(0, i * 16, 0, i * 16 + 16); q.addColorStop(0, '#fff'); q.addColorStop(.55, '#b5b5b5'); q.addColorStop(.9, '#6d6d6d'); q.addColorStop(1, '#3c3c3c'); g.fillStyle = q; g.fillRect(0, i * 16, 64, 16); } });
    const map = texture(face, [1, 1]); map.repeat.set(1, 1); this.list = list.map((s, i) => ({ ...s, n: i, down: isOpen(s.sign, hour, i) ? 0 : 1 }));
    const m = this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, .05).translate(0, -.5, 0), new THREE.MeshStandardMaterial({ map, roughness: .55, metalness: .35 }), list.length); m.receiveShadow = true; m.frustumCulled = false; this.list.forEach((s, i) => m.setColorAt(i, new THREE.Color(COLOURS[i % 5]))); this.#set(); scene.add(m);
  }
  #set() { const at = this.at ||= new THREE.Matrix4(), size = this.size ||= new THREE.Vector3(); this.list.forEach((s, i) => this.mesh.setMatrixAt(i, at.copy(s.m).scale(size.set(s.w, Math.max(.001, s.h * s.down), s.down > .001 ? 1 : .001)))); this.mesh.instanceMatrix.needsUpdate = true; }
  // Is the shop nearest to `p` open?
  openAt(p) { const d = s => Math.hypot(s.m.elements[12] - p.x, s.m.elements[14] - p.z); return this.list.reduce((a, b) => (d(b) < d(a) ? b : a)).down < .5; }
  // A shutter takes about eight seconds to come down.
  update(dt, hour, show) { this.mesh.visible = show; let moved = false; for (const s of this.list) { const want = isOpen(s.sign, hour, s.n) ? 0 : 1; if (s.down === want) continue; s.down += Math.sign(want - s.down) * Math.min(Math.abs(want - s.down), dt / 8); moved = true; } if (moved && show) this.#set(); }
}

// A cloth over a stall while its owner is away. `list` is [{ who, x, y, z, turn, w, h, d }].
export class Covers {
  constructor(scene, list) {
    const mat = new THREE.MeshStandardMaterial({ color: '#5f7076', roughness: .9, flatShading: true });
    this.list = list.map(o => { const g = new THREE.BoxGeometry(o.w, o.h, o.d, 10, 3, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), top = y > 0 ? 1 : .15; p.setXYZ(i, x * (y > 0 ? .9 : 1.02), y + top * .05 * Math.sin(x * 7 + z * 5), z * (y > 0 ? .86 : 1.03) + .02 * Math.sin(x * 11)); } g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.position.set(o.x, o.y + o.h / 2, o.z); m.rotation.y = o.turn; scene.add(m); return { ...o, m }; });
  }
  update(show, here) { for (const o of this.list) o.m.visible = show && !here(o.who); }
}

// Rain falls in a box that travels with the camera. The graphics card moves the drops, so it costs one draw.
export class Rain {
  constructor(scene, count = 900) {
    const p = new Float32Array(count * 6), end = new Float32Array(count * 2); for (let i = 0; i < count; i++) { const x = Math.random() * 26, y = Math.random() * 13, z = Math.random() * 26; p.set([x, y, z, x, y, z], i * 6); end[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('end', new THREE.BufferAttribute(end, 1));
    this.u = { t: { value: 0 }, eye: { value: new THREE.Vector3() }, much: { value: 0 }, roof: { value: null }, top: { value: new THREE.Matrix4() } }; this.mesh = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: `uniform float t; uniform vec3 eye; uniform sampler2D roof; uniform mat4 top; attribute float end; varying float a;
void main() { vec3 p = position; p.y -= t * 9.; p.x += t * .8; p = mod(p - eye, vec3(26., 13., 26.)) + eye - vec3(13., 5., 13.); a = 1. - end * .8; vec4 q = top * vec4(p, 1.); a *= step(texture2D(roof, q.xy * .5 + .5).r, p.y); p.y += end * .34; p.x -= end * .03; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`, fragmentShader: 'uniform float much; varying float a; void main() { gl_FragColor = vec4(.72, .77, .82, .34 * a * much); }' })); this.mesh.frustumCulled = false; this.mesh.visible = false; scene.add(this.mesh);
  }
  // A picture of the city from straight above, holding the height of the highest thing at each point. No rain is drawn below it,
  // so awnings, balconies and umbrellas over cafe tables keep people dry. Taken once, the first time it rains.
  cover(renderer, meshes) {
    const size = 1024, to = this.under = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), cam = new THREE.OrthographicCamera(-100, 100, 100, -100, 1, 90); cam.position.set(0, 80, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
    const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float h; void main() { h = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float h; void main() { gl_FragColor = vec4(h, 0., 0., 1.); }' }), view = new THREE.Scene(), skip = ['far', 'pool', 'ground', 'paving', 'grass', 'paint', 'glow', 'leaf'];
    for (const m of meshes) if (!m.name.startsWith('room') && !skip.includes(m.name.split('|')[1])) { const q = new THREE.Mesh(m.geometry, mat); q.frustumCulled = false; view.add(q); }
    const was = renderer.getRenderTarget(), clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha(); renderer.setRenderTarget(to); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(view, cam); renderer.setRenderTarget(was); renderer.setClearColor(clear, alpha); mat.dispose();
    this.u.roof.value = to.texture; this.u.top.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  }
  update(t, eye, much, show) { if (much > .02 && show && !this.under && this.city) this.cover(...this.city); this.mesh.visible = show && much > .02; if (!this.mesh.visible) return; this.u.t.value = t % 1300; this.u.eye.value.copy(eye); this.u.much.value = much; }
}
