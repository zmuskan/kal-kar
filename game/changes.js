// What recorded work adds to the city. Each change is built the first time it is needed, from the same kit as the streets.
import * as THREE from 'three';
import { Kit, seeded } from './kit.js';
import { foliage, GREENS } from './props.js';
export const NEWS = { 'home-lights': ['home', 'Lights went up across Nilgiri Lane.'], 'home-garden': ['home', 'Flowers are growing outside your building.'], 'work-banners': ['work', 'Studio Row put up banners.'], 'work-garden': ['work', 'Studio Row has a new garden.'], 'learn-lamps': ['learn', 'Lanterns are lit on the library steps.'], 'learn-garden': ['learn', 'The library forecourt is in flower.'], 'play-fountain': ['play', 'The fountain in Neem Park is running.'], 'play-lanterns': ['play', 'Lanterns are hanging in Neem Park.'] };
const TURN = { home: 0, play: Math.PI / 2, work: Math.PI, learn: -Math.PI / 2 }, WARM = new THREE.Color(3.4, 2.2, 1.05), FLOWERS = ['#c98a5a', '#d9b36a', '#a65a43', '#e3d3b0', '#7c8359', '#7c8359'];

const lantern = (k, x, y, z, s = 1) => { k.tube('metal', [[x, y + .28 * s, z], [x, y + .6 * s, z]], .006, '#2d2f32', 4, 2); k.turned('glow', x, y - .12 * s, z, [[.001, 0], [.09 * s, .02 * s], [.15 * s, .16 * s], [.09 * s, .32 * s], [.001, .34 * s]], new THREE.Color(2.5, 1.45, .65), 12); for (const h of [0, .32]) k.turned('metal', x, y - .13 * s + h * s, z, [[.001, 0], [.1 * s, 0], [.1 * s, .02 * s], [.001, .02 * s]], '#6a4a37', 12); };
const string = (k, a, b, n = 18) => { const at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * .7, a[2] + (b[2] - a[2]) * t]; k.tube('rubber', Array.from({ length: 9 }, (_, i) => at(i / 8)), .011, '#26272a', 4, 16); for (let i = 1; i < n; i++) { const [x, y, z] = at(i / n); k.turned('glow', x, y - .1, z, [[.001, 0], [.035, .03], [.03, .08], [.001, .1]], WARM, 7); } };
const bed = (k, x, z, w, d, seed) => { const r = seeded(seed); k.box('stone', x, 0, z, w, .32, d, '#9a9184', { skip: 'u' }); k.box('ground', x, .32, z, w - .16, .02, d - .16, '#453b33', { skip: 'u' }); const n = Math.round(w * d * 5); for (let i = 0; i < n; i++) foliage(k, x + (r() - .5) * (w - .4), .44 + r() * .14, z + (r() - .5) * (d - .4), .2 + r() * .1, 9, FLOWERS, r, { size: .26 }); };
const BUILD = {
  'home-lights': k => { for (let i = 0; i < 6; i++) string(k, [-7.9, 6.1 + (i % 2) * .5, 34 + i * 7], [7.9, 6.4 - (i % 2) * .4, 37 + i * 7]); },
  'home-garden': k => { for (const [z, w] of [[45, 2.4], [56.6, 2.6], [68.5, 2.2]]) bed(k, -7.35, z, .95, w, z * 7 | 0); bed(k, 7.35, 66.6, .95, 2.6, 88); },
  'work-banners': k => { for (let z = 32, s = 1; z < 90; z += 10.5, s *= -1) { const x = s * 4.35 + s * .5, c = ['#8d4f38', '#5b6450', '#a08a63'][Math.round(z) % 3]; k.box('metal', s * 4.35 + s * .45, 4.02, z, .9, .035, .035, '#2d2f32'); k.box('cloth', x, 2.55, z, .66, 1.45, .02, c); k.box('trim', x, 3.1, z, .4, .5, .03, '#e4dccd'); k.box('trim', x, 2.75, z, .4, .08, .03, '#e4dccd'); } },
  'work-garden': k => { bed(k, -7.0, 53, 1.1, 2.4, 41); bed(k, 7.1, 47.5, 1.1, 2.8, 42); bed(k, 7.1, 64, 1.1, 2.6, 43); bed(k, -7.0, 41, 1.1, 2.2, 44); },
  'learn-lamps': k => { for (let i = 0; i < 9; i++) lantern(k, -9.4 + i * 2.35, 5.9, 79.4, 1.5); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { k.turned('stone', s * (4 + i * 2.6), 0, 76.6, [[.001, 0], [.16, 0], [.13, .5], [.16, .54], [.001, .55]], '#a39a8a', 12); k.turned('glow', s * (4 + i * 2.6), .55, 76.6, [[.001, 0], [.1, .02], [.13, .16], [.08, .28], [.001, .3]], WARM, 12); } },
  'learn-garden': k => { for (const s of [-1, 1]) { bed(k, s * 9.6, 74.8, 3.4, 1.8, 50 + s); bed(k, s * 14.4, 74.8, 3.4, 1.8, 60 + s); } },
  'play-fountain': k => { const r = seeded(5); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, p = []; for (let q = 0; q <= 8; q++) { const t = q / 8; p.push([Math.cos(a) * (.5 + t * 3.1), 2.95 + t * 2.3 - t * t * 4.9, 72 + Math.sin(a) * (.5 + t * 3.1)]); } k.tube('water', p, .028 + r() * .014, '#dfe9ea', 5, 14); } for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + .3; k.turned('glow', Math.cos(a) * 6.2, .36, 72 + Math.sin(a) * 6.2, [[.001, 0], [.12, 0], [.1, .05], [.001, .06]], WARM, 10); } k.tube('water', [[0, 3, 72], [0, 4.6, 72]], .06, '#e8f0f0', 7, 6); },
  'play-lanterns': k => { const r = seeded(9); for (const [x, z] of [[-6, 55], [7, 54], [-14, 60], [14.5, 61], [-19, 68], [19, 70], [-16, 79], [16, 80], [-7, 87], [6, 87]]) for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(); lantern(k, x + Math.cos(a) * 1.3, 2.75 + r() * .5, z + Math.sin(a) * 1.3); } },
};

export class Changes {
  constructor(scene, mats, city, outside) { Object.assign(this, { scene, mats, city, outside }); this.built = new Map(); this.level = ''; mats.water ??= new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: .55, roughness: .15 }); }
  // `items` are the unlocked changes; `progress` counts completed missions in each district.
  show(items, progress, indoors) {
    for (const id of items) if (BUILD[id] && !this.built.has(id)) { const k = new Kit(); k.zone = id; const [d] = NEWS[id]; k.m.makeRotationY(TURN[d]).setPosition(0, .14, 0); BUILD[id](k); this.built.set(id, k.build(this.mats, this.scene)); }
    const key = JSON.stringify(progress); if (key !== this.level) { // The five blades in the square: one lit bar for each completed mission, up to five.
      this.level = key; for (const m of this.blades || []) { this.scene.remove(m); m.geometry.dispose(); } const k = new Kit(); k.zone = 'blades'; const count = { ...progress, hub: Object.values(progress).filter(Boolean).length };
      for (const s of this.city.signals) { const n = Math.min(5, count[s.id] || 0); k.m.copy(s.m); for (let i = 0; i < n; i++) { const y = .5 + i * s.h * .16, w = .2 - i * .025; for (const f of [1, -1]) { const z = f > 0 ? .004 : -.22; k.quad('glow', ...(f > 0 ? [[-w - .04, y, z], [w - .04, y, z], [w - .05, y + s.h * .12, z], [-w - .05, y + s.h * .12, z]] : [[w - .04, y, z], [-w - .04, y, z], [-w - .05, y + s.h * .12, z], [w - .05, y + s.h * .12, z]]), WARM); } } } this.blades = k.build(this.mats, this.scene);
    }
    for (const m of [...this.built.values()].flat().concat(this.blades || [])) m.visible = !indoors;
  }
}
