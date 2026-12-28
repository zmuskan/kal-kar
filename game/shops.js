// Four shops you can walk in to: a kirana, a second-hand bookshop, a clothes shop and a cafe.
// Each is a room like the others in rooms.js. The hours are the ones its shutter keeps (hours.js).
import * as THREE from 'three';
import { seeded, tint } from './kit.js';
import { ROOMS, shell, windowed, chairAt, plant, wallSign, shelf } from './rooms.js';
import { HOURS } from './hours.js';
const PI = Math.PI, OAK = '#8a6a4c', DARK = '#5a4334', IRON = '#2d2f32', STEEL = '#9a9b99', EARTH = ['#a4562f', '#c79a4a', '#6f7a42', '#d8c9a4', '#5f7a70', '#8d4a38', '#c9b48c', '#4d5a66'];
export const SHOPS = Object.keys(ROOMS).filter(id => ROOMS[id].sign);
// The doors on the street, a step in front of the glass.
export const shopDoors = districtAt => SHOPS.map(id => { const { out: o, name } = ROOMS[id], x = o.x - Math.sin(o.turn) * 1.1, z = o.z - Math.cos(o.turn) * 1.1; return { id: `${id}-door`, district: districtAt(x, z), x, z, r: 1.6, label: `Go in to ${name}`, do: id === 'cafe' ? 'Enter caf\u00e9' : 'Enter shop', of: name, act: true }; });
const clock = h => { const n = Math.floor(h), m = Math.round((h - n) * 60); return `${n % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${n < 12 ? 'in the morning' : n < 17 ? 'in the afternoon' : 'in the evening'}`; };
export const opens = id => clock(HOURS[ROOMS[id].sign][0]);

// Shelves of things to buy: tins, packets and jars, drawn as small boxes and turned shapes.
const goods = (k, w, r, rows = 5, d = .34) => {
  k.box('wood', 0, 0, -d / 2, w, rows * .4 + .12, .03, tint(OAK, .7)); for (const s of [-w / 2, w / 2]) k.box('wood', s, 0, 0, .04, rows * .4 + .12, d, DARK);
  for (let i = 0; i <= rows; i++) { const y = .06 + i * .4; k.box('wood', 0, y, 0, w, .03, d, DARK); if (i === rows) break; let x = -w / 2 + .08; while (x < w / 2 - .12) { const c = EARTH[Math.floor(r() * 8)], kind = r(), n = .1 + r() * .06; if (kind < .45) k.box('trim', x + n / 2, y + .03, .02, n * .92, .16 + r() * .14, .16, c); else if (kind < .75) k.turned('trim', x + n / 2, y + .03, .03, [[.001, 0], [.045, 0], [.045, .15], [.03, .18], [.001, .18]], c, 9); else k.turned('metal', x + n / 2, y + .03, .03, [[.001, 0], [.05, 0], [.05, .12], [.001, .12]], c, 9); x += n + .015; } }
  k.solid(0, 0, w, d + .06, rows * .4 + .2);
};
const counter = (k, w, colour, top) => { k.box('wood', 0, 0, 0, w, .92, .56, colour); for (let i = 0; i < Math.round(w / .5); i++) k.box('trim', -w / 2 + .25 + i * .5, .1, .285, .42, .7, .015, tint(colour, 1.18)); k.box('stone', 0, .92, 0, w + .1, .045, .66, top); k.solid(0, 0, w + .1, .66, 1.1); };
const till = (k, x) => { k.box('metal', x, .965, 0, .3, .1, .26, '#3b3f42'); k.within(x, 1.065, -.04, 0, () => { k.quad('metal', [-.13, 0, .1], [.13, 0, .1], [.13, .12, 0], [-.13, .12, 0], '#4a4f52'); k.quad('glow', [.1, .02, -.004], [-.1, .02, -.004], [-.1, .1, -.004], [.1, .1, -.004], '#8fae8a'); k.box('metal', 0, 0, 0, .26, .12, .012, '#3b3f42'); }); };
const at = (city, id, x, z, turn, more = {}) => city.browse.push({ area: id, x: ROOMS[id].x + x, z, turn, y: 0, kind: 'stand', ...more });
const use = (city, id, name, x, z, turn, label, r = .95) => { const X = ROOMS[id].x + x; city.anchors[name] = { id: name, kind: 'stand', x: X, z, y: 0, turn }; city.spots.push({ id: name, district: id, x: X, z, r, label, act: true }); };

function kirana(k, city) {
  const { w: W, d: D } = ROOMS.kirana, r = seeded(81); shell(k, city, 'kirana', { floor: 'stone', floorColour: '#a0917d', wall: '#c9bb98', low: '#6f7a5a', lamps: [[-1.6, -.8], [1.8, .8]] });
  k.within(-1.2, 0, -1.6, 0, () => { counter(k, 3.4, '#7a5338', '#b3aa98'); till(k, -1.1); for (let i = 0; i < 4; i++) k.turned('glass', .1 + i * .32, .965, .02, [[.001, 0], [.09, 0], [.1, .05], [.1, .2], [.07, .25], [.001, .25]], ['#c98a3c', '#a4562f', '#8f9a5a', '#d8c090'][i], 12); k.box('metal', -.45, .965, .02, .3, .06, .28, STEEL); k.turned('metal', -.45, 1.02, .02, [[.001, .01], [.15, .02], [.17, .06]], STEEL, 14); });
  k.within(-1.2, 0, -D / 2 + .2, 0, () => goods(k, 5.2, r, 6)); wallSign(k, 'DAILY KIRANA', -1.2, 2.56, -D / 2 + .03, 0, 1.7);
  k.within(-W / 2 + .22, 0, .75, PI / 2, () => goods(k, 3.3, r)); k.within(W / 2 - .22, 0, -.4, -PI / 2, () => goods(k, 3, r));
  // Rice, dal and flour in open sacks, and the cold drinks
  for (const [i, [x, z]] of [[-3.3, 2.95], [-2.65, 3.05], [-2, 2.95]].entries()) { k.turned('cloth', x, 0, z, [[.001, 0], [.24, 0], [.28, .2], [.25, .46], [.3, .5], [.27, .52], [.22, .45], [.001, .42]], ['#b9a37c', '#a8916c', '#c2b08c'][i], 16); k.turned('trim', x, .42, z, [[.23, 0], [.12, .06], [.001, .08]], ['#eee6d2', '#c98a3c', '#8a5a3c'][i], 14); k.solid(x, z, .5, .5, .55, 0, 'soft'); }
  k.within(W / 2 - .42, 0, -2.6, -PI / 2, () => { k.box('metal', 0, 0, 0, 1, 1.95, .62, '#8d3f30'); k.box('glow', 0, .28, .3, .84, 1.42, .03, '#dfe6e2'); for (let y = 0; y < 4; y++) for (let i = 0; i < 6; i++) k.turned('trim', -.33 + i * .132, .34 + y * .34, .34, [[.001, 0], [.032, 0], [.032, .13], [.014, .19], [.014, .22], [.001, .22]], EARTH[(i * 3 + y) % 8], 8); k.solid(0, 0, 1, .75, 1.95, 0, 'metal'); });
  for (let i = 0; i < 9; i++) k.box('trim', -2.5 + i * .32, 1.72, -1.6, .14, .22, .02, EARTH[(i * 5) % 8]); k.tube('metal', [[-2.7, 1.96, -1.6], [.3, 1.96, -1.6]], .008, IRON, 5, 2); for (const x of [-2.7, .3]) k.tube('metal', [[x, 1.96, -1.6], [x, 3, -1.6]], .006, IRON, 5, 2);
  use(city, 'kirana', 'kirana-till', -.6, -.8, PI, 'Buy something'); at(city, 'kirana', -1.7, -.85, PI, { host: 'Mohan' }); at(city, 'kirana', -3.05, 1, -PI / 2); at(city, 'kirana', 3.05, .2, PI / 2);
}
function bookshop(k, city) {
  const { w: W, d: D } = ROOMS.books, r = seeded(82); shell(k, city, 'books', { floor: 'wood', floorColour: '#7f6148', wall: '#b5a684', lamps: [[-2, -.6], [2, -.6], [0, 2.2]] });
  k.within(-1.6, 0, -D / 2 + 1.95, 0, () => { counter(k, 2.4, '#5f4433', '#a58a66'); till(k, .85); for (let i = 0; i < 7; i++) k.box('trim', -.7 + (i % 2) * .02, .965 + i * .035, 0, .3, .032, .21, EARTH[(i * 3) % 8]); k.turned('metal', .1, .965, .05, [[.001, 0], [.09, 0], [.02, .02], [.015, .3], [.001, .3]], '#b08a55', 12); k.turned('glow', .1, 1.23, .05, [[.11, 0], [.05, .13], [.001, .13]], new THREE.Color(2.2, 1.5, .8), 12); });
  for (const x of [-3.4, -1.6, .2, 2, 3.6]) k.within(x, 0, -D / 2 + .2, 0, () => shelf(k, x === 3.6 ? 1.3 : 1.75, r)); for (const z of [-1.6, .2]) k.within(-W / 2 + .2, 0, z, PI / 2, () => shelf(k, 1.75, r)); for (const z of [-2, -.2]) k.within(W / 2 - .2, 0, z, -PI / 2, () => shelf(k, 1.75, r));
  // The table everybody stops at, piled higher than it should be
  k.within(1.1, 0, .2, 0, () => { k.box('wood', 0, .68, 0, 1.7, .05, .95, OAK); for (const a of [-.78, .78]) for (const b of [-.4, .4]) k.box('wood', a, 0, b, .06, .68, .06, DARK); for (let p = 0; p < 8; p++) { const n = 2 + Math.floor(r() * 6); for (let i = 0; i < n; i++) k.within(-.62 + (p % 4) * .41, .73 + i * .034, -.22 + Math.floor(p / 4) * .44, (r() - .5) * .3, () => k.box('trim', 0, 0, 0, .2, .031, .28, EARTH[Math.floor(r() * 8)])); } k.solid(0, 0, 1.7, .95, .95); });
  for (const [x, z, t] of [[-3.3, 2.7, 2.2], [-1.7, 3, PI]]) chairAt(k, x, z, t, .45, 0, '#7a3f30'); windowed(k, -W / 2, 2.6, PI / 2, 1.5); plant(k, -W / 2 + .5, D / 2 - .5, r); wallSign(k, 'KAGAZ BOOKS', .1, 2.45, D / 2 - .03, PI, 1.9); wallSign(k, 'EK EK KARKE', W / 2 - .03, 1.6, 1.9, -PI / 2, 1.3);
  use(city, 'books', 'bookshelf', 3.35, -.6, PI / 2, 'Take a book off the shelf'); at(city, 'books', -1.9, -1.15, PI, { host: 'Iqbal' }); at(city, 'books', 1.1, 1.15, PI); at(city, 'books', -3.4, -.4, -PI / 2);
}
function clothes(k, city) {
  const { w: W, d: D } = ROOMS.cloth, r = seeded(83); shell(k, city, 'cloth', { floor: 'wood', floorColour: '#a68a69', wall: '#c8bfae', low: '#8a9080', lamps: [[-2.4, .4], [2, -.6], [0, 2.6]] }); const C = ['#6d7a5a', '#a4562f', '#4d5a66', '#c9b48c', '#7a5a68', '#3f4346', '#b98a4b', '#8f9a8a'];
  k.within(.4, 0, -D / 2 + 2.05, 0, () => { counter(k, 2.6, '#6b5a4b', '#c2b7a3'); till(k, 1); for (let i = 0; i < 5; i++) k.box('cloth', -.7, .965 + i * .045, 0, .42, .042, .34, C[(i * 3) % 8]); }); wallSign(k, 'THREAD & FIT', .4, 2.35, -D / 2 + .03, 0, 2.2);
  // Folded shirts on the back wall, and rails of kurtas you can walk between
  k.within(.4, 0, -D / 2 + .22, 0, () => { for (let i = 0; i < 4; i++) { k.box('wood', 0, .4 + i * .44, 0, 4, .03, .36, OAK); for (let j = 0; j < 9; j++) for (let q = 0; q < 2 + Math.floor(r() * 4); q++) k.box('cloth', -1.8 + j * .45, .43 + i * .44 + q * .055, .01, .36, .05, .28, C[(j * 3 + i + q) % 8]); } for (const s of [-2, 0, 2]) k.box('wood', s, 0, -.02, .04, 1.78, .34, DARK); k.solid(0, 0, 4.1, .42, 1.9); });
  const rail = (x, z, t, n) => k.within(x, 0, z, t, () => { const w = n * .12 + .2; for (const s of [-w / 2, w / 2]) { k.tube('metal', [[s, 0, 0], [s, 1.5, 0]], .016, STEEL, 6, 2); k.box('metal', s, 0, 0, .04, .03, .5, STEEL); } k.tube('metal', [[-w / 2, 1.5, 0], [w / 2, 1.5, 0]], .014, STEEL, 6, 2); for (let i = 0; i < n; i++) { const c = C[(i * 5 + n) % 8], q = -w / 2 + .16 + i * .12, h = .72 + r() * .3; k.slab('cloth', [[-.2, 1.42 - h], [.2, 1.42 - h], [.17, 1.2], [.23, 1.36], [.06, 1.44], [-.06, 1.44], [-.23, 1.36], [-.17, 1.2]].map(p => p), q, .05, c, .01); } k.solid(0, 0, w + .1, .5, 1.5, 0, 'soft'); });
  rail(3.1, 1, PI / 2, 14); rail(-.6, 2.9, 0, 13);
  // The mirror, and a curtain to change behind
  k.within(-W / 2 + .06, 0, .4, PI / 2, () => { k.box('wood', 0, .1, 0, 1.1, 2.1, .05, DARK); k.quad('glass', [-.47, .18, .03], [.47, .18, .03], [.47, 2.1, .03], [-.47, 2.1, .03], '#b4bab8'); }); k.within(-W / 2 + .8, 0, -D / 2 + .85, 0, () => { k.tube('metal', [[-.7, 2.1, .7], [.75, 2.1, .7], [.75, 2.1, -.7]], .014, STEEL, 6, 12); for (let i = 0; i < 14; i++) k.quad('cloth', [-.7 + i * .104, .12, .7 + (i % 2) * .05], [-.596 + i * .104, .12, .7 + ((i + 1) % 2) * .05], [-.596 + i * .104, 2.1, .7 + ((i + 1) % 2) * .05], [-.7 + i * .104, 2.1, .7 + (i % 2) * .05], '#7a3f30'); k.solid(0, 0, 1.6, 1.6, 2.1, 0, 'soft'); });
  plant(k, -W / 2 + .5, D / 2 - .5, r); chairAt(k, -3.2, 2.9, PI, .45, 0, '#5b6450'); use(city, 'cloth', 'fitting', -2.9, .4, -PI / 2, 'Try something on', 1.05); at(city, 'cloth', .1, -1.05, PI, { host: 'Pooja' }); at(city, 'cloth', 2.35, 1.1, PI / 2); at(city, 'cloth', -.6, 2.15, 0);
}
function cafe(k, city) {
  const { w: W, d: D } = ROOMS.cafe, r = seeded(84); shell(k, city, 'cafe', { floor: 'wood', floorColour: '#8a6d52', wall: '#b9ad97', low: '#4f5b52', lamps: [[-2.6, -.8], [2, -.8], [-.4, 2.2]] });
  k.within(-1.4, 0, -D / 2 + 2, 0, () => {
    counter(k, 4, '#4a3b30', '#c2b7a3'); till(k, 1.6); k.box('metal', -1.05, .965, -.02, .78, .42, .44, '#a9aba8'); k.box('metal', -1.05, 1.385, -.02, .7, .04, .4, IRON); for (const s of [-1.25, -.85]) { k.tube('metal', [[s, 1.16, .2], [s, 1.12, .3]], .025, IRON, 8, 3); k.turned('trim', s, .97, .27, [[.001, 0], [.03, 0], [.038, .06], [.034, .06], [.001, .01]], '#e6ddcc', 10); } for (let i = 0; i < 6; i++) k.turned('trim', -1.32 + i * .11, 1.425, -.04, [[.001, 0], [.035, 0], [.042, .075], [.038, .075], [.001, .01]], ['#e6ddcc', '#8d4f38', '#5b6450'][i % 3], 10);
    k.turned('glass', .35, .965, 0, [[.17, 0], [.17, .2], [.1, .27], [.001, .28]], '#c9d0cc', 16); for (let i = 0; i < 5; i++) k.turned('trim', .35 + Math.sin(i * 1.26) * .09, .97, Math.cos(i * 1.26) * .09, [[.001, 0], [.045, .005], [.04, .05], [.001, .06]], '#b07a45', 9);
  });
  k.within(-1.4, 0, -D / 2 + .16, 0, () => { for (let i = 0; i < 2; i++) { k.box('wood', 0, 1.3 + i * .42, 0, 3.6, .035, .26, OAK); for (let j = 0; j < 15; j++) k.turned(j % 3 ? 'trim' : 'glass', -1.65 + j * .235, 1.335 + i * .42, 0, [[.001, 0], [.055, 0], [.055, .17], [.04, .2], [.001, .2]], EARTH[(j * 3 + i) % 8], 10); } k.box('wood', 0, 0, .06, 3.8, .88, .36, tint(DARK, .9)); k.solid(0, .06, 3.8, .4, 1); }); wallSign(k, 'SLOW COFFEE', 2.9, 2.0, -D / 2 + .03, 0, 2);
  for (const [i, [x, z]] of [[-3.6, .5], [-1.2, .5], [1.4, .1], [-2.4, 2.6], [.3, 2.5]].entries()) { k.within(x, 0, z, 0, () => { k.put('cafe_table', { size: [1, .985, 1] }, k => { k.turned('wood', 0, .7, 0, [[.001, 0], [.4, 0], [.4, .035], [.001, .035]], '#9a7452', 24); k.turned('metal', 0, 0, 0, [[.001, 0], [.24, 0], [.03, .03], [.028, .7], [.001, .7]], IRON, 12); }); k.put('plant_small', { x: -.2, y: .735, z: -.04, turn: i, size: .62 }, () => {}); k.turned('trim', .18, .735, .12, [[.001, 0], [.03, 0], [.02, .08], [.001, .08]], '#e4dccd', 8); k.solid(0, 0, .74, .74, .75); }); chairAt(k, x, z + .62, PI, .45, .38, '#5b6450'); if (i !== 2) chairAt(k, x, z - .62, 0, .45, .38, '#5b6450'); }
  for (const z of [-1.2, 1]) windowed(k, W / 2, z, -PI / 2, 1.9); windowed(k, -W / 2, 1.4, PI / 2, 1.9); plant(k, W / 2 - .5, -D / 2 + .5, r); plant(k, -W / 2 + .45, D / 2 - .45, r);
  use(city, 'cafe', 'cafe-till', -.9, -1.2, PI, 'Order a coffee'); at(city, 'cafe', -2, -1.25, PI, { host: 'Neha' });
}
export function buildShops(city) { const k = city.kit; city.browse = []; kirana(k, city); bookshop(k, city); clothes(k, city); cafe(k, city); }
