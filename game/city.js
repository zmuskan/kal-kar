// The map: a central plaza with a ring road, and four streets that leave it.
// South is home, north is work, west is learning, east is the park. Distances are in metres.
import * as THREE from 'three';
import { Kit, seeded, tint } from './kit.js';
import { building, library, studio, wallLamp } from './buildings.js';
import * as P from './props.js';
import { signUV } from './materials.js';
import { roadDetails } from './details.js';
import { buildHome } from './home.js';
import { buildRooms, roomAt, ROOMS } from './rooms.js';
import { buildShops, shopDoors } from './shops.js';
import { dressCity } from './desi.js';
import { dressStreet, signalPosts } from './street.js';
import { HOLLOW } from './hollow/gate.js';
import { abandoned } from './hollow/outside.js';

const PLAZA = 17, RING = 24, EDGE = 28, ROAD = 3.6, WALK = 8, END = 92, KERB = .14;
const STONE = '#9b958b', KERBSTONE = '#aaa398', TAR = '#54565a', PAINT = '#c9c3b2';
export const DISTRICTS = {
  hub: { name: 'The Square', hint: 'Every street starts here' }, home: { name: 'Nilgiri Lane', hint: 'Home' }, work: { name: 'Studio Row', hint: 'Career' }, learn: { name: 'Library Street', hint: 'Learning' }, play: { name: 'Neem Park', hint: 'Recreation' }, flat: { name: 'Your flat', hint: 'Nilgiri Residency' },
  ...Object.fromEntries(Object.entries(ROOMS).map(([id, r]) => [id, { name: r.name, hint: r.hint }])),
};
export const START = { x: -5.6, z: 59.6, turn: Math.PI };
const TURN = { home: 0, play: Math.PI / 2, work: Math.PI, learn: -Math.PI / 2 };

export const districtAt = (x, z) => x > 300 ? roomAt(x, z) || 'flat' : Math.max(Math.abs(x), Math.abs(z)) < EDGE ? 'hub' : Math.abs(x) > Math.abs(z) ? (x > 0 ? 'play' : 'learn') : z > 0 ? 'home' : 'work';
export function groundAt(x, z, floors = []) {
  if (x > 300) return 0;
  const m = Math.max(Math.abs(x), Math.abs(z)), o = Math.min(Math.abs(x), Math.abs(z)); let h = (m > PLAZA && m < RING) || (o < ROAD && m >= RING && m < (x > Math.abs(z) ? 45 : END)) ? 0 : KERB;
  for (const f of floors) if (x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1) { const dx = f.front.x - f.back.x, dz = f.front.z - f.back.z, t = ((x - f.back.x) * dx + (z - f.back.z) * dz) / (dx * dx + dz * dz); h = Math.max(h, f.h0 + (f.h1 - f.h0) * t); }
  return h;
}

export function buildCity() {
  const k = new Kit(), lamps = [], spots = [], rnd = seeded(2027);
  const flat = (mat, x0, z0, x1, z1, y, c) => k.quad(mat, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], c);
  const pool = (x, y, z, w, d, c) => k.quad('pool', [x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], c, { uv: [0, 0, 1, 1] });

  for (const [name, turn] of Object.entries(TURN)) {
    k.zone = name; const park = name === 'play', end = park ? 45 : END, arm = (x, z, t = 0, y = KERB) => k.at(0, 0, turn).m.multiply(new THREE.Matrix4().makeRotationY(t).setPosition(x, y, z)), street = () => arm(0, 0, 0, 0);
    // Roads and pavements
    street(); flat('ground', -ROAD, RING, ROAD, end, 0, TAR); flat('ground', -RING, PLAZA, PLAZA, RING, 0, TAR);
    flat('paving', -EDGE, RING, -ROAD, EDGE, KERB, STONE); flat('paving', ROAD, RING, RING, EDGE, KERB, STONE); for (const s of [-1, 1]) flat('paving', Math.min(s * ROAD, s * WALK), EDGE, Math.max(s * ROAD, s * WALK), park ? 45 : END + 6, KERB, STONE);
    for (const s of [-1, 1]) { k.box('stone', s * (ROAD + .08), 0, (RING + end) / 2, .17, KERB + .012, end - RING, KERBSTONE, { skip: 'u' }); flat('paving', Math.min(s * (WALK - .62), s * WALK), EDGE, Math.max(s * (WALK - .62), s * WALK), park ? 44 : END, KERB + .004, tint(STONE, .78)); flat('ground', Math.min(s * (ROAD - .02), s * (ROAD - .42)), RING + 4, Math.max(s * (ROAD - .02), s * (ROAD - .42)), end, .006, tint(TAR, .72)); }
    k.box('stone', -(RING + ROAD) / 2, 0, RING + .08, RING - ROAD, KERB + .012, .17, KERBSTONE, { skip: 'u' }); k.box('stone', (RING + ROAD) / 2, 0, RING + .08, RING - ROAD, KERB + .012, .17, KERBSTONE, { skip: 'u' }); k.box('stone', 0, 0, PLAZA - .08, PLAZA * 2, KERB + .012, .17, KERBSTONE, { skip: 'u' });
    // Markings: centre dashes, zebra crossings, stop line
    for (let z = 33; z < end - 4; z += 4.4) flat('paint', -.06, z, .06, z + 2.2, .008, PAINT); for (let i = 0; i < 7; i++) flat('paint', -3.2 + i * .98, 25, -2.7 + i * .98, 27.6, .008, PAINT); flat('paint', -3.3, 28.1, -.3, 28.4, .008, PAINT); flat('paint', -8, 17.3, -7.72, 20.2, .008, PAINT); flat('paint', 7.72, 20.8, 8, 23.7, .008, PAINT); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) flat('paint', s * 6 - 1.3, 17.6 + i * 1.05, s * 6 + 1.3, 18.1 + i * 1.05, .008, PAINT); for (let x = -15; x < 14; x += 4.4) if (Math.abs(x + 1) > 5.5) flat('paint', x, 20.45, x + 2, 20.57, .008, PAINT);
    flat('paint', -.36, 40, .36, 40.72, .009, '#3b3d40'); for (let i = 0; i < 6; i++) k.box('metal', -ROAD + .24, .004, 34 + i * .09, .34, .012, .04, '#2b2d30', { skip: 'u' });
    // Lamps down the street, staggered, with their light on the ground
    for (let z = 32, s = 1; z < (park ? 44 : 90); z += 10.5, s *= -1) { arm(0, 0); P.lamp(k, s * 4.35, z, -s * Math.PI / 2, lamps); arm(0, 0, 0, 0); pool(s * 3.2, .02, z, 9, 9, new THREE.Color(.36, .22, .1)); pool(s * 5.6, KERB + .012, z, 4.4, 8, new THREE.Color(.36, .22, .1)); }
    const lot = (side, a, b, o) => { arm(side * WALK, (a + b) / 2, -side * Math.PI / 2); building(k, { w: b - a, ...o }); if (o.spill !== false) { arm(0, 0, 0, 0); pool(side * (WALK - 1.4), KERB + .014, (a + b) / 2, 3.6, (b - a) * 1.15, new THREE.Color(.24, .14, .06)); } };
    const corner = (side, o) => lot(side, EDGE, 42, { d: 20, flank: -side, ...o });
    const yard = (x, z0, z1) => { const Z = (z0 + z1) / 2, D = z1 - z0; k.box('brick', x, 0, Z, .35, 2.5, D, '#8f7462', { low: .75 }); k.box('stone', x, 2.5, Z, .5, .12, D, '#a39a8a'); P.hedge(k, x + Math.sign(x) * .9, z0 + .4, x + Math.sign(x) * .9, z1 - .4, 3.6, z0); k.solid(x, Z, 1.2, D + .4, 4); };
    if (name === 'home' || name === 'work') { arm(0, 0); yard(-WALK - .2, 91.8, 98.2); yard(WALK + .2, 91.8, 98.2); }
    if (name === 'learn') { street(); for (const s of [-1, 1]) flat('paving', Math.min(s * WALK, s * 20), 71.8, Math.max(s * WALK, s * 20), 86, KERB, STONE); arm(0, 0); yard(-19.4, 71.6, 84.4); yard(19.4, 71.6, 84.4); }
    if (park) { arm(0, 0); for (const s of [-1, 1]) yard(s * (WALK + .7), 41.7, 45.3); }
    PLAN[name]({ k, arm, lot, corner, street, flat, pool, spots, lamps, rnd });
  }
  spots.push({ id: 'gym-door', district: 'work', x: 7.1, z: -71.5, r: 2, label: 'Go in to Dum Fitness', act: true }, { id: 'dhaba-door', district: 'home', x: 7, z: 47.9, r: 1.9, label: 'Go in to Swad Dhaba', act: true }, ...shopDoors(districtAt)); hub(k, flat, pool, lamps, spots); dressStreet(k, spots, TURN); signalPosts(k); dressCity(k, TURN); roadDetails(k, TURN);
  skyline(k);
  const city = { kit: k, solids: k.solids, floors: k.floors, signals: k.signals, lamps, spots, seats: k.seats }; buildHome(city); buildRooms(city); buildShops(city); return city;
}

const alt = (i, f) => (i + f) % 2 === 0;
const PLAN = {
  home({ k, arm, lot, corner, spots }) {
    corner(-1, { floors: 4, mat: 'plaster', colour: '#c1b195', trim: '#8a7c6a', frame: '#4a4038', seed: 11, bays: 4, balconies: (i, f) => i === 1 || (i === 2 && f % 2), ground: [{ w: 5, shop: { sign: 'DAILY KIRANA', goods: 'food', awning: '#7a5a44' } }, { w: 4.4, shop: { sign: 'CHAI ADDA', goods: 'food', awning: '#6d7258', frame: '#4b372b', door: -1 } }], flankGround: [{ w: 7, shop: { sign: 'SLOW COFFEE', goods: 'food', awning: '#8f5a44', frame: '#3d3029' } }, { w: 4, door: { canopy: '#4a443d' } }, { w: 7, shop: { sign: 'FRAME HOUSE', goods: 'frames', frame: '#39352f', door: -1 } }] });
    corner(1, { floors: 5, mat: 'brick', colour: '#a4705a', trim: '#b9ab94', frame: '#2f3133', seed: 12, bays: 5, bands: true, cross: true, baseMat: 'stone', baseColour: '#a59a88', ground: [{ w: 5, shop: { sign: 'KAGAZ BOOKS', goods: 'books', awning: '#46503f', frame: '#34413a' } }, { w: 4, door: { canopy: '#3a3836' } }, { w: 4, shop: { sign: 'BLOOM FLORIST', goods: 'flowers', frame: '#4d5846', door: -1 } }], flankGround: [{ w: 7, shop: { sign: 'NIGHT PHARMACY', goods: 'medicine', frame: '#2f4540' } }, { w: 6, window: true }, { w: 6, shop: { sign: 'SAREE MAHAL', goods: 'saree', awning: '#59645e', door: -1 } }] });
    // Your building: long balconies, a wide entrance and warm render
    lot(-1, 42, 60, { floors: 5, fh: 3.15, mat: 'plaster', colour: '#a9a48f', trim: '#7c7668', baseMat: 'stone', baseColour: '#8f897c', frame: '#3b3a36', seed: 21, bays: 6, balconies: i => i === 1 || i === 4 || i === 2, rail: 'solid', bands: true, ground: [{ w: 6, window: true }, { w: 6, door: { sign: 'NILGIRI RESIDENCY', wide: 2.1, canopy: '#4d4740', door: '#6a4a37' } }, { w: 6, window: true }] });
    lot(-1, 60, 74, { floors: 3, mat: 'brick', colour: '#9a8069', trim: '#b5a78e', seed: 22, bays: 5, balconies: alt, ac: .3, ground: [{ w: 6, shop: { sign: 'WASH & FOLD', goods: 'cloth', awning: '#6f7f7c', frame: '#51605c' } }, { w: 3.4, door: {} }, { w: 4.6, window: true }] });
    lot(-1, 74, 92, { floors: 4, colour: '#b98f74', trim: '#8d7b69', seed: 23, bays: 6, balconies: (i, f) => i % 3 === f % 3, spill: false, ground: [{ w: 6, window: true }, { w: 4, door: {} }, { w: 8, window: true }] });
    lot(1, 42, 55, { floors: 3, fh: 3.3, colour: '#8f9a86', trim: '#c0b59f', seed: 24, bays: 4, win: [1.5, 1.9], sill: .6, balconies: (i, f) => i === 1 && f > 0 || i === 2 && f > 0, roof: 'rail', ground: [{ w: 7, shop: { sign: 'SWAD DHABA', goods: 'food', awning: '#8f5a44', frame: '#3c332c' } }, { w: 3.4, door: {} }, { w: 2.6, window: true }] });
    lot(1, 55, 72, { floors: 5, colour: '#c6bba6', trim: '#8f8578', seed: 25, bays: 6, balconies: (i, f) => i === 0 || i === 5 || (i === 3 && f % 2 === 0), rail: 'bars', piers: true, ground: [{ w: 6.4, shop: { sign: 'FIXIT ELECTRONICS', goods: 'tech', frame: '#2d3236' } }, { w: 3.6, door: { canopy: '#5e4a3e' } }, { w: 7, shop: { sign: 'THREAD & FIT', goods: 'cloth', awning: '#7d6a5a', door: -1 } }] });
    lot(1, 72, 92, { floors: 3, mat: 'brick', colour: '#8c6a58', trim: '#a99c86', seed: 26, bays: 7, spill: false, balconies: alt, ground: [{ w: 8, window: true }, { w: 4, door: {} }, { w: 8, window: true }] });
    arm(0, 98, Math.PI); building(k, { w: 40, floors: 4, colour: '#a99a84', trim: '#7f7466', seed: 27, bays: 14, balconies: (i, f) => i % 4 === 1, ground: [{ w: 14, window: true }, { w: 6, door: {} }, { w: 14, window: true }] });
    arm(0, 0); for (const [x, z, s, kind] of [[-5, 37, 1, 'neem'], [5, 43, 2, 'gulmohar'], [-5, 58, 3, 'neem'], [5, 53.5, 4, 'neem'], [5, 74, 5, 'neem'], [-5, 79, 6, 'gulmohar']]) P.tree(k, x, z, { seed: s, kind, h: 5.4 + s % 3 * .5 });
    P.bench(k, -4.75, 47.4, -Math.PI / 2); P.bench(k, 4.75, 64, Math.PI / 2); P.bin(k, -4.6, 45.6); P.bin(k, 4.5, 60.4); P.planter(k, -7.2, 48.4, .55, 1.7, 3); P.planter(k, -7.2, 54, .55, 1.7, 4); P.planter(k, 7.4, 61.5, .5, 1.6, 5); P.cafeTable(k, 6.7, 43.2, .4); P.cafeTable(k, 6.7, 45.6, 1.2); P.parasol(k, 6.2, 44.4); P.bikeRack(k, -4.8, 66, Math.PI / 2); for (const z of [28.8, 30.2]) for (const s of [-1, 1]) P.bollard(k, s * 4.1, z);
    k.at(0, 0, 0, 0); P.car(k, 2.8, 56.4, -Math.PI / 2, '#8a5a46'); P.car(k, 2.8, 78, -Math.PI / 2, '#b8b0a0'); P.car(k, -2.8, 39, Math.PI / 2, '#474d54');
    spots.push({ id: 'home-door', district: 'home', x: -7.2, z: 51, r: 2.2, label: 'Go in to your flat', act: true });
    wires(k, [[-7.8, 9.5, 33], [7.8, 8.4, 45]], [[-7.8, 10.4, 57], [7.8, 9.2, 66]], [[7.8, 9.6, 58], [-7.8, 8.2, 70]]);
  },
  work({ k, arm, lot, corner, spots }) {
    corner(-1, { floors: 6, mat: 'stone', colour: '#8e8b84', trim: '#6b6862', frame: '#24272a', seed: 31, bays: 5, win: [1.9, 1.9], sill: .6, ac: 0, piers: true, ground: [{ w: 8, shop: { sign: 'NAANKHATAI BAKERY', goods: 'sweets', frame: '#26282a' } }, { w: 4, door: { canopy: '#2f3235' } }], flankGround: [{ w: 8, shop: { sign: 'MOBILE HOSPITAL', goods: 'phones', frame: '#26292c' } }, { w: 4, window: true }, { w: 8, shop: { sign: 'MASTERJI TAILORS', goods: 'cloth', frame: '#2f2c29', door: -1 } }] });
    corner(1, { floors: 5, mat: 'brick', colour: '#7d6256', trim: '#9b9184', frame: '#222528', seed: 32, bays: 4, win: [2.1, 2.0], sill: .55, cross: true, ac: 0, bands: true, ground: [{ w: 6, shop: { sign: 'COPY & PRINT', goods: 'paper', frame: '#24282b' } }, { w: 6, window: true }], flankGround: [{ w: 8, shop: { sign: 'GHADI WALA', goods: 'clocks', frame: '#2d332e' } }, { w: 4, door: { canopy: '#2f3235' } }, { w: 8, window: true }] });
    arm(-WALK, 53, Math.PI / 2); studio(k, { w: 22, floors: 6, sign: 'UPAR CO-WORK', seed: 5 }); arm(WALK, 51.5, -Math.PI / 2); studio(k, { w: 19, d: 12, floors: 4, sign: 'STUDIO NINE', seed: 9, colour: '#6a5a4c' });
    lot(-1, 64, 78, { floors: 5, mat: 'stone', colour: '#a19a8c', trim: '#7a746a', frame: '#25282b', seed: 33, bays: 5, win: [1.7, 1.9], sill: .6, ac: 0, ground: [{ w: 7, shop: { sign: 'DUM FITNESS', goods: 'cloth', frame: '#23282b' } }, { w: 6, door: { canopy: '#3a3d40', wide: 2 } }] }); if (HOLLOW) { arm(-WALK, 85, Math.PI / 2); abandoned(k); spots.push({ id: 'hollow-door', district: 'work', x: 7.1, z: -85, r: 2, label: 'Go in to The Hollow', act: true }); } else lot(-1, 78, 92, { floors: 7, mat: 'stone', colour: '#77787a', trim: '#5d5f62', frame: '#202326', seed: 34, bays: 5, win: [2, 2], sill: .5, ac: 0, spill: false });
    lot(1, 61, 76, { floors: 6, colour: '#8c8d86', trim: '#66675f', frame: '#212427', seed: 35, bays: 5, win: [2, 1.8], ac: .1, bands: true, ground: [{ w: 7, shop: { sign: 'KULFI CORNER', goods: 'sweets', awning: '#6d7258' } }, { w: 6, door: {} }] }); lot(1, 76, 92, { floors: 5, mat: 'brick', colour: '#6f5c52', trim: '#8f867a', seed: 36, bays: 5, spill: false });
    arm(0, 98, Math.PI); studio(k, { w: 40, floors: 9, seed: 12, colour: '#4b5053' });
    arm(0, 0); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) if (i !== 1) { P.tree(k, s * 5, 37 + i * 10.5 + (s > 0 ? 3 : 0), { seed: 40 + i * 2 + s, h: 6, r: 1.6 }); } for (const z of [46, 58]) { P.planter(k, -7.1, z, .8, 3, z); P.planter(k, 7.2, z - 2, .7, 2.6, z + 1); } P.bench(k, -4.75, 50, -Math.PI / 2); P.bench(k, 4.75, 56.5, Math.PI / 2); P.busStop(k, 5, 68.5, -Math.PI / 2); P.bikeRack(k, -4.8, 61, Math.PI / 2); P.bikeRack(k, -4.8, 64, Math.PI / 2); P.bin(k, 4.5, 45); P.bin(k, -4.5, 68.6);
    arm(0, 0, 0, 0); P.car(k, 2.8, 42, -Math.PI / 2, '#3c4146'); P.car(k, 2.8, 78, -Math.PI / 2, '#8d8f8b'); P.car(k, -2.8, 73, Math.PI / 2, '#6c4a3c');
    const p = arm(-7, 53) && k.world(0, 0, 0); spots.push({ id: 'studio-door', district: 'work', x: p.x, z: p.z, r: 2.6, label: 'Go in to Upar Co-work', act: true });
  },
  learn({ k, arm, lot, corner, spots, rnd }) {
    corner(-1, { floors: 4, mat: 'stone', colour: '#b1a48b', trim: '#857a68', frame: '#40372f', seed: 51, bays: 4, cross: true, win: [1.3, 1.9], sill: .6, ground: [{ w: 8, shop: { sign: 'PATANG STATIONERY', goods: 'kites', awning: '#46503f', frame: '#37423a' } }, { w: 4, door: {} }], flankGround: [{ w: 7, shop: { sign: 'SUR MUSIC', goods: 'music', frame: '#37423a' } }, { w: 6, window: true }, { w: 7, shop: { sign: 'MITHAI GHAR', goods: 'sweets', awning: '#7a5a44', door: -1 } }] });
    corner(1, { floors: 3, fh: 3.5, mat: 'brick', colour: '#97705a', trim: '#c2b498', frame: '#3b342d', seed: 52, bays: 4, cross: true, win: [1.4, 2], sill: .6, bands: true, ground: [{ w: 5, window: true }, { w: 4, door: {} }, { w: 5, window: true }], flankGround: [{ w: 7, shop: { sign: 'CHASHMA POINT', goods: 'specs' } }, { w: 6, window: true }, { w: 7, shop: { sign: 'CHAPPAL CORNER', goods: 'shoes', frame: '#4d5846', door: -1 } }] });
    lot(-1, 42, 58, { floors: 3, fh: 3.5, mat: 'brick', colour: '#8d6b59', trim: '#bcae95', seed: 53, bays: 6, cross: true, win: [1.3, 2], sill: .6, bands: true, ground: [{ w: 6, window: true }, { w: 4, door: { wide: 1.9 } }, { w: 6, window: true }] }); lot(1, 42, 56, { floors: 4, colour: '#b5ab96', trim: '#847b6c', seed: 54, bays: 5, balconies: alt, ground: [{ w: 7, shop: { sign: 'MASALA MANDI', goods: 'spice', awning: '#6d7258' } }, { w: 4, door: {} }] });
    lot(-1, 58, 72, { floors: 4, colour: '#9aa08c', trim: '#c1b7a2', seed: 55, bays: 5, balconies: (i, f) => i === 2, ground: [{ w: 5, shop: { sign: 'CYCLE DOCTOR', goods: 'wheels' } }, { w: 4, door: {} }] }); lot(1, 56, 72, { floors: 3, mat: 'brick', colour: '#a5836a', trim: '#b7aa92', seed: 56, bays: 6, cross: true, bands: true, ground: [{ w: 7, shop: { sign: 'DIYA LIGHTS', goods: 'lamps', frame: '#3f4a42' } }, { w: 4, door: {} }, { w: 5, window: true }] });
    // The library closes the street, with a small forecourt
    arm(0, 84, Math.PI, 0); const w = 24; library(k, { w }); k.floor(0, 5.1, w - 4, 1.9, .75, .14); k.floor(0, 2, w - 4.2, 4.3, .75); arm(0, 0);
    for (const s of [-1, 1]) { arm(s * 21, 84, Math.PI, KERB); building(k, { w: 18, floors: 3, colour: s > 0 ? '#a8997f' : '#94806a', seed: 57 + s, bays: 5, cross: true, spill: false }); arm(0, 0, 0, KERB); P.tree(k, s * 6.2, 75.4, { seed: 60 + s, h: 6.4, r: 2.1 }); P.bench(k, s * 5.6, 72.4, s > 0 ? Math.PI / 2 : -Math.PI / 2); }
    k.zone = 'learn'; arm(0, 0, 0, 0); for (const s of [-1, 1]) k.box('paving', s * 0, 0, 0, .001, .001, .001, STONE);
    arm(0, 0); for (const [x, z, s] of [[-5, 38, 61], [5, 44.5, 62], [-5, 49, 63], [5, 58.5, 64], [-5, 63, 65]]) P.tree(k, x, z, { seed: s, kind: s % 2 ? 'neem' : 'gulmohar' }); P.cafeTable(k, 6.6, 46.4, .3); P.cafeTable(k, 6.6, 49, 1.4); P.parasol(k, 6.1, 47.7, '#6d7258'); bookStall(k, -6.9, 34.5, Math.PI / 2, rnd); bookStall(k, 7, 62.5, -Math.PI / 2, rnd); P.bench(k, -4.75, 55.6, -Math.PI / 2); P.bin(k, 4.5, 53.8); P.bikeRack(k, 4.8, 68, Math.PI / 2);
    arm(0, 0, 0, 0); P.car(k, -2.8, 45, Math.PI / 2, '#7a7f72'); const p = arm(0, 77.8) && k.world(0, 0, 0); spots.push({ id: 'library-door', district: 'learn', x: p.x, z: p.z, r: 3, label: 'Go in to the study hall', act: true });
  },
  play({ k, arm, corner, flat, pool, spots, lamps, rnd }) {
    corner(-1, { floors: 3, colour: '#b9ad97', trim: '#8a806f', seed: 71, bays: 4, balconies: alt, ground: [{ w: 7, shop: { sign: 'KHILONA TOYS', goods: 'toys', awning: '#6d7258' } }, { w: 4, door: {} }], flankGround: [{ w: 7, shop: { sign: 'BARTAN BHANDAR', goods: 'pots', awning: '#7a5a44' } }, { w: 6, window: true }, { w: 7, shop: { sign: 'NEW LOOK SALON', goods: 'salon', door: -1 } }] });
    corner(1, { floors: 4, mat: 'brick', colour: '#9c7a64', trim: '#b9ac95', seed: 72, bays: 5, balconies: (i) => i === 2, ground: [{ w: 7, shop: { sign: 'RANG HARDWARE', goods: 'paint', awning: '#8f5a44', frame: '#4d5846' } }, { w: 5, window: true }], flankGround: [{ w: 7, shop: { sign: 'TAALA CHAABI', goods: 'keys', awning: '#46503f' } }, { w: 6, door: {} }, { w: 7, window: true }] });
    // Lawn, paths and a round pond
    const SOIL = '#8d7f69', LAWN = '#737a50', y = KERB, path = '#b09c7c', E = 98; arm(0, 0, 0, 0); flat('grass', -30, 45, 30, E, y, LAWN); flat('paving', -WALK, 42, WALK, 46.5, y + .008, STONE); k.box('stone', 0, 0, 45, ROAD * 2, y + .015, .2, KERBSTONE);
    const c = [0, 72], ring = (r0, r1, h, colour, mat = 'paving') => { const g = new THREE.RingGeometry(r0, r1, 56); g.rotateX(-Math.PI / 2); k.geo(mat, g, colour, new THREE.Matrix4().makeTranslation(c[0], h, c[1])); }; const strip = (pts, w) => { const cu = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1]))), n = 26, q = cu.getPoints(n); for (let i = 0; i < n; i++) { const a = q[i], b = q[i + 1], t0 = cu.getTangent(i / n), t1 = cu.getTangent((i + 1) / n), h = y + .016; k.quad('ground', [a.x + t0.z * w, h, a.z - t0.x * w], [a.x - t0.z * w, h, a.z + t0.x * w], [b.x - t1.z * w, h, b.z + t1.x * w], [b.x + t1.z * w, h, b.z - t1.x * w], path); } };
    strip([[0, 46], [-.5, 52], [.4, 58], [0, 61.5]], 1.7); strip([[0, 82.5], [2, 88], [10, 92], [20, 90], [25, 80], [24, 66], [17, 54], [7, 49], [0, 48]], 1.15); strip([[0, 82.5], [-2, 88], [-10, 92], [-20, 90], [-25, 80], [-24, 66], [-17, 54], [-7, 49], [0, 48]], 1.15); ring(7.6, 10.8, y + .02, path, 'ground');
    k.at(0, 0, TURN.play, 0); k.turned('stone', c[0], 0, c[1], [[6.7, .1], [6.7, .52], [6.75, .58], [7.35, .58], [7.4, .52], [7.4, .1]], '#a39a8a', 56); ring(0, 6.72, y + .3, '#53666a', 'glass'); k.solid(c[0], c[1], 13.4, 8, .6); k.solid(c[0], c[1], 8, 13.4, .6); k.solid(c[0], c[1], 11.2, 11.2, .6); k.post(c[0], c[1], 7.4, .7, 'wall');
    k.turned('stone', c[0], .2, c[1], [[1.5, 0], [1.4, .35], [.5, .5], [.32, 1.3], [.4, 1.5], [1.25, 1.8], [1.35, 1.95], [1.2, 1.95], [.2, 1.75], [.16, 2.5], [.55, 2.75], [.6, 2.85], [.001, 2.8]], '#aaa08e', 28); for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, r = 2.4 + rnd() * 3.6; k.geo('leaf', new THREE.CircleGeometry(.3 + rnd() * .2, 12, .3, 5.7).rotateX(-Math.PI / 2), '#6d7a4f', new THREE.Matrix4().makeTranslation(c[0] + Math.cos(a) * r, y + .315, c[1] + Math.sin(a) * r)); }
    arm(0, 0); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.28; P.bench(k, Math.cos(a) * 11.6, 72 + Math.sin(a) * 11.6, -a - Math.PI / 2); } for (let i = 0; i < 4; i++) { const a = i / 4 * 6.28 + .78 / 2 * 0 + .02, x = Math.cos(a + .0) * 11.7, z = 72 + Math.sin(a) * 11.7; if (Math.abs(x) > 2) { P.lamp(k, x, z, -a - Math.PI / 2, lamps); pool(x * .85, .03, 72 + (z - 72) * .85, 8, 8, new THREE.Color(.36, .22, .1)); } } for (const [x, z, t] of [[-2.6, 49, Math.PI / 2], [2.6, 58, -Math.PI / 2], [-22.5, 72, -Math.PI / 2], [22.5, 74, Math.PI / 2], [-9, 90, Math.PI], [11, 90, Math.PI]]) { P.lamp(k, x, z, t, lamps); pool(x, .03, z, 8, 8, new THREE.Color(.36, .22, .1)); }
    const T = [[-6, 55], [7, 54], [-14, 60], [14.5, 61], [-19, 68], [19, 70], [-16, 79], [16, 80], [-7, 87], [6, 87], [-27, 58], [27, 60], [-28, 74], [28, 72], [-27, 88], [27, 88], [-15, 95], [0, 95], [15, 95], [-22, 49], [22, 49], [-13, 48.5], [13.5, 48]]; T.forEach(([x, z], i) => P.tree(k, x, z, { seed: 80 + i, h: 5.8 + (i * 7 % 5) * .5, r: 2.1 + (i % 3) * .25, kind: i % 5 === 2 ? 'gulmohar' : 'neem', grate: false })); for (let i = 0; i < 46; i++) { const a = rnd() * 6.28, r = 13.5 + rnd() * 13, x = Math.cos(a) * r, z = 72 + Math.sin(a) * r * .85; if (z > 48 && Math.abs(x) > 4) { const size = .3 + rnd() * .3; k.post(x, z, size * .7, .8, 'soft'); P.foliage(k, x, .16, z, size, 9, i % 3 ? P.GREENS.olive : ['#b28a4c', '#9a6a4a', '#8b8c5c'], rnd, { size: .4 }); } }
    // Low wall, railing and gate
    for (const [x0, z0, x1, z1] of [[-30, 45, -9, 45], [9, 45, 30, 45], [-30, 45, -30, E], [30, 45, 30, E], [-30, E, 30, E]]) { const X = (x0 + x1) / 2, Z = (z0 + z1) / 2, W = Math.abs(x1 - x0) || .3, D = Math.abs(z1 - z0) || .3; k.box('stone', X, -.1, Z, W, .55, D, '#968c7c', { skip: 'u' }); k.box('metal', X, 1.42, Z, Math.max(W, .05) === .3 ? .04 : W, .04, D === .3 ? .04 : D, '#2d2f32'); const n = Math.round(Math.max(W, D) / .34); for (let i = 0; i <= n; i++) k.box('metal', x0 + (x1 - x0) * i / n, .45, z0 + (z1 - z0) * i / n, .025, 1.1, .025, '#2d2f32', { skip: 'tu' }); k.solid(X, Z, W, D, 2.2); }
    P.hedge(k, -28.8, 47, -28.8, 96, 1.3, 3); P.hedge(k, 28.8, 47, 28.8, 96, 1.3, 4); P.hedge(k, -28, 96.8, 28, 96.8, 1.3, 5); for (const s of [-1, 1]) { k.box('stone', s * 4.4, 0, 46.4, .8, 3.3, .8, '#a0937e', { low: .8 }); k.box('stone', s * 4.4, 3.3, 46.4, 1, .16, 1, '#857a68'); k.solid(s * 4.4, 46.4, .8, .8, 4); wallLamp(k, s * 4.4 - s * .0, 2.4, 45.98 - .3); } k.within(0, 0, 46.4, Math.PI, () => { k.tube('metal', [[-4.2, 3.3, 0], [-2.4, 4.2, 0], [0, 4.55, 0], [2.4, 4.2, 0], [4.2, 3.3, 0]], .05, '#2d2f32', 6, 24); k.box('trim', 0, 3.5, 0, 3.9, .98, .08, '#3b4634'); k.quad('sign', [-1.9, 3.53, .045], [1.9, 3.53, .045], [1.9, 4.45, .045], [-1.9, 4.45, .045], '#fff', { uv: signUV('NEEM PARK') }); });
    const p = k.world(0, 0, 60); spots.push({ id: 'park-pond', district: 'play', x: p.x, z: p.z, r: 2.6, label: 'Take a break here', act: true });
  },
};

function bookStall(k, x, z, turn, rnd) { k.within(x, 0, z, turn, () => { const C = ['#8d4a38', '#c9b48c', '#4f6160', '#7b7a52', '#d9cbb0', '#3f4750', '#a0764a']; k.box('wood', 0, .62, 0, 2.2, .06, .8, '#7c5d43'); for (const s of [-1, 1]) for (const d of [-.32, .32]) k.box('wood', s * 1, 0, d, .06, .62, .06, '#6a4e39'); for (let r = 0; r < 2; r++) { let px = -1.02; while (px < 1) { const w = .035 + rnd() * .04, h = .2 + rnd() * .09; k.box('trim', px + w / 2, .68, -.2 + r * .36, w, h, .17, C[Math.floor(rnd() * 7)], { skip: 'u' }); px += w + .003; } } for (const s of [-1, 1]) k.box('wood', s * 1.06, .68, -.36, .05, 1.5, .05, '#6a4e39'); k.quad('cloth', [-1.25, 1.95, .6], [1.25, 1.95, .6], [1.25, 2.25, -.45], [-1.25, 2.25, -.45], '#6d7258'); k.solid(0, 0, 2.3, .9, 1.2); }); }
function wires(k, ...spans) { k.at(0, 0); for (const [a, b] of spans) for (let i = 0; i < 2; i++) k.tube('rubber', [[a[0], a[1] + i * .3, a[2]], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .7 + i * .2, (a[2] + b[2]) / 2], [b[0], b[1] + i * .3, b[2]]], .012, '#26272a', 4, 14); }

// The square: a stepped plinth and five blades, one for each part of the city.
function hub(k, flat, pool, lamps, spots) {
  k.zone = 'hub'; k.at(0, 0, 0, 0); flat('paving', -PLAZA, -PLAZA, PLAZA, PLAZA, KERB, '#a39c90');
  for (const [a, b, c] of [[12.6, 13.3, '#6f6a62'], [8.6, 8.9, '#6f6a62'], [5.4, 7.6, '#8a7461']]) k.geo('paving', new THREE.RingGeometry(a, b, 64).rotateX(-Math.PI / 2), c, new THREE.Matrix4().makeTranslation(0, KERB + .006, 0));
  k.at(0, 0, 0, KERB); [[4.2, 0, .18], [3.6, .18, .18], [3.0, .36, .2]].forEach(([r, y, h], i) => k.turned('stone', 0, y, 0, [[r, 0], [r, h - .03], [r - .03, h], [i === 2 ? .001 : r - .62, h]], ['#8f887c', '#9a9286', '#a59c8f'][i], 56));
  ['home', 'work', 'learn', 'play', 'hub'].forEach((id, i) => { const a = i / 5 * 6.283 + .3, H = [6.2, 7.6, 5.4, 6.8, 9][i], R = 1.25; k.within(Math.cos(a) * R, .56, Math.sin(a) * R, -a + .5, () => { const o = [[-.42, 0], [.42, 0], [.36, H * .5], [.06, H], [-.12, H], [-.34, H * .55]]; k.slab('metal', o, 0, .2, ['#8f6148', '#5d666a', '#8a7d5c', '#6a7356', '#a08a63'][i], .035); k.signals.push({ id, m: k.m.clone().multiply(new THREE.Matrix4().makeTranslation(.0, 0, .108)), h: H * .82 }); }); });
  k.solid(0, 0, 5.2, 5.2, 9); k.solid(0, 0, 7, 3.4, .7); k.solid(0, 0, 3.4, 7, .7);
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.283, x = Math.cos(a) * 10.6, z = Math.sin(a) * 10.6; P.bench(k, x, z, -a - Math.PI / 2); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { P.tree(k, sx * 13, sz * 13, { seed: 7 + sx + sz * 3, h: 6.6, r: 2.3, kind: sx * sz > 0 ? 'neem' : 'gulmohar' }); P.planter(k, sx * 13, sz * 9.4, 1.1, 2.6, 20 + sx * 3 + sz); P.planter(k, sx * 9.4, sz * 13, 2.6, 1.1, 30 + sx * 3 + sz); const la = Math.atan2(sz, sx); P.lamp(k, sx * 11.2, sz * 11.2, -la - Math.PI / 2, lamps); pool(sx * 10.4, .02, sz * 10.4, 9, 9, new THREE.Color(.36, .22, .1)); P.bollard(k, sx * 4.4, sz * 16.4); P.bollard(k, sx * 16.4, sz * 4.4); P.bollard(k, sx * 7.7, sz * 16.4); P.bollard(k, sx * 16.4, sz * 7.7); }
  P.kiosk(k, 3.2, 14.6, .25); P.bin(k, -9.6, 7); P.bin(k, 9.6, -7); spots.push({ id: 'city-map', district: 'hub', x: 3.2, z: 15.6, r: 2, label: 'Open the city map', act: true });
}

function skyline(k) {
  k.zone = 'far'; k.at(0, 0, 0, 0); const r = seeded(909); flatFar(k);
  for (let i = 0; i < 150; i++) { const a = i / 150 * 6.283 + r() * .03, d = 128 + (i % 3) * 38 + r() * 20, w = 12 + r() * 14, h = (i % 3 === 0 ? 16 : i % 3 === 1 ? 26 : 38) + r() * r() * 44, c = ['#8c857d', '#77787a', '#93806f', '#6d7376', '#a09684'][Math.floor(r() * 5)]; k.at(Math.cos(a) * d, Math.sin(a) * d, r() * .5 + (i % 2) * .4, 0); k.box('far', 0, 0, 0, w, h, w * .8, c, { skip: 'u', top: '#5b5a58' }); if (r() > .5) k.box('far', w * .1, h, 0, w * .3, 3, w * .3, c, { skip: 'u' }); }
}
const flatFar = k => k.quad('ground', [-300, -.03, 300], [300, -.03, 300], [300, -.03, -300], [-300, -.03, -300], '#6b655c');
