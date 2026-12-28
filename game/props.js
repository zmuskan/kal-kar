// Street furniture, planting and vehicles. Each one is modelled at real size, in metres.
import * as THREE from 'three';
import { seeded, tint } from './kit.js';

const IRON = '#2c2e31', STEEL = '#84878a', OAK = '#8a6a4c';

export function lamp(k, x, z, turn = 0, lamps) {
  k.within(x, 0, z, turn, () => {
    k.turned('metal', 0, 0, 0, [[.001, 0], [.17, 0], [.17, .06], [.12, .1], [.1, .5], [.075, .58], [.06, .62], [.052, 3.9], [.04, 4.75], [.001, 4.76]], IRON, 10);
    k.tube('metal', [[0, 4.5, 0], [0, 4.95, .12], [0, 5.08, .55], [0, 5.06, 1.1]], .032, IRON, 6, 14); k.tube('metal', [[0, 4.1, 0], [0, 4.4, .34], [0, 4.98, .62]], .014, IRON, 5, 8);
    k.slab('metal', [[-.13, 5.0], [.13, 5.0], [.1, 5.1], [-.1, 5.1]], 1.28, .56, IRON, .02);
    k.quad('glow', [-.1, 4.995, 1.03], [.1, 4.995, 1.03], [.1, 4.995, 1.52], [-.1, 4.995, 1.52], new THREE.Color(5.2, 3.5, 1.9)); k.quad('glow', [-.1, 4.99, 1.52], [.1, 4.99, 1.52], [.1, 4.99, 1.03], [-.1, 4.99, 1.03], new THREE.Color(5.2, 3.5, 1.9));
    k.solid(0, 0, .3, .3, 5); lamps?.push(k.world(0, 4.85, 1.28));
  });
}

export function bench(k, x, z, turn = 0) {
  k.within(x, 0, z, turn, () => {
    for (const s of [-.72, .72]) { k.tube('metal', [[s, 0, .27], [s, .24, .24], [s, .41, .22], [s, .43, -.16]], .021, IRON, 6, 10); k.tube('metal', [[s, 0, -.3], [s, .3, -.18], [s, .46, -.2], [s, .88, -.34]], .021, IRON, 6, 10); k.tube('metal', [[s, .43, .22], [s, .63, .2], [s, .65, .0], [s, .62, -.25]], .016, IRON, 6, 10); }
    for (let i = 0; i < 4; i++) k.box('wood', 0, .435, .2 - i * .115, 1.8, .034, .096, tint(OAK, .94 + (i % 2) * .12));
    for (let i = 0; i < 3; i++) k.within(0, .55 + i * .125, -.235 - i * .042, 0, () => k.box('wood', 0, 0, 0, 1.8, .096, .03, tint(OAK, 1.04 - (i % 2) * .1)));
    k.solid(0, -.04, 1.9, .66, .9); for (const s of [-.45, .45]) k.seat(s, .04, .47, 0, { kind: 'bench' });
  });
}

export function bin(k, x, z) { k.turned('metal', x, 0, z, [[.001, .02], [.2, .02], [.23, .12], [.24, .74], [.26, .76], [.26, .82], [.2, .84], [.18, .8], [.001, .8]], '#4b5650', 14); k.turned('metal', x, .28, z, [[.243, 0], [.25, .01], [.25, .07], [.243, .08]], '#a9a594', 14); k.solid(x, z, .5, .5, .9); }
export function bollard(k, x, z) { k.turned('metal', x, 0, z, [[.001, 0], [.09, 0], [.09, .04], [.062, .07], [.058, .72], [.075, .74], [.075, .8], [.05, .86], [.001, .87]], IRON, 10); k.turned('paint', x, .6, z, [[.062, 0], [.063, .07]], '#d9cba6', 10); k.solid(x, z, .2, .2, .9); }

// Soft planting: many crossed leaf cards that share the light of one round volume.
export function foliage(k, cx, cy, cz, r, n, colours, rnd, { flat = 1, size = .9, mat = 'leaf' } = {}) {
  const B = k.bin(mat), M = k.m, a = new THREE.Vector3(), out = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), P = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const u = rnd() * 2 - 1, q = rnd() * 6.283, d = r * (.55 + .45 * Math.cbrt(rnd())), s = size * (.7 + rnd() * .6) / 2; out.set(Math.sqrt(1 - u * u) * Math.cos(q), u, Math.sqrt(1 - u * u) * Math.sin(q)); a.set(cx + out.x * d, cy + out.y * d * flat, cz + out.z * d);
    t.set(rnd() - .5, rnd() - .5, rnd() - .5).cross(out).normalize(); b.crossVectors(out, t).normalize().lerp(out, (rnd() - .5) * 1.1).normalize(); c.set(colours[Math.floor(rnd() * colours.length)]).multiplyScalar((.55 + .5 * (d / r)) * (.72 + .28 * (u * .5 + .5) * 1.2));
    const base = B.p.length / 3; out.y += .35; out.normalize(); const N = out.clone().transformDirection(M);
    for (const [i1, j1] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.copy(a).addScaledVector(t, i1 * s).addScaledVector(b, j1 * s).applyMatrix4(M); B.p.push(P.x, P.y, P.z); B.n.push(N.x, N.y, N.z); B.u.push(i1 * .5 + .5, j1 * .5 + .5); B.c.push(c.r, c.g, c.b); }
    B.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}

export const GREENS = { neem: ['#6b7550', '#7c8359', '#59654a', '#8b8c5c'], gulmohar: ['#6f7a52', '#8a8a56', '#a5603f', '#b26a42'], olive: ['#6d7258', '#858768', '#5b634e'] };
export function tree(k, x, z, { h = 5.6, r = 1.9, seed = 1, kind = 'neem', cards = 1, grate = true } = {}) {
  const rnd = seeded(seed * 97 + 5), lean = (rnd() - .5) * .5, l2 = (rnd() - .5) * .5, fork = h * .46;
  k.within(x, 0, z, rnd() * 6.28, () => {
    const trunk = [[0, -.1, 0], [lean * .2, fork * .4, l2 * .2], [lean * .6, fork, l2 * .6]];
    k.geo('bark', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trunk.map(p => new THREE.Vector3(...p))), 8, .125, 9), '#554d45', null, p => .7 + p.y * .1); k.turned('bark', 0, -.02, 0, [[.26, 0], [.17, .14], [.12, .5]], '#4d463f', 9);
    const tops = [];
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + rnd(), d = r * (.42 + rnd() * .3), y = h * (.7 + rnd() * .16), e = [Math.cos(a) * d + lean, y, Math.sin(a) * d + l2]; k.tube('bark', [[lean * .5, fork * .86, l2 * .5], [lean * .7 + Math.cos(a) * d * .5, fork + (y - fork) * .5, l2 * .7 + Math.sin(a) * d * .5], e], .055, '#534b43', 5, 6); tops.push(e); }
    tops.push([lean, h * .9, l2]); for (const [px, py, pz] of tops) foliage(k, px, py, pz, r * (.52 + rnd() * .16), Math.round(46 * cards), GREENS[kind], rnd, { flat: .78, size: r * .52 });
    k.solid(0, 0, .42, .42, 3);
  });
  if (grate) { k.box('metal', x, -.012, z, 1.3, .03, 1.3, '#3a3b3c', { skip: 'u' }); k.box('ground', x, .001, z, 1.06, .022, 1.06, '#4a3f36', { skip: 'u' }); }
}

export function planter(k, x, z, w = 1.6, d = .6, seed = 1, colour = '#8b8379', h = .5) {
  const rnd = seeded(seed * 53 + 3); k.box('stone', x, 0, z, w, h, d, colour, { skip: 'tu', low: .7 }); const t = .07;
  k.box('stone', x, h - .001, z + d / 2 - t / 2, w + .04, .04, t, tint(colour, 1.1)); k.box('stone', x, h - .001, z - d / 2 + t / 2, w + .04, .04, t, tint(colour, 1.1)); k.box('stone', x + w / 2 - t / 2, h - .001, z, t, .04, d, tint(colour, 1.1)); k.box('stone', x - w / 2 + t / 2, h - .001, z, t, .04, d, tint(colour, 1.1));
  k.quad('ground', [x - w / 2, h - .04, z + d / 2], [x + w / 2, h - .04, z + d / 2], [x + w / 2, h - .04, z - d / 2], [x - w / 2, h - .04, z - d / 2], '#453b33');
  const n = Math.max(1, Math.round(w / .55)); for (let i = 0; i < n; i++) foliage(k, x + (n === 1 ? 0 : (i / (n - 1) - .5) * (w - .5)), h + .2 + rnd() * .12, z, .34 + rnd() * .1, 20, i % 3 === 1 ? ['#9a6a4a', '#7c8359', '#8b8c5c'] : GREENS.olive, rnd, { size: .42 }); k.solid(x, z, w, d, .9);
}

export function hedge(k, x0, z0, x1, z1, h = .9, seed = 1) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / .5), rnd = seeded(seed + 31); for (let i = 0; i <= n; i++) foliage(k, x0 + (x1 - x0) * i / n, h * .5, z0 + (z1 - z0) * i / n, h * .52, 17, GREENS.olive, rnd, { size: .5 }); k.solid((x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) + Math.max(.6, h * .8), Math.abs(z1 - z0) + Math.max(.6, h * .8), h, 0, 'soft'); }

export function cafeTable(k, x, z, turn = 0) {
  k.within(x, 0, z, turn, () => {
    k.turned('metal', 0, 0, 0, [[.001, 0], [.22, 0], [.2, .025], [.03, .05], [.026, .7], [.001, .7]], IRON, 12); k.turned('wood', 0, .7, 0, [[.001, 0], [.34, 0], [.35, .015], [.34, .032], [.001, .032]], '#9a7a5a', 20);
    k.turned('trim', .1, .732, .06, [[.001, 0], [.055, 0], [.06, .008], [.022, .01], [.03, .02], [.036, .06], [.03, .06], [.001, .05]], '#e6ddcc', 12);
    for (const s of [-1, 1]) k.within(s * .62, 0, 0, -s * Math.PI / 2 + (s > 0 ? .2 : -.1), () => { for (const [a, b] of [[-.17, .17], [.17, .17]]) k.tube('metal', [[a, 0, b], [a * .95, .44, b * .95]], .011, IRON, 5, 2); for (const a of [-.17, .17]) k.tube('metal', [[a, 0, -.2], [a, .45, -.17], [a * .9, .84, -.23]], .011, IRON, 5, 6); k.turned('wood', 0, .44, 0, [[.001, 0], [.2, 0], [.205, .012], [.195, .026], [.001, .026]], OAK, 16); k.tube('wood', [[-.155, .8, -.225], [0, .82, -.265], [.155, .8, -.225]], .024, OAK, 6, 8); k.seat(0, .02, .466); });
    k.solid(0, 0, 1.5, .7, .8);
  });
}

export function parasol(k, x, z, colour = '#8f5a44') { k.turned('metal', x, 0, z, [[.001, 0], [.24, 0], [.24, .05], [.03, .08], [.024, 2.6], [.001, 2.62]], IRON, 10); k.turned('cloth', x, 2.02, z, [[1.38, 0], [1.4, .1], [.7, .42], [.05, .6], [.001, .6]], colour, 10); }

export function kiosk(k, x, z, turn = 0) { k.within(x, 0, z, turn, () => { k.box('metal', 0, 0, 0, .95, 1.98, .16, '#33373b'); k.box('metal', 0, 1.98, 0, 1.06, .06, .3, IRON); k.quad('glow', [-.4, .62, .083], [.4, .62, .083], [.4, 1.86, .083], [-.4, 1.86, .083], '#dcc9a2'); for (const [a, b, w, h, c] of [[-.05, .68, .1, 1.1, '#6d6f70'], [-.37, 1.18, .74, .09, '#6d6f70'], [-.32, 1.42, .2, .3, '#93805f'], [.12, 1.42, .22, .3, '#8b9a86'], [-.32, .75, .2, .32, '#a77055'], [.12, .75, .22, .32, '#7c8a63'], [-.09, 1.13, .18, .18, '#b7663f']]) k.quad('glow', [a, b, .086], [a + w, b, .086], [a + w, b + h, .086], [a, b + h, .086], c); k.solid(0, 0, 1, .4, 2); }); }

export function bikeRack(k, x, z, turn = 0) { k.within(x, 0, z, turn, () => { for (let i = -1; i <= 1; i++) k.tube('metal', [[i * .8, 0, -.36], [i * .8, .62, -.36], [i * .8, .82, 0], [i * .8, .62, .36], [i * .8, 0, .36]], .024, STEEL, 7, 20); k.solid(0, 0, 1.8, .8, .8); }); }

export function acUnit(k, x, y, z) { k.box('trim', x, y, z + .16, .78, .52, .3, '#bdb9b0', { skip: 'b' }); k.within(x - .12, y + .26, z + .312, 0, () => k.geo('metal', new THREE.TorusGeometry(.17, .014, 5, 18), '#6f7276')); k.geo('metal', new THREE.CircleGeometry(.16, 16), '#3b3e41', new THREE.Matrix4().makeTranslation(x - .12, y + .26, z + .3125)); for (const s of [-.3, .3]) k.box('metal', x + s, y - .05, z + .16, .04, .05, .34, '#55585a'); }

export function waterTank(k, x, y, z) { k.turned('trim', x, y, z, [[.001, .3], [.62, .3], [.66, .34], [.64, .6], [.67, .64], [.65, .9], [.67, .94], [.65, 1.2], [.6, 1.32], [.24, 1.48], [.24, 1.56], [.001, 1.57]], '#3f4346', 18); for (const [a, b] of [[-.4, -.4], [.4, -.4], [.4, .4], [-.4, .4]]) k.box('metal', x + a, y, z + b, .09, .32, .09, '#5b554d'); }

// A parked car, with its nose towards its own +x. The shape is a model from Blender; the space it takes up is here.
export function car(k, x, z, turn = 0, colour = '#5f6a6c', kind = Math.round(Math.abs(x) * 5 + z) % 2 ? 'sedan' : 'hatchback') { k.within(x, 0, z, turn, () => { k.within(0, 0, 0, Math.PI / 2, () => k.park(kind, colour, q => q.within(0, 0, 0, -Math.PI / 2, () => plainCar(q, 0, 0, 0, colour, false)))); k.solid(0, 0, 4.3, 1.9, 1.5); }); }
export function plainCar(k, x, z, turn = 0, colour = '#5f6a6c', solid = true) {
  const side = [[-2.08, .34], [-2.14, .56], [-2.1, .82], [-1.95, .93], [-1.2, 1.0], [.95, 1.0], [1.75, .86], [2.08, .74], [2.14, .52], [2.1, .3], [1.72, .24], [-1.75, .24]], top = [[-1.72, .97], [-1.42, 1.3], [-1.0, 1.44], [.0, 1.46], [.42, 1.38], [1.08, .98]];
  k.within(x, 0, z, turn, () => {
    const arch = c => { const h = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI; h.push([c - Math.cos(a) * .37, .3 + Math.sin(a) * .37]); } return h; }, cut = [...side.slice(0, 10), [1.72, .24], ...arch(1.32).reverse().map(p => [p[0], p[1]]), ...arch(-1.3).reverse().map(p => [p[0], p[1]]), [-1.75, .24]];
    k.body('paintwork', cut, 0, 1.74, colour, .15, { round: .07, lean: .05 }); k.body('glass', top, 0, 1.48, '#3b4043', .14, { round: .12, lean: .1 });
    k.body('paintwork', [[-1.36, 1.385], [-1.02, 1.462], [.02, 1.482], [.4, 1.41], [.36, 1.385], [0, 1.44], [-1.0, 1.42]], 0, 1.3, colour, .03, { round: .12 }); for (const e of [-1, 1]) { k.box('trim', e * 2.15, .43, 0, .012, .11, .46, '#e6e0cf'); for (let i = 0; i < 7; i++) if (i !== 2) k.box('rubber', e * 2.157, .462, -.17 + i * .056, .004, .05, .03, '#1d1e20'); } for (const q of [-.3, .32]) k.tube('rubber', [[1.13, .99, q], [.86, 1.16, q + .26]], .008, '#17181a', 4, 2);
    for (const s of [-1, 1]) { for (const [a, b] of [[[-1.66, .98], [-1.38, 1.31]], [[-.42, .98], [-.36, 1.44]], [[1.02, .98], [.4, 1.4]]]) k.tube('paintwork', [[a[0], a[1], s * .735], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, s * .725], [b[0], b[1], s * .655]], .034, colour, 5, 4); for (const d of [-.95, .15]) k.box('metal', d, .86, s * .864, .2, .026, .02, STEEL); k.box('rubber', -.4, .62, s * .861, .012, .5, .006, '#26282a'); k.box('rubber', .72, .55, s * .861, .012, .6, .006, '#26282a'); k.slab('paintwork', [[.72, 1.0], [.94, 1.0], [.92, 1.12], [.76, 1.12]], s * .92, .16, colour, .03);
      for (const c of [1.32, -1.3]) k.within(c, .315, s * .75, s > 0 ? 0 : Math.PI, () => { k.geo('rubber', new THREE.TorusGeometry(.235, .082, 8, 22), '#1f2022'); k.geo('metal', new THREE.CylinderGeometry(.17, .17, .12, 18).rotateX(Math.PI / 2), '#8b8e90'); for (let i = 0; i < 5; i++) k.geo('rubber', new THREE.CircleGeometry(.034, 8), '#2a2c2e', new THREE.Matrix4().makeTranslation(Math.cos(i * 1.257) * .11, Math.sin(i * 1.257) * .11, .062)); }); }
    for (const s of [-.6, .6]) { k.within(2.115, .66, s, Math.PI / 2, () => k.box('glow', 0, 0, 0, .36, .1, .05, '#e9dfc8')); k.within(-2.12, .72, s, -Math.PI / 2, () => k.box('glow', 0, 0, 0, .34, .12, .04, '#8b2f22')); } k.within(2.13, .4, 0, Math.PI / 2, () => k.box('rubber', 0, 0, 0, 1.1, .12, .04, '#232527'));
    k.quad('ground', [-1.9, .012, .72], [1.9, .012, .72], [1.9, .012, -.72], [-1.9, .012, -.72], '#1c1c1e'); if (solid) k.solid(0, 0, 4.3, 1.9, 1.5);
  });
}

export function busStop(k, x, z, turn = 0) { k.within(x, 0, z, turn, () => { for (const s of [-1.6, 1.6]) for (const d of [-.55, .5]) k.box('metal', s, 0, d, .07, 2.4, .07, IRON); k.slab('metal', [[-1.9, 2.4], [1.9, 2.4], [1.9, 2.5], [-1.9, 2.5]], 0, 1.5, '#4a4d50', .03); k.quad('glow', [-1.5, 2.39, -.4], [1.5, 2.39, -.4], [1.5, 2.39, -.3], [-1.5, 2.39, -.3], new THREE.Color(2.6, 2.1, 1.5)); k.box('glass', 0, .35, -.55, 3.1, 1.85, .02, '#6f7a7c'); k.box('wood', 0, .43, -.28, 2.2, .05, .34, OAK); for (const s of [-.9, .9]) k.box('metal', s, 0, -.28, .05, .43, .3, IRON); k.box('metal', 1.62, .4, 0, .08, 1.7, .9, IRON); k.within(1.665, .5, 0, Math.PI / 2, () => k.quad('glow', [-.4, 0, 0], [.4, 0, 0], [.4, 1.5, 0], [-.4, 1.5, 0], '#c9a878')); k.solid(0, -.4, 3.4, .5, 2.4); k.solid(1.62, 0, .2, 1, 2.4); }); }
