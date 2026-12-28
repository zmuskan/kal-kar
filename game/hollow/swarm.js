// Many small things at once: moths round a lamp, or things that run over the floor and walls and keep out of your way.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { seeded } from '../kit.js';

// Where they are, without a screen. box: { x0, x1, z0, z1, h }. lamp: { x, y, z } for the ones that fly.
export class Flock {
  constructor({ kind, n, box, lamp, seed = 3 }) { const r = this.r = seeded(seed); Object.assign(this, { kind, box, lamp, still: 0 }); this.list = Array.from({ length: n }, (_, i) => ({ side: kind === 'moth' ? -1 : i % 5, u: r(), v: r(), a: r() * 6.283, s: .5 + r(), p: r() * 6.283, x: 0, y: 0, z: 0, run: 0 })); for (const q of this.list) this.put(q); }
  // side 0 is the floor; 1 to 4 are the walls.
  put(q) { const { x0, x1, z0, z1, h } = this.box, X = x0 + q.u * (x1 - x0), Z = z0 + q.u * (z1 - z0), y = .1 + q.v * (h - .3); if (q.side === 0) { q.x = X; q.y = 0; q.z = z0 + q.v * (z1 - z0); } else if (q.side < 3) { q.x = X; q.y = y; q.z = q.side === 1 ? z0 : z1; } else if (q.side > 2) { q.z = Z; q.y = y; q.x = q.side === 3 ? x0 : x1; } }
  update(dt, p, calm) {
    const { x0, x1, z0, z1, h } = this.box; if (this.kind === 'moth') { const L = this.lamp; this.t = (this.t || 0) + dt * (calm ? .3 : 1) * (1 - this.still * .96); for (const q of this.list) { const t = this.t * q.s * 1.4 + q.p, r = .35 + .5 * q.v + .25 * Math.sin(t * 1.7), rest = this.still; q.x = L.x + Math.cos(t * 1.3 + q.a) * r * (1 + rest * 4 * q.u); q.z = L.z + Math.sin(t * 1.1 + q.a * 2) * r * (1 + rest * 4 * q.v); q.y = L.y + Math.sin(t * 2.3) * .4 * (1 - rest) - rest * (L.y - .02); q.dir = t * 1.3; const e = Math.hypot(q.x - p.x, q.z - p.z); if (e < .7) { q.x += (q.x - p.x) / (e || 1) * (.7 - e); q.z += (q.z - p.z) / (e || 1) * (.7 - e); } } return; }
    for (const q of this.list) { const d = Math.hypot(q.x - p.x, q.z - p.z), W = q.side > 2 ? z1 - z0 : x1 - x0, V = q.side ? h : z1 - z0; if (d < 2.4 && q.run < .2) { q.run = .7 + this.r() * .8; q.a = q.side ? Math.PI / 2 + (this.r() - .5) * 1.6 : Math.atan2(q.z - p.z, q.x - p.x) + (this.r() - .5) * .7; } else if (q.run <= 0 && this.r() < dt * .25) { q.run = .3 + this.r(); q.a += (this.r() - .5) * 2.4; } if (q.run > 0) { q.run -= dt; const v = (d < 3 ? 2.2 : .5) * q.s * dt * (calm ? .4 : 1); q.u += Math.cos(q.a) * v / W; q.v += Math.sin(q.a) * v / V; if (q.u < .01 || q.u > .99) { q.a = Math.PI - q.a; q.u = Math.min(.99, Math.max(.01, q.u)); } if (q.v < .01 || q.v > .99) { q.a = -q.a; q.v = Math.min(.99, Math.max(.01, q.v)); } this.put(q); } if (q.side === 0 && d < .55) { q.side = 1 + (this.r() * 4 | 0); q.v = this.r() * .6; this.put(q); } }
  }
}
const leg = (x, z, a, l) => new THREE.BoxGeometry(l, .006, .008).translate(l / 2, 0, 0).rotateZ(.35).rotateY(-a).translate(x, .012, z), ball = (x, y, z, a, b, c) => new THREE.SphereGeometry(1, 7, 5).scale(a, b, c).translate(x, y, z);
const SHAPES = {
  spider: () => mergeGeometries([ball(-.035, .035, 0, .042, .03, .034), ball(.022, .03, 0, .024, .018, .02), ...Array.from({ length: 8 }, (_, i) => leg(.01 - (i % 4) * .008, i < 4 ? .015 : -.015, (i < 4 ? 1 : -1) * (.5 + (i % 4) * .62), .12))].map(g => g.toNonIndexed())),
  beetle: () => mergeGeometries([ball(-.008, .016, 0, .034, .017, .021), ball(.03, .013, 0, .012, .01, .013), ...Array.from({ length: 6 }, (_, i) => leg((1 - i % 3) * .015, i < 3 ? .014 : -.014, (i < 3 ? 1 : -1) * (.8 + (i % 3) * .75), .036))].map(g => g.toNonIndexed())),
  moth: () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .03, 0, 0, -.03, .07, .03, .03, 0, 0, -.03, .06, .03, -.05, .07, .03, .03, 0, 0, .03, -.07, .03, .03, 0, 0, -.03, 0, 0, -.03, -.07, .03, .03, -.06, .03, -.05], 3)); g.computeVertexNormals(); return g; },
};
export class Swarm {
  constructor(flock) { this.flock = flock; const g = SHAPES[flock.kind](); g.deleteAttribute('uv'); this.mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: { spider: '#0b0908', beetle: '#1c100a', moth: '#b7a78a' }[flock.kind], roughness: flock.kind === 'beetle' ? .25 : .9, side: THREE.DoubleSide, emissive: flock.kind === 'moth' ? '#3a3020' : '#000' }), flock.list.length); this.mesh.frustumCulled = false; this.mesh.userData.own = true; this.M = new THREE.Matrix4(); this.X = new THREE.Vector3(); this.Y = new THREE.Vector3(); this.Z = new THREE.Vector3(); this.update(0, { x: 1e3, z: 1e3 }); }
  update(dt, p, calm) {
    const f = this.flock, { M, X, Y, Z } = this; f.update(dt, p, calm); f.list.forEach((q, i) => { const s = q.side, k = f.kind === 'spider' ? .8 + q.s : f.kind === 'moth' ? .7 + q.s * .5 : .8 + q.s * .6; if (s < 0) { const w = f.still > .9 ? .25 : Math.sin((f.t || 0) * 26 * q.s + q.p); X.set(Math.cos(q.dir), 0, -Math.sin(q.dir)); Y.set(0, 1, 0); Z.set(Math.sin(q.dir), 0, Math.cos(q.dir)); M.makeBasis(X, Y.multiplyScalar(w * 1.6 + .2), Z); } else { const c = Math.cos(q.a), e = Math.sin(q.a); if (s === 0) { Y.set(0, 1, 0); X.set(c, 0, e); } else if (s < 3) { Y.set(0, 0, s === 1 ? 1 : -1); X.set(c, e, 0); } else { Y.set(s === 3 ? 1 : -1, 0, 0); X.set(0, e, c); } Z.crossVectors(X, Y); M.makeBasis(X, Y, Z); } M.scale(X.setScalar(k)); M.setPosition(q.x, q.y, q.z); this.mesh.setMatrixAt(i, M); }); this.mesh.instanceMatrix.needsUpdate = true;
  }
}
