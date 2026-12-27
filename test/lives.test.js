// The neighbours have days of their own: homes, work, breaks, company. These run the real thing, faster than life.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCity, groundAt } from '../game/city.js';
import { Ways, Floor } from '../game/ways.js';
import { Crowd, PEOPLE } from '../game/crowd.js';
import { ROOMS } from '../game/rooms.js';
import { BLOCKS, TAKES, HOMES, blockAt } from '../game/lives.js';
import { LINES, TALKS, line, talk, questions } from '../game/dialogue.js';
import { seeded } from '../game/kit.js';

const city = buildCity(), ground = (x, z) => groundAt(x, z, city.floors), ways = new Ways(city.solids), body = () => ({ group: { position: { set() {} }, rotation: {} }, meshes: [], update() {} });
const make = (o = {}) => { const c = new Crowd({ add() {} }, city, ways, ground, { high: true, calm: true, zoya: body(), seed: 7, day: 3, ...o }); for (const q of c.list) if (!q.zoya) q.body = { group: {}, meshes: [] }; return c; };
const inside = (p, b) => b.y0 < 1 && b.y1 > .35 && (b.round ? Math.hypot(p.x - (b.x0 + b.x1) / 2, p.z - (b.z0 + b.z1) / 2) < (b.x1 - b.x0) / 2 - .02 : p.x > b.x0 + .02 && p.x < b.x1 - .02 && p.z > b.z0 + .02 && p.z < b.z1 - .02), AWAY = { x: 95, z: 95 };

test('everyone has a home, a day of their own, and people they know', () => {
  assert.equal(PEOPLE.length, 26); assert.equal(new Set(PEOPLE.map(p => p.name)).size, 26); const days = new Set(); for (const p of PEOPLE) { assert.ok(HOMES[p.home], p.name); assert.ok(Object.keys(p.bonds).length >= 2, p.name); for (const n in p.bonds) assert.ok(PEOPLE.some(o => o.name === n), `${p.name} knows ${n}`); const d = []; for (let h = 0; h < 24; h += .5) { const b = blockAt(p, h, 1); assert.ok(BLOCKS[b], b); d.push(b); } assert.ok(new Set(d).size >= 4, `${p.name} does the same thing all day`); days.add(d.join()); } assert.equal(days.size, 26, 'two people live the same day');
  for (const b of Object.values(BLOCKS)) for (const id in b) assert.ok(TAKES[id], id); assert.ok(new Set([1, 2, 3].map(d => Array.from({ length: 480 }, (_, i) => blockAt(PEOPLE[1], i / 20, d)).join())).size > 1, 'every day is the same day');
});
test('the city wakes, works, goes out and goes home', () => {
  const count = (h, list) => PEOPLE.filter(p => list.includes(blockAt(p, h, 2))).length; assert.ok(count(3, ['sleep', 'home', 'away']) >= 23); assert.ok(count(11, ['study', 'work', 'books', 'post', 'gym']) >= 10); assert.ok(count(13, ['lunch']) >= 7); assert.ok(count(18.5, ['stroll', 'park', 'chai', 'puri', 'market', 'gym']) >= 8); assert.ok(count(23.6, ['sleep', 'home', 'away']) >= 18); assert.ok(count(23.6, ['work', 'study', 'post', 'stroll']) >= 3);
});
test('through a whole day everyone does several things, in places that fit, and nobody shares a seat or walks through a wall', () => {
  const c = make({ hour: 5 }), did = new Map(c.list.map(q => [q.name, new Set()])), areas = new Map(c.list.map(q => [q.name, new Set()])), still = new Map(), dt = .1; let met = new Set(), heard = 0, bad = 0; c.overheard = q => { heard++; met.add(q.name); };
  for (let i = 0; i < 24 * 60 * 3 / dt; i++) { // a day in 72 minutes
    const hour = (5 + i * dt / 180) % 24; c.update(dt, i * dt, AWAY, null, hour); if (i % 20) continue; const seats = c.list.filter(q => q.mine).map(q => q.mine); assert.equal(new Set(seats).size, seats.length, 'two people on one seat');
    for (const q of c.list) { assert.ok(Number.isFinite(q.p.x + q.p.z + q.turn), q.name); if (q.doing) did.get(q.name).add(q.doing); areas.get(q.name).add(q.area); if (q.area !== 'home' && !q.perch && q.path && q.area === 'out') { for (const b of c.solids) if (inside(q.p, b)) bad++; const w = still.get(q.name); if (w && Math.hypot(w.x - q.p.x, w.z - q.p.z) < .2) { w.n += 2; assert.ok(w.n < 60, `${q.name} is stuck at ${q.p.x.toFixed(1)}, ${q.p.z.toFixed(1)}`); } else still.set(q.name, { x: q.p.x, z: q.p.z, n: 0 }); } else still.delete(q.name); }
  }
  assert.ok(bad < 6, `${bad} times inside something`); for (const [n, s] of did) assert.ok(s.size >= 3, `${n} only did ${[...s]}`); for (const p of PEOPLE) assert.ok(areas.get(p.name).has('home') && areas.get(p.name).has('out'), `${p.name} went ${[...areas.get(p.name)]}`); assert.ok(met.size >= 20, `${met.size} people talked`); assert.ok(heard > 300); assert.ok(c.taken.size <= c.list.length + 2, 'places are given back');
});
test('watched from the street at every hour, walkers keep off walls and out of vehicles, and still get places', () => {
  for (const [hour, you] of [[8, { x: 3, z: 33 }], [18.5, { x: -6, z: 60 }]]) { const c = make({ hour, seed: hour }), box = { x0: -2, x1: .2, z0: 28, z1: 32, y0: 0, y1: 1.6 }; c.vehicles = [{ x: -.9, z: 30, v: 0, len: 2, wide: 1, turn: 0, box }]; let arrived = 0; const was = new Map();
    for (let i = 0; i < 30 * 150; i++) { c.update(1 / 30, i / 30, you, null, hour); for (const q of c.list) { const w = was.get(q); if (w && !w.settled && q.perch?.settled) arrived++; was.set(q, { settled: !!q.perch?.settled }); if (i % 10 === 0 && q.area === 'out' && q.path && !q.perch) { for (const b of c.solids) assert.ok(!inside(q.p, b), `${q.name} in a wall at ${q.p.x.toFixed(2)}, ${q.p.z.toFixed(2)}`); assert.ok(!inside(q.p, box), `${q.name} walked into a car`); } } } assert.ok(arrived >= 6, `${arrived} arrivals at ${hour}`); }
});
test('indoors they walk between the furniture, and go round you if you stand in the way', () => {
  for (const id in ROOMS) { const r = ROOMS[id], f = new Floor(city.solids, r), door = { x: r.x + r.w / 2 - 1.5, z: r.d / 2 - 1.3 }; assert.ok(f.open(door.x, door.z), `the door of ${id} is blocked`); for (const s of city.seats.filter(s => s.desk && Math.abs(s.x - r.x) < 12)) { const p = f.find(door, s); assert.ok(p && Math.hypot(p.at(-1).x - s.x, p.at(-1).z - s.z) < 1, `no way to a seat in ${id}`); for (const q of p.slice(1)) assert.ok(f.open(q.x, q.z)); } const far = { x: r.x - r.w / 2 + 1.2, z: r.d / 2 - 1 }, p = f.find(door, far), mid = { x: (door.x + far.x) / 2, z: door.z }, q = f.find(door, far, [mid]); assert.ok(p && q); for (const n of q.slice(1)) assert.ok(Math.hypot(n.x - mid.x, n.z - mid.z) >= .49); }
});
test('Zoya sets off when sent, and leaves her seat when you call her', () => {
  const c = make(), z = c.zoya; c.stand({ x: -6.6, y: .14, z: 50 }, 0, 5); c.send({ x: 5.7, z: 36 }); let least = 99; for (let i = 0; i < 30 * 40; i++) { c.update(1 / 30, i / 30, AWAY); least = Math.min(least, Math.hypot(z.p.x - 5.7, z.p.z - 36)); } assert.ok(least < 2, `${least} m short`); let sat = false; for (let i = 0; i < 30 * 900 && !(sat = !!z.mine); i++) c.update(1 / 30, i / 30, AWAY); assert.ok(sat, 'she never sat down'); const s = z.mine; z.off = true; c.update(1 / 30, 0, AWAY); assert.ok(!z.mine && !c.taken.has(s));
});
test('everybody has something to say, and does not repeat it until they have said the rest', () => {
  const rnd = seeded(4); for (const p of PEOPLE) { const l = LINES[p.name]; assert.ok(l?.hi.length && l.again.length && l.about.length, p.name); const said = new Set(), all = []; for (let i = 0; i < 6; i++) { const s = line(p, { hour: 9, doing: p.at ? 'post' : 'bench', met: i }, said, rnd); assert.ok(s && !said.has(s), `${p.name} repeats: ${s}`); said.add(s); all.push(s); } assert.ok(l.hi.includes(all[0]), 'the first thing they say is who they are'); assert.ok(questions(p, { hour: 12 }, rnd).length >= 2); }
  const p = PEOPLE[0], many = new Set(Array.from({ length: 40 }, () => line(p, { hour: 23, doing: 'post', met: 3 }, new Set(), rnd))); assert.ok(many.size > 6); assert.ok(LINES.Raju.again.includes(line(p, { hour: 9, met: 2, seconds: 9e4 }, new Set(), () => 0)));
});
test('what two people say fits who they are and where they are', () => {
  const by = n => PEOPLE.find(p => p.name === n), rnd = seeded(8), recent = []; for (let i = 0; i < 60; i++) { const { lines, first } = talk(by('Raju'), by('Farida'), { hour: 9, doing: ['post', 'cup'] }, recent, rnd); assert.ok(lines.length >= 2 && first); assert.ok(!lines.join(' ').includes('Lift chal'), 'only neighbours talk about the lift'); recent.push(lines[0]); if (recent.length > 24) recent.shift(); }
  for (const t of TALKS) for (const s of t.lines) assert.ok(s.length < 90 && !/undefined/.test(s)); assert.ok(TALKS.length >= 40);
});
test('nothing the neighbours do calls a server', async () => { const { readFileSync } = await import('node:fs'); for (const f of ['crowd', 'lives', 'dialogue', 'traffic', 'roads', 'anchors', 'activities']) assert.ok(!/fetch\(|api\(|\/api\/|sarvam/i.test(readFileSync(new URL(`../game/${f}.js`, import.meta.url), 'utf8')), f); });

test('a neighbour you know can come by, sits on your sofa, and goes home again', () => {
  const c = make({ hour: 19, memory: Object.fromEntries(PEOPLE.map(p => [p.name, { n: 3, last: 1 }])) }), q = c.caller(); assert.ok(q); assert.equal(make({ hour: 19 }).caller(), null, 'strangers do not ring'); assert.ok(c.visit(q)); const you = { x: 400.8, z: 2 }; let sat = false, out = false; for (let i = 0; i < 30 * 260 && !out; i++) { c.update(1 / 30, i / 30, you, null, 19); if (q.mine?.kind === 'sofa' && q.perch.settled) sat = true; out = sat && q.area !== 'flat'; } assert.ok(sat, 'never sat down'); assert.ok(out, 'never left');
});
