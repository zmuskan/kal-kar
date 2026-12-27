// The roads as a graph: lanes with a direction, junctions with movements, parking bays, and the shortest way between any two of them.
// Everyone drives on the left. Each street is written once, as if it ran towards +z, and turned into place.
export const LANE = .98, INNER = 18.75, OUTER = 22.25, BAY = 2.78, LINE = 28.6, MOUTH = 8;
const TURN = { home: 0, play: Math.PI / 2, work: Math.PI, learn: -Math.PI / 2 }, NEXT = { home: 'play', play: 'work', work: 'learn', learn: 'home' };
// Where each street turns back, and the free stretches of kerb where you can pull over. `out` is the side that leaves the square.
export const STREETS = { home: { back: 82, out: [48, 64], in: [62, 74] }, work: { back: 82, out: [50, 68], in: [45, 62] }, learn: { back: 64, out: [44, 56], in: [54] }, play: { back: 35, out: [], in: [], gate: true } };
const TAPER = 6, CORNER = 3.75;
export const place = (street, x, z) => { const s = Math.sin(TURN[street]), c = Math.cos(TURN[street]); return [Math.round((x * c + z * s) * 1e4) / 1e4, Math.round((-x * s + z * c) * 1e4) / 1e4]; };
const curve = (a, c, b, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, v = 1 - u; return [v * v * a[0] + 2 * u * v * c[0] + u * u * b[0], v * v * a[1] + 2 * u * v * c[1] + u * u * b[1]]; });
const drift = (x0, z0, x1, z1, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, e = u * u * (3 - 2 * u); return [x0 + (x1 - x0) * e, z0 + (z1 - z0) * u]; });

export class Roads {
  constructor() {
    this.edges = []; this.nodes = new Map(); this.bays = []; this.junctions = {};
    for (const s of Object.keys(TURN)) this.#street(s);
    for (const e of this.edges) (this.nodes.get(e.from) || this.nodes.set(e.from, []).get(e.from)).push(e); for (const e of this.edges) if (!this.nodes.has(e.to)) this.nodes.set(e.to, []);
    // Two movements conflict when their lines come closer than two vehicles can pass.
    const dense = e => Array.from({ length: Math.ceil(e.long / .5) + 1 }, (_, i) => this.point(e, i * .5));
    for (const j of Object.values(this.junctions)) { const line = new Map(j.moves.map(m => [m, dense(m)])); for (const a of j.moves) a.against = new Set(j.moves.filter(b => b.from !== a.from && line.get(a).some(p => line.get(b).some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.8)))); }
  }
  #edge(street, from, to, pts, more = {}) { const w = pts.map(([x, z]) => place(street, x, z)), at = [0]; for (let i = 1; i < w.length; i++) at.push(at[i - 1] + Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1])); const e = { id: this.edges.length, street, from, to, pts: w, at, long: at.at(-1), ...more }; this.edges.push(e); return e; }
  #street(s) {
    const n = x => `${s}:${x}`, o = STREETS[s], M = MOUTH, L = LANE, j = this.junctions[s] = { id: s, moves: [] }, move = (from, to, pts, phase) => j.moves.push(this.#edge(s, n(from), n(to), pts, { junction: s, phase }));
    move('ii', 'io', [[-M, INNER], [M, INNER]], 'ring'); move('oi', 'oo', [[M, OUTER], [-M, OUTER]], 'ring'); move('ii', 'up', curve([-M, INNER], [L, INNER], [L, LINE], 14), 'ring'); move('oi', 'up', curve([M, OUTER], [L, OUTER], [L, LINE]), 'ring');
    move('down', 'oo', curve([-L, LINE], [-L, OUTER], [-M, OUTER]), 'street'); move('down', 'io', curve([-L, LINE], [-L, INNER], [M, INNER], 14), 'street');
    // Round the corners of the square, both ways
    const q = NEXT[s], I = INNER, O = OUTER, C = CORNER; this.#edge(s, n('io'), `${q}:ii`, [[M, I], [I - C, I], ...curve([I - C, I], [I, I], [I, I - C]).slice(1), [I, M]], { ring: true }); this.#edge(s, `${q}:oo`, n('oi'), [[O, M], [O, O - C - 1], ...curve([O, O - C - 1], [O, O], [O - C - 1, O]).slice(1), [M, O]], { ring: true });
    // Up the street, back down it, and the bays along both kerbs
    for (const [way, d, from, to, first, last] of [['out', 1, 'up', 'back0', LINE, o.back], ['in', -1, 'back1', 'down', o.back, LINE]]) {
      const cuts = [first, ...o[way].flatMap(b => [b - TAPER, b + TAPER]), last].filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => (a - b) * d), name = z => z === first ? n(from) : z === last ? n(to) : n(`${way}${z}`);
      for (let i = 1; i < cuts.length; i++) this.#edge(s, name(cuts[i - 1]), name(cuts[i]), [[d * L, cuts[i - 1]], [d * L, cuts[i]]], { way });
      for (const b of o[way]) { const id = n(`${way}-bay${b}`), a = b - TAPER * d, c = b + TAPER * d; this.#edge(s, name(a), id, drift(d * L, a, d * BAY, b), { way, slow: 2.6 }); this.#edge(s, id, name(c), drift(d * BAY, b, d * L, c), { way, slow: 2.6, leaves: true }); const [x, z] = place(s, d * BAY, b); this.bays.push({ id, street: s, x, z, turn: TURN[s] + (d < 0 ? Math.PI : 0), kind: 'bay', taken: null }); }
    }
    const b = o.back, R = 2.4, swing = drift(L, b, R, b + 4), arc = Array.from({ length: 11 }, (_, i) => [Math.cos(i / 10 * Math.PI) * R, b + 4 + Math.sin(i / 10 * Math.PI) * R]), home = drift(-R, b + 4, -L, b);
    if (o.gate) { this.#edge(s, n('back0'), n('gate'), swing, { slow: 2.2, solo: true }); this.#edge(s, n('gate'), n('back1'), [...arc, ...home.slice(1)], { slow: 2.2, solo: true }); const [x, z] = place(s, R, b + 4); this.bays.push({ id: n('gate'), street: s, x, z, turn: TURN[s], kind: 'gate', taken: null }); } else this.#edge(s, n('back0'), n('back1'), [...swing, ...arc.slice(1), ...home.slice(1)], { slow: 2.2, solo: true });
  }
  // The point `s` metres along an edge.
  point(e, s) { const a = e.at; s = Math.max(0, Math.min(e.long, s)); let i = 1; while (i < a.length - 1 && a[i] < s) i++; const u = (s - a[i - 1]) / (a[i] - a[i - 1] || 1), p = e.pts[i - 1], q = e.pts[i]; return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; }
  // The shortest way along lanes in their own direction, as a list of edges. `cost` can make some of them less welcome.
  route(from, to, cost = () => 0) {
    const best = new Map([[from, 0]]), back = new Map(), open = new Set([from]);
    while (open.size) { let n = null, d = Infinity; for (const x of open) if (best.get(x) < d) { d = best.get(x); n = x; } open.delete(n); if (n === to) break; for (const e of this.nodes.get(n) || []) { if (e.to.includes('-bay') && e.to !== to) continue; const c = d + e.long + (e.junction ? 6 : 0) + cost(e); if (c < (best.get(e.to) ?? Infinity)) { best.set(e.to, c); back.set(e.to, e); open.add(e.to); } } }
    if (!back.has(to)) return null; const out = []; for (let n = to; n !== from || !out.length; n = out[0].from) { out.unshift(back.get(n)); if (out.length > 60) return null; } return out;
  }
}

// The lights at each junction: the square goes, then the street, then everybody waits while people cross.
export const CYCLE = 31, OFFSET = { home: 0, play: 8, work: 16, learn: 24 };
export function lights(junction, t) { const p = ((t + OFFSET[junction]) % CYCLE + CYCLE) % CYCLE; return p < 12 ? { ring: 'green', street: 'red' } : p < 14 ? { ring: 'amber', street: 'red' } : p < 15.5 ? { ring: 'red', street: 'red' } : p < 23.5 ? { ring: 'red', street: 'green' } : p < 25.5 ? { ring: 'red', street: 'amber' } : { ring: 'red', street: 'red', walk: true }; }
// Where the posts stand, and which way each faces: towards whoever has to stop for it.
export const POSTS = Object.keys(TURN).flatMap(s => [['street', -4.45, 28, 0], ['ring', -8.6, 16.55, -Math.PI / 2], ['ring', 8.6, 24.5, Math.PI / 2]].map(([phase, x, z, turn]) => { const [X, Z] = place(s, x, z); return { junction: s, phase, x: X, z: Z, turn: turn + TURN[s] }; }));
