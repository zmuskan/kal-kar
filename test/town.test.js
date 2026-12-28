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

const { SHOPS, shopDoors, opens } = await import('../game/shops.js'), { ROOMS } = await import('../game/rooms.js'), { Crowd } = await import('../game/crowd.js'), { districtAt } = await import('../game/city.js'), { carry } = await import('../game/carry.js'), { frameOf } = await import('../game/character.js');
const body = () => ({ group: { position: { set() {} }, rotation: {} }, meshes: [], update() {} }), people = (o = {}) => { const c = new Crowd({ add() {} }, city, ways, ground, { high: true, calm: true, zoya: body(), seed: 7, day: 3, ...o }); for (const q of c.list) if (!q.zoya) q.body = { group: {}, meshes: [] }; return c; }, AWAY = { x: 95, z: 95 };
test('four shops can be walked in to, through the door under their own sign', () => {
  assert.equal(SHOPS.length, 4); for (const d of shopDoors(districtAt)) { const id = d.id.replace('-door', ''), r = ROOMS[id], s = city.kit.shutters.filter(s => s.sign === r.sign).map(s => Math.hypot(s.door.x - d.x, s.door.z - d.z)); assert.ok(Math.min(...s) < .5, `${id} is ${Math.min(...s)} m from its door`); assert.ok(ways.open(r.out.x, r.out.z), id); assert.ok(ways.find({ x: -6.6, z: 51 }, r.out), id); assert.match(opens(id), /^\d+(:\d\d)? in the /); }
});
test('shops have a keeper by day, customers come in, and nobody is sent to a shop that is shut', () => {
  const c = people({ hour: 11 }), seen = new Set(); for (let i = 0; i < 1800 * 10; i++) { const hour = 11 + i / 18000 * 9; c.update(.1, i * .1, AWAY, null, hour); if (i % 10 === 0) for (const q of c.list) if (['shop', 'cafe'].includes(q.doing) && q.perch?.settled) seen.add(q.area); } assert.ok(seen.size >= 3, [...seen].join());
  const night = people({ hour: 2 }); for (let i = 0; i < 3000; i++) { night.update(.1, i * .1, AWAY, null, 2); for (const q of night.list) assert.ok(!SHOPS.includes(q.area), `${q.name} is in a shut shop`); }
});
test('neighbours take autos on long trips, sit in them, and get out near where they were going', () => {
  const c = people({ hour: 17 }), auto = { kind: 'auto', len: 1.3, wide: .7, fast: 5 }, traffic = new Traffic({ add() {} }, Array.from({ length: 5 }, () => ({ group: new THREE.Group(), ...auto })), [], { seed: 6 }), fares = new Fares(traffic, ways, ground, { count: 0, rnd: seeded(3) }); c.autos = fares; c.vehicles = traffic.cars; const from = new Map(), rides = [];
  for (let i = 0; i < 1500 * 10; i++) { const hour = 17 + i / 15000 * 3; traffic.update(.1, i * .1, c.walkers.map(q => q.p), true, hour); fares.update(.1, i * .1, hour, false); c.update(.1, i * .1, AWAY, null, hour);
    for (const q of c.list) { const was = from.get(q); if (q.riding && !was) from.set(q, { x: q.p.x, z: q.p.z, at: i }); if (!q.riding && was) { rides.push({ d: Math.hypot(q.p.x - was.x, q.p.z - was.z), s: (i - was.at) / 10 }); from.delete(q); assert.ok(ways.open(q.p.x, q.p.z) || ground(q.p.x, q.p.z) >= 0); } } const riders = c.list.filter(q => q.riding).map(q => q.riding); assert.equal(new Set(riders).size, riders.length, 'two strangers in one auto'); }
  assert.ok(rides.length >= 3, `${rides.length} rides`); assert.ok(rides.every(r => r.s < 299 && r.d > 15), JSON.stringify(rides)); for (const b of traffic.roads.bays) if (b.taken !== null) assert.ok(traffic.cars.some(k => k.bay === b || k.to === b || k.want === b), 'a stopping place was never given back');
});
test('rain empties the benches, and people say something about it', async () => {
  const { line, talk, TALKS } = await import('../game/dialogue.js'), count = rain => { const c = people({ hour: 17.5 }); c.rain = rain; let n = 0; for (let i = 0; i < 9000; i++) { c.rain = rain; c.update(.1, i * .1, AWAY, null, 17.5); if (i > 3000 && i % 20 === 0) n += c.list.filter(q => ['bench', 'parkbench', 'walk', 'parkwalk'].includes(q.doing)).length; } return n; }; const dry = count(0), wet = count(1); assert.ok(wet < dry * .7, `${wet} wet, ${dry} dry`);
  const rnd = seeded(5), p = people().at('Lata'), said = rain => { const spoken = new Set(); return Array.from({ length: 60 }, () => { const l = line(p, { hour: 17, met: 3, rain }, spoken, rnd); spoken.add(l); return l; }).join(' '); }; assert.match(said(1), /mud|Pakode|shoes/); assert.doesNotMatch(said(0), /mud|Pakode/); const wetTalk = new Set(TALKS.filter(t => t.if?.rain).map(t => t.lines[0])); assert.ok(wetTalk.size >= 5); for (let i = 0; i < 200; i++) assert.ok(!wetTalk.has(talk(p, people().at('Joseph'), { hour: 17 }, [], rnd).lines[0]));
});
test('people differ in height and build, and an umbrella can be held', () => { const short = frameOf('a', { tall: .92, wide: 1.1 }), long = frameOf('b', { tall: 1.06 }); assert.ok(long.head - short.head > .2); for (const f of [short, long]) assert.ok(f.hip > f.knee && f.knee > f.ankle && f.chin > f.neck && f.chin < f.head); const hand = new THREE.Object3D(), who = { bones: { handR: hand }, look: {} }; carry(who, 'umbrella'); assert.equal(hand.children.length, 2); carry(who, null); assert.equal(hand.children.length, 0); });
