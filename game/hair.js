// Hair, built lock by lock over the skull. Each lock follows the head, then falls.
import * as THREE from 'three';
import { smooth } from './skin.js';
import { HEAD, onHead, headRing } from './head.js';
import { hairOf, skinOf } from './looks.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const FRONT = Math.PI / 2;

// Styles so close to the skull that a cap sits straight on top of them.
export const CLOSE = ['buzz', 'crop', 'shaved', 'cornrows', 'pixie'];
// How far down each long style reaches, for colour that changes on the way.
const ENDS = { long: -.3, wavy: -.3, layered: -.28, fringe: -.28, longcurls: -.24, halfup: -.27, ponytail: -.2, braid: -.35, locs: -.2, twists: -.1, boxbraids: -.32, bob: -.02, cornrows: -.05 };
const SIDES = { left: -1, centre: 0, right: 1 };

export function addHair(b, style, [root, tip], f, look = {}) {
  const r = rnd(77), A = new THREE.Color(root), B = new THREE.Color(tip), c = new THREE.Color(), SHINE = new THREE.Color(root).lerp(new THREE.Color('#e8c9a6'), .3), side = SIDES[look.part] ?? 1;
  const long = ['long', 'wavy', 'layered', 'fringe', 'halfup'].includes(style), low = ENDS[style] ?? .05, { way, colour, amount = .5 } = look.tint || {}, T = way && new THREE.Color(hairOf(colour)[0]), size = look.hairSize || {}; let one = 0; // one: a number for the lock being made
  const dye = p => { if (!T) return c; const down = Math.min(1, Math.max(0, (.2 - p.y) / (.2 - low))), k = way === 'ends' ? smooth(1 - amount * .8, 1.05 - amount * .4, down) : way === 'ombre' ? smooth(.45 - amount * .45, 1.1 - amount * .3, down) : way === 'roots' ? 1 - smooth(amount * .3, amount * .75 + .1, down) : way === 'halves' ? smooth(-.006, .006, p.x) : one < amount * .75 ? way === 'highlights' ? .85 : .9 : 0; return c.lerp(T, k); };
  const shade = (bottom, top = .24) => p => { const t = smooth(top, bottom, p.y); c.copy(A).lerp(B, long ? smooth(.1, -.2, p.y) : t * .8); return dye(p).multiplyScalar(.76 + .2 * one + .1 * Math.abs(Math.sin(Math.atan2(p.z, p.x) * 23))); };
  const lower = b.index.tips === undefined ? 'hair' : 'tips', hang = p => { const w = smooth(.02, -.1, p.y) * .9, t = smooth(-.1, -.26, p.y) * .85; return lower === 'hair' ? [['head', 1 - w], ['hair', w]] : [['head', 1 - w], ['hair', w * (1 - t)], ['tips', w * t]]; };
  // Length and fullness, on top of what the style is by itself.
  const hat = ['cap', 'beanie', 'turban'].some(e => look.extras?.includes(e)), press = v => { const m = smooth(.1, .16, v.y); if (!m) return; v.y = Math.min(v.y, .241); const e = headRing(Math.min(.225, v.y)), dz = v.z - e.z, k = Math.hypot(v.x / (e.rx + .008), dz / ((dz > 0 ? e.rf : e.rb) + .008)); if (k > 1) { const q = 1 + (1 / k - 1) * m; v.x *= q; v.z = e.z + dz * q; } };
  const fit = b.warp, more = 1 + (size.volume || 0) * .075, far = 1 + (size.length || 0) * .5; b.warp = v => { if (v.y < .06) v.y = .06 + (v.y - .06) * far; v.x *= more; v.z = (v.z + .01) * more - .01; if (v.y > .15) v.y = .15 + (v.y - .15) * (1 + (more - 1) * 1.2); if (hat) press(v); fit?.(v); };
  // Falling hair rests on the shoulders and back; it never sinks into the clothes.
  const clear = (p, from = Math.sign(p.x)) => {
    const h = f.chin + p.y, over = f.neck + .02 - h; if (over < 0) return; const s = smooth(0, .07, over), rx = (.085 + s * (f.shoulderX * .8 - .05)) * 1, rz = .09 + s * .062 + Math.min(.03, over * .1), z = p.z + .012, k = Math.hypot(p.x / rx, z / rz);
    if (k < 1) { const m = 1 / Math.max(.05, k); if (Math.abs(z) > .015) p.z = z * m - .012; else p.z = rz * Math.sqrt(Math.max(0, 1 - (p.x / rx) ** 2)); if (z > 0) p.x += from * Math.max(0, .055 - p.x * from) * s; }
  };
  const outward = (p, o) => o.set(p.x, .02, p.z + .012).normalize();

  // The cap: hair lying on the skull, down to the hairline.
  const line = { crop: [.172, .075], buzz: [.176, .07], braid: [.182, .05], curls: [.176, .055], bun: [.184, .05], textured: [.176, .062], swept: [.18, .062], ponytail: [.182, .05], bob: [.178, .02], long: [.178, .02], pixie: [.176, .062], afro: [.182, .032], coils: [.18, .06], puffs: [.186, .05], locs: [.184, .05], twists: [.182, .055], boxbraids: [.186, .05], cornrows: [.186, .05], shaved: [.18, .068], halfup: [.182, .02], lowbun: [.184, .05], longcurls: [.182, .03] }[style] || [.178, .02], scalp = ['shaved', 'cornrows', 'boxbraids', 'locs', 'twists'].includes(style), skin = new THREE.Color(skinOf(look.skin)[0]), through = { shaved: .62, cornrows: .34, boxbraids: .14 }[style] || .1;
  const cap = [], rows = 14, seg = 40, idx = [], p = V(), thick = scalp ? .0016 : style === 'buzz' ? .004 : style === 'crop' || style === 'pixie' ? .006 : .011, capUV = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i < seg; i++) {
    const a = i / seg * Math.PI * 2, front = Math.max(0, Math.sin(a)), ear = Math.max(0, 1 - Math.abs(Math.abs(Math.cos(a)) - 1) * 9) * (front > 0 ? 1 : .4);
    const low = THREE.MathUtils.lerp(line[1], line[0], smooth(.12, .62, front)) + (style === 'bob' || long || style === 'longcurls' ? 0 : ear * .022);
    const y = THREE.MathUtils.lerp(.2365, low, Math.sin(j / rows * Math.PI / 2) ** 1.1);
    onHead(a, y, thick * (j === rows ? .1 : 1) * (1 + .12 * Math.sin(a * 21)), p); if (!j) p.set(0, .2365 + thick, -.012); cap.push(p.x, p.y, p.z); capUV.push(59 + j / rows * .98, Math.sin(a * 10));
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const k = (i + 1) % seg, a = j * seg + i, d = j * seg + k; idx.push(a, d, d + seg, a, d + seg, a + seg); }
  one = .4; const plain = shade(.05); b.add(cap, idx, { color: scalp ? p => plain(p).lerp(skin, through) : plain, weights: 'head', matrix: HEAD, uv: capUV });
  if (style === 'shaved') { b.warp = fit; return; }

  // One lock: starts at angle a on the crown, slides to angle a2 by the time it leaves the head, then falls `drop` below `leave`.
  const lock = ({ a, a2 = a, top = .225, leave, drop = 0, lift = .014, flare = 0, curl = 0, width = .034, depth, tipZ = 0, wave = 0, waves = 11, taper, seg, rows, own }) => {
    one = own ?? r2(); const pts = [], q = V(), n = 5, phase = one * 6;
    for (let i = 0; i <= n; i++) { const t = i / n, y = THREE.MathUtils.lerp(top, leave, t); onHead(THREE.MathUtils.lerp(a, a2, t ** 1.4), y, lift * (.1 + 1.25 * Math.sin(Math.PI * Math.min(1, t * .72 + .06))), q); pts.push(q.clone()); }
    if (drop) { const e = pts.at(-1), dir = V(e.x, 0, e.z + .01).normalize(); const m = wave ? 14 : 6; for (let i = 1; i <= m; i++) { const t = i / m, s = flare * t * t + curl * Math.sin(t * 5) + wave * .55 * Math.sin(t * waves + phase), x = wave * Math.cos(t * waves + phase) * smooth(0, .25, t); pts.push(V(e.x + dir.x * s - dir.z * x, e.y - drop * t, e.z + dir.z * s + dir.x * x + tipZ * t)); }
      const from = Math.sign(e.x) || 1; for (const p of pts) clear(p, from); }
    b.strand(pts, { width, depth: depth || width * .42, out: outward, seg: seg || 6, rows: rows || (wave ? 34 : drop > .1 ? 22 : 11), taper: taper || (t => (t < .15 ? .55 + t * 3 : 1) * (1 - smooth(.55, 1, t) ** 1.5 * .96)), color: shade(leave - drop), weights: hang, matrix: HEAD });
  };
  const r2 = rnd(411), around = (n, from, to, f) => { for (let i = 0; i < n; i++) f(THREE.MathUtils.lerp(from, to, (i + .5) / n), i / (n - 1), r()); };

  const knot = (o, k = 1) => { const w1 = o.y > .15 ? V(0, .78, -.62) : V(0, .1, -.99); for (let i = 0; i < 11; i++) { one = r2(); const a = i / 11 * Math.PI * 2, u = V(Math.cos(a), Math.sin(a) * -w1.z, Math.sin(a) * w1.y).normalize(), w = w1.clone(), pts = []; for (let q = 0; q <= 7; q++) { const t = q / 7 * Math.PI * .92 + .05; pts.push(o.clone().addScaledVector(w, -Math.cos(t) * .036 * k).addScaledVector(u.clone().applyAxisAngle(w.clone().normalize(), q * .16), Math.sin(t) * .043 * k)); } b.strand(pts, { width: .034 * k, depth: .018, out: (p, n) => n.copy(p).sub(o).normalize(), rows: 14, taper: t => .55 + .5 * Math.sin(Math.PI * t), color: shade(.12), weights: 'head', matrix: HEAD }); } };
  const rope = (knots, deep) => t => (1 - smooth(.94, 1, t) * .5) * (1 - deep + deep * Math.abs(Math.sin(t * knots)));
  const oval = (centre, size, n, tufts, lump = .12) => { // a ball of tight curls
    const pos = [], idx = [], uv = [], R = 18, S = 26, v = V(); one = .35; for (let j = 0; j <= R; j++) for (let i = 0; i <= S; i++) { const a = i / S * Math.PI * 2, h = j / R * Math.PI, k = size * (1 + lump * Math.sin(a * 7 + h * 5) * Math.sin(h * 9 + a * 2) * Math.sin(h)); pos.push(centre.x + Math.sin(h) * Math.cos(a) * k, centre.y + Math.cos(h) * k, centre.z + Math.sin(h) * Math.sin(a) * k); uv.push(58 + j / R * .98, Math.sin(a * 6)); }
    for (let j = 0; j < R; j++) for (let i = 0; i < S; i++) { const q = S + 1, a = j * q + i; idx.push(a, a + 1, a + q + 1, a, a + q + 1, a + q); } b.add(pos, idx, { color: shade(.0), weights: n, matrix: HEAD, uv });
    for (let i = 0; i < tufts; i++) { const h = Math.acos(1 - 2 * (i + .5) / tufts), a = i * 2.39996; tuft(v.set(Math.sin(h) * Math.cos(a), Math.cos(h), Math.sin(h) * Math.sin(a)).clone(), centre, size * .93, size > .06 ? .017 : .014, n); }
  };
  const tuft = (out, from, dist, size, weights = 'head') => { one = r2(); b.matt = true; const u = V(0, 1, .01).cross(out).normalize(), v = V().crossVectors(out, u), pts = [], w0 = one * 6; for (let i = 0; i <= 6; i++) { const t = i / 6, w = w0 + t * 7.5; pts.push(from.clone().addScaledVector(out, dist + size * t * 1.1).addScaledVector(u, Math.cos(w) * size * .42).addScaledVector(v, Math.sin(w) * size * .42)); } b.strand(pts, { width: size * .62, depth: size * .5, seg: 4, rows: 7, out: (p, o) => o.copy(p).sub(from).normalize(), taper: t => .75 + .35 * Math.sin(Math.PI * t), color: shade(.02), weights, matrix: HEAD }); b.matt = false; };
  if (style === 'afro' || style === 'coils') { // a full, rounded shape grown from the whole scalp, softest at the hairline
    const big = style === 'afro', N = big ? .062 : .021, R = 26, S = 60, pos = [], id = [], uv = [], q = V(); one = .3;
    const edge = a => { const front = Math.max(0, Math.sin(a)); return THREE.MathUtils.lerp(line[1], line[0], smooth(.12, .62, front)); }, height = (a, v) => { const lump = Math.sin(a * 9 + v * 11) * Math.sin(v * 17 - a * 3); return N * Math.sin(Math.min(1, (1 - v) * (3.2 - 1.5 * Math.max(0, Math.sin(a))) + .1) * FRONT) * (1 + .1 * lump); };
    for (let j = 0; j <= R; j++) for (let i = 0; i <= S; i++) { const a = i / S * Math.PI * 2, v = j / R; onHead(a, THREE.MathUtils.lerp(.2365, edge(a), Math.sin(v * FRONT) ** 1.1), height(a, v), q); if (!j) q.set(0, .2365 + N, -.012); pos.push(q.x, q.y - (big ? .012 * v * v : 0), q.z); uv.push(57 + v * .98, Math.sin(a * 14)); }
    for (let j = 0; j < R; j++) for (let i = 0; i < S; i++) { const k = S + 1, a = j * k + i; id.push(a, a + 1, a + k + 1, a, a + k + 1, a + k); } b.add(pos, id, { color: shade(.05), weights: 'head', matrix: HEAD, uv });
    const n = big ? 520 : 300; for (let i = 0; i < n; i++) { const v = Math.sqrt((i + .5) / n), a = i * 2.39996 % (Math.PI * 2), y = THREE.MathUtils.lerp(.2365, edge(a), Math.sin(v * FRONT) ** 1.1), on = onHead(a, y, 0, V()), out = V(on.x, (y - .13) * 1.15, on.z + .012).normalize(); tuft(out, on.setY(on.y - (big ? .012 * v * v : 0)), height(a, v) * .93, (big ? .02 : .0135) * (v > .93 ? .7 : 1)); }
    for (let j = 0; j < 4; j++) for (let i = 0; i < 17; i++) { const a = FRONT + ((i + j % 2 * .5) / 16 * 2 - 1) * 1.15, v = .97 - j * .05, y = THREE.MathUtils.lerp(.2365, edge(a), Math.sin(v * FRONT) ** 1.1), on = onHead(a, y, 0, V()); tuft(V(on.x, big ? -.01 + j * .012 : .03, on.z + .012).normalize(), on, height(a, v) * .8, big ? .0165 : .011); }
  }
  if (style === 'puffs') { around(13, 0, Math.PI * 2, a => { const s = Math.cos(a) > 0 ? 1 : -1; lock({ a: FRONT, a2: s > 0 ? a : a, top: .238, leave: .13 + .05 * Math.max(0, Math.sin(a)), width: .038, lift: .012, depth: .01 }); }); for (const s of [-1, 1]) oval(V(s * .088, .228, -.03), .056, 'head', 95); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = .07 - i * .012; one = r2(); b.strand([onHead(FRONT + s * (.35 + i * .16), .183 - i * .012, .003, V()), onHead(FRONT + s * (.6 + i * .16), .17 - i * .012, .004, V()), onHead(FRONT + s * (.9 + i * .1), .166 - i * .012, .003, V())], { width: .005, depth: .003, out: outward, rows: 7, color: shade(.05), weights: 'head', matrix: HEAD }); } }
  if (style === 'locs' || style === 'twists' || style === 'boxbraids') {
    const box = style === 'boxbraids', tw = style === 'twists', w = box ? .0105 : tw ? .0145 : .0135, base = { depth: w, width: w, seg: 5, taper: rope(box ? 46 : tw ? 38 : 21, box ? .3 : tw ? .34 : .2) }, drop = box ? .31 : tw ? .1 : .19;
    [[.226, 11, .02], [.205, 17, .013], [.17, 21, .008]].forEach(([top, n, lift], ring) => around(n, Math.PI * .9, Math.PI * 2.1, (a, t, k) => lock({ ...base, a, top, leave: .05 + k * .012, drop: drop + (k - .5) * (tw ? .03 : .06) - ring * .01, lift: lift + .006, flare: .012 + ring * -.004, wave: tw ? .003 : .0022, waves: 6 + k * 4, rows: drop > .15 ? 44 : 30 })));
    for (const s of [-1, 1]) for (let i = 0; i < (box ? 7 : 6); i++) lock({ ...base, a: FRONT + .1 * side + s * (.12 + i * .1), a2: FRONT + s * (1.36 + i * .08), top: .234 - i * .003, leave: .1, drop: drop * (.82 + r2() * .25), lift: .02 - i * .001, flare: .014, tipZ: .02 - i * .006, wave: .002, waves: 7, rows: 44 });
    if (tw) around(9, FRONT - .8, FRONT + .8, (a, t, k) => lock({ ...base, a: FRONT + (a - FRONT) * .5, a2: a + .2 * (side || 1), top: .236, leave: .15 + k * .014, lift: .024, rows: 18 }));
  }
  if (style === 'cornrows') { const n = 11; for (let i = 0; i < n; i++) { const s = (i / (n - 1) - .5) * 2, pts = []; for (let q = 0; q <= 12; q++) { const t = q / 12, h = t * Math.PI * .93, x = s * (.062 + .012 * Math.sin(h)), y0 = .183 - Math.abs(s) ** 2 * .05, e = headRing(.13), z = Math.cos(h) * .083 - .006, y = t < .5 ? THREE.MathUtils.lerp(y0, .2365 - Math.abs(s) ** 2.2 * .062, Math.sin(h)) : THREE.MathUtils.lerp(.06, .2365 - Math.abs(s) ** 2.2 * .062, Math.sin(h)), a = Math.atan2(z / e.rb, x / e.rx); pts.push(onHead(a, y, .0035, V())); if (y > .205) pts.at(-1).set(x * .9, .2365 - (x * x + (z + .012) ** 2) * 7.2 + .0035, z); } const e = pts.at(-1); pts.push(V(e.x * .9, e.y - .04, e.z - .006), V(e.x * .8, e.y - .09, e.z - .004)); one = r2(); b.strand(pts, { width: .0118, depth: .0105, seg: 6, rows: 80, out: outward, taper: rope(74, .32), color: shade(-.02), weights: hang, matrix: HEAD }); } }
  if (style === 'longcurls') { const ring = (n, o, x) => around(n, ...o, (a, t, k) => lock({ a, leave: .075 + k * .02, drop: .23 + k * .06, flare: .03, wave: .0125, waves: 24, width: .025, depth: .014, lift: .026, rows: 54, taper: q => .75 + .25 * Math.sin(Math.PI * q) - smooth(.86, 1, q) * .6, ...x })); ring(17, [Math.PI * .98, Math.PI * 2.02], {}); ring(13, [Math.PI * .95, Math.PI * 2.05], { top: .232, lift: .038, flare: .045 }); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) lock({ a: FRONT + .28 * side + s * .06, a2: FRONT + s * (1.2 + i * .13), top: .234, leave: .105 - i * .006, drop: .19 + i * .02, wave: .012, waves: 21, width: .024, depth: .014, lift: .03, flare: .02, rows: 50, taper: q => .75 + .25 * Math.sin(Math.PI * q) - smooth(.86, 1, q) * .6 }); }
  if (style === 'pixie') { around(14, Math.PI * .95, Math.PI * 2.05, (a, t, k) => lock({ a, a2: a + .12, top: .23, leave: .07 + k * .015, width: .03, lift: .014, drop: .006 })); around(12, 0, Math.PI * 2, (a, t, k) => lock({ a, a2: a + .5, top: .24, leave: .175, width: .034, lift: .02 })); around(9, FRONT - .9, FRONT + .95, (a, t, k) => lock({ a: FRONT + .55 * (side || 1), a2: a - .25 * (side || 1), top: .234, leave: .142 + k * .012, width: .03, lift: .022 })); for (const s of [-1, 1]) lock({ a: FRONT + s * 1.1, a2: FRONT + s * 1.34, leave: .075, width: .016, lift: .01 }); }
  if (long || style === 'bob') {
    const drop = long ? .3 : .035, base = long ? .02 : .03, wave = style === 'wavy' ? .011 : 0, layers = style === 'layered', up = style === 'halfup';
    around(19, Math.PI * 1.02, Math.PI * 1.98, (a, t, k) => lock({ a, leave: base, drop: drop + k * .06, flare: long ? .012 : .018, curl: long ? .012 * (k - .3) : 0, width: .04, lift: .02, wave }));
    around(17, Math.PI * .98, Math.PI * 2.02, (a, t, k) => lock({ a, leave: base + .02, drop: layers ? .13 + k * .05 : drop * .8 + k * .05, flare: layers ? .045 : .03, curl: long ? .014 * (k - .5) : -.004, width: .036, lift: .03, wave: wave * 1.1 }));
    if (long) around(16, Math.PI * .96, Math.PI * 2.04, (a, t, k) => lock({ a, leave: base + .03, drop: drop * (.75 + k * .3), flare: .036, width: .008, lift: .033, wave: wave * 1.2 + .003, waves: 7 })); // loose hairs
    if (layers) around(11, Math.PI * .95, Math.PI * 2.05, (a, t, k) => lock({ a, leave: .075, drop: .04 + k * .04, flare: .04, width: .036, lift: .036 }));
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) lock({ wave, a: FRONT + s * (.56 + i * .24), a2: FRONT + s * (long ? 1.16 + i * .2 : 1.0 + i * .2), leave: .06, drop: long ? .22 + i * .04 : .05, flare: long ? .05 : .006 + i * .006, width: long ? .03 : .036, lift: .02, curl: long ? .008 : 0, tipZ: long ? .05 - i * .03 : .012 });
    if (up) { around(12, FRONT - 1.25, FRONT + 1.25, a => lock({ a: a * .5 + FRONT * .5, a2: a + Math.sign(a - FRONT) * .5, top: .236, leave: .158, width: .036, lift: .016 })); knot(V(0, .205, -.098), .72); }
    else if (style === 'fringe') around(13, FRONT - .92, FRONT + .92, (a, t, k) => lock({ a: FRONT + (a - FRONT) * .45, a2: a, top: .234, leave: .118 + k * .005 + Math.abs(a - FRONT) * -.012, width: .026, lift: .022, taper: q => (q < .15 ? .55 + q * 3 : 1) * (1 - smooth(.9, 1, q) * .5) }));
    else around(11, FRONT - .92, FRONT + .92, (a, t, k) => { const off = (a - FRONT - .28 * side); lock({ a: FRONT + .28 * side + off * .35, a2: a + off * .22, top: .228, leave: .128 + Math.abs(off) * -.03 + k * .014, width: .036, lift: .02 }); });
  }
  if (style === 'ponytail') {
    around(16, Math.PI * .95, Math.PI * 2.05, (a, t) => lock({ a, a2: a + (Math.PI * 1.5 - a) * .5, top: .222, leave: .15, width: .04, lift: .015 }));
    around(9, FRONT - 1.2, FRONT + 1.2, a => lock({ a: a * .6 + FRONT * .4, a2: a + Math.sign(a - FRONT) * .5, top: .234, leave: .165, width: .036, lift: .015 }));
    for (let i = 0; i < 9; i++) { const s = (i / 8 - .5) * 2, k = r(); one = r2(); b.strand([V(s * .012, .185, -.105), V(s * .03, .2, -.15), V(s * .042, .12, -.185 - k * .01), V(s * .04, .0, -.17), V(s * .03 + k * .01, -.14 - k * .05, -.15)], { width: .038, out: (q, o) => o.set(s * .5, .1, -1).normalize(), rows: 16, taper: t => (t < .1 ? .6 + t * 4 : 1) * (1 - smooth(.6, 1, t) * .97), color: shade(-.1), weights: hang, matrix: HEAD }); }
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
    const coil = (a, y, size, k) => { one = k; const p0 = onHead(a, y, .006, V()).clone(), out = V(p0.x, Math.max(0, y - .12) * .9, p0.z + .012).normalize(), up = V(0, 1, 0), u = V().crossVectors(up, out).normalize(), v = V().crossVectors(out, u).normalize(), pts = []; for (let i = 0; i <= 9; i++) { const t = i / 9, w = t * 7.6 + k * 6, r0 = size * (.34 + .16 * Math.sin(t * Math.PI)); pts.push(p0.clone().addScaledVector(out, size * (.15 + t * .75)).addScaledVector(u, Math.cos(w) * r0).addScaledVector(v, Math.sin(w) * r0 - t * size * .35)); } b.strand(pts, { width: size * .52, depth: size * .4, out: outward, rows: 12, taper: t => .7 + .5 * Math.sin(Math.PI * Math.min(1, t * .9 + .1)) - smooth(.8, 1, t) * .6, color: shade(.05), weights: 'head', matrix: HEAD }); };
    [[.225, 9, .036], [.2, 15, .037], [.168, 17, .036]].forEach(([y, n, z], j) => around(n, 0, Math.PI * 2, (a, t, k) => coil(a + j * .3, y + k * .01, z, k)));
    [[.135, 13, .034], [.1, 12, .031], [.068, 10, .027]].forEach(([y, n, z], j) => around(n, Math.PI * .93, Math.PI * 2.07, (a, t, k) => coil(a + j * .1, y + k * .008, z, k)));
    around(7, FRONT - .95, FRONT + .95, (a, t, k) => coil(a, .172 + k * .012 - Math.abs(a - FRONT) * .012, .031, k));
  }
  if (style === 'bun' || style === 'lowbun') {
    around(18, Math.PI * .92, Math.PI * 2.08, a => lock({ a, a2: a + (Math.PI * 1.5 - a) * .42, top: .2, leave: .085, width: .04, lift: .013 }));
    around(12, FRONT - 1.35, FRONT + 1.35, a => lock({ a: a * .5 + FRONT * .5, a2: a + Math.sign(a - FRONT) * .5, top: .236, leave: .158, width: .036, lift: .014 }));
    knot(style === 'lowbun' ? V(0, .1, -.128) : V(0, .232, -.088));
    for (const s of [-1, 1]) lock({ a: FRONT + s * .62, a2: FRONT + s * 1.05, leave: .085, drop: .06, width: .014, lift: .016, curl: .006 });
  }
  if (style === 'crop') {
    around(11, FRONT - 1, FRONT + 1, (a, t, k) => lock({ a: FRONT + (a - FRONT) * .8, a2: a + .1, top: .238, leave: .172 + k * .008, width: .028, lift: .02 }));
    around(16, 0, Math.PI * 2, (a, t, k) => lock({ a, a2: a + .35, top: .243, leave: .196 + k * .01, width: .03, lift: .02 }));
  }
  b.warp = fit;
}

// Beards and moustaches, tuft by tuft along the jaw. Stubble is painted on the skin in face.js.
export function addBeard(b, kind, [root, tip], broad) {
  if (!['moustache', 'goatee', 'short', 'full'].includes(kind)) return; const r = rnd(29), A = new THREE.Color(root), B = new THREE.Color(tip), c = new THREE.Color(), full = kind === 'full', wide = broad ? 1.07 : 1;
  const tuft = (a, y, l, size, pull = 0) => { const k = r(), p = onHead(a, y, .0012, V()); p.x *= wide; const n = V(p.x, 0, p.z - .01).normalize(), end = p.clone().addScaledVector(n, l * .32).add(V(pull * l, -l, 0)); b.strand([p.clone().addScaledVector(n, -.002), p.clone().lerp(end, .45).addScaledVector(n, l * .16), end], { width: size, depth: size * .5, seg: 5, rows: 5, out: (q, o) => o.copy(n), taper: t => 1 - smooth(.35, 1, t) * .85, color: () => c.copy(A).lerp(B, k * .5).multiplyScalar(.85 + k * .3), weights: 'head', matrix: HEAD }); };
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) tuft(FRONT - s * (.03 + i * .042), .0515 - i * .0009, full ? .011 : .0085, .0085, s * .7);
  if (kind === 'moustache') return; const reach = kind === 'goatee' ? .42 : 1.5, rows = kind === 'goatee' ? 5 : 8;
  for (let j = 0; j < rows; j++) for (let i = 0, n = kind === 'goatee' ? 9 : 30; i < n; i++) { const u = (i + .5 + (j % 2) * .5) / n * 2 - 1, a = FRONT + u * reach, side = Math.abs(u) * reach, top = side < .3 ? .026 : side < .55 ? .036 : .034 + (side - .55) * .058, low = .006 + Math.max(0, side - .5) * .036; if (low < top) tuft(a, THREE.MathUtils.lerp(top, low, j / (rows - 1)), (full ? .024 + .022 * (j / rows) * (1 - side / 2) : .01) * (.8 + r() * .4), full ? .0125 : .0105); }
}
