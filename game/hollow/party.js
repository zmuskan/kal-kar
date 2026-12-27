// A party that goes on around you. Nobody here is unkind. They are only always in the middle of something else.
// No pictures here: who stands where, which circle closes, and who steps aside without looking. people.js draws it.
import { turnTo } from '../physics.js';

const TAU = 6.28319, near = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-dt * k));
export class Party {
  // groups: { kind: 'circle' | 'photo' | 'dance' | 'walk', x, z, n, r, turn, to, room }
  constructor(groups, { rnd = Math.random, some = 1 } = {}) {
    this.rnd = rnd; this.list = []; this.t = 0; this.groups = groups.map((g, i) => { const n = Math.max(g.kind === 'walk' ? 1 : 2, Math.round(g.n * some)), G = { r: .55 + n * .13, turn: 0, ...g, n, i, shut: 0, gap: rnd() * TAU, due: 3 + rnd() * 9 }; for (let j = 0; j < n; j++) this.list.push({ g: G, j, x: g.x, z: g.z, turn: 0, ox: 0, oz: 0, a: rnd() * TAU, look: this.list.length * 7 % 6, kind: { circle: 'talk', photo: 'stand', dance: 'dance', walk: 'walk' }[g.kind], size: .95 + rnd() * .1, u: j / n }); return G; }); for (let i = 0; i < 3; i++) this.update(1, { x: -99, z: -99 }, 0);
  }
  update(dt, p) {
    this.t += dt; const out = [];
    for (const g of this.groups) {
      const d = g.d = Math.hypot(p.x - g.x, p.z - g.z), close = !g.yours && d < g.r + 2.6; g.shut = near(g.shut, close ? 1 : 0, close ? 2.6 : .5, dt);
      if (g.yours) g.gap = Math.atan2(p.x - g.x, p.z - g.z); // this one leaves its space where you are
      if (g.kind === 'photo' && (g.due -= dt) < 0) { g.due = 6 + this.rnd() * 9; out.push({ say: 'photo', x: g.x + Math.sin(g.turn) * 2.6, z: g.z + Math.cos(g.turn) * 2.6, d }); }
      if (g.kind === 'circle' && d < g.r + 1.5) { g.wait = (g.wait || 0) + dt; if (g.wait > 2.2 && !g.yours) { g.wait = -14; out.push({ say: 'laugh', behind: true, d }); } } else g.wait = Math.min(g.wait || 0, 0);
    }
    for (const q of this.list) {
      const g = q.g; let x, z, turn;
      if (g.kind === 'circle') { const open = 1 - g.shut, gap = open * TAU / (g.n + 1), a = g.gap + gap + (q.j + (1 - open) * .5) * (TAU - gap * 2) / Math.max(1, g.n - open), r = g.r * (1 - .14 * g.shut); x = g.x + Math.sin(a) * r; z = g.z + Math.cos(a) * r; turn = Math.atan2(g.x - x, g.z - z) + .22 * Math.sin(this.t * .4 + q.a); }
      else if (g.kind === 'photo') { const row = q.j % 2, w = Math.ceil(g.n / 2), u = ((q.j >> 1) - (w - 1) / 2) * .62 + row * .3; x = g.x + Math.cos(g.turn) * u - Math.sin(g.turn) * row * .55; z = g.z - Math.sin(g.turn) * u - Math.cos(g.turn) * row * .55; turn = g.turn; }
      else if (g.kind === 'dance') { const a = q.u * TAU * 2.4 + q.j * .3, r = Math.sqrt(q.u + .06) * g.r; x = g.x + Math.sin(a) * r + .2 * Math.sin(this.t * .5 + q.a); z = g.z + Math.cos(a) * r + .2 * Math.cos(this.t * .43 + q.a); turn = q.a + Math.sin(this.t * .3 + q.a) * .8; }
      else { q.u = (q.u + dt * .75 / (Math.hypot(g.to.x - g.x, g.to.z - g.z) * 2)) % 1; const back = q.u > .5, s = back ? 2 - q.u * 2 : q.u * 2, side = back ? .7 : -.7; const dx = g.to.x - g.x, dz = g.to.z - g.z, L = Math.hypot(dx, dz) || 1; x = g.x + dx * s + dz / L * side; z = g.z + dz * s - dx / L * side; turn = Math.atan2(dx, dz) + (back ? Math.PI : 0); }
      // You are never touched and never looked at. There is just always room where you are standing.
      const ex = x + q.ox - p.x, ez = z + q.oz - p.z, e = Math.hypot(ex, ez), want = .95; if (e < want) { const k = e > .01 ? (want - e) / e : 0; q.ox += (e > .01 ? ex * k : want) * Math.min(1, dt * 9); q.oz += ez * k * Math.min(1, dt * 9); } else if (Math.hypot(x - p.x, z - p.z) > want + .1) { q.ox = near(q.ox, 0, 1.2, dt); q.oz = near(q.oz, 0, 1.2, dt); }
      q.x = x + q.ox; q.z = z + q.oz; q.turn += turnTo(q.turn, turn) * (1 - Math.exp(-dt * 5));
    }
    return out;
  }
  // How deep in the crowd somebody is, from 0 to 1. The sound uses it: the nearer you are, the less you can make out.
  thick(p) { let n = 0; for (const q of this.list) if (Math.hypot(q.x - p.x, q.z - p.z) < 3) n++; return Math.min(1, n / 9); }
}
