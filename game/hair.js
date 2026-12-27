// Hair, built lock by lock over the skull. Each lock follows the head, then falls.
import * as THREE from 'three';
import { smooth, ringAt, ringPoint } from './skin.js';
import { HEAD, onHead } from './head.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const FRONT = Math.PI / 2;

export function addHair(b, style, [root, tip], f, side = 1) {
  const r = rnd(77), A = new THREE.Color(root), B = new THREE.Color(tip), c = new THREE.Color(), SHINE = new THREE.Color(root).lerp(new THREE.Color('#e8c9a6'), .45);
  const long = style === 'long';
  const shade = (bottom, top = .24) => p => { const t = smooth(top, bottom, p.y); return c.copy(A).lerp(B, long ? smooth(.1, -.2, p.y) : t * .8).multiplyScalar(.9 + .24 * Math.abs(Math.sin(Math.atan2(p.z, p.x) * 23))).lerp(SHINE, .3 * Math.exp(-(((p.y - .182 - .006 * Math.sin(Math.atan2(p.z, p.x) * 19)) / .011) ** 2))); };
  const hang = p => { const w = smooth(.02, -.22, p.y) * .85; return [['head', 1 - w], ['hair', w]]; };
  // Falling hair rests on the shoulders and back; it never sinks into the clothes.
  const clear = p => {
    const h = f.chin + p.y, over = f.neck + .02 - h; if (over < 0) return; const s = smooth(0, .07, over), rx = (.085 + s * (f.shoulderX * .8 - .05)) * 1, rz = .085 + s * .055 + Math.min(.03, over * .1), z = p.z + .012, k = Math.hypot(p.x / rx, z / rz);
    if (k < 1) { const m = 1 / Math.max(.05, k); if (Math.abs(z) > .015) p.z = z * m - .012; else p.z = rz * Math.sqrt(Math.max(0, 1 - (p.x / rx) ** 2)); p.x += Math.sign(p.x) * Math.max(0, .055 - Math.abs(p.x)) * s; }
  };
  const outward = (p, o) => o.set(p.x, .02, p.z + .012).normalize();

  // The cap: hair lying on the skull, down to the hairline.
  const line = { crop: [.172, .075], buzz: [.176, .07], braid: [.182, .05], curls: [.176, .055], bun: [.184, .05], textured: [.176, .062], swept: [.18, .062], ponytail: [.182, .05], bob: [.178, .02], long: [.178, .02] }[style];
  const cap = [], rows = 14, seg = 40, idx = [], p = V(), thick = style === 'buzz' ? .004 : style === 'crop' ? .006 : .011;
  for (let j = 0; j <= rows; j++) for (let i = 0; i < seg; i++) {
    const a = i / seg * Math.PI * 2, front = Math.max(0, Math.sin(a)), ear = Math.max(0, 1 - Math.abs(Math.abs(Math.cos(a)) - 1) * 9) * (front > 0 ? 1 : .4);
    const low = THREE.MathUtils.lerp(line[1], line[0], smooth(.12, .62, front)) + (style === 'bob' || long ? 0 : ear * .022);
    const y = THREE.MathUtils.lerp(.2365, low, Math.sin(j / rows * Math.PI / 2) ** 1.1);
    onHead(a, y, thick * (j === rows ? .1 : 1) * (1 + .12 * Math.sin(a * 21)), p); if (!j) p.set(0, .2365 + thick, -.012); cap.push(p.x, p.y, p.z);
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const k = (i + 1) % seg, a = j * seg + i, d = j * seg + k; idx.push(a, d, d + seg, a, d + seg, a + seg); }
  b.add(cap, idx, { color: shade(.05), weights: 'head', matrix: HEAD });

  // One lock: starts at angle a on the crown, slides to angle a2 by the time it leaves the head, then falls `drop` below `leave`.
  const lock = ({ a, a2 = a, top = .225, leave, drop = 0, lift = .014, flare = 0, curl = 0, width = .034, depth, tipZ = 0 }) => {
    const pts = [], q = V(), n = 5;
    for (let i = 0; i <= n; i++) { const t = i / n, y = THREE.MathUtils.lerp(top, leave, t); onHead(THREE.MathUtils.lerp(a, a2, t ** 1.4), y, lift * (.1 + 1.25 * Math.sin(Math.PI * Math.min(1, t * .72 + .06))), q); pts.push(q.clone()); }
    if (drop) { const e = pts.at(-1), dir = V(e.x, 0, e.z + .01).normalize(); for (let i = 1; i <= 6; i++) { const t = i / 6; pts.push(V(e.x + dir.x * (flare * t * t + curl * Math.sin(t * 5)), e.y - drop * t, e.z + dir.z * (flare * t * t + curl * Math.sin(t * 5)) + tipZ * t)); }
      for (const p of pts) clear(p); }
    b.strand(pts, { width, depth: depth || width * .42, out: outward, rows: drop > .1 ? 22 : 11, taper: t => (t < .15 ? .55 + t * 3 : 1) * (1 - smooth(.55, 1, t) ** 1.5 * .96), color: shade(leave - drop), weights: hang, matrix: HEAD });
  };
  const around = (n, from, to, f) => { for (let i = 0; i < n; i++) f(THREE.MathUtils.lerp(from, to, (i + .5) / n), i / (n - 1), r()); };

  if (style === 'long' || style === 'bob') {
    const drop = long ? .3 : .035, base = long ? .02 : .03;
    around(15, Math.PI * 1.02, Math.PI * 1.98, (a, t, k) => lock({ a, leave: base, drop: drop + k * .06, flare: long ? .012 : .018, curl: long ? .012 * (k - .3) : 0, width: .05, lift: .02 }));
    around(13, Math.PI * .98, Math.PI * 2.02, (a, t, k) => lock({ a, leave: base + .02, drop: drop * .8 + k * .05, flare: .03, curl: long ? .014 * (k - .5) : -.004, width: .044, lift: .03 }));
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) lock({ a: FRONT + s * (.8 + i * .24), a2: FRONT + s * (long ? 1.42 + i * .2 : 1.2 + i * .2), leave: .06, drop: long ? .22 + i * .04 : .05, flare: long ? .05 : .006 + i * .006, width: long ? .03 : .036, lift: .02, curl: long ? .008 : 0, tipZ: long ? .05 - i * .03 : .012 });
    around(8, FRONT - .85, FRONT + .8, (a, t, k) => { const off = (a - FRONT - .28 * side); lock({ a: FRONT + .28 * side + off * .35, a2: a + off * .22, top: .228, leave: .128 + Math.abs(off) * -.03 + k * .014, width: .036, lift: .02 }); });
  }
  if (style === 'ponytail') {
    around(16, Math.PI * .95, Math.PI * 2.05, (a, t) => lock({ a, a2: a + (Math.PI * 1.5 - a) * .5, top: .222, leave: .15, width: .04, lift: .015 }));
    around(9, FRONT - 1.2, FRONT + 1.2, a => lock({ a: a * .6 + FRONT * .4, a2: a + Math.sign(a - FRONT) * .5, top: .234, leave: .165, width: .036, lift: .015 }));
    for (let i = 0; i < 9; i++) { const s = (i / 8 - .5) * 2, k = r(); b.strand([V(s * .012, .185, -.105), V(s * .03, .2, -.15), V(s * .042, .12, -.185 - k * .01), V(s * .04, .0, -.17), V(s * .03 + k * .01, -.14 - k * .05, -.15)], { width: .038, out: (q, o) => o.set(s * .5, .1, -1).normalize(), rows: 16, taper: t => (t < .1 ? .6 + t * 4 : 1) * (1 - smooth(.6, 1, t) * .97), color: shade(-.1), weights: hang, matrix: HEAD }); }
    for (const s of [-1, 1]) lock({ a: FRONT + s * .55, a2: FRONT + s * 1.02, leave: .09, drop: .05, width: .016, lift: .016 });
  }
  if (style === 'braid') {
    around(16, Math.PI * .95, Math.PI * 2.05, a => lock({ a, a2: a + (Math.PI * 1.5 - a) * .55, top: .222, leave: .09, width: .04, lift: .014 }));
    around(10, FRONT - 1.25, FRONT + 1.25, a => lock({ a: a * .45 + FRONT * .55, a2: a + Math.sign(a - FRONT) * .5, top: .236, leave: .15, width: .036, lift: .014 }));
    // Two crossing strands, twist by twist, down the middle of the back.
    const mid = t => V(0, .1 - t * .43, -.108 - .05 * smooth(0, .3, t) - .008 * Math.sin(t * 9));
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const t = (i + (s > 0 ? .5 : 0)) / 9.5, k = 1 - t * .45, a = mid(t), c = mid(Math.min(1, t + .1)); b.strand([V(a.x + s * .021 * k, a.y + .016, a.z), V(a.x + s * .017 * k, a.y - .008, a.z - .014 * k), V(c.x - s * .012 * k, c.y, c.z - .004)], { width: .034 * k, depth: .026 * k, out: (p, o) => o.set(s * .35, 0, -1).normalize(), rows: 8, taper: v => .5 + .6 * Math.sin(Math.PI * v), color: shade(-.2), weights: hang, matrix: HEAD }); }
    const e = mid(1); b.strand([V(e.x, e.y + .01, e.z), V(e.x, e.y - .04, e.z - .006), V(e.x + .004, e.y - .085, e.z + .004)], { width: .03, depth: .022, out: (p, o) => o.set(0, 0, -1), rows: 8, taper: v => 1 - smooth(.4, 1, v) * .9, color: shade(-.3), weights: hang, matrix: HEAD });
    for (const s of [-1, 1]) lock({ a: FRONT + s * .6, a2: FRONT + s * 1.05, leave: .085, drop: .06, width: .014, lift: .016, curl: .005 });
  }
  if (style === 'textured' || style === 'swept') {
    const sw = style === 'swept';
    around(17, Math.PI * .95, Math.PI * 2.05, (a, t, k) => lock({ a, a2: a + .18, top: .228, leave: .062 + k * .02, width: .036, lift: .02, drop: .012, flare: .012 }));
    around(13, Math.PI * .97, Math.PI * 2.03, (a, t, k) => lock({ a: a + .2, a2: a - .1, top: .236, leave: .115 + k * .03, width: .036, lift: .021, drop: .012, flare: .012 }));
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) lock({ a: FRONT + s * (.9 + i * .25), a2: FRONT + s * (1.22 + i * .25), leave: .095 - i * .008, width: .026, lift: .015 });
    around(9, FRONT - .95, FRONT + .95, (a, t, k) => { const off = a - FRONT; lock(sw
      ? { a: FRONT + .75 * side - (off + .95) * .12 * side, a2: a - .3 * side, top: .236, leave: .165 + .02 * Math.sin(t * 3) , width: .04, lift: .036 }
      : { a: FRONT + off * .5, a2: a + .24 * side, top: .24, leave: .13 + k * .034 + Math.abs(off) * .006, width: .032 + k * .01, lift: .024 + k * .01 }); });
    around(8, 0, Math.PI * 2, (a, t, k) => lock({ a, a2: a + .5, top: .24, leave: .185, width: .038, lift: .019 + k * .006 }));
  }
  if (style === 'curls') {
    // Loose curls: short coils standing off the skull, fuller at the crown, softer round the face.
    const coil = (a, y, size, k) => { const p0 = onHead(a, y, .006, V()).clone(), out = V(p0.x, Math.max(0, y - .12) * .9, p0.z + .012).normalize(), up = V(0, 1, 0), u = V().crossVectors(up, out).normalize(), v = V().crossVectors(out, u).normalize(), pts = []; for (let i = 0; i <= 9; i++) { const t = i / 9, w = t * 7.6 + k * 6, r0 = size * (.34 + .16 * Math.sin(t * Math.PI)); pts.push(p0.clone().addScaledVector(out, size * (.15 + t * .75)).addScaledVector(u, Math.cos(w) * r0).addScaledVector(v, Math.sin(w) * r0 - t * size * .35)); } b.strand(pts, { width: size * .52, depth: size * .4, out: outward, rows: 12, taper: t => .7 + .5 * Math.sin(Math.PI * Math.min(1, t * .9 + .1)) - smooth(.8, 1, t) * .6, color: shade(.05), weights: 'head', matrix: HEAD }); };
    [[.225, 9, .036], [.2, 15, .037], [.168, 17, .036]].forEach(([y, n, z], j) => around(n, 0, Math.PI * 2, (a, t, k) => coil(a + j * .3, y + k * .01, z, k)));
    [[.135, 13, .034], [.1, 12, .031], [.068, 10, .027]].forEach(([y, n, z], j) => around(n, Math.PI * .93, Math.PI * 2.07, (a, t, k) => coil(a + j * .1, y + k * .008, z, k)));
    around(7, FRONT - .95, FRONT + .95, (a, t, k) => coil(a, .172 + k * .012 - Math.abs(a - FRONT) * .012, .031, k));
  }
  if (style === 'bun') {
    around(18, Math.PI * .92, Math.PI * 2.08, a => lock({ a, a2: a + (Math.PI * 1.5 - a) * .42, top: .2, leave: .085, width: .04, lift: .013 }));
    around(12, FRONT - 1.35, FRONT + 1.35, a => lock({ a: a * .5 + FRONT * .5, a2: a + Math.sign(a - FRONT) * .5, top: .236, leave: .158, width: .036, lift: .014 }));
    const o = V(0, .232, -.088); for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2, u = V(Math.cos(a), Math.sin(a) * .62, Math.sin(a) * -.78).normalize(), w = V(0, .78, -.62), pts = []; for (let q = 0; q <= 7; q++) { const t = q / 7 * Math.PI * .92 + .05; pts.push(o.clone().addScaledVector(w, -Math.cos(t) * .036).addScaledVector(u.clone().applyAxisAngle(w.clone().normalize(), q * .16), Math.sin(t) * .043)); } b.strand(pts, { width: .034, depth: .018, out: (p, n) => n.copy(p).sub(o).normalize(), rows: 14, taper: t => .55 + .5 * Math.sin(Math.PI * t), color: shade(.12), weights: 'head', matrix: HEAD }); }
    for (const s of [-1, 1]) lock({ a: FRONT + s * .62, a2: FRONT + s * 1.05, leave: .085, drop: .06, width: .014, lift: .016, curl: .006 });
  }
  if (style === 'crop') {
    around(11, FRONT - 1, FRONT + 1, (a, t, k) => lock({ a: FRONT + (a - FRONT) * .8, a2: a + .1, top: .238, leave: .172 + k * .008, width: .028, lift: .02 }));
    around(16, 0, Math.PI * 2, (a, t, k) => lock({ a, a2: a + .35, top: .243, leave: .196 + k * .01, width: .03, lift: .02 }));
  }
}
