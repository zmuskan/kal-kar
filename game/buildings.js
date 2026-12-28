// Buildings made from a plan: openings, sills, balconies, shopfronts, cornices and roofs.
import * as THREE from 'three';
import { seeded, tint } from './kit.js';
import { roomUV, signUV } from './materials.js';
import { STYLE, personal } from './desi.js';
import { acUnit, foliage, waterTank, GREENS } from './props.js';

const IRON = '#2d2f32', LIGHT = new THREE.Color(1.15, .8, .5);

// One window: glass or a lit room, a frame with a middle bar, and a sill.
function window(k, h, z, depth, frame, lit, rnd, { bars = 1, cross = false, sill, mat = 'trim' } = {}) {
  const [a, b, c, d] = h, w = b - a, t = .05, g = z - depth + .02, f = z - depth + .06;
  if (lit) { const s = .8 + rnd() * .65; k.quad('lit', [a, c, g], [b, c, g], [b, d, g], [a, d, g], new THREE.Color(LIGHT.r * s, LIGHT.g * s, LIGHT.b * s), { uv: roomUV(Math.floor(rnd() * 8)) }); }
  else k.quad('glass', [a, c, g], [b, c, g], [b, d, g], [a, d, g], '#7e868a');
  const bar = (x, y, bw, bh) => k.box(mat, x, y, f - .03, bw, bh, .06, frame, { skip: 'b' });
  bar(a + t / 2, c, t, d - c); bar(b - t / 2, c, t, d - c); bar((a + b) / 2, c, w - t * 2, t); bar((a + b) / 2, d - t, w - t * 2, t);
  for (let i = 1; i <= bars; i++) bar(a + w * i / (bars + 1), c + t, t * .8, d - c - t * 2); if (cross) bar((a + b) / 2, c + (d - c) * .68, w - t * 2, t * .8);
  if (sill) k.box('stone', (a + b) / 2, c - .09, z + .05, w + .2, .09, .16, sill);
}

function balcony(k, x, y, z, w, d, colour, style, rnd) {
  k.box('plaster', x, y - .16, z + d / 2, w, .16, d, colour, { skip: 'b' }); k.box('trim', x, y - .2, z + d / 2, w + .06, .05, d + .04, tint(colour, .85), { skip: 'b' });
  const top = y + 1.02, L = x - w / 2 + .04, R = x + w / 2 - .04, F = z + d - .04;
  if (style === 'solid') { k.box('plaster', x, y, F - .03, w, .9, .1, colour); for (const s of [L, R]) k.box('plaster', s, y, z + d / 2, .1, .9, d - .1, colour, { skip: 'b' }); k.box('metal', x, top - .02, F - .03, w, .04, .06, IRON); }
  else { k.box('metal', x, top - .04, F, w, .045, .05, IRON); for (const s of [L, R]) k.box('metal', s, top - .04, z + d / 2, .045, .045, d - .06, IRON, { skip: 'b' }); const n = Math.round(w / .13); for (let i = 0; i <= n; i++) k.box('metal', L + (R - L) * i / n, y, F, .018, .98, .018, IRON, { skip: 'tub' }); for (const s of [L, R]) for (let i = 1; i < d / .14; i++) k.box('metal', s, y, z + i * .14, .018, .98, .018, IRON, { skip: 'tu' }); }
  const q = rnd();
  if (q > .45) for (let i = 0; i < 2 + (q > .7 ? 1 : 0); i++) { const px = L + .3 + rnd() * (w - .7); k.turned('trim', px, y, F - .24, [[.001, 0], [.1, 0], [.14, .24], [.12, .25], [.001, .22]], rnd() > .5 ? '#9b5f45' : '#77736a', 9); foliage(k, px, y + .48, F - .24, .24, 13, GREENS.olive, rnd, { size: .32 }); }
  if (q < .3) { k.tube('metal', [[L, y + 1.75, z + d * .6], [x, y + 1.7, z + d * .6], [R, y + 1.75, z + d * .6]], .008, '#c9c4b8', 4, 6); const C = ['#a3927a', '#6f7d80', '#8d5a47', '#d6cdbb', '#7a8068']; for (let i = 0; i < 4; i++) { const px = L + .25 + (w - .5) * i / 4, cw = .3 + rnd() * .2, h = .5 + rnd() * .4; k.box('cloth', px + cw / 2, y + 1.72 - h, z + d * .6, cw, h, .012, C[Math.floor(rnd() * 5)]); } }
}

// A shop you can look into: a lit room with shelves, behind glass, under a sign and an awning.
function shop(k, x0, x1, h, z, { sign, awning, frame = '#2f3133', goods = 'books', door = 1 }, rnd) {
  const y0 = .5, y1 = h - .95, g = z - .2, D = 2.6, B = z - D, w = x1 - x0, dx = door > 0 ? x1 - 1.35 : x0 + .25, warm = new THREE.Color(.86, .5, .24);
  k.quad('glow', [x0, .02, B], [x1, .02, B], [x1, y1 + .1, B], [x0, y1 + .1, B], tint(warm, .5), { low: .5 }); k.quad('glow', [x0, .02, z - .2], [x1, .02, z - .2], [x1, .02, B], [x0, .02, B], tint('#8a6442', .8)); k.quad('glow', [x0, y1 + .1, B], [x1, y1 + .1, B], [x1, y1 + .1, z - .2], [x0, y1 + .1, z - .2], tint(warm, 1.1)); k.quad('glow', [x0, .02, z - .2], [x0, .02, B], [x0, y1 + .1, B], [x0, y1 + .1, z - .2], tint(warm, .34), { low: .5 }); k.quad('glow', [x1, .02, B], [x1, .02, z - .2], [x1, y1 + .1, z - .2], [x1, y1 + .1, B], tint(warm, .34), { low: .5 });
  const G = { books: ['#8d4a38', '#c9b48c', '#4f6160', '#7b7a52', '#d9cbb0', '#3f4750'], food: ['#b98a4b', '#7f8a55', '#c4b596', '#96533a', '#d5c6a2'], cloth: ['#7d6a5a', '#a89a86', '#59645e', '#8c5a48', '#403f42'], tech: ['#3c4146', '#7c8a8c', '#b7b7ae', '#525a5a'] }[goods];
  for (let s = 0; s < 4; s++) { const y = .45 + s * .52; if (y > y1 - .3) break; k.box('glow', (x0 + x1) / 2, y, B + .17, w - .3, .035, .32, tint('#a5774c', 1.05)); let px = x0 + .25; while (px < x1 - .3) { const bw = goods === 'books' ? .05 + rnd() * .06 : goods === 'cloth' ? .3 : .14 + rnd() * .14, bh = goods === 'cloth' ? .16 + rnd() * .1 : .2 + rnd() * .17; if (rnd() > .1) k.box('glow', px + bw / 2, y + .035, B + .2, bw * .92, bh, .2, tint(G[Math.floor(rnd() * G.length)], 1.15 - s * .06 + rnd() * .25), { skip: 'bu' }); px += bw + (goods === 'books' ? .004 : .04); } }
  k.box('glow', x0 + w * (door > 0 ? .34 : .66), .02, z - 1.35, Math.min(1.9, w * .4), .9, .55, tint('#7a5236', 1.1), { top: tint('#c79a68', 1.2) }); for (let i = 0; i < 3; i++) { const px = x0 + w * (i + .5) / 3; k.turned('glow', px, y1 - .42, z - 1.2, [[.001, .24], [.04, .24], [.15, .02], [.14, 0], [.001, .03]], new THREE.Color(3.4, 2.4, 1.3), 10); k.box('metal', px, y1 - .18, z - 1.2, .012, .3, .012, IRON); }
  // Frame, glass and door
  const bay = door > 0 ? [x0, dx] : [dx + 1.1, x1]; k.box('wood', (bay[0] + bay[1]) / 2, 0, g, bay[1] - bay[0], y0, .16, frame); k.box('trim', (bay[0] + bay[1]) / 2, y0, g + .04, bay[1] - bay[0], .06, .26, tint(frame, 1.3));
  const nb = Math.max(1, Math.round((bay[1] - bay[0]) / 1.7)); for (let i = 0; i <= nb; i++) k.box('trim', bay[0] + (bay[1] - bay[0]) * i / nb, y0, g, .07, y1 - y0, .1, frame); for (const y of [y1 - .5, y1 - .04]) k.box('trim', (x0 + x1) / 2, y, g, w, .06, .1, frame);
  const dc = dx + .55; for (const s of [-.5, .5]) k.box('trim', dc + s, 0, g, .09, y1 - .5, .08, frame); k.box('trim', dc, 0, g, .92, .22, .06, frame); k.box('metal', dc + .36, .85, g + .07, .03, .5, .03, '#c5a873'); k.box('stone', dc, -.001, z + .06, 1.3, .03, .5, '#8d877c');
  // Fascia, sign and awning
  k.box('trim', (x0 + x1) / 2, h - .92, z + .04, w, .78, .2, tint(frame, 1.15), { skip: 'b' }); k.box('trim', (x0 + x1) / 2, h - .14, z + .08, w + .1, .08, .32, frame);
  if (sign) k.shutters.push({ sign, door: k.world(dc, 0, z + 1.1), w, h: y1 + .02, m: k.m.clone().multiply(new THREE.Matrix4().makeTranslation((x0 + x1) / 2, y1 + .02, z - .02)) });
  if (sign) { const sw = Math.min(w - .3, 3.5), c = (x0 + x1) / 2, sh = sw / 4.05; k.quad('sign', [c - sw / 2, h - .53 - sh / 2 + .02, z + .145], [c + sw / 2, h - .53 - sh / 2 + .02, z + .145], [c + sw / 2, h - .53 + sh / 2 + .02, z + .145], [c - sw / 2, h - .53 + sh / 2 + .02, z + .145], '#fff', { uv: signUV(sign) }); for (const s of [-.28, .28]) { k.tube('metal', [[c + s * sw, h - .1, z + .1], [c + s * sw, h + .02, z + .34], [c + s * sw, h - .06, z + .46]], .012, IRON, 5, 8); k.turned('metal', c + s * sw, h - .14, z + .47, [[.07, 0], [.03, .09], [.001, .1]], IRON, 8); } }
  if (awning) { const n = Math.round(w / .36), a = h - .95, p = 1.15; for (let i = 0; i < n; i++) { const l = x0 + w * i / n, r = x0 + w * (i + 1) / n, c = i % 2 ? '#d8ccb4' : awning; k.quad('cloth', [l, a - .42, z + p], [r, a - .42, z + p], [r, a, z + .1], [l, a, z + .1], c); k.quad('cloth', [l, a - .62, z + p], [r, a - .62, z + p], [r, a - .42, z + p], [l, a - .42, z + p], tint(c, .92)); } for (const s of [x0 + .05, x1 - .05]) k.tube('metal', [[s, a - .43, z + p], [s, a - .5, z + .1]], .014, IRON, 5, 3); }
}

// The entrance of a home or office: steps, a recessed door with a lit fanlight, and a canopy.
function entrance(k, c, h, z, { sign, canopy = '#6d5a4b', wide = 1.5, door = '#5a4334' }, frame) {
  const t = 2.45, D = .55, l = c - wide / 2, r = c + wide / 2, e = h - .55, side = '#7d6f60'; k.quad('lit', [l, t, z - D], [r, t, z - D], [r, e, z - D], [l, e, z - D], new THREE.Color(1.1, .78, .5), { uv: roomUV(4).map((v, i) => i === 1 ? v + .3 : v) }); for (let i = 1; i < 4; i++) k.box('trim', l + wide * i / 4, t, z - D + .03, .035, e - t, .05, frame);
  k.quad('plaster', [l, 0, z - .2], [l, 0, z - D], [l, e, z - D], [l, e, z - .2], side); k.quad('plaster', [r, 0, z - D], [r, 0, z - .2], [r, e, z - .2], [r, e, z - D], side); k.quad('plaster', [l, e, z - D], [r, e, z - D], [r, e, z - .2], [l, e, z - .2], tint(side, .7)); k.quad('stone', [l, .02, z], [r, .02, z], [r, .02, z - D], [l, .02, z - D], '#8d877c');
  for (const s of [-1, 1]) { const x = c + s * wide / 4; k.box('wood', x, .02, z - D - .02, wide / 2 - .02, t - .04, .07, door); k.quad('lit', [x - wide * .15, 1.0, z - D + .02], [x + wide * .15, 1.0, z - D + .02], [x + wide * .15, 2.15, z - D + .02], [x - wide * .15, 2.15, z - D + .02], new THREE.Color(1.1, .8, .52), { uv: roomUV(1) }); k.box('wood', x, .25, z - D + .02, wide * .32, .55, .03, tint(door, 1.16)); k.box('metal', c + s * .07, .95, z - D + .06, .025, .4, .03, '#c9a562'); }
  k.box('trim', c, t - .04, z - D + .03, wide, .08, .1, frame); k.box('stone', c, -.001, z + .28, wide + 1.1, .11, 1.0, '#99928a'); k.box('stone', c, .1, z + .02, wide + .5, .1, .5, '#a39c92');
  k.box('metal', c, h - .4, z + .62, wide + 1.3, .14, 1.3, canopy, { skip: 'b' }); k.quad('glow', [c - wide / 2, h - .405, z + .2], [c - wide / 2, h - .405, z + 1.05], [c + wide / 2, h - .405, z + 1.05], [c + wide / 2, h - .405, z + .2], new THREE.Color(1.6, 1.2, .8)); k.quad('glow', [c - wide / 2, h - .41, z + 1.05], [c - wide / 2, h - .41, z + .2], [c + wide / 2, h - .41, z + .2], [c + wide / 2, h - .41, z + 1.05], new THREE.Color(1.6, 1.2, .8));
  if (sign) { const w = 3.3; k.box('trim', c, h - .22, z + 1.22, w + .12, .85, .06, '#33302d'); k.quad('sign', [c - w / 2, h - .2, z + 1.256], [c + w / 2, h - .2, z + 1.256], [c + w / 2, h + .6, z + 1.256], [c - w / 2, h + .6, z + 1.256], '#fff', { uv: signUV(sign) }); }
}

/* A building along the street. `ground` lists the ground-floor bays from left to right:
   { w, shop: {...} } | { w, door: {...} } | { w, window: true } | { w, blank: true } */
export function building(k, plan) {
  const o = { ...plan, ...STYLE[plan.seed] };
  const { w, d = 11, floors = 3, base = 3.6, fh = 3.1, mat = 'plaster', colour = '#b6a993', trim = '#8b8175', frame = '#3a3936', baseMat = mat, baseColour = colour, bays = Math.round(w / 2.7), win = [1.25, 1.6], sill = .85, balconies = () => false, rail = 'bars', lit = .42, seed = 1, roof = 'parapet', cornice = true, bands = false, piers = false, cross = false, ac = .22, sides = true, inset = 0 } = o;
  const rnd = seeded(seed * 131 + 7), H = base + floors * fh, L = -w / 2, R = w / 2;
  const street = (w, g) => {
  const L = -w / 2, R = w / 2, holes = []; let x = L; const total = g.reduce((s, b) => s + b.w, 0);
  for (const b of g) {
    const bw = b.w / total * w, a = x + .22, c = x + bw - .22;
    if (b.shop) { holes.push([a, c, 0, base - .95]); shop(k, a, c, base, 0, b.shop, rnd); }
    else if (b.door) { const wd = b.door.wide || 1.5, m = (a + c) / 2; holes.push([m - wd / 2, m + wd / 2, 0, base - .55]); entrance(k, m, base, 0, b.door, frame); for (const s of [-1, 1]) wallLamp(k, m + s * (wd / 2 + .4), 2.15, 0); }
    else if (b.window) { const n = Math.max(1, Math.round((c - a) / 2.4)); for (let i = 0; i < n; i++) { const m = a + (c - a) * (i + .5) / n, h = [m - .65, m + .65, .95, 2.65]; holes.push(h); window(k, h, 0, .22, frame, rnd() < lit, rnd, { sill: trim, cross: true }); } }
    x += bw;
  }
  k.wall(baseMat, L, R, 0, base, 0, holes, baseColour, { low: .72 }); if (!g.some(b => b.shop)) k.box('stone', 0, 0, .03, w, .35, .06, tint(trim, .8), { skip: 'bu' });
  k.box('stone', 0, base - .06, .06, w + .04, .16, .2, trim, { skip: 'b' });
  };
  street(w, o.ground || [{ w, window: true }]);
  // Upper floors, front and the sides that can be seen
  const face = (W, faceSeed, front) => {
    const n = front ? bays : Math.max(1, Math.round(W / 3.4)), hs = [], r = seeded(faceSeed), l = -W / 2;
    for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
      const m = l + W * (i + .5) / n, y = base + f * fh, open = front && balconies(i, f, n), ww = open ? 1.9 : win[0], h = open ? [m - ww / 2, m + ww / 2, y + .06, y + 2.35] : [m - ww / 2, m + ww / 2, y + sill, y + sill + win[1]];
      hs.push(h); window(k, h, 0, .22, frame, r() < lit, r, { bars: open ? 2 : win[0] > 1.6 ? 2 : 1, cross, sill: open ? null : trim });
      if (open) balcony(k, m, y + .04, 0, Math.min(W / n - .15, 3), 1.25, tint(colour, 1.05), rail, r);
      else if (front ? r() < ac : r() < ac * 1.5) acUnit(k, m + (r() > .5 ? .2 : -.2), y + .1, 0);
      if (front && !open && r() > .8) { k.box('trim', m, y + sill, .12, win[0] - .1, .17, .2, '#7c5a45'); foliage(k, m, y + sill + .28, .14, .2, 9, GREENS.olive, r, { size: .3 }); foliage(k, m + .3, y + sill + .27, .14, .18, 8, GREENS.olive, r, { size: .3 }); }
    }
    k.wall(mat, l, -l, base, H, 0, hs, colour);
    if (bands) for (let f = 1; f < floors; f++) k.box('stone', 0, base + f * fh - .07, .04, W + .02, .13, .1, trim, { skip: 'b' });
    if (piers) for (let i = 0; i <= n; i++) k.box(mat, l + W * i / n, base, .07, .42, H - base, .16, tint(colour, 1.06), { skip: 'bu' });
    if (cornice) { k.box('stone', 0, H - .02, .1, W + .3, .2, .34, trim, { skip: 'b' }); k.box('stone', 0, H - .16, .05, W + .1, .14, .2, tint(trim, .88), { skip: 'b' }); }
  };
  face(w, seed * 17 + 3, true);
  if (sides) for (const s of [-1, 1]) k.within(s * w / 2, 0, -d / 2, s * Math.PI / 2, () => { face(d, seed * 19 + s + 5, false); street(d, o.flank === s && o.flankGround ? o.flankGround : [{ w: d, blank: true }]); });
  k.quad(mat, [R, 0, -d], [L, 0, -d], [L, H, -d], [R, H, -d], tint(colour, .8));
  // Roof: a parapet, a stair head, tanks and pipes
  k.quad('paving', [L, H, 0], [R, H, 0], [R, H, -d], [L, H, -d], '#8a857c'); const P = .95, pc = tint(colour, .97);
  if (roof === 'parapet') { for (const [bx, bz, bw, bd] of [[0, -.1, w, .2], [0, -d + .1, w, .2], [L + .1, -d / 2, .2, d - .4], [R - .1, -d / 2, .2, d - .4]]) { k.box(mat, bx, H, bz, bw, P, bd, pc, { skip: 'u' }); k.box('stone', bx, H + P, bz, bw + .08, .07, bd + .1, trim, { skip: 'u' }); } }
  else { k.box('metal', 0, H + .95, -.2, w - .3, .04, .04, IRON); for (let i = 0; i <= w / 1.2; i++) k.box('metal', L + .15 + (w - .3) * i / Math.floor(w / 1.2), H, -.2, .03, .95, .03, IRON); }
  const sx = (rnd() - .5) * w * .4; k.box(mat, sx, H, -d * .62, 3, 2.5, 3.2, tint(colour, .92)); k.box('stone', sx, H + 2.5, -d * .62, 3.3, .12, 3.5, trim); if (o.tank !== false) { waterTank(k, sx + 2.6, H, -d * .5); if (rnd() > .5) waterTank(k, sx + 4, H, -d * .55); }
  if (rnd() > .4) { const tx = L + w * .2; k.tube('metal', [[tx, H, -d * .3], [tx, H + 3.4, -d * .3]], .025, IRON, 5, 2); for (let i = 0; i < 4; i++) k.box('metal', tx, H + 2.4 + i * .28, -d * .3, .8 - i * .13, .02, .02, IRON); }
  personal(k, o, { w, d, H, floors, base, fh, bays, sill, colour, trim, rnd });
  // A drainpipe gives the wall some scale
  k.box('metal', R - .28, .1, .06, .09, H - .2, .09, tint(trim, .7), { skip: 'b' });
  k.solid(0, -d / 2, w, d, H + 2);
}

export function wallLamp(k, x, y, z) { k.box('metal', x, y, z + .04, .1, .22, .06, IRON); k.turned('metal', x, y + .26, z + .16, [[.09, 0], [.02, .07], [.001, .08]], IRON, 8); k.turned('glow', x, y + .02, z + .16, [[.001, 0], [.05, .02], [.062, .2], [.05, .24], [.001, .24]], new THREE.Color(3, 2.1, 1.15), 8); }

// Glass front held in a slim grid, each floor lit by its own people working late.
export function studio(k, { w, d = 14, floors = 5, base = 4.4, fh = 3.5, sign, seed = 4, colour = '#565b5e' }) {
  const rnd = seeded(seed * 77), H = base + floors * fh, L = -w / 2, R = w / 2, n = Math.round(w / 1.6);
  const curtain = (W, z = 0) => { const m = Math.round(W / 1.6), l = -W / 2; for (let f = 0; f < floors; f++) { const y = base + f * fh; k.box('metal', 0, y - .22, z + .05, W + .1, .44, .22, colour, { skip: 'b' }); const on = rnd() < .75; for (let i = 0; i < m; i++) { const a = l + W * i / m, b = l + W * (i + 1) / m; if (on && rnd() < .72) { const s = .75 + rnd() * .5; k.quad('lit', [a, y + .2, z - .06], [b, y + .2, z - .06], [b, y + fh - .2, z - .06], [a, y + fh - .2, z - .06], new THREE.Color(1.35 * s, 1.12 * s, .88 * s), { uv: roomUV([5, 1, 3, 5, 0][Math.floor(rnd() * 5)]) }); } else k.quad('glass', [a, y + .2, z - .02], [b, y + .2, z - .02], [b, y + fh - .2, z - .02], [a, y + fh - .2, z - .02], '#747f84'); k.box('metal', a, y + .2, z + .06, .06, fh - .4, .16, tint(colour, .8), { skip: 'btu' }); } } k.box('metal', 0, H - .22, z + .1, W + .3, .6, .36, colour); };
  curtain(w); for (const s of [-1, 1]) k.within(s * w / 2, 0, -d / 2, s * Math.PI / 2, () => { curtain(d); k.wall('stone', -d / 2, d / 2, 0, base, 0, [], '#6f6f6c', { low: .75 }); });
  // Lobby
  const warm = new THREE.Color(.72, .47, .27), B = -4.5; k.quad('glow', [L + .4, .02, B], [R - .4, .02, B], [R - .4, base - .3, B], [L + .4, base - .3, B], tint(warm, .6)); k.quad('glow', [L + .4, .02, -.3], [R - .4, .02, -.3], [R - .4, .02, B], [L + .4, .02, B], '#6b5a4a'); k.quad('glow', [L + .4, base - .3, B], [R - .4, base - .3, B], [R - .4, base - .3, 0], [L + .4, base - .3, 0], tint(warm, .85));
  for (let i = 0; i < 9; i++) k.box('glow', L + 1.2 + (w - 2.4) * i / 8, .02, B + .06, .12, base - .4, .1, tint('#7a5b41', 1.05)); k.box('glow', -1.6, .02, -3.2, 3.4, 1.05, .7, tint('#5b4a3c', 1.1), { top: '#c7ab84' }); for (let i = 0; i < 3; i++) { k.box('glow', R - 5.4 + i * 1.5, .3, -2.4, 1.1, .16, .75, '#8c9079'); k.box('glow', R - 5.4 + i * 1.5, .4, -2.72, 1.1, .5, .16, '#7b7f69'); }
  for (let i = 0; i <= n; i++) { const x = L + .3 + (w - .6) * i / n; if (Math.abs(x) > 1.6) k.box('metal', x, 0, -.2, .07, base - .3, .12, '#2c2f32'); } k.box('metal', 0, 2.7, -.2, w - .5, .07, .12, '#2c2f32'); for (const s of [L + .22, R - .22]) k.box('stone', s, 0, -.1, .5, base - .2, .6, '#77756f'); for (const s of [-1.6, 1.6, 0]) k.box('metal', s, 0, -.16, .09, 2.7, .12, '#2c2f32'); for (const s of [-.14, .14]) k.box('metal', s, .8, -.06, .035, 1, .04, '#cdb07a');
  k.box('metal', 0, base - .32, 1.1, 6.6, .2, 2.4, '#383c40'); for (let i = 0; i < 4; i++) k.quad('glow', [-2.5 + i * 1.5, base - .325, .4], [-2.5 + i * 1.5, base - .325, 1.9], [-2.2 + i * 1.5, base - .325, 1.9], [-2.2 + i * 1.5, base - .325, .4], new THREE.Color(2.4, 1.9, 1.3)); k.box('stone', 0, -.001, .9, 7, .05, 2.6, '#8f8b84'); if (sign) { k.box('metal', 0, base - .1, 2.24, 4.6, 1.2, .08, '#22262a'); k.quad('sign', [-2.2, base - .04, 2.285], [2.2, base - .04, 2.285], [2.2, base + 1.04, 2.285], [-2.2, base + 1.04, 2.285], '#fff', { uv: signUV(sign) }); }
  // A planted terrace on the roof
  k.quad('paving', [L, H + .1, 0], [R, H + .1, 0], [R, H + .1, -d], [L, H + .1, -d], '#8a857c'); k.box('glass', 0, H + .3, -.15, w - .4, 1, .03, '#8c9698'); for (let i = 0; i < 5; i++) foliage(k, L + 2 + i * (w - 4) / 4, H + 1.0, -1.2, .75, 26, GREENS.olive, rnd, { size: .7 }); k.box('metal', w * .2, H, -d * .6, 5, 2.8, 4.4, '#5d6265'); k.box('metal', w * .2, H + 2.8, -d * .6, 5.3, .12, 4.7, '#3d4144');
  k.solid(0, -d / 2, w, d, H + 2);
}

// The library: broad steps, a colonnade and tall arched windows with shelves behind.
export function library(k, { w = 24, d = 16, sign = 'CITY LIBRARY' }) {
  const S = '#b3a78f', T = '#8d8371', H = 9.6, L = -w / 2, R = w / 2, rnd = seeded(404), P = 3.1, F = .75;
  for (let i = 0; i < 5; i++) k.box('stone', 0, 0, P + 2.2 - i * .36, w - 4 - i * .1, .15 * (i + 1), .4, tint('#a49c8f', 1 - i * .02), { skip: 'u' }); k.box('stone', 0, 0, P / 2 + .2, w - 4.2, F, P + 1.0, '#a49c8f', { low: .8 });
  for (const s of [-1, 1]) { k.box('stone', s * (w / 2 - 1.7), 0, P + .9, 1.1, 1.15, 3.2, S, { low: .75 }); k.turned('stone', s * (w / 2 - 1.7), 1.15, P + 1.8, [[.001, 0], [.3, 0], [.3, .08], [.16, .16], [.4, .42], [.46, .62], [.42, .64], [.001, .56]], T, 16); foliage(k, s * (w / 2 - 1.7), 2.05, P + 1.8, .46, 30, GREENS.olive, rnd, { size: .5 }); }
  const cols = 6; for (let i = 0; i < cols; i++) { const x = -(w - 7) / 2 + (w - 7) * i / (cols - 1), t = []; k.box('stone', x, F, P, 1.0, .22, 1.0, T); for (let q = 0; q <= 10; q++) t.push([.37 - .06 * (q / 10) ** 1.6, .34 + q * .56]); k.turned('stone', x, F, P, [[.001, .2], [.46, .2], [.48, .27], [.42, .33], ...t, [.36, 6.0], [.46, 6.14], [.001, 6.14]], S, 18); k.box('stone', x, F + 6.14, P, .98, .2, .98, T); k.solid(x, P, .8, .8, 7); }
  k.box('stone', 0, F + 6.34, P / 2 + .1, w - 5, 1.35, P + 1.1, S); k.box('stone', 0, F + 7.69, P / 2 + .2, w - 4.4, .24, P + 1.6, T);
  k.slab('stone', [[-(w - 5) / 2, F + 7.93], [(w - 5) / 2, F + 7.93], [0, F + 10.4]], P / 2 + .2, P + 1.1, S, .06); k.slab('stone', [[-(w - 7.4) / 2, F + 8.2], [(w - 7.4) / 2, F + 8.2], [0, F + 9.95]], P + .74, .1, tint(S, .82), .03); k.quad('sign', [-3.6, F + 6.42, P + .67], [3.6, F + 6.42, P + .67], [3.6, F + 7.55, P + .67], [-3.6, F + 7.55, P + .67], '#fff', { uv: signUV(sign) });
  // Front wall with arched windows
  const n = 7, holes = []; for (let i = 0; i < n; i++) { const x = L + 1.4 + (w - 2.8) * (i + .5) / n, door = i === 3, y0 = door ? F : F + 1.1, y1 = F + 4.5, r = door ? 1.05 : .85; holes.push([x - r, x + r, y0, y1]); arch(k, x, y1, r, S); const z = -.3; k.quad('lit', [x - r, y0, z], [x + r, y0, z], [x + r, y1, z], [x - r, y1, z], new THREE.Color(1.5, 1.1, .72), { uv: roomUV([0, 3, 6][i % 3]) }); const fan = new THREE.CircleGeometry(r, 20, 0, Math.PI); k.geo('glow', fan, new THREE.Color(1.55, 1.05, .6), new THREE.Matrix4().makeTranslation(x, y1, z)); for (const s of [-.5, 0, .5]) k.box('trim', x + s * r, y0, z + .04, .05, y1 - y0 + r * Math.sqrt(1 - s * s), .05, '#3b3631'); for (let y = y0 + 1.1; y <= y1; y += 1.1) k.box('trim', x, y, z + .04, r * 2, .05, .05, '#3b3631'); if (door) for (const s of [-1, 1]) { k.box('wood', x + s * r / 2, F, z + .06, r - .03, 2.7, .08, '#5b4030'); k.box('wood', x + s * r / 2, F + 1.45, z + .1, r * .62, .95, .05, '#6c4d39'); k.box('wood', x + s * r / 2, F + .3, z + .1, r * .62, .9, .05, '#6c4d39'); k.box('metal', x + s * .09, F + 1.1, z + .14, .03, .45, .04, '#c9a562'); } else k.box('stone', x, y0 - .14, .06, r * 2 + .4, .14, .24, T); }
  // The wall above the springing line is cut to fit each arch
  k.wall('stone', L, R, 0, F + 4.5, 0, holes, S, { depth: .3, low: .74 }); const top = F + 4.5; let last = L; for (let i = 0; i < n; i++) { const x = L + 1.4 + (w - 2.8) * (i + .5) / n, r = i === 3 ? 1.05 : .85; k.quad('stone', [last, top, 0], [x - r, top, 0], [x - r, H, 0], [last, H, 0], S); k.quad('stone', [x - r, top + r + .001, 0], [x + r, top + r + .001, 0], [x + r, H, 0], [x - r, H, 0], S); last = x + r; } k.quad('stone', [last, top, 0], [R, top, 0], [R, H, 0], [last, H, 0], S);
  for (const s of [-1, 1]) k.within(s * w / 2, 0, -d / 2, s * Math.PI / 2, () => { const h = []; for (let i = 0; i < 4; i++) { const m = -d / 2 + d * (i + .5) / 4; h.push([m - .8, m + .8, 1.8, 5.6]); window(k, h[i], 0, .3, '#3b3631', rnd() < .7, rnd, { bars: 2, cross: true, sill: T }); } k.wall('stone', -d / 2, d / 2, 0, H, 0, h, S, { depth: .3, low: .74 }); k.box('stone', 0, H - .1, .14, d + .5, .35, .4, T); });
  k.box('stone', 0, H - .1, .14, w + .5, .35, .4, T, { skip: 'b' }); k.quad('paving', [L, H, 0], [R, H, 0], [R, H, -d], [L, H, -d], '#8a857c'); k.box('stone', 0, H, -d / 2, w - 1, 1.1, d - 1, tint(S, .94)); k.turned('stone', 0, H + 1.1, -d / 2, [[4.2, 0], [4.2, 1.5], [4.45, 1.55], [4.45, 1.8], [4, 1.82]], S, 28); k.turned('metal', 0, H + 2.9, -d / 2, [[4, 0], [3.7, 1.3], [2.8, 2.5], [1.5, 3.3], [.4, 3.6], [.4, 4.3], [.001, 4.7]], '#5f6e66', 28);
  k.solid(0, -d / 2, w, d, 16); k.solid(-(w / 2 - 1.7), P + .9, 1.2, 3.3, 1.6); k.solid(w / 2 - 1.7, P + .9, 1.2, 3.3, 1.6);
}
function arch(k, x, y, r, colour) { const p = [[x - r, y], [x - r, y + r], [x + r, y + r], [x + r, y]]; for (const s of [-1, 1]) { const o = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; o.push([x + s * Math.cos(a) * r, y + Math.sin(a) * r]); } for (let i = 0; i < 10; i++) { const A = o[i], C = o[i + 1], K = [x + s * r, y + r]; const tri = s > 0 ? [A, K, C] : [C, K, A]; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri.flatMap(q => [q[0], q[1], 0]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(tri.flat(), 2)); k.geo('stone', g, colour); const q = [[A[0], A[1], 0], [A[0], A[1], -.3], [C[0], C[1], -.3], [C[0], C[1], 0]]; k.quad('stone', ...(s > 0 ? q : q.reverse()), tint(colour, .7)); } } const ring = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI; ring.push([x + Math.cos(a) * (r + .09), y + Math.sin(a) * (r + .09), .02]); } k.tube('stone', ring, .08, tint(colour, .9), 5, 20); }
