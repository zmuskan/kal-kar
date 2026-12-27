// The cow that will not move, a street dog with a day of its own, and the pigeons on the square.
import * as THREE from 'three';
import { Kit, seeded } from './kit.js';
import { place } from './roads.js';
import { turnTo } from './physics.js';
import { cow, dog } from './street.js';
const model = (mats, draw) => { const k = new Kit(), g = new THREE.Group(); draw(k); k.build(mats, g); return g; };
const on = (street, x, z) => { const [X, Z] = place(street, x, z); return { x: X, z: Z }; };

// Where Moti likes to be, and what happens there.
const HAUNTS = [{ ...on('home', 5.2, 39.4), does: 'sit' }, { ...on('home', -4.6, 68.2), does: 'sit' }, { ...on('home', 6.4, 50), does: 'sit' }, { ...on('home', -6.6, 56.6), does: 'nap' }, { ...on('home', 6.8, 59.6), does: 'nap' }, { x: 11, z: 13, does: 'sit' }, { x: -12, z: 8, does: 'sit' }];

export class Dog {
  constructor(scene, mats, ways, ground, { seed = 5, name = 'Moti' } = {}) {
    Object.assign(this, { name, ways, ground, rnd: seeded(seed), t: 0, v: 0, state: 'sit', left: 8, glad: 0, path: null, fond: 0, tired: 0 }); this.p = new THREE.Vector3(HAUNTS[0].x, 0, HAUNTS[0].z); this.turn = 2.2; this.group = new THREE.Group(); scene?.add(this.group); if (!mats) return;
    const C = '#a9835a'; this.look = { sit: model(mats, k => dog(k, C)), nap: model(mats, k => dog(k, C, true)), up: new THREE.Group() }; const up = this.look.up; up.add(model(mats, k => dog(k, C, 'body')));
    this.legs = [[-.075, .16], [.075, .16], [-.075, -.2], [.075, -.2]].map(([x, z]) => { const g = model(mats, k => dog(k, C, 'leg')); g.position.set(x, .36, z); up.add(g); return g; }); this.head = model(mats, k => dog(k, C, 'head')); this.head.position.set(0, .5, .24); this.tail = model(mats, k => dog(k, C, 'tail')); this.tail.position.set(0, .46, -.3); up.add(this.head, this.tail); this.group.add(...Object.values(this.look));
  }
  get walking() { return this.state === 'go' || this.state === 'with'; }
  pat() { this.glad = 6; this.fond = 1; if (this.state === 'nap') { this.state = 'sit'; this.left = 12; } else this.left = Math.min(this.left, 3); }
  #choose(hour) {
    const night = hour >= 22.5 || hour < 5.5, hot = hour > 12.5 && hour < 15.5; if (night || (hot && this.rnd() < .6)) { const h = HAUNTS.filter(h => h.does === 'nap'); return this.#to(h[night ? 0 : 1], 'nap'); } const l = HAUNTS.filter(h => Math.hypot(h.x - this.p.x, h.z - this.p.z) > 4); this.#to(l[Math.floor(this.rnd() * l.length)]);
  }
  #to(h) { if (Math.hypot(h.x - this.p.x, h.z - this.p.z) < 1) { this.state = h.does; this.left = 40 + this.rnd() * 60; return; } this.path = this.ways.find(this.p, h)?.slice(1); this.then = h.does; this.state = this.path?.length ? 'go' : 'sit'; this.left = this.state === 'go' ? 120 : 10; }
  update(dt, t, you, hour, show) {
    this.left -= dt; this.glad = Math.max(0, this.glad - dt); const dx = you.x - this.p.x, dz = you.z - this.p.z, d = Math.hypot(dx, dz); let want = 0, face = null;
    // A pat is remembered: Moti walks along with you for a while, then finds something else to do.
    if (this.fond && this.state === 'sit' && this.left < 1 && d < 9) { this.fond = 0; this.state = 'with'; this.left = 28; }
    if (this.state === 'with') { if (this.left < 0 || d > 14) this.#choose(hour); else if (d > 1.7) { const go = { x: this.p.x + dx / d * .7, z: this.p.z + dz / d * .7 }; if (this.ways.open(go.x, go.z)) { want = Math.min(2.6, d - 1.2); face = Math.atan2(dx, dz); } else this.#choose(hour); } else face = Math.atan2(dx, dz); }
    if (this.state === 'go') { const w = this.path[0]; if (!w || this.left < 0) { this.state = this.left < 0 ? 'sit' : this.then; this.path = null; this.left = 25 + this.rnd() * 50; } else { const x = w.x - this.p.x, z = w.z - this.p.z, r = Math.hypot(x, z); if (r < .15) this.path.shift(); else { want = d < .8 && x * dx + z * dz > 0 ? 0 : 1.35; face = Math.atan2(x, z); } } }
    else if (this.left < 0 && this.state !== 'with') this.#choose(hour);
    this.v += (want - this.v) * Math.min(1, dt * 5); if (face !== null) this.turn += turnTo(this.turn, face) * Math.min(1, dt * 5); if (this.walking && face !== null) { const x = this.p.x + Math.sin(face) * this.v * dt, z = this.p.z + Math.cos(face) * this.v * dt; if (this.ways.open(x, z)) { this.p.x = x; this.p.z = z; } } this.p.y = this.ground(this.p.x, this.p.z); this.t += dt * (2 + this.v * 7);
    this.group.visible = show; if (!show || !this.look) return; const pose = this.walking || this.glad ? 'up' : this.state; for (const k in this.look) this.look[k].visible = k === pose; this.group.position.copy(this.p); this.group.rotation.y = this.turn; if (pose !== 'up') { this.look.nap.scale.y = 1 + Math.sin(t * 1.7) * .02; return; }
    const m = Math.min(1, this.v), s = Math.sin(this.t) * .55 * m; this.legs.forEach((l, i) => { l.rotation.x = i === 0 || i === 3 ? s : -s; }); this.look.up.position.y = Math.abs(Math.cos(this.t)) * .015 * m; this.tail.rotation.set(-.5, Math.sin(t * (this.glad ? 17 : 6)) * (this.glad ? .7 : .3), 0); this.head.rotation.set(this.glad ? -.25 : Math.sin(this.t * .5) * .06, Math.sin(t * .6) * .25, 0);
  }
}

// She stands where she likes. Her body is part of the street; the head and the tail are not.
export class Cow {
  constructor(scene, mats, at) { this.group = new THREE.Group(); this.group.position.set(at.x, at.y || 0, at.z); this.group.rotation.y = at.turn; const body = model(mats, k => cow(k, 'body')); this.head = model(mats, k => cow(k, 'head')); this.head.position.set(0, 1.22, .82); this.tail = model(mats, k => cow(k, 'tail')); this.tail.position.set(0, 1.12, -.86); this.group.add(body, this.head, this.tail); scene.add(this.group); }
  update(t, show) { this.group.visible = show; if (!show) return; const look = Math.sin(t * .13) + Math.sin(t * .31) * .5; this.head.rotation.set(.06 + Math.sin(t * 2.3) * .025 + Math.max(0, Math.sin(t * .09)) * .3, look * .35, 0); const flick = Math.max(0, Math.sin(t * .7)) ** 6; this.tail.rotation.set(0, 0, Math.sin(t * 5) * .5 * flick + Math.sin(t * .8) * .06); }
}

// Pigeons peck about in a loose flock. Come too close and they all go up, circle, and settle somewhere quieter.
export class Pigeons {
  constructor(scene, { count = 14, seed = 9, ground = () => .14, spots = [{ x: 9.5, z: -9 }, { x: -9.5, z: 9.5 }, { x: 10, z: 9.5 }, { x: -10, z: -9 }] } = {}) {
    Object.assign(this, { rnd: seeded(seed), ground, spots, at: 0, up: 0, ups: 0 }); this.birds = Array.from({ length: count }, () => ({ x: 0, z: 0, y: 0, a: this.rnd() * 6.28, r: .4 + this.rnd() * 1.9, turn: this.rnd() * 6.28, k: this.rnd(), hop: this.rnd() * 3 })); for (const b of this.birds) { const c = this.#spot(b); Object.assign(b, c); }
    if (!scene) return; const body = [], sphere = (r, sx, sy, sz, x, y, z, c) => { const g = new THREE.SphereGeometry(r, 8, 6).scale(sx, sy, sz).translate(x, y, z), q = new THREE.Color(c), col = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < col.length; i += 3) q.toArray(col, i); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); body.push(g.toNonIndexed()); };
    sphere(.06, .85, .85, 1.6, 0, .09, 0, '#7f8488'); sphere(.034, 1, 1.5, 1, 0, .145, .08, '#4f655f'); sphere(.028, 1, 1, 1.1, 0, .19, .095, '#666c72'); sphere(.012, .6, .6, 1.6, 0, .186, .13, '#3a3634'); sphere(.04, .8, .25, 2, 0, .085, -.12, '#565b60');
    const all = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'color']) { const l = body.reduce((s, g) => s + g.attributes[n].array.length, 0), a = new Float32Array(l); let o = 0; for (const g of body) { a.set(g.attributes[n].array, o); o += g.attributes[n].array.length; } all.setAttribute(n, new THREE.BufferAttribute(a, 3)); }
    const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .06, .2, 0, .02, 0, 0, -.07, .2, 0, .02, .17, 0, -.08, 0, 0, -.07], 3)); wing.computeVertexNormals();
    this.body = new THREE.InstancedMesh(all, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), count); this.wings = new THREE.InstancedMesh(wing, new THREE.MeshStandardMaterial({ color: '#8b9094', side: THREE.DoubleSide, roughness: .9 }), count * 2); for (const m of [this.body, this.wings]) { m.frustumCulled = false; scene.add(m); }
  }
  #spot(b) { const s = this.spots[this.at], x = s.x + Math.sin(b.a) * b.r, z = s.z + Math.cos(b.a) * b.r; return { x, z, y: this.ground(x, z) }; }
  update(dt, t, who, hour, show) {
    const awake = hour > 5.8 && hour < 18.8; if (this.body) this.body.visible = this.wings.visible = show && awake; if (!show || !awake) return; const s = this.spots[this.at];
    if (!this.up && who.some(p => Math.hypot(p.x - s.x, p.z - s.z) < 3.4)) { const free = this.spots.map((q, i) => i).filter(i => i !== this.at && !who.some(p => Math.hypot(p.x - this.spots[i].x, p.z - this.spots[i].z) < 7)); this.from = this.at; this.at = free.length ? free[Math.floor(this.rnd() * free.length)] : (this.at + 1) % this.spots.length; this.up = .001; this.ups++; this.birds.forEach(b => { b.old = { x: b.x, y: b.y, z: b.z }; b.to = this.#spot(b); }); }
    if (this.up) this.up += dt; const LONG = 8; let flying = false;
    for (const b of this.birds) {
      if (this.up) { const u = Math.max(0, Math.min(1, (this.up - b.k * .7) / LONG)), e = u * u * (3 - 2 * u), h = Math.sin(u * Math.PI), a = b.k * 1.5 + u * 7, x = b.x, z = b.z; b.x = b.old.x + (b.to.x - b.old.x) * e + Math.sin(a) * h * 5; b.z = b.old.z + (b.to.z - b.old.z) * e + Math.cos(a) * h * 5; b.y = b.old.y + (b.to.y - b.old.y) * e + h * (5.5 + b.k * 2); if (Math.hypot(b.x - x, b.z - z) > .001) b.turn = Math.atan2(b.x - x, b.z - z); b.air = u > 0 && u < 1; if (u < 1) flying = true; }
      else { b.air = false; if ((b.hop -= dt) < 0) { b.hop = 1 + this.rnd() * 4; b.turn += (this.rnd() - .5) * 2.4; b.step = this.rnd() < .5 ? .5 : 0; } if (b.step > 0) { b.step -= dt; const x = b.x + Math.sin(b.turn) * dt * .3, z = b.z + Math.cos(b.turn) * dt * .3; if (Math.hypot(x - s.x, z - s.z) < 2.5) { b.x = x; b.z = z; } } }
    }
    if (this.up && !flying && this.up > 1) this.up = 0; if (!this.body) return; const o = this.o ||= new THREE.Object3D(), w = this.w ||= new THREE.Object3D(); if (!w.parent) o.add(w); o.rotation.order = 'YXZ';
    this.birds.forEach((b, i) => { const peck = !b.air && Math.sin(t * 5 + b.k * 40) > .3 && Math.sin(t * .7 + b.k * 9) > 0; o.position.set(b.x, b.y, b.z); o.rotation.set(peck ? .7 : 0, b.turn, 0); o.updateMatrix(); this.body.setMatrixAt(i, o.matrix); const f = b.air ? Math.sin(t * 24 + b.k * 9) * .9 : -1.15; for (const [j, side] of [[0, 1], [1, -1]]) { w.position.set(side * .04, .12, 0); w.rotation.set(0, 0, side * f); w.scale.setScalar(b.air ? 1 : .001); w.scale.x *= side; w.updateMatrix(); this.wings.setMatrixAt(i * 2 + j, (this.mm ||= new THREE.Matrix4()).multiplyMatrices(o.matrix, w.matrix)); } }); this.body.instanceMatrix.needsUpdate = this.wings.instanceMatrix.needsUpdate = true;
  }
}
