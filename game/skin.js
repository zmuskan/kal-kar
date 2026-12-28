// Builds skinned meshes out of shaped cross-sections, the way a tailor works from measurements.
// A "loft" is a stack of rings; each ring says how wide and deep the form is at that height.
import * as THREE from 'three';

const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const KEYS = ['y', 'x', 'z', 'rx', 'rf', 'rb', 'n'];
const full = r => ({ y: r.y, x: r.x || 0, z: r.z || 0, rx: r.rx, rf: r.rf ?? r.rx, rb: r.rb ?? r.rf ?? r.rx, n: r.n || 2 });

// A ring at any place between the measured ones, on a smooth curve through them.
export function ringAt(rings, v) {
  const f = Math.min(rings.length - 1.0001, Math.max(0, v * (rings.length - 1))), i = Math.floor(f), t = f - i;
  const a = full(rings[Math.max(0, i - 1)]), b = full(rings[i]), c = full(rings[i + 1]), d = full(rings[Math.min(rings.length - 1, i + 2)]), out = {};
  for (const k of KEYS) out[k] = .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
  return out;
}
export function ringPoint(r, a, out = new THREE.Vector3()) { // a: 0 is the left side (+x), a quarter turn is the front (+z)
  const c = Math.cos(a), s = Math.sin(a), e = 2 / r.n;
  return out.set(r.x + r.rx * Math.sign(c) * Math.abs(c) ** e, r.y, r.z + (s > 0 ? r.rf : r.rb) * Math.sign(s) * Math.abs(s) ** e);
}

export class SkinBuilder {
  constructor(bones, detail = 1) { this.bones = bones; this.detail = detail; this.index = Object.fromEntries(bones.map((b, i) => [b.name, i])); this.parts = []; this.warp = null; this.whole = false; this.kind = 0; }
  add(pos, idx, { color, weights, matrix, uv, normal }) {
    const g = new THREE.BufferGeometry(), n = pos.length / 3, v = new THREE.Vector3(), col = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), c = new THREE.Color();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(g.attributes.position, i);
      c.set(typeof color === 'function' ? color(v, i) : color).toArray(col, i * 3);
      const w = typeof weights === 'string' ? [[weights, 1]] : weights(v, i);
      w.forEach(([b, k], j) => { si[i * 4 + j] = this.index[b]; sw[i * 4 + j] = k; });
    }
    // Fitting to one person's measurements happens in the bone's own space, so cloth and skin are let out by the same amount.
    // On the trunk (`whole`) that is the body's space, after a button or a buckle has been put in its place.
    const fit = () => { if (this.warp) for (let i = 0; i < n; i++) { v.fromBufferAttribute(g.attributes.position, i); this.warp(v); g.attributes.position.setXYZ(i, v.x, v.y, v.z); } };
    if (!this.whole) fit(); if (matrix) g.applyMatrix4(matrix); if (this.whole) fit();
    g.computeVertexNormals();
    if (normal) for (let i = 0; i < n; i++) { v.fromBufferAttribute(g.attributes.normal, i); normal(v, i); g.attributes.normal.setXYZ(i, v.x, v.y, v.z); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv || new Float32Array(n * 2).fill(this.kind), 2));
    this.parts.push(g); return g;
  }
  // from/to: part of the way round, for an open jacket. bump: extra radius, for folds.
  loft(rings, { seg = 20, rows = rings.length * 3, from = 0, to = Math.PI * 2, caps = true, bump, ...rest }) {
    seg = Math.max(8, Math.round(seg * this.detail / 2) * 2); rows = Math.max(rings.length, Math.round(rows * this.detail));
    const pos = [], idx = [], p = new THREE.Vector3(), open = to - from < Math.PI * 2 - .001, m = open ? seg + 1 : seg;
    for (let j = 0; j <= rows; j++) {
      const v = j / rows, r = ringAt(rings, v);
      for (let i = 0; i < m; i++) {
        const a = from + (to - from) * i / seg; ringPoint(r, a, p);
        if (bump) { const b = bump(a, v, r); p.x += Math.cos(a) * b; p.z += Math.sin(a) * b; }
        pos.push(p.x, p.y, p.z);
      }
    }
    const down = rings[0].y > rings.at(-1).y, tri = (a, b, c) => down ? idx.push(a, b, c) : idx.push(a, c, b);
    for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) {
      const k = (i + 1) % m, a = j * m + i, b = j * m + k, c = a + m, d = b + m;
      tri(a, b, d); tri(a, d, c);
    }
    if (caps && !open) for (const j of [0, rows]) {
      const r = ringAt(rings, j / rows), at = pos.length / 3; pos.push(r.x, r.y, r.z);
      for (let i = 0; i < seg; i++) { const a = j * m + i, b = j * m + (i + 1) % m; j ? tri(a, b, at) : tri(b, a, at); }
    }
    return this.add(pos, idx, rest);
  }
  // A flattened, tapering strand along a curve: hair locks, straps, drawstrings, fingers.
  strand(points, { width, depth = width * .4, out, seg = 6, rows = 10, taper = w => 1 - w ** 2.2, ...rest }) {
    rows = Math.max(5, Math.round(rows * this.detail)); if (this.detail < 1) seg = Math.min(seg, 5);
    const curve = new THREE.CatmullRomCurve3(points), pos = [], uv = [], id = this.matt ? 57 : this.parts.length % 56, // 57: hair too tightly curled to shine
      idx = [], t = new THREE.Vector3(), o = new THREE.Vector3(), s = new THREE.Vector3(), p = new THREE.Vector3();
    for (let j = 0; j <= rows; j++) {
      const v = j / rows; curve.getPoint(v, p); curve.getTangent(v, t); out(p, o, v); s.crossVectors(t, o).normalize(); o.crossVectors(s, t).normalize();
      const k = Math.max(.02, taper(v)), w = width * k, d = depth * (.35 + .65 * k);
      for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2, x = Math.cos(a) * w / 2, z = Math.sin(a) * d / 2; pos.push(p.x + s.x * x + o.x * z, p.y + s.y * x + o.y * z, p.z + s.z * x + o.z * z); uv.push(id + v * .98, Math.cos(a)); }
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const k = (i + 1) % seg, a = j * seg + i, b = j * seg + k; idx.push(a, b, b + seg, a, b + seg, a + seg); }
    for (const j of [0, rows]) for (let i = 1; i < seg - 1; i++) j ? idx.push(j * seg, j * seg + i, j * seg + i + 1) : idx.push(0, i + 1, i);
    return this.add(pos, idx, this.kind === 'hair' ? { uv, ...rest } : rest); // a hair knows how far along it is, and how far across
  }
  merge() {
    let n = 0, m = 0; for (const g of this.parts) { n += g.attributes.position.count; m += g.index.count; }
    const out = new THREE.BufferGeometry(), idx = new Uint32Array(m);
    for (const [k, size, T] of [['position', 3, Float32Array], ['normal', 3, Float32Array], ['color', 3, Float32Array], ['uv', 2, Float32Array], ['skinIndex', 4, Uint16Array], ['skinWeight', 4, Float32Array]]) {
      const a = new T(n * size); let at = 0; for (const g of this.parts) { a.set(g.attributes[k].array, at); at += g.attributes[k].array.length; }
      out.setAttribute(k, new THREE.BufferAttribute(a, size));
    }
    let at = 0, base = 0; for (const g of this.parts) { const a = g.index.array; for (let i = 0; i < a.length; i++) idx[at + i] = a[i] + base; at += a.length; base += g.attributes.position.count; g.dispose(); }
    out.setIndex(new THREE.BufferAttribute(idx, 1)); return out;
  }
}
export { lerp };
