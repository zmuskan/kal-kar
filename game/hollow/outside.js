// The building as the city sees it: eight floors of wet concrete that nobody has got round to pulling down.
import { seeded, tint } from '../kit.js';
import { wallLamp } from '../buildings.js';
import * as THREE from 'three';

// The name, in bent glass tube. Each letter is drawn in a box one high and two thirds wide.
const LETTERS = { T: [[[0, 1], [.66, 1]], [[.33, 1], [.33, 0]]], H: [[[0, 0], [0, 1]], [[.62, 0], [.62, 1]], [[0, .5], [.62, .5]]], E: [[[.56, 1], [0, 1], [0, 0], [.56, 0]], [[0, .5], [.46, .5]]], O: [[[.31, 1], [.06, .84], [0, .5], [.06, .16], [.31, 0], [.56, .16], [.62, .5], [.56, .84], [.31, 1]]], L: [[[0, 1], [0, 0], [.54, 0]]], W: [[[0, 1], [.16, 0], [.35, .7], [.54, 0], [.7, 1]]] };
function neon(k, word, x, y, h, { down = false, dead = -1 } = {}) {
  const on = new THREE.Color(2.5, .34, .2), off = '#3a1512', step = .9 * h; [...word].forEach((c, i) => { const X = x + (down ? 0 : i * step), Y = y - (down ? i * h * 1.22 : 0); for (const line of LETTERS[c] || []) for (let j = 1; j < line.length; j++) k.tube('glow', [line[j - 1], line[j]].map(([a, b]) => [X + a * h, Y + b * h, 0]), h * .036, i === dead ? off : on, 5, 1); });
}

// Drawn in a plot `w` wide with the street at +z, like every other building on the row.
export function abandoned(k, { w = 14, d = 11 } = {}) {
  const r = seeded(808), base = 4.4, fh = 3.05, wall = '#565750', dark = '#0b0c0d', stain = '#2e2f2b', H = base + 8 * fh; let shift = 0;
  k.wall('stone', -w / 2, w / 2, 0, base, 0, [[-1.5, 1.5, 0, 3.2], [-5.9, -2.9, .9, 3], [2.9, 5.9, .9, 3]], '#4b4c46', { depth: .5, low: .6 });
  for (const c of [-4.4, 4.4]) k.quad('plaster', [c - 1.5, .9, -.48], [c + 1.5, .9, -.48], [c + 1.5, 3, -.48], [c - 1.5, 3, -.48], dark);
  for (let f = 0; f < 8; f++) {
    const y = base + f * fh, n = 5, holes = []; shift += (r() - .5) * .1; // no two floors quite line up
    for (let i = 0; i < n; i++) { const x = -w / 2 + w * (i + .5) / n, big = f === 3 && i === 2; if (f === 5 && i === 1) continue; /* a window somebody bricked up */ holes.push([x - (big ? .95 : .62), x + (big ? .95 : .62), y + .75, y + 2.5]); }
    k.within(0, 0, shift, 0, () => { k.wall('plaster', -w / 2, w / 2, y, y + fh, 0, holes, tint(wall, .82 + r() * .2), { depth: .4 }); k.box('stone', 0, y - .1, .1, w + .16, .2, .3, '#3f403b', { skip: 'b' });
      holes.forEach(([a, b, c, e], i) => { k.quad('plaster', [a, c, -.39], [b, c, -.39], [b, e, -.39], [a, e, -.39], dark); if (f === 7 && i === 3) k.quad('glow', [a + .1, c + .05, -.37], [b - .1, c + .05, -.37], [b - .1, e - .1, -.37], [a + .1, e - .1, -.37], '#8a4a22'); if (f === 7 && i === 3) { k.box('rubber', (a + b) / 2 - .08, c, -.36, .2, 1, .02, '#050505'); k.box('rubber', (a + b) / 2 - .05, c + 1, -.36, .13, .2, .02, '#050505'); }
        const kind = r(); if (kind < .34) for (let q = 0; q < 3; q++) k.within((a + b) / 2, c + .2 + q * .55, -.08, 0, () => k.slab('wood', [[-.75, -.1 + r() * .2], [.75, -.12 + r() * .24], [.75, .06 + r() * .2], [-.75, .07 + r() * .16]], 0, .04, tint('#5a4a3a', .6 + r() * .5), .005)); else if (kind < .7) { k.box('metal', (a + b) / 2, c, -.2, .04, e - c, .04, '#2a2622'); k.box('metal', (a + b) / 2, (c + e) / 2, -.2, b - a, .04, .04, '#2a2622'); if (r() > .4) k.quad('glass', [a, c, -.21], [(a + b) / 2, c, -.21], [(a + b) / 2 - r() * .4, (c + e) / 2, -.21], [a, e - r() * .5, -.21], '#1a2224'); } else if (kind < .86) k.quad('cloth', [a + .05, c + .3, -.3], [a + .55, c + .1, -.24], [a + .5, e, -.3], [a + .05, e, -.3], '#6b655a');
        if (r() > .35) { const x = a + r() * (b - a), l = .8 + r() * 1.9; k.quad('plaster', [x - .16, c - l, .012], [x + .12, c - l, .012], [x + .2, c, .012], [x - .22, c, .012], stain); } });
      if (f % 2 && f < 7) { const x = f === 3 ? 0 : f % 4 === 1 ? -4.2 : 4.2; k.box('stone', x, y, .65, 2.9, .16, 1.3, '#46463f'); for (let i = 0; i < 13; i++) if (r() > .22) k.box('metal', x - 1.36 + i * .227, y + .16, 1.26, .025, .95, .025, '#4a2f22', { skip: 'u' }); k.box('metal', x, y + 1.1, 1.26, 2.8, .04, .04, '#4a2f22'); } });
  }
  for (const s of [-1, 1]) k.within(s * w / 2, 0, -d / 2, s * Math.PI / 2, () => { k.wall('plaster', -d / 2, d / 2, 0, H, 0, [], tint(wall, .7)); for (let i = 0; i < 6; i++) k.quad('plaster', [-d / 2 + 1 + i * 1.7, 3 + r() * 6, .01], [-d / 2 + 1.5 + i * 1.7, 3 + r() * 6, .01], [-d / 2 + 1.6 + i * 1.7, H - r() * 3, .01], [-d / 2 + .9 + i * 1.7, H - r() * 3, .01], stain); });
  k.box('stone', 0, H, -d / 2, w + .3, .7, d + .3, '#3f403b'); k.box('stone', 3.6, H + .7, -5, 3, 2.4, 3, '#4b4c46'); k.turned('metal', -3.6, H + .7, -5, [[.001, 0], [1.1, 0], [1.1, 1.9], [.9, 2.2], [.001, 2.3]], '#4a3a2e', 16);
  // The way in: a deep porch, a gate that has rusted half open, and one lamp that somebody still pays for.
  k.quad('plaster', [-1.5, 0, -1.6], [1.5, 0, -1.6], [1.5, 3.2, -1.6], [-1.5, 3.2, -1.6], '#1b1b19'); for (const s of [-1, 1]) k.quad('plaster', s < 0 ? [-1.5, 0, -.5] : [1.5, 0, -1.6], s < 0 ? [-1.5, 0, -1.6] : [1.5, 0, -.5], s < 0 ? [-1.5, 3.2, -1.6] : [1.5, 3.2, -.5], s < 0 ? [-1.5, 3.2, -.5] : [1.5, 3.2, -1.6], '#262622'); k.quad('stone', [-1.5, .02, 0], [1.5, .02, 0], [1.5, .02, -1.6], [-1.5, .02, -1.6], '#3b3a35');
  k.box('wood', 0, 0, -1.55, 1.5, 2.4, .06, '#33261c'); k.box('glow', -.02, .02, -1.5, .05, 2.3, .01, '#b0713a'); for (let i = 0; i < 9; i++) { const x = -1.45 + i * .1; k.box('metal', x, .02, -.06, .02, 3.1, .02, '#5a3524'); if (i < 8) for (let j = 0; j < 5; j++) k.tube('metal', [[x, .2 + j * .6, -.05], [x + .1, .5 + j * .6, -.05]], .008, '#5a3524', 4, 1); }
  k.box('stone', 0, 3.3, .6, 4.4, .24, 1.5, '#45453f'); for (const s of [-1, 1]) { k.box('stone', s * 1.95, 0, 1.1, .34, 3.3, .34, '#50514a'); k.solid(s * 1.95, 1.1, .34, .34, 3.3); } wallLamp(k, .0, 3.0, .28); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.within(s * 4.4, 1 + i * .5, -.1, 0, () => k.slab('wood', [[-1.6, -.1 + r() * .16], [1.6, -.14 + r() * .24], [1.6, .12 + r() * .16], [-1.6, .1 + r() * .16]], 0, .05, tint('#5a4a3a', .6 + r() * .4), .006));
  // Its name over the porch, and again end-on, so that it can be read from either way along the street.
  k.box('metal', 0, 3.54, 1.27, 4.5, .05, .05, '#1e1d1b'); k.box('metal', 0, 4.42, 1.27, 4.5, .04, .04, '#1e1d1b'); for (const x of [-2.2, -1.1, 0, 1.1, 2.2]) k.box('metal', x, 3.54, 1.25, .035, .92, .035, '#1e1d1b'); k.within(0, 0, 1.32, 0, () => { neon(k, 'THE', -2.16, 3.68, .62); neon(k, 'HOLLOW', -.3, 3.68, .45 * 1.0); });
  const sign = [w / 2 - .5, 9, 1.2]; k.box('metal', sign[0], sign[1], sign[2], .16, 7.7, 1.45, '#1a1917'); for (const y of [9.6, 12.8, 16]) k.box('metal', sign[0], y, .3, .06, .06, .7, '#2a2622'); for (const s of [-1, 1]) k.within(sign[0] + s * .11, 0, sign[2], s * Math.PI / 2, () => neon(k, 'HOLLOW', -.33, 15.45, 1, { down: true, dead: 4 }));
  k.solid(0, -d / 2, w, d, H + 3);
}
