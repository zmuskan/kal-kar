// Finding the way: which ground is free, the shortest walk between two points, and the words for it.
import { groundAt } from './city.js';
import { turnTo } from './physics.js';
const N = 200, HALF = N / 2, SQ = Math.SQRT2; // a square metre for each cell

export class Ways {
  constructor(solids) {
    this.cost = new Float32Array(N * N); // 0 is blocked; roads cost more than pavement, so people keep off them
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i - HALF + .5, z = j - HALF + .5; this.cost[j * N + i] = Math.max(Math.abs(x), Math.abs(z)) > 97.5 ? 0 : groundAt(x, z) > 0 ? 1 : 2.4; }
    const near = new Uint8Array(N * N), mark = (b, r, f) => { for (let j = Math.max(0, Math.floor(b.z0 - r + HALF)); j <= Math.min(N - 1, Math.floor(b.z1 + r + HALF)); j++) for (let i = Math.max(0, Math.floor(b.x0 - r + HALF)); i <= Math.min(N - 1, Math.floor(b.x1 + r + HALF)); i++) { const x = i - HALF + .5, z = j - HALF + .5; if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r && !(b.round && Math.hypot(x - (b.x0 + b.x1) / 2, z - (b.z0 + b.z1) / 2) > (b.x1 - b.x0) / 2 + r)) f(j * N + i); } };
    for (const b of solids) if (b.y0 < 1.5 && b.y1 > .35 && b.x0 < 150) { mark(b, .95, c => { near[c] = 1; }); mark(b, .42, c => { this.cost[c] = 0; }); }
    for (let c = 0; c < N * N; c++) if (near[c] && this.cost[c]) this.cost[c] += .8;
  }
  #cell(p) { return Math.max(0, Math.min(N - 1, Math.floor(p.z + HALF))) * N + Math.max(0, Math.min(N - 1, Math.floor(p.x + HALF))); }
  #free(p) { const c = this.#cell(p); if (this.cost[c]) return c; for (let r = 1; r < 9; r++) { let best = -1, d = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const x = c % N + i, y = Math.floor(c / N) + j; if (x < 0 || y < 0 || x >= N || y >= N || !this.cost[y * N + x]) continue; const q = Math.hypot(x - HALF + .5 - p.x, y - HALF + .5 - p.z); if (q < d) { d = q; best = y * N + x; } } if (best >= 0) return best; } return c; }
  open(x, z) { return this.cost[this.#cell({ x, z })] > 0; }
  // Nothing in the way between two points, and no shortcut down the middle of the road.
  clear(a, b) { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / .4), top = Math.max(this.cost[this.#cell(a)], this.cost[this.#cell(b)]); for (let i = 1; i < n; i++) { const c = this.cost[this.#cell({ x: a.x + (b.x - a.x) * i / n, z: a.z + (b.z - a.z) * i / n })]; if (!c || c > top + .9) return false; } return true; }
  find(from, to) {
    const s = this.#free(from), g = this.#free(to), G = new Float32Array(N * N).fill(1e9), back = new Int32Array(N * N).fill(-1), heap = [], gx = g % N, gy = Math.floor(g / N);
    const push = (c, f) => { let i = heap.push([f, c]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= f) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let k = i * 2 + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[k][0] >= last[0]) break; [heap[k], heap[i]] = [heap[i], heap[k]]; i = k; } } return top[1]; };
    G[s] = 0; push(s, 0); const shut = new Uint8Array(N * N);
    while (heap.length) { const c = pop(); if (c === g) break; if (shut[c]) continue; shut[c] = 1; const x = c % N, y = Math.floor(c / N);
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; const u = x + i, v = y + j, k = v * N + u; if (u < 0 || v < 0 || u >= N || v >= N || !this.cost[k] || (i && j && (!this.cost[y * N + u] || !this.cost[v * N + x]))) continue; const t = G[c] + this.cost[k] * (i && j ? SQ : 1); if (t < G[k]) { G[k] = t; back[k] = c; push(k, t + Math.hypot(u - gx, v - gy)); } } }
    if (back[g] < 0 && g !== s) return null; const raw = []; for (let c = g; c >= 0; c = back[c]) raw.push({ x: c % N - HALF + .5, z: Math.floor(c / N) - HALF + .5 }); raw.reverse(); raw[0] = { x: from.x, z: from.z };
    // Straighten it: keep only the corners.
    const out = [raw[0]]; let i = 0; while (i < raw.length - 1) { let k = Math.min(raw.length - 1, i + 40); while (k > i + 1 && !this.clear(raw[i], raw[k])) k--; out.push(raw[k]); i = k; } return out;
  }
}
// The same thing for one room, on a finer grid. `avoid` is somebody standing in the way.
export class Floor {
  constructor(solids, { x, z = 0, w, d }, size = .2, radius = .23) {
    Object.assign(this, { x0: x - w / 2, z0: z - d / 2, n: Math.ceil(w / size), m: Math.ceil(d / size), size }); this.shut = new Uint8Array(this.n * this.m); const low = solids.filter(b => b.y0 < 1.5 && b.y1 > .3 && b.x1 > this.x0 - 1 && b.x0 < x + w / 2 + 1);
    for (let j = 0; j < this.m; j++) for (let i = 0; i < this.n; i++) { const p = this.#at(j * this.n + i); if (low.some(b => Math.hypot(p.x - Math.max(b.x0, Math.min(b.x1, p.x)), p.z - Math.max(b.z0, Math.min(b.z1, p.z))) < radius)) this.shut[j * this.n + i] = 1; }
  }
  #at(c) { return { x: this.x0 + (c % this.n + .5) * this.size, z: this.z0 + (Math.floor(c / this.n) + .5) * this.size }; }
  #cell(p) { return Math.max(0, Math.min(this.m - 1, Math.floor((p.z - this.z0) / this.size))) * this.n + Math.max(0, Math.min(this.n - 1, Math.floor((p.x - this.x0) / this.size))); }
  open(x, z) { return x > this.x0 && z > this.z0 && x < this.x0 + this.n * this.size && z < this.z0 + this.m * this.size && !this.shut[this.#cell({ x, z })]; }
  #free(p, bad) { let best = -1, d = 1e9; const c = this.#cell(p); if (!bad(c)) return c; for (let i = 0; i < this.shut.length; i++) if (!bad(i)) { const q = this.#at(i), e = Math.hypot(q.x - p.x, q.z - p.z); if (e < d) { d = e; best = i; } } return best; }
  find(from, to, avoid = []) {
    const { n, m } = this, bad = c => this.shut[c] || avoid.some(a => { const p = this.#at(c); return Math.hypot(p.x - a.x, p.z - a.z) < .5; }), s = this.#free(from, bad), g = this.#free(to, bad); if (s < 0 || g < 0) return null; const back = new Int32Array(n * m).fill(-1), cost = new Float32Array(n * m).fill(1e9), ring = [[s]]; cost[s] = 0;
    // Steps cost 10, or 14 across a corner, so the queue is a list of buckets.
    for (let r = 0; r < ring.length && back[g] < 0 && s !== g; r++) for (const c of ring[r] || []) { if (cost[c] < r) continue; const x = c % n, y = Math.floor(c / n); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const u = x + i, v = y + j, k = v * n + u; if ((!i && !j) || u < 0 || v < 0 || u >= n || v >= m || bad(k) || (i && j && (bad(y * n + u) || bad(v * n + x)))) continue; const t = r + (i && j ? 14 : 10); if (t < cost[k]) { cost[k] = t; back[k] = c; (ring[t] ||= []).push(k); } } }
    if (back[g] < 0 && s !== g) return null; const raw = []; for (let c = g; c >= 0; c = back[c]) raw.push(this.#at(c)); raw.reverse(); const out = [{ x: from.x, z: from.z }], clear = (a, b) => { const l = Math.hypot(b.x - a.x, b.z - a.z), k = Math.ceil(l / (this.size / 2)); for (let i = 1; i < k; i++) if (bad(this.#cell({ x: a.x + (b.x - a.x) * i / k, z: a.z + (b.z - a.z) * i / k }))) return false; return true; };
    out.push(raw[0]); let i = 0; while (i < raw.length - 1) { let k = raw.length - 1; while (k > i + 1 && !clear(raw[i], raw[k])) k--; out.push(raw[k]); i = k; } return out;
  }
}
export const long = path => path.reduce((s, p, i) => (i ? s + Math.hypot(p.x - path[i - 1].x, p.z - path[i - 1].z) : 0), 0);
// Which way is it, from where you are looking?
export function side(yaw, from, to) { const d = turnTo(yaw, Math.atan2(to.x - from.x, to.z - from.z)), a = Math.abs(d); return a < .45 ? 'Straight ahead' : a > 2.5 ? 'Behind you' : `${a < 1.1 ? 'Bear' : 'Turn'} ${d > 0 ? 'left' : 'right'}`; }
