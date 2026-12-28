// Turns a plan and its furniture into meshes, bends the architecture out of true, and works out where the light falls.
import * as THREE from 'three';
import { Kit, seeded } from '../kit.js';
import { TRIM, BEAMS } from './skins.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const WHITE = new THREE.Color('#fff');
export class Maker extends Kit {
  // bend(x, y, z) says how far a point has drifted. It is nothing at the floor, so walls are where you bump into them.
  constructor(plan, { seed = 1, bend } = {}) { super(); this.plan = plan; this.rnd = seeded(seed); this.bend = bend || (() => [0, 0, 0]); this.lamps = []; this.lids = []; }
  lamp(x, y, z, colour, power = 1, reach = 7, flick = false) { this.lamps.push({ x, y, z, c: new THREE.Color(colour), power, reach, flick }); }
  // Light is worked out at corners, so a long box is made of short ones; otherwise a lamp over its middle would miss it.
  box(mat, x, y, z, w, h, d, colour, o = {}) { const n = Math.min(12, Math.ceil(Math.max(w, d) / .9)), slim = Math.min(w, d) < .12 && h < .12; if (n < 3 || h < .3 && slim) return super.box(mat, x, y, z, w, h, d, colour, o); for (let i = 0; i < n; i++) { const t = (i + .5) / n - .5, skip = (o.skip || ''); if (w >= d) super.box(mat, x + t * w, y, z, w / n, h, d, colour, { ...o, skip }); else super.box(mat, x, y, z + t * d, w, h, d / n, colour, { ...o, skip }); } }
  drift(p) { const b = this.bend(p.x, p.y, p.z); p.x += b[0]; p.y += b[1]; p.z += b[2]; return p; }

  // Floors, ceilings and walls of every room, in half-metre pieces so that light and bending are smooth.
  shell() {
    const P = this.plan, s = .5, tone = (x, z) => .82 + .18 * Math.sin(x * 1.3 + Math.sin(z * .7) * 2) * Math.sin(z * 1.1); this.at(0, 0);
    for (let j = 0; j < P.d; j++) for (let i = 0; i < P.w; i++) {
      const r = P.at(i + .5, j + .5); if (!r) continue; this.zone = `${i >> 4},${j >> 4}`; const stairs = P.ramps.some(q => i + .5 > q.x0 && i + .5 < q.x1 && j + .5 > q.z0 && j + .5 < q.z1), H = r.h, col = new THREE.Color().setScalar(tone(i, j) * (r.shade ?? 1)).multiply(r.tint ? new THREE.Color(r.tint) : WHITE), up = r.up || 'ceil', floor = r.floor || 'tiles', goo = r.goo && floor === 'ooze' ? new THREE.Color(r.goo) : col;
      if (!r.pit) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const x = i + a * s, z = j + b * s; if (!stairs) this.quad(floor, [x, r.low || 0, z + s], [x + s, r.low || 0, z + s], [x + s, r.low || 0, z], [x, r.low || 0, z], goo); if (!r.sky) this.quad(up, [x, H, z], [x + s, H, z], [x + s, H, z + s], [x, H, z + s], col); }
      this.#bones(r, i, j, H, stairs);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const o = P.at(i + dx + .5, j + dz + .5); const low = r.low || 0; if (o && !o.pit && !r.pit && !stairs && low < (o.low || 0) && !P.ramps.some(q => i + dx + .5 > q.x0 && i + dx + .5 < q.x1 && j + dz + .5 > q.z0 && j + dz + .5 < q.z1)) for (let a = 0; a < 2; a++) this.#face('rough', i, j, dx, dz, a * s, s, low, o.low || 0, col); /* the side of a step down */ if (o === r || (o && !r.pit && !o.pit && o.h >= H)) continue; let y0 = o ? (o.pit ? H : o.h) : low, y1 = H; if (r.pit) { if (o) { if (!o.pit) this.#edge(r, i, j, dx, dz, o); continue; } y0 = -26; y1 = 26; } else if (stairs || r.deep) y0 = Math.min(y0, o ? y0 : -3.4); if (o?.pit) { continue; }
        const step = r.pit || r.deck ? 2 : s; for (let y = y0; y < y1 - .001; y += step) for (let a = 0; a < 2; a++) this.#face(r.pit ? 'rough' : y >= 3.2 && !r.tall || y < 0 ? 'rough' : r.wall || 'wall', i, j, dx, dz, a * s, s, y, Math.min(y1, y + step), col);
      }
    }
  }
  // Skirtings, cornices, pipes, posts and beams, different on every floor. Nothing here is thick enough to walk into.
  #bones(r, i, j, H, stairs) {
    const T = TRIM[this.n], B = BEAMS[this.n], P = this.plan; if (!T || r.pit || r.sky || stairs || r.deck || r.bare || /^(lift|liftdoor)$/.test(r.id)) return; const y0 = r.low || 0;
    for (const [dx, dz, t] of [[1, 0, -Math.PI / 2], [-1, 0, Math.PI / 2], [0, 1, Math.PI], [0, -1, 0]]) { if (P.at(i + dx + .5, j + dz + .5)) continue; const tall = Math.min(H, 7); this.within(i + .5 + dx * .5, y0, j + .5 + dz * .5, t, () => T((u, y, out, w, h, d, mat, c) => super.box(mat, u, y, out, w, h, d, c, { skip: 'b' }), tall - y0, i + j)); }
    if (B && H >= B[5] && H < 6.5 && !r.bent) { const long = r.x1 - r.x0 >= r.z1 - r.z0, at = long ? i - r.x0 : j - r.z0, len = long ? r.x1 - r.x0 : r.z1 - r.z0; if (len > B[0]) for (let q = B[0] / 2; q < len; q += B[0]) if (q >= at && q < at + 1) super.box(B[3], long ? r.x0 + q : i + .5, H - B[2], long ? j + .5 : r.z0 + q, long ? B[1] : 1, B[2], long ? 1 : B[1], B[4], { skip: 't' }); }
  }
  #face(mat, i, j, dx, dz, a, s, y0, y1, col) { const q = (t, y) => dx > 0 ? [i + 1, y, j + 1 - t] : dx < 0 ? [i, y, j + t] : dz > 0 ? [i + t, y, j + 1] : [i + 1 - t, y, j]; // seen from inside the room
    this.quad(mat, q(a + s, y0), q(a, y0), q(a, y1), q(a + s, y1), col); }
  // Where a gallery looks into the shaft: the slab above and below.
  #edge(r, i, j, dx, dz, o) { for (const [y0, y1] of o.deck ? [[-.22, 0]] : [[-26, 0], [o.h, 26]]) for (let y = y0; y < y1; y += 2) for (let a = 0; a < 1; a += .5) this.#face('rough', i, j, dx, dz, a, .5, y, Math.min(y1, y + 2), '#8a8a8a'); }

  // Light at one point, facing n (or from every side). Walls stop it.
  light(x, y, z, n, out = [0, 0, 0], flick = null, list = this.lamps) { // a lamp over your head throws its light down: a pool under it, and little for the ceiling and the corners
    if (!this.plan.at(x, z)) for (const [a, b] of [[-.12, 0], [.12, 0], [0, -.12], [0, .12]]) if (this.plan.at(x + a, z + b)) { x += a; z += b; break; } // a corner exactly on a wall is lit from the room it belongs to
    for (const l of list) { const dx = l.x - x, dy = l.y - y, dz = l.z - z, d = Math.hypot(dx, dy, dz); if (d > l.reach) continue; const over = this.pools && l.y > 1.7 ? .2 + 1.2 * smooth(.12, .82, dy / (d || 1)) : 1, f = n ? Math.max(0, (n[0] * dx + n[1] * dy + n[2] * dz) / (d || 1)) * .88 + .12 : .7, k = l.power * (this.gain || 1) * over * f * (1 - d / l.reach) ** 2 * (1.6 / (1 + d * .35)); if (k < .004) continue; const e = n ? .06 : 0; if (d > .8 && !this.plan.sees(x + (n ? n[0] * e : 0), z + (n ? n[2] * e : 0), l.x, l.z)) continue; const to = l.flick && flick ? flick : out; to[0] += l.c.r * k; to[1] += l.c.g * k; to[2] += l.c.b * k; } return out;
  }
  build(materials, group, { ambient = [.02, .02, .022], shadows = true } = {}) {
    const out = [], v = new THREE.Vector3(), P = this.plan, near = new Map(), local = (x, z) => { const k = `${x >> 2},${z >> 2}`; if (!near.has(k)) { const cx = (x >> 2) * 4 + 2, cz = (z >> 2) * 4 + 2; near.set(k, this.lamps.filter(l => Math.hypot(l.x - cx, l.z - cz) < l.reach + 3)); } return near.get(k); };
    const wallNear = (x, z) => { let m = .7; for (const [a, b] of [[.7, 0], [-.7, 0], [0, .7], [0, -.7], [.35, 0], [-.35, 0], [0, .35], [0, -.35]]) if (!P.at(x + a, z + b)) m = Math.min(m, Math.abs(a + b)); return m; };
    for (const [key, B] of this.parts) {
      const mat = key.split('|')[1], n = B.p.length / 3, g = new THREE.BufferGeometry(), bake = new Float32Array(n * 3), flick = new Float32Array(n * 3), same = new Map(); if (!materials[mat]) throw new Error(`No material called ${mat}`); const plain = mat === 'glow' || mat === 'blink' || mat === 'black';
      for (let i = 0; i < n; i++) {
        const x = B.p[i * 3], y = B.p[i * 3 + 1], z = B.p[i * 3 + 2], N = [B.n[i * 3], B.n[i * 3 + 1], B.n[i * 3 + 2]];
        if (!plain) { const k = `${x * 16 | 0},${y * 16 | 0},${z * 16 | 0},${N[0] * 3 | 0},${N[1] * 3 | 0},${N[2] * 3 | 0}`; let s = same.get(k); if (!s) { const dim = P.at(x + N[0] * .1, z + N[2] * .1)?.dim ?? 1, a = ambient.map(q => q * dim), f = [0, 0, 0]; this.light(x, y, z, N, a, f, local(x, z)); const Y = y - (y < 0 ? P.ground(x, z) : 0), ao = N[1] > .8 && Y < .03 ? .45 + .55 * smooth(0, .7, wallNear(x, z)) : .5 + .5 * smooth(-.05, .55, Y); s = [a.map(q => q * ao), f.map(q => q * ao)]; same.set(k, s); } bake.set(s[0], i * 3); flick.set(s[1], i * 3); }
        if (!B.stiff) { this.drift(v.set(x, y, z)); B.p[i * 3] = v.x; B.p[i * 3 + 1] = v.y; B.p[i * 3 + 2] = v.z; }
      }
      for (const [name, a, s] of [['position', B.p, 3], ['normal', B.n, 3], ['uv', B.u, 2], ['color', B.c, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, s)); if (!plain) { g.setAttribute('bake', new THREE.BufferAttribute(bake, 3)); g.setAttribute('flick', new THREE.BufferAttribute(flick, 3)); } g.setIndex(B.i);
      const mesh = new THREE.Mesh(g, materials[mat]); mesh.name = key; mesh.castShadow = shadows && !plain; mesh.receiveShadow = !plain; mesh.matrixAutoUpdate = false; group.add(mesh); out.push(mesh);
    }
    this.parts.clear(); return out;
  }
  // A small separate thing that can move: a drawer, a door, a curtain. It is drawn in plan coordinates, like everything else, and lit where it stands.
  thing(materials, at, draw, turn = 0) {
    const k = new Maker(this.plan, { seed: 9 }); k.lamps = this.lamps; k.zone = 'thing'; draw(k); const group = new THREE.Group(); k.bend = this.bend; k.build(materials, group); const inv = new THREE.Matrix4().makeRotationY(turn).setPosition(at.x, at.y || 0, at.z).invert();
    for (const m of group.children) { m.geometry.applyMatrix4(inv); m.matrixAutoUpdate = true; } group.position.set(at.x, at.y || 0, at.z); group.rotation.y = turn; return group;
  }
}
export const wipe = root => { root.traverse(o => { if (o.isMesh || o.isPoints || o.isLine) { o.geometry?.dispose(); o.dispose?.(); if (o.userData.own) for (const m of [o.material].flat()) { m.map?.dispose?.(); m.dispose(); } } if (o.isSkinnedMesh) o.skeleton?.dispose(); }); root.clear(); };
