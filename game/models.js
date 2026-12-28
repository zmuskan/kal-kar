// Models made in Blender. Each file is fetched once and shared; every copy in the city uses the same shapes and the same few materials.
// scripts/blender/ makes the files, public/game/assets/manifest.json lists them, and assets/licenses.json says where each came from.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const FOLDER = 'assets/', file = kind => `vehicles/vehicle_${kind}_01_v001.glb`;
export const VEHICLES = { auto: { wheel: .2, base: 1.7, print: [1.5, 2.7], lock: .16, lean: 0 }, motorcycle: { print: [.6, 2.1], wheel: .31, base: 1.4, lock: .14, lean: 1 }, scooter: { print: [.62, 1.8], wheel: .24, base: 1.18, lock: .14, lean: 1 }, hatchback: { print: [1.95, 4.1], wheel: .288, base: 2.42, lock: .5, lean: 0 }, sedan: { print: [1.95, 4.25], wheel: .29, base: 2.46, lock: .5, lean: 0 }, van: { print: [1.85, 4.05], wheel: .272, base: 2.36, lock: .5, lean: 0 } };
// How far away the full model is still worth drawing, in metres, for each picture quality.
export const NEAR = { low: 7, standard: 15, high: 26 };
// The full model up close, the light one further off. A little slack in between, so that nothing flickers at the edge.
export const closeUp = (was, d, near) => d < near + (was ? 1.5 : -1.5);

export class Models {
  constructor({ quality = 'high', loader = new GLTFLoader().setPath(FOLDER) } = {}) { Object.assign(this, { loader, quality, near: NEAR[quality] ?? NEAR.high, files: new Map(), looks: new Map(), paints: new Map(), still: new Map(), placed: [], failed: [], night: -1 }); }
  load(kind) {
    if (!this.files.has(kind)) this.files.set(kind, this.loader.loadAsync(file(kind)).then(g => this.#take(kind, g.scene)).catch(e => { this.failed.push(kind); console.error(`The model of the ${kind} didn\u2019t load`, e); return null; }));
    return this.files.get(kind);
  }
  // Every file carries the same materials by name, so the first of each is kept and the rest are let go, with their pictures.
  #take(kind, scene) {
    scene.traverse(o => { if (!o.isMesh) return; const m = o.material, kept = this.looks.get(m.name); if (kept && kept !== m) { for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) m[k]?.dispose(); m.dispose(); o.material = kept; } else if (!kept) this.#keep(m); o.castShadow = o.receiveShadow = true; if (m.name === 'glass') o.castShadow = false; });
    const near = new THREE.Group(), far = scene.getObjectByName('far'), root = far.parent; for (const c of [...root.children]) if (c !== far) near.add(c); return { kind, near, far, ...VEHICLES[kind] };
  }
  #keep(m) {
    this.looks.set(m.name, m); for (const k of ['map', 'normalMap']) if (m[k]) m[k].anisotropy = this.quality === 'high' ? 8 : 4; if (m.name === 'glass') m.depthWrite = false;
    // Lamps: one material for each state they can be in, never one for each vehicle.
    if (m.name === 'front') { m.emissiveIntensity = .3; const off = m.clone(); off.name = 'front-off'; off.emissiveIntensity = .06; this.looks.set(off.name, off); }
    if (m.name === 'rear') { m.emissiveIntensity = .25; for (const [n, v] of [['brake', 2.6], ['rear-off', .05]]) { const c = m.clone(); c.name = n; c.emissiveIntensity = v; this.looks.set(n, c); } }
  }
  paint(colour) {
    if (!this.paints.has(colour)) { const from = this.looks.get('paint'); let m; if (this.quality === 'high') m = from.clone(); else { m = new THREE.MeshStandardMaterial({ roughness: .26, metalness: .12, vertexColors: true }); } m.name = `paint ${colour}`; m.color.set(colour); m.envMapIntensity = 1.15; this.paints.set(colour, m); }
    return this.paints.get(colour);
  }
  // The dark under a vehicle, where no sky reaches. Sun shadows can't give this on a street that is already in the shade.
  #under([w, l]) {
    if (!this.looks.has('under')) { const n = 32, d = new Uint8Array(n * n * 4), edge = i => THREE.MathUtils.smoothstep(1 - Math.abs((i + .5) / n * 2 - 1), 0, .55); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) d[(y * n + x) * 4 + 3] = 255 * edge(x) * edge(y); const map = new THREE.DataTexture(d, n, n); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true; this.looks.set('under', new THREE.MeshBasicMaterial({ map, color: '#000', transparent: true, opacity: .7, depthWrite: false })); this.flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); }
    const m = new THREE.Mesh(this.flat, this.looks.get('under')); m.scale.set(w * 1.25, 1, l * 1.2); m.position.y = .03; m.renderOrder = 4; return m;
  }
  // One that drives: its wheels, its steering and its lamps can move. The group is there at once and is filled when the file arrives.
  drive(kind, colour = '#ffffff') {
    const group = new THREE.Group(), it = { kind, group, ready: false, spin: 0, steer: 0, shown: true }; group.name = `vehicle ${kind}`;
    it.done = this.load(kind).then(m => { if (!m) return false; const near = m.near.clone(true), far = m.far.clone(true), get = n => near.getObjectByName(n); this.#dress(near, colour); this.#dress(far, colour); far.visible = false; group.add(near, far, this.#under(m.print)); Object.assign(it, { near, far, m, ready: true, wheels: ['wheel_f', 'wheel_r', 'wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'].map(get).filter(Boolean), bars: get('steer'), front: ['wheel_fl', 'wheel_fr'].map(get).filter(Boolean), stand: get('stand'), tails: [] }); group.traverse(o => { if (o.isMesh && o.material.name === 'rear') it.tails.push(o); }); for (const w of [...it.wheels, ...it.front]) w.rotation.order = 'YXZ'; return true; });
    it.move = (dt, v, turning, held) => {
      if (!it.ready) return; const { m } = it; it.spin = (it.spin + v * dt / m.wheel) % (Math.PI * 2); const want = v > .3 ? THREE.MathUtils.clamp(Math.atan(m.base * turning / v), -m.lock, m.lock) : it.steer; it.steer += (want - it.steer) * Math.min(1, dt * 6);
      for (const w of it.wheels) w.rotation.x = it.spin; if (it.bars) it.bars.rotation.y = it.steer; for (const w of it.front) w.rotation.y = it.steer; if (it.stand) it.stand.visible = !!held.parked;
      const lit = this.looks.get(held.parked ? 'rear-off' : held.braking ? 'brake' : 'rear'); if (it.lit !== lit) { it.lit = lit; for (const t of it.tails) t.material = lit; }
      it.tilt = m.lean ? THREE.MathUtils.clamp(-v * turning / 9.8, -.3, .3) : 0;
    };
    this.placed.push(it); return it;
  }
  // One that is parked: everything that would move is joined into a few pieces, so that it costs little to draw.
  async park(kind, colour, matrix) {
    const m = await this.load(kind); if (!m) return null; if (!this.still.has(kind)) this.still.set(kind, { near: joined(m.near), far: joined(m.far) });
    const group = new THREE.Group(), s = this.still.get(kind), lay = parts => { const g = new THREE.Group(); for (const [name, geometry] of parts) { const mesh = new THREE.Mesh(geometry, name === 'paint' ? this.paint(colour) : this.looks.get(name === 'front' ? 'front-off' : name === 'rear' ? 'rear-off' : name)); mesh.castShadow = name !== 'glass'; mesh.receiveShadow = true; g.add(mesh); } return g; };
    const near = lay(s.near), far = lay(s.far); far.visible = false; group.add(near, far, this.#under(m.print)); group.applyMatrix4(matrix); group.updateMatrixWorld(true); group.traverse(o => { o.matrixAutoUpdate = false; }); group.name = `parked ${kind}`; this.placed.push({ kind, group, near, far, ready: true, shown: true }); return group;
  }
  #dress(o, colour) { o.traverse(c => { if (c.isMesh && c.material.name === 'paint') c.material = this.paint(colour); }); }
  // Which version to show, and how brightly the lamps burn. night runs from 0 at noon to 1.
  update(eye, night = 0) {
    for (const it of this.placed) { if (!it.ready || !it.group.visible) continue; const p = it.group.position, close = closeUp(it.shown, Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z), this.near); if (close !== it.shown) { it.shown = close; it.near.visible = close; it.far.visible = !close; } }
    if (Math.abs(night - this.night) > .02 && this.looks.has('front')) { this.night = night; this.looks.get('front').emissiveIntensity = .3 + night * 3.2; this.looks.get('rear').emissiveIntensity = .25 + night * 1.1; }
  }
  count() { return { kinds: this.files.size, placed: this.placed.length, failed: [...this.failed], close: this.placed.filter(i => i.ready && i.shown).length }; }
  dispose() {
    for (const it of this.placed) it.group.removeFromParent(); for (const f of this.files.values()) f.then(m => { for (const o of m ? [m.near, m.far] : []) o.traverse(c => c.geometry?.dispose()); }); for (const s of this.still.values()) for (const [, g] of [...s.near, ...s.far]) g.dispose();
    for (const m of [...this.looks.values(), ...this.paints.values()]) { for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) m[k]?.dispose(); m.dispose(); } for (const k of ['files', 'looks', 'paints', 'still']) this[k].clear(); this.placed = []; this.flat?.dispose();
  }
}

// Furniture. Rooms are small, so there is no light version for further off: the picture quality decides once which file is used,
// and only that one is fetched. Every piece of one kind in one room is drawn in one go.
export const FURNITURE = ['sofa', 'coffee_table', 'dining_chair', 'school_chair', 'plastic_chair', 'cabinet', 'table', 'cafe_table', 'office_desk', 'nightstand', 'pillows', 'plant_low', 'plant_tall', 'plant_small', 'vase', 'bowl', 'pot', 'pan_pot', 'gas', 'books'];
export class Furnishing {
  // `draw` builds the plain pieces that stand in for a model that can't be had. `meshes` is the city's list, which shows and hides whole rooms.
  constructor(list, { scene, meshes, draw, quality = 'high', visible = () => false, loader = new GLTFLoader().setPath(FOLDER) }) {
    Object.assign(this, { scene, meshes, draw, quality, visible, loader, files: new Map(), failed: [], rooms: new Map(), started: new Map() }); for (const p of list) { if (!this.rooms.has(p.zone)) this.rooms.set(p.zone, []); this.rooms.get(p.zone).push(p); }
  }
  load(kind) { if (!this.files.has(kind)) this.files.set(kind, this.loader.loadAsync(`interiors/${kind}${this.quality === 'low' ? '-lite' : ''}_v001.glb`).then(g => this.#take(g.scene)).catch(e => { this.failed.push(kind); console.error(`The model of the ${kind} didn\u2019t load`, e); return null; })); return this.files.get(kind); }
  // The shapes in a file, by part, with their places worked in.
  #take(scene) {
    const parts = []; scene.updateMatrixWorld(true); for (const top of scene.children) { const list = []; top.traverse(o => { if (!o.isMesh) return; const m = o.material; for (const k of ['map', 'normalMap']) if (m[k]) m[k].anisotropy = this.quality === 'high' ? 8 : 4; m.envMapIntensity = .9; if (!o.matrixWorld.equals(ONE)) o.geometry.applyMatrix4(o.matrixWorld); list.push([o.geometry, m]); }); if (list.length) parts.push(list); }
    return parts.length && parts.every(p => p.length) ? parts : null;
  }
  // Puts everything in one room in its place. Asking again gives the same answer, so a door can wait for it.
  room(zone) { if (!this.started.has(zone)) this.started.set(zone, this.#fill(zone, this.rooms.get(zone) || [])); return this.started.get(zone); }
  async #fill(zone, list) {
    const kinds = new Map(); for (const p of list) { const k = `${p.kind} ${p.part}`; if (!kinds.has(k)) kinds.set(k, []); kinds.get(k).push(p); } const plain = [];
    await Promise.all([...kinds.values()].map(async group => {
      const [{ kind, part }] = group, parts = await this.load(kind), shapes = parts && (kind === 'books' ? parts[part % parts.length] : parts.flat()); if (!shapes) { plain.push(...group); return; }
      for (const [geometry, material] of shapes) { const mesh = new THREE.InstancedMesh(geometry, material, group.length); group.forEach((p, i) => mesh.setMatrixAt(i, p.m)); mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); mesh.castShadow = kind !== 'books'; mesh.receiveShadow = true; mesh.name = `${zone}|furniture ${kind}`; this.#add([mesh], zone); }
    }));
    if (plain.length) this.#add(this.draw(zone, plain), zone);
  }
  #add(list, zone) { for (const m of list) { m.visible = this.visible(zone); if (!m.parent) this.scene.add(m); this.meshes.push(m); } }
  all() { return Promise.all([...this.rooms.keys()].map(z => this.room(z))); }
}
const ONE = new THREE.Matrix4();

// All the pieces of a model that share a material, as one shape: [[material name, geometry]].
export function joined(root) {
  const by = new Map(); root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.parent?.matrixWorld ?? new THREE.Matrix4()).invert();
  root.traverse(o => { if (!o.isMesh) return; const g = o.geometry.clone(); for (const [k, a] of Object.entries(g.attributes)) if (k === 'normal') { const f = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); } g.setAttribute('normal', new THREE.BufferAttribute(f, 3)); } g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); const n = o.material.name.split(' ')[0]; if (!by.has(n)) by.set(n, []); by.get(n).push(g); });
  return [...by].map(([n, list]) => { const g = list.length > 1 ? mergeGeometries(list) : list[0]; if (list.length > 1) for (const q of list) q.dispose(); return [n, g]; });
}

// The vehicles the city parked while it was being laid out. If a model can't be had, the old hand-drawn one stands in for it, and the console says so.
export async function parkAll(models, list, scene, meshes, { draw, indoors = () => false } = {}) {
  await Promise.all(list.map(async v => { const g = await models.park(v.kind, v.colour, v.m); for (const o of g ? [g] : draw(v)) { if (g) { scene.add(g); g.name = `${v.zone}|vehicle`; } meshes.push(o); o.visible = !indoors(); } }));
}
