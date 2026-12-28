// The small things that make a wall somebody's wall: switches and wires, curtains, pipes, notices, drains and patched tar.
// None of it can be bumped in to, so it never changes where you can walk.
import * as THREE from 'three';
import { seeded, tint } from './kit.js';
import { foliage, GREENS } from './props.js';
const IRON = '#2d2f32', STEEL = '#b4b5b1', PAPER = ['#e6ddca', '#d9cbb0', '#c9d0c4', '#dcc08a', '#d8b7a4'];

// A curtain that hangs in folds and gathers a little towards the top.
export function curtain(k, x0, x1, y0, y1, z, colour, folds = 6) {
  const w = x1 - x0, h = y1 - y0, g = new THREE.PlaneGeometry(w, h, folds * 8, 8), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) { const u = U.getX(i), v = U.getY(i), a = u * folds * 6.2832; P.setXYZ(i, P.getX(i) * (1 - .06 * v) + Math.cos(a) * .012, P.getY(i), Math.sin(a) * .042 * (1.15 - .4 * v) + Math.sin(a * .37 + v * 2) * .012); U.setXY(i, u * w * 1.5, v * h); } g.computeVertexNormals();
  k.geo('cloth', g, colour, new THREE.Matrix4().makeTranslation((x0 + x1) / 2, (y0 + y1) / 2, z), p => .86 + .14 * Math.max(0, Math.min(1, .5 + (p.z - z) * 12)));
}
export function rod(k, x0, x1, y, z) { k.tube('metal', [[x0, y, z], [x1, y, z]], .013, '#8a7048', 8, 2); for (const x of [x0, x1]) k.geo('metal', new THREE.SphereGeometry(.024, 10, 8), '#8a7048', new THREE.Matrix4().makeTranslation(x, y, z)); for (const x of [x0 + .08, x1 - .08]) k.box('metal', x, y - .02, z / 2, .02, .03, Math.abs(z), '#6f5a3a'); }
// An Indian switchboard: a row of switches, a fan regulator and a round-pin socket.
export function switches(k, x, y, z, { n = 4, dial = true, pipe = 0 } = {}) {
  const w = .055 * n + (dial ? .09 : .03) + .09; k.box('trim', x, y, z + .008, w, .115, .016, '#ece7db'); k.box('trim', x, y - .004, z + .003, w + .012, .123, .006, '#bdb6a6'); for (let i = 0; i < n; i++) { const a = x - w / 2 + .04 + i * .055; k.box('trim', a, y + .036, z + .018, .032, .046, .01, '#f7f4ec'); k.box('trim', a, y + .06, z + .023, .026, .018, .006, '#d9d3c6'); }
  if (dial) k.within(x - w / 2 + .055 * n + .055, y + .058, z + .022, 0, () => k.geo('trim', new THREE.CylinderGeometry(.026, .03, .016, 16).rotateX(Math.PI / 2), '#d2ccbe')); for (const [a, b] of [[-.012, 0], [.012, 0], [0, .02]]) k.box('rubber', x + w / 2 - .045 + a, y + .038 + b, z + .017, .008, .008, .002, '#1c1c1d'); if (pipe) k.box('trim', x, y + .115, z + .008, .02, pipe - y - .115, .014, '#d5cebf');
}
const cylinder = (k, mat, x, y, z, r, h, c, seg = 14) => k.turned(mat, x, y, z, [[.001, 0], [r, 0], [r, h], [.001, h]], c, seg);

// The flat. `at` puts the kit in a place in the flat; W, D and H are its size.
export function homeDetails(k, at, { W, D, H }, doors) {
  const PI = Math.PI;
  // Curtains. Those over the desk stop at the sill, the ones by the bed reach the floor.
  at(0, -D / 2 + .06); rod(k, -5.75, -2.75, 2.5, .13); curtain(k, -5.7, -5.12, .06, 2.49, .13, '#a9805f', 5); curtain(k, -3.3, -2.8, .06, 2.49, .13, '#a9805f', 4); rod(k, -1.5, 2.5, 2.62, .13); curtain(k, -1.48, -.98, .82, 2.61, .13, '#7d8870', 5); curtain(k, 1.98, 2.46, .82, 2.61, .13, '#7d8870', 5);
  // Thresholds and hinges
  at(); for (const d of doors) { k.box('stone', d.x, 0, d.z, .17, .014, d.w, '#9d9486'); for (const y of [.25, 1.05, 1.82]) k.turned('metal', d.x - .085, y, d.z - d.w / 2 + .01, [[.001, 0], [.011, 0], [.011, .1], [.001, .1]], '#b99a62', 8); }
  // Switches by every door, with the wire run down the wall in a strip
  at(-1.93, -1.25, PI / 2); switches(k, 0, 1.2, 0, { n: 5, pipe: H - .1 }); at(-2.07, .28, -PI / 2); switches(k, 0, 1.2, 0, { n: 3, pipe: H - .1 }); at(1.65, D / 2 - .065, PI); switches(k, 0, 1.25, 0, { n: 6, pipe: H - .1 }); at(3.075, 3.95 + .28, PI / 2); at(6.13, .55, -PI / 2); switches(k, 0, 1.22, 0, { n: 4, pipe: H - .1 }); at(-1.93, -3.35, PI / 2); switches(k, 0, .34, 0, { n: 1, dial: false });
  at(-1.92, -3.3); k.tube('rubber', [[0, .4, 0], [.02, .12, .1], [.04, .05, .4], [.06, .3, .7]], .006, '#1d1e20', 5, 14);
  // Bathroom: water has to come from somewhere
  at(0, 1.29); for (const [y, c] of [[2.42, STEEL], [2.48, '#a5714e']]) k.tube('metal', [[-3.62, y - .2, .1], [-3.66, y, .03], [-5.4, y, .03], [-5.52, y - .04, .03], [-5.53, 2.2, .03]], .012, c, 7, 18); for (const x of [-4.2, -5]) k.box('metal', x, 2.4, .02, .03, .1, .03, STEEL); k.tube('metal', [[-3.0, 2.2, .1], [-2.96, 2.44, .03], [-2.96, 2.8, .03]], .011, STEEL, 7, 8);
  at(-3.35, 4.32, PI); k.tube('metal', [[.3, .1, .02], [.3, .5, .02], [.22, .56, .05]], .012, STEEL, 7, 8); at(-5.9, 2.45); for (const y of [.9]) k.within(-.23, y, 0, PI / 2, () => { k.geo('metal', new THREE.TorusGeometry(.03, .007, 6, 14), STEEL); }); at(-4.35, 3.42); k.box('metal', 0, .001, 0, .13, .004, .13, '#777b7a'); for (let i = 0; i < 4; i++) k.box('rubber', -.039 + i * .026, .0052, 0, .01, .001, .1, '#1d1f20');
  // Kitchen: spoons on a rail, the masala box, a board and a cloth
  at(5.86, -2.3, -PI / 2); k.tube('metal', [[-1.3, 1.49, -.235], [-.42, 1.49, -.235]], .008, STEEL, 6, 2); [[-1.22, .2, 0], [-1.08, .24, 1], [-.92, .22, 2], [-.76, .25, 0], [-.6, .2, 1]].forEach(([x, l, kind]) => { k.tube('metal', [[x, 1.49, -.226], [x, 1.49 - l, -.22]], .005, STEEL, 5, 2); if (kind === 0) k.turned('metal', x, 1.44 - l, -.21, [[.001, 0], [.03, .012], [.042, .04], [.038, .04], [.001, .012]], STEEL, 14); else if (kind === 1) k.box('metal', x, 1.41 - l, -.22, .06, .09, .004, STEEL); else k.within(x, 1.45 - l, -.215, 0, () => k.geo('metal', new THREE.TorusGeometry(.045, .005, 6, 18), STEEL)); });
  k.slab('wood', [[1.12, .89], [1.36, .89], [1.36, 1.22], [1.12, 1.22]], -.23, .02, '#a8845a', .006); k.slab('cloth', [[-.3, .5], [-.1, .5], [-.1, .83], [-.3, .83]], .312, .02, '#b56a4a', .008);
  at(3.35, -4.02); k.turned('metal', 0, .885, 0, [[.001, 0], [.125, 0], [.13, .05], [.124, .05], [.12, .008], [.001, .008]], STEEL, 26); ['#c79a2e', '#a4351f', '#6f5a2a', '#8a4a24', '#d8c9a4', '#5b6a34', '#3a2a20'].forEach((c, i) => { const a = i * 1.047, d = i < 6 ? .077 : 0; k.turned('metal', Math.cos(a) * d, .893, Math.sin(a) * d, [[.001, 0], [.034, 0], [.036, .036], [.033, .036], [.001, .026]], STEEL, 12); k.turned('trim', Math.cos(a) * d, .919, Math.sin(a) * d, [[.031, 0], [.018, .008], [.001, .012]], c, 12); });
  // A shawl over the arm of the sofa, slippers by the bed and a phone left charging
  at(2.5, -3.02, -PI / 2); k.slab('cloth', [[-.14, .3], [.14, .3], [.14, .645], [-.14, .645]], .3, .38, '#a4573b', .02); at(-4.0, -2.55, .3); for (const s of [-.07, .07]) { k.slab('rubber', [[s - .045, .002], [s + .045, .002], [s + .045, .02], [s - .045, .02]], 0, .25, '#5b6450', .006); k.tube('rubber', [[s - .045, .02, .03], [s, .06, .05], [s + .045, .02, .03]], .008, '#3a4034', 5, 6); }
}

// What every shop and hall has on its walls: a plaster cornice, switches, a vent, and a mat at the door.
export function roomDetails(k, { W, D, H }) {
  const PI = Math.PI; for (const [x, z, t, L] of [[0, -D / 2, 0, W], [W / 2, 0, -PI / 2, D], [0, D / 2, PI, W], [-W / 2, 0, PI / 2, D]]) k.within(x, 0, z, t, () => { k.box('plaster', 0, H - .08, .035, L, .08, .07, '#d6cebd'); k.box('plaster', 0, H - .12, .018, L, .04, .036, '#c4bba9'); });
  k.within(W / 2 - 2.45, 0, D / 2, PI, () => { switches(k, 0, 1.24, 0, { n: 6, pipe: H - .12 }); k.box('metal', -.02, H - .55, .01, .36, .26, .02, '#a9a498'); for (let i = 0; i < 6; i++) k.box('metal', -.02, H - .53 + i * .038, .024, .3, .02, .01, '#77736a'); });
  k.within(W / 2 - 1.5, 0, D / 2 - .5, 0, () => { k.box('cloth', 0, .001, 0, .95, .014, .55, '#6a4a34'); for (const s of [-.4, .4]) k.box('cloth', s, .0152, 0, .05, .002, .5, '#b09a72', { skip: 'u' }); });
}

// A notice pasted on a wall: a sheet, a heading and a few lines, one corner coming away.
export function notice(k, x, y, z, w, h, r) { const c = PAPER[Math.floor(r() * 5)], q = .02 + r() * .05; k.quad('trim', [x - w / 2, y, z], [x + w / 2, y, z + (r() > .6 ? q : .001)], [x + w / 2, y + h, z], [x - w / 2, y + h, z], tint(c, .8 + r() * .2)); if (r() > .5) k.quad('trim', [x - w * .4, y + h * .42, z + .012], [x + w * .4, y + h * .42, z + .024], [x + w * .4, y + h * .9, z + .012], [x - w * .4, y + h * .9, z + .012], ['#8d4a38', '#4f6160', '#c79a4a', '#3f4750'][Math.floor(r() * 4)]); const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) k.quad('trim', [x - w * .38, y + h * (.1 + i * .09), z + .026], [x - w * .38 + w * (.4 + r() * .36), y + h * (.1 + i * .09), z + .026], [x - w * .38 + w * (.4 + r() * .3), y + h * (.135 + i * .09), z + .02], [x - w * .38, y + h * (.135 + i * .09), z + .02], '#4a443c'); }

// What people have fixed to the outside of a building since it was built. `free` are the stretches of ground floor wall with nothing in them.
export function fixings(k, { w, H, base, floors, fh, seed, trim, free = [] }) {
  const r = seeded(seed * 37 + 5), L = -w / 2, R = w / 2;
  // Rain pipes with brackets, joints and a shoe at the bottom; a thinner waste pipe that joins one of them
  for (const [x, c] of [[L + .13, '#8a7a68'], [R - .13, '#7d8284']]) { k.tube('metal', [[x, H - .2, .12], [x, base + .3, .12], [x, .5, .12], [x, .24, .15], [x, .14, .3]], .05, c, 8, 12); for (let y = 1.1; y < H - .5; y += 1.55) { k.turned('metal', x, y, .12, [[.05, 0], [.064, .01], [.064, .07], [.05, .08]], tint(c, .85), 8); k.box('metal', x, y + .02, .05, .16, .035, .1, IRON); } }
  for (let f = 0; f < floors; f++) if (r() > .45) { const y = base + f * fh + .25, s = r() > .5 ? 1 : -1; k.tube('metal', [[s * (w / 2 - .9), y + .1, .02], [s * (w / 2 - .7), y + .08, .09], [s * (w / 2 - .18), y - .08, .11]], .026, '#8f8a80', 6, 8); }
  for (const [a, b] of free) { const room = b - a; if (room < .5) continue; const m = (a + b) / 2;
    if (r() > .4) { const n = Math.min(4, Math.floor(room / .34)); for (let i = 0; i < n; i++) { const x = m + (i - (n - 1) / 2) * .3; k.box('metal', x, 1.35, .06, .23, .32, .12, '#7c8580'); k.box('glass', x, 1.5, .122, .13, .09, .006, '#aab4b0'); k.box('metal', x, 1.67, .04, .025, .22, .025, '#8b8a84'); } k.box('metal', m, 1.88, .045, n * .3, .07, .07, '#8b8a84'); k.box('metal', m + n * .15 - .06, 1.94, .04, .035, base - 2.1, .035, '#8b8a84'); }
    else for (let i = 0; i < 2 + r() * 3; i++) { const pw = .26 + r() * .2; notice(k, a + .25 + r() * Math.max(.01, room - .5), 1 + r() * .9, .012 + i * .006, pw, pw * 1.36, r); } }
  // Weeds where the wall meets the pavement
  for (let i = 0; i < 3; i++) if (r() > .4) foliage(k, L + .5 + r() * (w - 1), .07, .07, .1, 5, GREENS.olive, r, { size: .14 });
}

// The road itself: patches where it was dug up, oil, tyre marks, drains in the gutter and round covers.
export function roadDetails(k, arms) {
  const r = seeded(9090), PI = Math.PI, flat = (mat, x, z, t, w, d, y, c) => k.within(x, 0, z, t, () => k.quad(mat, [-w / 2, y, d / 2], [w / 2, y, d / 2], [w / 2, y, -d / 2], [-w / 2, y, -d / 2], c));
  for (const [zone, turn] of Object.entries(arms)) { const end = zone === 'play' ? 43 : 88; k.zone = zone; k.at(0, 0, turn);
    for (let i = 0; i < 7; i++) { const z = 31 + r() * (end - 36), x = (r() - .5) * 4.6, w = .7 + r() * 1.5, d = 1 + r() * 3.4, c = tint('#4a4b4d', .7 + r() * .5); flat('ground', x, z, (r() - .5) * .08, w, d, .0045 + i * .0003, c); flat('paint', x - w / 2, z, 0, .035, d, .0085, '#232426'); flat('paint', x + w / 2, z, 0, .035, d, .0085, '#232426'); }
    for (let i = 0; i < 9; i++) { const x = (r() > .5 ? 1 : -1) * (1.6 + r() * 1.5), z = 31 + r() * (end - 33), s = .1 + r() * .28; k.geo('paint', new THREE.CircleGeometry(s, 14).rotateX(-PI / 2), tint('#26272a', .8 + r() * .4), new THREE.Matrix4().makeScale(1, 1, 1 + r()).setPosition(x, .0075, z)); }
    for (let i = 0; i < 4; i++) { const z = 31 + i * 3.1 + r() * 2, x = (i % 2 ? 1 : -1) * 1.8, bend = (r() - .5) * .9; for (const s of [-.68, .68]) for (let q = 0; q < 7; q++) flat('paint', x + s + bend * (q / 7) ** 2, z + q * .5, Math.atan2(2 * bend * q / 49, .5), .14, .52, .0078, '#3e3f42'); }
    for (const s of [-1, 1]) for (let z = 33 + (s > 0 ? 6 : 0); z < end; z += 13) { k.box('metal', s * 3.47, .003, z, .32, .01, .62, '#3a3c3e', { skip: 'u' }); for (let i = 0; i < 8; i++) k.box('rubber', s * 3.47, .0135, z - .25 + i * .071, .25, .0015, .032, '#0f1011', { skip: 'u' }); k.box('stone', s * 3.6, .06, z, .06, .07, .5, '#17181a', { skip: 'u' }); }
    for (const z of [36.4, 52.7, 69.1, 82.3]) if (z < end) { const x = z % 2 > 1 ? 1.1 : -1.2; k.geo('paint', new THREE.CircleGeometry(.34, 26).rotateX(-PI / 2), '#4c4b49', new THREE.Matrix4().makeTranslation(x, .009, z)); k.geo('paint', new THREE.RingGeometry(.34, .41, 26).rotateX(-PI / 2), '#2a2b2c', new THREE.Matrix4().makeTranslation(x, .0095, z)); for (let a = -2; a <= 2; a++) k.box('metal', x, .009, z + a * .11, Math.sqrt(.1 - (a * .11) ** 2) * 1.8, .006, .035, '#35363a', { skip: 'u' }); }
  }
}
