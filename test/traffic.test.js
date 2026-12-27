// The traffic has to get somewhere, keep to its side, obey the lights, and never drive through anything.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Roads, lights, POSTS, CYCLE } from '../game/roads.js';
import { Traffic } from '../game/traffic.js';
import { buildCity, groundAt } from '../game/city.js';

const KINDS = [['auto', 1.3, .7, 5.2], ['scooter', .9, .35, 6], ['car', 1.93, .83, 5.4], ['auto', 1.3, .7, 4.6], ['scooter', .9, .35, 5.4], ['car', 1.93, .83, 5], ['auto', 1.3, .7, 5], ['car', 1.93, .83, 5.8]], models = n => KINDS.slice(0, n).map(([kind, len, wide, fast]) => ({ kind, len, wide, fast, group: { position: { set() {} }, rotation: { set() {} } } })), make = (seed, n = 8, solids = []) => new Traffic({ add() {} }, models(n), solids, { seed });
const axes = c => [[Math.sin(c.turn), Math.cos(c.turn)], [Math.cos(c.turn), -Math.sin(c.turn)]], corners = c => { const [f, s] = axes(c); return [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([i, j]) => [c.x + f[0] * c.len * i + s[0] * c.wide * j, c.z + f[1] * c.len * i + s[1] * c.wide * j]); };
function overlap(a, b) { if (Math.hypot(a.x - b.x, a.z - b.z) > 5) return 0; const A = corners(a), B = corners(b); let least = 9; for (const n of [...axes(a), ...axes(b)]) { const p = A.map(q => q[0] * n[0] + q[1] * n[1]), q = B.map(q => q[0] * n[0] + q[1] * n[1]), o = Math.min(Math.max(...p), Math.max(...q)) - Math.max(Math.min(...p), Math.min(...q)); if (o <= 0) return 0; least = Math.min(least, o); } return least; }
const city = buildCity(), roads = new Roads();

test('every place to stop can be reached from every other, along lanes that join up', () => {
  for (const a of roads.bays) for (const b of roads.bays) if (a !== b) { const r = roads.route(a.id, b.id); assert.ok(r, `${a.id} to ${b.id}`); assert.equal(r[0].from, a.id); assert.equal(r.at(-1).to, b.id); for (let i = 1; i < r.length; i++) { assert.equal(r[i].from, r[i - 1].to); const p = r[i - 1].pts.at(-1), q = r[i].pts[0]; assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) < .01, `${r[i].from} does not join`); } }
});
test('lanes lie on the road, clear of everything that stands there', () => {
  const low = city.solids.filter(b => b.y0 < 1.4 && b.x0 < 150); for (const e of roads.edges) for (let s = 0; s <= e.long; s += .5) { const [x, z] = roads.point(e, s); assert.equal(groundAt(x, z), 0, `${e.from} to ${e.to} leaves the road at ${x}, ${z}`); for (const b of low) { const d = Math.hypot(x - Math.max(b.x0, Math.min(b.x1, x)), z - Math.max(b.z0, Math.min(b.z1, z))); assert.ok(d > .72, `${e.from} to ${e.to} passes ${d.toFixed(2)} m from something at ${x.toFixed(1)}, ${z.toFixed(1)}`); } }
});
test('they keep to the left', () => { for (const e of roads.edges) if (e.way && !e.slow) { const [a, b] = [e.pts[0], e.pts.at(-1)], h = Math.atan2(b[0] - a[0], b[1] - a[1]), side = a[0] * Math.cos(h) - a[1] * Math.sin(h); assert.ok(side > .5, `${e.from} is on the wrong side`); } });
test('the lights never let two crossing streams go at once, and everybody gets a turn', () => { for (const j of ['home', 'play', 'work', 'learn']) { const seen = new Set(); for (let t = 0; t < CYCLE; t += .25) { const l = lights(j, t); assert.ok(l.ring === 'red' || l.street === 'red'); if (l.ring === 'green') seen.add('ring'); if (l.street === 'green') seen.add('street'); if (l.walk) seen.add('walk'); } assert.equal(seen.size, 3); } assert.equal(POSTS.length, 12); });
test('for ten minutes they reach destinations, stop, set off again, never touch, never run a red light and never jam', () => {
  for (const seed of [3, 11, 42]) {
    const t = make(seed), to = t.cars.map(() => new Set()), was = t.cars.map(() => ({})), dt = 1 / 30, routes = new Set(); let before = t.arrivals, parked = 0;
    for (let i = 0; i < 30 * 600; i++) {
      for (const c of t.cars) was[c.id] = { e: c.route?.[c.step], held: t.held.get(c.id), s: c.s }; t.update(dt, i * dt, [], true);
      for (const c of t.cars) { if (c.state === 'parked') parked++; else routes.add(c.route.map(e => e.id).join()); if (c.to) to[c.id].add(c.to.id); assert.ok(!(c.stuck > 60), `${c.kind} ${c.id} is stuck at ${c.x.toFixed(1)}, ${c.z.toFixed(1)}`); const e = c.route?.[c.step]; if (e?.junction && e !== was[c.id].e) assert.ok(was[c.id].held || t.held.has(c.id), 'crossed without a green light'); assert.ok(Number.isFinite(c.x + c.z + c.turn)); }
      if (i % 3 === 0) for (const a of t.cars) for (const b of t.cars) if (a.id < b.id) assert.ok(overlap(a, b) < .03, `${a.kind} and ${b.kind} touch at ${a.x.toFixed(1)}, ${a.z.toFixed(1)}`);
    }
    assert.ok(t.arrivals - before > 25, `only ${t.arrivals - before} trips`); for (const s of to) assert.ok(s.size >= 3, 'someone only ever goes to the same places'); assert.ok(routes.size > 25, `${routes.size} different routes`); assert.ok(parked > 1000);
  }
});
test('traffic stops for a person in the road, and goes on when they leave', () => {
  const t = make(5), c = () => t.cars.find(c => c.state === 'driving' && c.v > 3 && !c.route[c.step].junction && c.route[c.step].way && c.route[c.step].long - c.s > 11 && !c.by); let car; for (let i = 0; i < 9000 && !(car = c()); i++) t.update(1 / 60, i / 60, [], true); assert.ok(car);
  const you = { x: car.x + Math.sin(car.turn) * 9, z: car.z + Math.cos(car.turn) * 9 }; for (let i = 0; i < 900; i++) { t.update(1 / 60, i / 60, [you], true); const f = axes(car), dx = you.x - car.x, dz = you.z - car.z; assert.ok(Math.abs(dx * f[0][0] + dz * f[0][1]) > car.len + .3 || Math.abs(dx * f[1][0] + dz * f[1][1]) > car.wide + .3, 'it hit you'); }
  assert.ok(car.v < .1); const at = { x: car.x, z: car.z }; for (let i = 0; i < 600; i++) t.update(1 / 60, i / 60, [], true); assert.ok(Math.hypot(car.x - at.x, car.z - at.z) > 3);
});
test('late at night most of them stay parked', () => { const t = make(9); for (let i = 0; i < 30 * 240; i++) t.update(1 / 30, i / 30, [], true, 2); assert.ok(t.cars.filter(c => c.state === 'parked').length >= 5); });
