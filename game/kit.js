// A small modelling kit for the city: walls with real openings, boxes, turned and swept shapes.
// Everything is collected per material and per part of the city, then merged into a few meshes.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const v = new THREE.Vector3(), n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), col = new THREE.Color();
const cache = new Map();
const rgb = c => { if (c?.isColor) return [c.r, c.g, c.b]; if (!cache.has(c)) { col.set(c); cache.set(c, [col.r, col.g, col.b]); } return cache.get(c); };
export const seeded = s => () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; };
export const tint = (c, k) => { const [r, g, b] = rgb(c); return new THREE.Color(r * k, g * k, b * k); };

// The same points, shared out between squares of the map.
function cut(g, B, cell) {
  const by = new Map(); for (let i = 0; i < B.i.length; i += 3) { const a = B.i[i] * 3, k = `${Math.floor(B.p[a] / cell)},${Math.floor(B.p[a + 2] / cell)}`; if (!by.has(k)) by.set(k, []); by.get(k).push(B.i[i], B.i[i + 1], B.i[i + 2]); }
  return [...by.values()].map(list => { const q = new THREE.BufferGeometry(), box = new THREE.Box3(), v = new THREE.Vector3(); for (const n in g.attributes) q.setAttribute(n, g.attributes[n]); q.setIndex(list); for (const i of list) box.expandByPoint(v.fromArray(B.p, i * 3)); q.boundingBox = box; q.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); return q; });
}
export class Kit {
  constructor() { this.parts = new Map(); this.zone = 'all'; this.m = new THREE.Matrix4(); this.solids = []; this.floors = []; this.signals = []; this.seats = []; this.shutters = []; this.vehicles = []; this.pieces = []; }

  // A parked vehicle: a model that is put here once it has loaded. `draw` is the plain one that stands in if it never does.
  park(kind, colour, draw) { this.vehicles.push({ kind, colour, draw, zone: this.zone, m: this.m.clone() }); }

  // A piece of furniture: a model that is put here once it has loaded. What it does (seats, collisions) stays with the kit.
  // `as` moves, turns and stretches it. `draw` is the plain one that stands in if the model can't be had.
  put(kind, { x = 0, y = 0, z = 0, turn = 0, size = 1, part = 0 } = {}, draw) { const [a, b, c] = Array.isArray(size) ? size : [size, size, size], m = new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z).scale(v.set(a, b, c)); this.pieces.push({ kind, part, draw, zone: this.zone, at: this.m.clone(), m: m.premultiply(this.m) }); }

  // Work in a local space at (x, z), turned by `turn`. +z faces the street.
  at(x, z, turn = 0, y = 0) { this.m.makeRotationY(turn).setPosition(x, y, z); return this; }
  within(x, y, z, turn, fn) { const old = this.m.clone(); this.m.multiply(new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z)); fn(); this.m.copy(old); }

  bin(mat) { const k = `${this.zone}|${mat}`; if (!this.parts.has(k)) this.parts.set(k, { p: [], n: [], c: [], u: [], i: [] }); return this.parts.get(k); }

  // Four corners, anticlockwise seen from outside. `uv` is a tile rectangle, otherwise metres.
  quad(mat, a, b, c, d, colour = '#fff', { uv, low = 1 } = {}) {
    const B = this.bin(mat), base = B.p.length / 3, k = rgb(colour);
    e1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); e2.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    const w = e1.length(), h = e2.length(); n.crossVectors(e1, e2).normalize();
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z), auto = p => ay > ax && ay > az ? [p[0], -p[2]] : ax > az ? [-p[2] * Math.sign(n.x), p[1]] : [p[0] * Math.sign(n.z), p[1]];
    n.transformDirection(this.m);
    const U = uv ? [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]] : [a, b, c, d].map(auto);
    [a, b, c, d].forEach((p, i) => { v.set(...p).applyMatrix4(this.m); B.p.push(v.x, v.y, v.z); B.n.push(n.x, n.y, n.z); B.u.push(...U[i]); const s = i < 2 ? low : 1; B.c.push(k[0] * s, k[1] * s, k[2] * s); });
    B.i.push(base, base + 1, base + 2, base, base + 2, base + 3); return [w, h];
  }

  // Box standing on y, centred on x and z. `skip` leaves out faces nobody can see.
  box(mat, x, y, z, w, h, d, colour, { skip = '', low = 1, top } = {}) {
    const a = x - w / 2, b = x + w / 2, c = y, e = y + h, f = z - d / 2, g = z + d / 2, o = { low };
    if (!skip.includes('f')) this.quad(mat, [a, c, g], [b, c, g], [b, e, g], [a, e, g], colour, o);
    if (!skip.includes('b')) this.quad(mat, [b, c, f], [a, c, f], [a, e, f], [b, e, f], colour, o);
    if (!skip.includes('l')) this.quad(mat, [a, c, f], [a, c, g], [a, e, g], [a, e, f], colour, o);
    if (!skip.includes('r')) this.quad(mat, [b, c, g], [b, c, f], [b, e, f], [b, e, g], colour, o);
    if (!skip.includes('t')) this.quad(mat, [a, e, g], [b, e, g], [b, e, f], [a, e, f], top || colour);
    if (!skip.includes('u')) this.quad(mat, [a, c, f], [b, c, f], [b, c, g], [a, c, g], colour, { low: .8 });
  }

  // A wall in the plane z, from x0..x1 and y0..y1, with holes. Each hole gets its reveals; `depth` is how far they go in.
  wall(mat, x0, x1, y0, y1, z, holes, colour, { depth = .22, reveal, low } = {}) {
    const near = (l, q) => l.some(k => Math.abs(k - q) < 1e-4) || l.push(q), xs = [x0, x1], ys = [y0, y1];
    for (const h of holes) { near(xs, h[0]); near(xs, h[1]); near(ys, h[2]); near(ys, h[3]); }
    xs.sort((a, b) => a - b); ys.sort((a, b) => a - b);
    for (let j = 0; j < ys.length - 1; j++) {
      const cy = (ys[j] + ys[j + 1]) / 2; let from = null;
      for (let i = 0; i < xs.length; i++) {
        const cx = (xs[i] + xs[i + 1]) / 2, open = i === xs.length - 1 || holes.some(h => cx > h[0] && cx < h[1] && cy > h[2] && cy < h[3]);
        if (!open && from === null) from = xs[i];
        if (open && from !== null) { this.quad(mat, [from, ys[j], z], [xs[i], ys[j], z], [xs[i], ys[j + 1], z], [from, ys[j + 1], z], colour, { low: j === 0 && low ? low : 1 }); from = null; }
      }
    }
    const r = reveal || tint(colour, .78), k = z - depth;
    for (const [a, b, c, d] of holes) {
      this.quad(mat, [a, c, z], [a, c, k], [a, d, k], [a, d, z], r); this.quad(mat, [b, c, k], [b, c, z], [b, d, z], [b, d, k], r);
      this.quad(mat, [a, d, k], [b, d, k], [b, d, z], [a, d, z], tint(r, .7)); this.quad(mat, [a, c, z], [b, c, z], [b, c, k], [a, c, k], r);
    }
  }

  // Any prepared geometry (needs position and normal), placed in the local space.
  geo(mat, g, colour = '#fff', matrix, shade) {
    const B = this.bin(mat), base = B.p.length / 3, m = matrix ? this.m.clone().multiply(matrix) : this.m, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, k = rgb(colour);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const s = shade ? shade(v) : 1; v.applyMatrix4(m); B.p.push(v.x, v.y, v.z); n.fromBufferAttribute(N, i).transformDirection(m); B.n.push(n.x, n.y, n.z); B.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); B.c.push(k[0] * s, k[1] * s, k[2] * s); }
    if (g.index) for (const i of g.index.array) B.i.push(base + i); else for (let i = 0; i < P.count; i++) B.i.push(base + i);
  }
  // Turned on a lathe: profile is [radius, height] pairs.
  turned(mat, x, y, z, profile, colour, seg = 12, squash = 1) { this.geo(mat, new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(p[0], p[1])), seg), colour, new THREE.Matrix4().makeScale(1, 1, squash).setPosition(x, y, z)); }
  // A round bar swept through points.
  tube(mat, pts, r, colour, seg = 6, rows = pts.length * 3) { this.geo(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal'), rows, r, seg), colour); }
  // An outline in x and y, pushed out along z with softened edges.
  slab(mat, outline, z, depth, colour, bevel = .03, holes = []) {
    const s = new THREE.Shape(outline.map(p => new THREE.Vector2(p[0], p[1]))); for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1]))));
    this.geo(mat, new THREE.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 8 }), colour, new THREE.Matrix4().makeTranslation(0, 0, z - depth / 2 + bevel));
  }

  // Pressed metal: the same outline with every corner drawn round, wide soft edges, and light that runs over it without a break.
  // `lean` draws the sides in towards the top, as the sides of a car are.
  body(mat, outline, z, depth, colour, bevel = .1, { round = .09, lean = 0 } = {}) {
    const s = new THREE.Shape(), n = outline.length, V = i => outline[(i + n) % n], along = (a, b, d) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = Math.min(.5, d / l); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
    for (let i = 0; i < n; i++) { const p = V(i), a = along(p, V(i - 1), round), b = along(p, V(i + 1), round); if (i) s.lineTo(...a); else s.moveTo(...a); s.quadraticCurveTo(p[0], p[1], ...b); } s.closePath();
    let g = new THREE.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * .8, bevelOffset: -bevel * .8, bevelSegments: 5, curveSegments: 4, steps: 2 }); g.translate(0, 0, bevel - depth / 2);
    if (lean) { const P = g.attributes.position; g.computeBoundingBox(); const { min, max } = g.boundingBox; for (let i = 0; i < P.count; i++) { const u = (P.getY(i) - min.y) / (max.y - min.y); P.setZ(i, P.getZ(i) * (1 - lean * u * u)); } }
    g = toCreasedNormals(g, .75); this.geo(mat, g, colour, new THREE.Matrix4().makeTranslation(0, 0, z));
  }

  // Something you cannot walk through.
  solid(x, z, w, d, h = 3, y = 0, kind) {
    let a = 1e9, b = -1e9, c = 1e9, e = -1e9;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(x + i * w / 2, 0, z + j * d / 2).applyMatrix4(this.m); a = Math.min(a, v.x); b = Math.max(b, v.x); c = Math.min(c, v.z); e = Math.max(e, v.z); }
    this.solids.push({ x0: a, x1: b, z0: c, z1: e, y0: y, y1: y + h, kind });
  }
  // The same, but round: a bush, a chair, the rim of a pond.
  post(x, z, r, h = 1, kind) { v.set(x, 0, z).applyMatrix4(this.m); this.solids.push({ x0: v.x - r, x1: v.x + r, z0: v.z - r, z1: v.z + r, y0: 0, y1: h, round: true, kind }); }
  // A raised floor or a ramp you can stand on: height h0 at the back (-z) to h1 at the front (+z).
  floor(x, z, w, d, h0, h1 = h0) { const a = this.world(x - w / 2, 0, z - d / 2), b = this.world(x + w / 2, 0, z + d / 2), back = this.world(x, 0, z - d / 2), front = this.world(x, 0, z + d / 2); this.floors.push({ x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z), back, front, h0: h0 + a.y, h1: h1 + a.y }); }
  // Somewhere to sit, looking along +z. `desk` is how far in front a laptop goes.
  seat(x, z, y = .45, desk = 0, more = {}) { const p = this.world(x, y, z), f = this.world(x, y, z + 1), d = desk && this.world(x, .745, z + desk); this.seats.push({ x: p.x, z: p.z, y, turn: Math.atan2(f.x - p.x, f.z - p.z), desk: d ? { x: d.x, y: d.y, z: d.z } : null, zone: this.zone, ...more }); }
  world(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.m); }

  // light: small parts cast no shadow, for phones. cell: cut the city into squares this wide, so that only what is in view is drawn.
  build(materials, scene, light = false, cell = 0) {
    const out = [];
    for (const [key, B] of this.parts) {
      const mat = key.split('|')[1], g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); g.setIndex(B.i);
      if (!materials[mat]) throw new Error(`No material called ${mat}`);
      for (const piece of cell && !key.startsWith('room') && !['pool', 'far', 'ground'].includes(mat) ? cut(g, B, cell) : [g]) { const mesh = new THREE.Mesh(piece, materials[mat]); mesh.name = key; mesh.castShadow = !['lit', 'sign', 'paint', 'ground', 'paving', 'grass', 'far', 'glow', 'pool'].includes(mat) && !(light && ['metal', 'trim', 'rubber'].includes(mat)); mesh.receiveShadow = !['lit', 'far', 'glow', 'pool'].includes(mat); mesh.matrixAutoUpdate = false; mesh.userData.small = ['metal', 'trim', 'rubber'].includes(mat); scene.add(mesh); out.push(mesh); }
    }
    this.parts.clear(); return out;
  }
}
