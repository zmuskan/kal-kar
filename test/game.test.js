// The parts of the 3D game that do not need a screen: collision, camera reach, the map and outfits.
import test from 'node:test';
import assert from 'node:assert/strict';
import { slide, reach, turnTo } from '../game/physics.js';
import { cleanLook, PLAYER, ZOYA, HAIR, TOPS, BOTTOMS, SHOES, SKINS } from '../game/looks.js';
import { groundAt, districtAt, START, buildCity } from '../game/city.js';
import { HOME_START, inHome } from '../game/home.js';
import { Input } from '../game/input.js';

const wall = { x0: 0, x1: 1, z0: -5, z1: 5, y0: 0, y1: 3 };
const { ROOMS, roomAt, enter } = await import('../game/rooms.js');
test('you slide along a wall and never end up inside it', () => {
  const p = { x: -1, z: 0 }; for (let i = 0; i < 60; i++) slide(p, .08, .05, .3, [wall]);
  assert.ok(p.x <= -.299 && p.x > -.32, `x is ${p.x}`); assert.ok(p.z > 2.9);
});
test('a long frame cannot carry you through a thin wall', () => {
  const p = { x: -1, z: 0 }; slide(p, 6, 0, .3, [{ ...wall, x1: .1 }]); assert.ok(p.x < 0);
});
test('low things under your feet and beams above your head do not stop you', () => {
  const p = { x: -1, z: 0 }; slide(p, 3, 0, .3, [{ ...wall, y1: .2 }, { ...wall, y0: 2.5 }]); assert.ok(p.x > 1.9);
});
test('the camera stops short of a wall behind you', () => {
  assert.ok(Math.abs(reach({ x: -2, y: 1.4, z: 0 }, { x: 1, y: 0, z: 0 }, 4, [wall], .2) - 1.8) < 1e-6);
  assert.equal(reach({ x: -2, y: 1.4, z: 0 }, { x: -1, y: 0, z: 0 }, 4, [wall], .2), 4);
  assert.equal(reach({ x: -2, y: 4, z: 0 }, { x: 1, y: 0, z: 0 }, 4, [wall], .2), 4);
});
test('turning always takes the short way round', () => { assert.ok(Math.abs(turnTo(3.1, -3.1) - .083) < .001); assert.ok(turnTo(0, 3) > 0); });

const city = buildCity();
test('the map has five districts and something to use in each', () => {
  assert.deepEqual(new Set(city.spots.map(s => s.district)), new Set(['hub', 'home', 'work', 'learn', 'play', 'flat', ...Object.keys(ROOMS)]));
  for (const s of city.spots) assert.equal(districtAt(s.x, s.z), s.district, s.id);
});
test('roads are lower than pavements, and the library steps go up', () => {
  assert.equal(groundAt(0, 60), 0); assert.equal(groundAt(5.5, 60), .14); assert.equal(groundAt(0, 0), .14); assert.equal(groundAt(60, 0), .14);
  assert.ok(groundAt(-82, 0, city.floors) > .7);
});
test('you can walk from your front door to every place, and never out of the city', () => {
  const S = .5, key = (x, z) => `${x},${z}`, free = (x, z) => { const p = { x, z }; slide(p, 0, 0, .3, city.solids, groundAt(x, z, city.floors)); return Math.hypot(p.x - x, p.z - z) < .02; };
  const home = [Math.round(HOME_START.x * 2) / 2, Math.round(HOME_START.z * 2) / 2], seen = new Set([key(-5.5, 63), key(...home)]), rooms = Object.keys(ROOMS).map(id => { const e = enter(id); return [Math.round(e.x * 2) / 2, Math.round(e.z * 2) / 2]; }), todo = [[-5.5, 63], home, ...rooms]; for (const r of rooms) { assert.ok(free(...r), `inside a wall at ${r}`); seen.add(key(...r)); } assert.ok(free(START.x, START.z)); assert.ok(free(...home));
  while (todo.length) { const [x, z] = todo.pop(); assert.ok(x > 300 ? inHome(x, z) ? Math.abs(x - 400) < 4.2 && Math.abs(z) < 3.1 : roomAt(x, z) && Math.abs(x - ROOMS[roomAt(x, z)].x) < ROOMS[roomAt(x, z)].w / 2 && Math.abs(z) < ROOMS[roomAt(x, z)].d / 2 : Math.max(Math.abs(x), Math.abs(z)) < 99, `escaped at ${x}, ${z}`); for (const [a, b] of [[S, 0], [-S, 0], [0, S], [0, -S]]) { const k = key(x + a, z + b); if (!seen.has(k) && free(x + a, z + b)) { seen.add(k); todo.push([x + a, z + b]); } } }
  for (const s of city.spots) { let ok = false; for (let x = Math.round((s.x - s.r) * 2) / 2; x < s.x + s.r; x += S) for (let z = Math.round((s.z - s.r) * 2) / 2; z < s.z + s.r; z += S) ok ||= Math.hypot(x - s.x, z - s.z) < s.r && seen.has(key(x, z)); assert.ok(ok, `${s.id} cannot be reached`); }
});

test('a saved outfit is kept, and anything unknown falls back to something real', () => {
  assert.deepEqual(cleanLook(PLAYER), cleanLook(cleanLook(PLAYER)));
  const odd = cleanLook({ hair: '__proto__', top: 'cape', skin: 'blue', extras: ['jetpack', 'glasses'], body: 9 });
  const has = (set, v) => (Array.isArray(set) ? set.includes(v) : Object.hasOwn(set, v)); for (const [set, v] of [[HAIR, odd.hair], [TOPS, odd.top], [BOTTOMS, odd.bottom], [SHOES, odd.shoes], [SKINS, odd.skin]]) assert.ok(has(set, v), String(v));
  assert.deepEqual(odd.extras, ['glasses']); assert.notDeepEqual(cleanLook(ZOYA), cleanLook(PLAYER));
});
test('the controls file loads without a browser', () => assert.equal(typeof Input, 'function'));

const { Companion } = await import('../game/companion.js');
test('Zoya keeps up, stops with you, and never stands inside a wall', () => {
  const body = { group: { position: { x: 0, y: 0, z: 0, set(x, y, z) { Object.assign(this, { x, y, z }); } }, rotation: {} }, update() {} }, map = { solids: city.solids, ground: (x, z) => groundAt(x, z, city.floors) };
  const you = { p: { x: START.x, y: .14, z: START.z }, turn: Math.PI, moved: 0 }, z = new Companion(body, map); z.join(you); let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, gap = () => Math.hypot(z.p.x - you.p.x, z.p.z - you.p.z);
  for (let i = 0; i < 60 * 240; i++) {
    if (i % 90 === 0) { you.turn += (rnd() - .5) * 2.6; you.speed = rnd() > .8 ? 0 : rnd() > .5 ? 4.9 : 1.75; }
    const x = you.p.x, y = you.p.z; slide(you.p, Math.sin(you.turn) * you.speed / 60, Math.cos(you.turn) * you.speed / 60, .3, city.solids, you.p.y); you.moved = Math.hypot(you.p.x - x, you.p.z - y) * 60; z.update(1 / 60, i / 60, you);
    assert.ok(gap() < 17, `lost at ${i}`); for (const b of city.solids) assert.ok(!(z.p.x > b.x0 && z.p.x < b.x1 && z.p.z > b.z0 && z.p.z < b.z1 && b.y0 < 1), 'inside a wall');
  }
  you.moved = 0; for (let i = 0; i < 300; i++) z.update(1 / 60, i / 60, you); assert.equal(z.moved, 0); assert.ok(gap() < 2.2, `stopped ${gap()} m away`);
});

const { Crowd, Traffic, PEOPLE } = await import('../game/crowd.js'), { Ways } = await import('../game/ways.js');
test('Zoya and the neighbours walk on their own, never through a wall, whatever you do', () => {
  const ground = (x, z) => groundAt(x, z, city.floors), ways = new Ways(city.solids, ground), c = new Crowd({ add() {} }, city, ways, ground, { high: true, calm: true, zoya: { group: { position: { set() {} }, rotation: {} }, meshes: [], update() {} } }); for (const q of c.list) if (!q.zoya) q.body = { group: {}, meshes: [] };
  assert.equal(new Set(PEOPLE.map(p => p.name)).size, PEOPLE.length); for (const q of c.list) if (q.seat && !q.mine) assert.fail(`${q.name} has no seat`); const z = c.zoya, from = { ...z.p }; let walked = 0;
  for (let i = 0; i < 60 * 90; i++) { c.update(1 / 60, i / 60, { x: 9, z: 9 }); walked = Math.max(walked, Math.hypot(z.p.x - from.x, z.p.z - from.z)); if (i % 10 === 0) for (const q of c.list) if (q.walk) for (const b of city.solids) assert.ok(!(q.p.x > b.x0 && q.p.x < b.x1 && q.p.z > b.z0 && q.p.z < b.z1 && b.y0 < 1), `${q.name} in a wall at ${q.p.x}, ${q.p.z}`); } assert.ok(walked > 5, 'Zoya never went anywhere');
});
test('traffic stops for you', () => {
  const g = () => ({ position: { set() {} }, rotation: { set() {} } }), t = new Traffic({ add() {} }, [{ group: g(), len: 1.3, wide: .7, fast: 5 }], []), car = t.cars[0]; for (let i = 0; i < 300; i++) t.update(1 / 60, i / 60, [], true); const you = { x: car.x + Math.sin(car.turn) * 7, z: car.z + Math.cos(car.turn) * 7 }; for (let i = 0; i < 600; i++) t.update(1 / 60, i / 60, [you], true); assert.ok(Math.hypot(car.x - you.x, car.z - you.z) > 1.7 && car.v < .1);
});
test('every hair style can be built, and a person keeps their face when they change clothes', async () => {
  const { faceOf } = await import('../game/looks.js'), { addHair } = await import('../game/hair.js'), { SkinBuilder } = await import('../game/skin.js'), THREE = await import('three');
  for (const s of HAIR) { const names = ['head', 'hair'].map(name => Object.assign(new THREE.Bone(), { name })), b = new SkinBuilder(names, .5); addHair(b, s, ['#222222', '#444444'], { chin: 1.46, neck: 1.42, shoulderX: .14 }); const g = b.merge(); assert.ok(g.attributes.position.count > 500 && [...g.attributes.position.array].every(Number.isFinite), s); }
  assert.deepEqual(faceOf(cleanLook({ skin: 'wheat', top: 'tee' })), faceOf(cleanLook({ skin: 'wheat', top: 'hoodie', hair: 'bun' }))); assert.notDeepEqual(faceOf(cleanLook({ skin: 'wheat', body: 'a' })), faceOf(cleanLook({ skin: 'wheat', body: 'b' })));
});
test('every place offers something that can be done for real', async () => { const { OFFERS } = await import('../game/starters.js'), { MINUTES, PLACE } = await import('../game/rules.js'); for (const [k, o] of Object.entries(OFFERS)) { assert.ok(Object.hasOwn(PLACE, o.place || k), k); for (const [t, m] of o.list) assert.ok(t && MINUTES.includes(m), `${k}: ${t}`); } });
