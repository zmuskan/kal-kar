// A floor plan on a grid of one-metre squares. Rooms are carved out of solid; whatever is not carved is wall.
// The same grid gives the walls, what you bump into, where creatures can walk and what light can reach.
import { slide } from '../physics.js';

export class Plan {
  constructor(w, d) { this.w = w; this.d = d; this.cell = new Int16Array(w * d).fill(-1); this.rooms = []; this.ramps = []; }
  // h: ceiling height. look: which wall, floor and ceiling to use. pit: no floor or ceiling, and nobody can step in. low: the floor is this far below (a negative number). wet: 'pool' or 'deep', if water stands in it.
  // tall: the wall covering goes all the way up. tint: a colour over the whole room. goo: the colour of what is on the floor.
  // deck: a floor with nothing under it. dim: how much of the floor's general light gets in.
  room(id, x0, z0, x1, z1, o = {}) { const r = { id, x0, z0, x1, z1, h: 3, look: 'plain', ...o }; const n = this.rooms.push(r) - 1; for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) this.cell[z * this.w + x] = n; return r; }
  at(x, z) { const i = Math.floor(x), j = Math.floor(z); return i < 0 || j < 0 || i >= this.w || j >= this.d ? null : this.rooms[this.cell[j * this.w + i]] || null; }
  open(x, z) { const r = this.at(x, z); return !!r && !r.pit; }
  // A flight of steps along z, from height h0 at z0 to h1 at z1.
  // `inner` ones join two parts of the same floor.
  ramp(x0, z0, x1, z1, h0, h1, inner = false) { this.ramps.push({ x0, z0, x1, z1, h0, h1, inner }); }
  ground(x, z) { for (const r of this.ramps) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return r.h0 + (r.h1 - r.h0) * (z - r.z0) / (r.z1 - r.z0); return this.at(x, z)?.low || 0; }
  // Solid boxes: every wall square that touches a room, joined into long runs.
  walls() {
    const wall = (x, z) => { if (this.open(x + .5, z + .5)) return false; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (this.open(x + i + .5, z + j + .5)) return true; return false; }, done = new Set(), out = [];
    for (let z = -1; z <= this.d; z++) for (let x = -1; x <= this.w; x++) {
      const key = (a, b) => (b + 1) * (this.w + 2) + a + 1, air = (a, b) => !!this.at(a + .5, b + .5)?.pit, same = air(x, z); if (done.has(key(x, z)) || !wall(x, z)) continue;
      let x1 = x + 1; while (x1 <= this.w && wall(x1, z) && air(x1, z) === same && !done.has(key(x1, z))) x1++;
      let z1 = z + 1; grow: while (z1 <= this.d) { for (let i = x; i < x1; i++) if (!wall(i, z1) || air(i, z1) !== same || done.has(key(i, z1))) break grow; z1++; }
      for (let j = z; j < z1; j++) for (let i = x; i < x1; i++) done.add(key(i, j)); out.push({ x0: x, x1, z0: z, z1, y0: -20, y1: 20, kind: 'wall', ...(same && { air: true }) });
    }
    return out;
  }
  // Nothing but open squares between two points.
  sees(ax, az, bx, bz) {
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); if (L < 1e-6) return true; let i = Math.floor(ax), j = Math.floor(az); const ei = Math.floor(bx), ej = Math.floor(bz), si = Math.sign(dx), sj = Math.sign(dz), tx = si ? Math.abs(1 / dx) : 9e9, tz = sj ? Math.abs(1 / dz) : 9e9; let mx = si ? ((si > 0 ? i + 1 : i) - ax) / dx : 9e9, mz = sj ? ((sj > 0 ? j + 1 : j) - az) / dz : 9e9;
    for (let n = 0; n < 200; n++) { if (!this.at(i + .5, j + .5)) return false; if (i === ei && j === ej) return true; if (mx < mz) { if (mx > 1) return true; mx += tx; i += si; } else { if (mz > 1) return true; mz += tz; j += sj; } } return false;
  }
  // Squares where somebody `r` wide can stand, given everything solid.
  nav(solids, r = .34) {
    const ok = new Uint8Array(this.w * this.d); for (let z = 0; z < this.d; z++) for (let x = 0; x < this.w; x++) { if (!this.open(x + .5, z + .5)) continue; const p = slide({ x: x + .5, z: z + .5 }, 0, 0, r, solids, this.ramps.some(q => !q.inner && x + .5 > q.x0 && x + .5 < q.x1 && z + .5 > q.z0 && z + .5 < q.z1) ? 0 : this.ground(x + .5, z + .5)); ok[z * this.w + x] = Math.hypot(p.x - x - .5, p.z - z - .5) < .22 ? 1 : 0; }
    // A rail or a gate thinner than a square lies on the line between two of them.
    const cut = new Uint8Array(this.w * this.d), thin = solids.filter(b => !b.round && Math.min(b.x1 - b.x0, b.z1 - b.z0) < .5), shut = (x, z) => { const y = this.ground(x, z); return thin.some(b => x > b.x0 - .04 && x < b.x1 + .04 && z > b.z0 - .04 && z < b.z1 + .04 && y + .3 < b.y1 && y + 1.7 > b.y0); }; if (thin.length) for (let z = 0; z < this.d; z++) for (let x = 0; x < this.w; x++) if (ok[z * this.w + x]) cut[z * this.w + x] = (shut(x + 1, z + .5) ? 1 : 0) | (shut(x + .5, z + 1) ? 2 : 0);
    return new Nav(this, ok, cut);
  }
}
export class Nav {
  constructor(plan, ok, cut) { this.plan = plan; this.ok = ok; this.cut = cut; }
  joined(a, b) { const m = Math.min(a, b); return !(this.cut[m] & (Math.abs(a - b) === 1 ? 1 : 2)); }
  free(x, z) { const { w, d } = this.plan, i = Math.floor(x), j = Math.floor(z); return i >= 0 && j >= 0 && i < w && j < d && !!this.ok[j * w + i]; }
  // The nearest square to stand on.
  near(x, z, max = 4) { let best = null, far = max; for (let j = -max; j <= max; j++) for (let i = -max; i <= max; i++) { const a = Math.floor(x) + i + .5, b = Math.floor(z) + j + .5, e = Math.hypot(a - x, b - z); if (e < far && this.free(a, b)) { far = e; best = { x: a, z: b }; } } return best; }
  // How many steps every reachable square is from here.
  flood(x, z) { const { w, d } = this.plan, dist = new Int32Array(w * d).fill(-1), s = this.near(x, z); if (!s) return dist; const q = [Math.floor(s.z) * w + Math.floor(s.x)]; dist[q[0]] = 0; for (let n = 0; n < q.length; n++) { const c = q[n], cx = c % w; for (const [i, k] of [[1, c + 1], [-1, c - 1], [0, c + w], [0, c - w]]) if (cx + i >= 0 && cx + i < w && k >= 0 && k < w * d && dist[k] < 0 && this.ok[k] && this.joined(c, k)) { dist[k] = dist[c] + 1; q.push(k); } } return dist; }
  path(a, b) {
    const e = this.near(b.x, b.z), s = this.near(a.x, a.z); if (!e || !s) return null; const { w } = this.plan, dist = this.flood(e.x, e.z); let c = Math.floor(s.z) * w + Math.floor(s.x); if (dist[c] < 0) return null; const out = [];
    while (dist[c] > 0) { const n = [c + 1, c - 1, c + w, c - w].find(k => dist[k] === dist[c] - 1 && this.joined(c, k)); c = n; out.push({ x: c % w + .5, z: Math.floor(c / w) + .5 }); }
    return out.filter((p, i) => i === out.length - 1 || !i || (out[i + 1].x - p.x) !== (p.x - out[i - 1].x) || (out[i + 1].z - p.z) !== (p.z - out[i - 1].z)); // corners only
  }
}
