// The parts of the 3D game that do not need a screen: collision, camera reach, the map and outfits.
import test from 'node:test';
import assert from 'node:assert/strict';
import { slide, reach, turnTo } from '../game/physics.js';
import { cleanLook, PLAYER, ZOYA, HAIR, TOPS, BOTTOMS, SHOES, SKINS } from '../game/looks.js';
import { groundAt, districtAt, START, buildCity } from '../game/city.js';
import { Input } from '../game/input.js';

const wall = { x0: 0, x1: 1, z0: -5, z1: 5, y0: 0, y1: 3 };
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
  assert.deepEqual(new Set(city.spots.map(s => s.district)), new Set(['hub', 'home', 'work', 'learn', 'play']));
  for (const s of city.spots) assert.equal(districtAt(s.x, s.z), s.district, s.id);
});
test('roads are lower than pavements, and the library steps go up', () => {
  assert.equal(groundAt(0, 60), 0); assert.equal(groundAt(5.5, 60), .14); assert.equal(groundAt(0, 0), .14); assert.equal(groundAt(60, 0), .14);
  assert.ok(groundAt(-82, 0, city.floors) > .7);
});
test('you can walk from your front door to every place, and never out of the city', () => {
  const S = .5, key = (x, z) => `${x},${z}`, free = (x, z) => { const p = { x, z }; slide(p, 0, 0, .3, city.solids, groundAt(x, z, city.floors)); return Math.hypot(p.x - x, p.z - z) < .02; };
  const seen = new Set([key(-5.5, 63)]), todo = [[-5.5, 63]]; assert.ok(free(START.x, START.z));
  while (todo.length) { const [x, z] = todo.pop(); assert.ok(Math.max(Math.abs(x), Math.abs(z)) < 99, `escaped at ${x}, ${z}`); for (const [a, b] of [[S, 0], [-S, 0], [0, S], [0, -S]]) { const k = key(x + a, z + b); if (!seen.has(k) && free(x + a, z + b)) { seen.add(k); todo.push([x + a, z + b]); } } }
  for (const s of city.spots) { let ok = false; for (let x = Math.round((s.x - s.r) * 2) / 2; x < s.x + s.r; x += S) for (let z = Math.round((s.z - s.r) * 2) / 2; z < s.z + s.r; z += S) ok ||= Math.hypot(x - s.x, z - s.z) < s.r && seen.has(key(x, z)); assert.ok(ok, `${s.id} cannot be reached`); }
});

test('a saved outfit is kept, and anything unknown falls back to something real', () => {
  assert.deepEqual(cleanLook(PLAYER), cleanLook(cleanLook(PLAYER)));
  const odd = cleanLook({ hair: '__proto__', top: 'cape', skin: 'blue', extras: ['jetpack', 'glasses'], body: 9 });
  const has = (set, v) => (Array.isArray(set) ? set.includes(v) : Object.hasOwn(set, v)); for (const [set, v] of [[HAIR, odd.hair], [TOPS, odd.top], [BOTTOMS, odd.bottom], [SHOES, odd.shoes], [SKINS, odd.skin]]) assert.ok(has(set, v), String(v));
  assert.deepEqual(odd.extras, ['glasses']); assert.notDeepEqual(cleanLook(ZOYA), cleanLook(PLAYER));
});
test('the controls file loads without a browser', () => assert.equal(typeof Input, 'function'));
