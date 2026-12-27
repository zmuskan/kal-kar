// Shops, windows, weather, animals and the people who take autos.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { HOURS, isOpen, windowsLit, weatherAt } from '../game/hours.js';
import { Dog, Pigeons } from '../game/animals.js';
import { Fares } from '../game/fares.js';
import { Traffic } from '../game/traffic.js';
import { Ways } from '../game/ways.js';
import { buildCity, groundAt } from '../game/city.js';
import { seeded } from '../game/kit.js';
const city = buildCity(), ways = new Ways(city.solids), ground = (x, z) => groundAt(x, z, city.floors);

test('every shop has a shutter and hours of its own', () => {
  assert.ok(city.kit.shutters.length > 20); for (const s of city.kit.shutters) { assert.ok(HOURS[s.sign], s.sign); assert.ok(s.w > 1 && s.h > 1.5); }
  const open = h => city.kit.shutters.filter((s, i) => isOpen(s.sign, h, i)).length, all = city.kit.shutters.length; assert.equal(open(15), all); assert.ok(open(3) < all * .3); assert.ok(open(9) > open(3) && open(9) < all);
  assert.ok(isOpen('SWAD DHABA', 3) && isOpen('DUM FITNESS', 3), 'you can always walk in where there is a door');
});
test('windows go dark a few at a time and come back by evening', () => { assert.equal(windowsLit(20), 1); assert.ok(windowsLit(3) <= .11); let last = windowsLit(21.5); for (let h = 21.5; h < 26; h += .1) { const v = windowsLit(h); assert.ok(v <= last + 1e-9 && last - v < .06, `at ${h}`); last = v; } });
test('weather never jumps, and rain belongs to the monsoon', () => {
  const wet = m => { let n = 0, last = null; for (let d = 0; d < 60; d++) for (let h = 0; h < 24; h += .1) { const w = weatherAt(20000 + d, h, m); for (const k of ['cloud', 'rain', 'mist']) { assert.ok(w[k] >= 0 && w[k] <= 1); if (last) assert.ok(Math.abs(w[k] - last[k]) < .28, `${k} at ${h}`); } last = w; if (w.rain > .1) n++; } return n; }; const july = wet(6), december = wet(11); assert.ok(july > december * 2, `${july} and ${december}`);
});
test('Moti has a day: moves about, rests, sleeps at night and never walks through a wall', () => {
  const dog = new Dog(null, null, ways, ground, { seed: 3 }), seen = new Set(), away = { x: 60, z: 0 }; const run = (s, hour, you = away) => { for (let i = 0; i < s * 20; i++) { dog.update(.05, i * .05, you, hour, true); seen.add(dog.state); assert.ok(ways.open(dog.p.x, dog.p.z), `in a wall at ${dog.p.x.toFixed(1)}, ${dog.p.z.toFixed(1)}`); } };
  const from = dog.p.clone(); let far = 0; for (let i = 0; i < 12; i++) { run(40, 10); far = Math.max(far, dog.p.distanceTo(from)); } assert.ok(far > 8); assert.ok(seen.has('go') && seen.has('sit')); run(240, 1); assert.equal(dog.state, 'nap');
  dog.pat(); assert.equal(dog.state, 'sit'); const you = { x: dog.p.x + 2, z: dog.p.z }; seen.clear(); run(14, 10, you); assert.ok(seen.has('with'), 'Moti comes along after a pat');
});
test('pigeons go up when somebody comes close, and settle somewhere else', () => { const p = new Pigeons(null), at = p.at, you = { ...p.spots[at] }; for (let i = 0; i < 40; i++) p.update(.05, i * .05, [], 10, true); assert.equal(p.ups, 0); for (let i = 0; i < 40; i++) p.update(.05, i * .05, [you], 10, true); assert.ok(Math.max(...p.birds.map(b => b.y)) > 2); for (let i = 0; i < 200; i++) p.update(.05, i * .05, [you], 10, true); assert.equal(p.ups, 1); assert.notEqual(p.at, at); assert.ok(p.birds.every(b => b.y < .2)); });
test('people call autos, ride them somewhere and walk away', () => {
  const auto = { kind: 'auto', len: 1.3, wide: .7, fast: 5 }, models = Array.from({ length: 5 }, () => ({ group: new THREE.Group(), ...auto })), traffic = new Traffic({ add() {} }, models, [], { seed: 4 }), fares = new Fares(traffic, ways, ground, { rnd: seeded(8) }), rides = [];
  for (let i = 0; i < 900 * 20; i++) { const was = fares.list.map(f => f.state); traffic.update(.05, i * .05, fares.dots(), true, 10); fares.update(.05, i * .05, 10, false); fares.list.forEach((f, j) => { if (was[j] === 'walk' && f.state === 'ride') f.began = { x: f.c.x, z: f.c.z }; if (was[j] === 'paying' && f.state === 'off') rides.push(Math.hypot(f.p.x - f.began.x, f.p.z - f.began.z)); }); }
  assert.ok(rides.length >= 4, `${rides.length} rides`); assert.ok(rides.every(d => d > 5), rides.join()); assert.equal(traffic.cars.filter(c => c.fare).length <= 2, true);
});
