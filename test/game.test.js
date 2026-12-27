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

const city = buildCity(), within = (p, b) => b.round ? Math.hypot(p.x - (b.x0 + b.x1) / 2, p.z - (b.z0 + b.z1) / 2) < (b.x1 - b.x0) / 2 : p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1;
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
    assert.ok(gap() < 17, `lost at ${i}`); for (const b of city.solids) assert.ok(!(within(z.p, b) && b.y0 < 1), 'inside a wall');
  }
  you.moved = 0; for (let i = 0; i < 300; i++) z.update(1 / 60, i / 60, you); assert.equal(z.moved, 0); assert.ok(gap() < 2.2, `stopped ${gap()} m away`);
});

const { Crowd, Traffic, PEOPLE } = await import('../game/crowd.js'), { Ways } = await import('../game/ways.js');
test('Zoya and the neighbours walk on their own, never through a wall, whatever you do', () => {
  const ground = (x, z) => groundAt(x, z, city.floors), ways = new Ways(city.solids, ground), c = new Crowd({ add() {} }, city, ways, ground, { high: true, calm: true, zoya: { group: { position: { set() {} }, rotation: {} }, meshes: [], update() {} } }); for (const q of c.list) if (!q.zoya) q.body = { group: {}, meshes: [] };
  assert.equal(new Set(PEOPLE.map(p => p.name)).size, PEOPLE.length); for (const q of c.list) if (q.seat && !q.mine) assert.fail(`${q.name} has no seat`); const z = c.zoya, from = { ...z.p }; let walked = 0;
  for (let i = 0; i < 60 * 90; i++) { c.update(1 / 60, i / 60, { x: 9, z: 9 }); walked = Math.max(walked, Math.hypot(z.p.x - from.x, z.p.z - from.z)); if (i % 10 === 0) for (const q of c.list) if (q.walk && !q.back) for (const b of city.solids) assert.ok(!(within(q.p, b) && b.y0 < 1), `${q.name} in a wall at ${q.p.x}, ${q.p.z}`); } assert.ok(walked > 5, 'Zoya never went anywhere');
});
test('neighbours rest on benches, visit the stalls and talk to each other, and always get back up', () => {
  const ground = (x, z) => groundAt(x, z, city.floors), ways = new Ways(city.solids, ground), c = new Crowd({ add() {} }, city, ways, ground, { high: true, calm: true, zoya: { group: { position: { set() {} }, rotation: {} }, meshes: [], update() {} } }); for (const q of c.list) if (!q.zoya) q.body = { group: {}, meshes: [] };
  const heard = [], sat = new Set(), rose = new Set(), met = new Set(); c.overheard = (q, line) => heard.push(line); assert.ok(c.benches.length > 10 && c.hosts.length >= 3);
  for (let i = 0; i < 30 * 600; i++) { c.update(1 / 30, i / 30, { x: 95, z: 95 }); const used = c.list.filter(q => q.mine).map(q => q.mine); assert.equal(new Set(used).size, used.length, 'two people on one seat'); for (const q of c.list) if (q.walk) { if (q.back && q.pose === 'sit') { sat.add(q.name); q.was = true; } else if (q.was && !q.back) { rose.add(q.name); q.was = false; } if (q.chat) met.add(q.name); } }
  assert.ok(sat.size >= 4, `only ${[...sat]} sat`); assert.ok(rose.size >= 3, `only ${[...rose]} got up`); assert.ok(met.size >= 3 && heard.length >= 4, `${met.size} met, ${heard.length} lines`);
  // Called away from a bench, Zoya leaves it free.
  const z = c.zoya, b = c.benches.find(b => !c.taken.has(b.s)); c.rise(z, true); z.mine = b.s; z.back = { x: b.x, z: b.z }; z.resting = 99; c.taken.add(b.s); z.off = true; c.update(1 / 30, 0, { x: 95, z: 95 }); assert.ok(!c.taken.has(b.s) && !z.mine && z.p.x === b.x);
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
test('the soundscape: every sound exists, each side is the right side, and near is louder than far', async () => {
  const { Sound, PLACES, heard, floorAt } = await import('../game/sound.js'), s = new Sound({});
  for (const [place, P] of Object.entries(PLACES)) { assert.ok(P.now.length > 3, place); for (const [name, a, z, g, when] of P.now) { assert.equal(typeof s[`_${name}`], 'function', name); assert.ok(a > 0 && z >= a && g > 0 && g <= .06, `${place} ${name}`); assert.ok([undefined, 'day', 'night'].includes(when)); } }
  // Looking along +z, +x is on the left. Looking the other way, it is on the right.
  const me = { x: 0, z: 0 }; assert.ok(heard({ x: 4, z: 0 }, me, 0).pan < -.5); assert.ok(heard({ x: 4, z: 0 }, me, Math.PI).pan > .5); assert.ok(Math.abs(heard({ x: 0, z: 4 }, me, 0).pan) < .01); assert.ok(heard({ x: 2, z: 0 }, me, 0).gain > 2 * heard({ x: 9, z: 0 }, me, 0).gain);
  assert.deepEqual([floorAt('hub', 0), floorAt('hub', .15), floorAt('play', .1), floorAt('gym', 0), floorAt('class', 0), floorAt('flat', 0)], ['tar', 'stone', 'grass', 'rubber', 'tile', 'wood']);
});
test('other people are heard walking, a focus session quiets the city, and mute stops everything', async () => {
  const { Sound } = await import('../game/sound.js'), made = [], sets = [], param = () => ({ value: 1, setValueAtTime() {}, setTargetAtTime(v) { sets.push(v); }, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} });
  const node = () => ({ gain: param(), pan: param(), frequency: param(), Q: param(), threshold: param(), ratio: param(), playbackRate: param(), connect(x) { return x; }, disconnect() {}, start() { made.push(this); }, stop() {} }), ctx = { currentTime: 0, state: 'running', destination: {}, createBuffer: (_, n) => ({ duration: n / 22050, copyToChannel() {} }) }; for (const k of ['Gain', 'Oscillator', 'BufferSource', 'BiquadFilter', 'StereoPanner', 'DynamicsCompressor']) ctx[`create${k}`] = node;
  globalThis.document ??= { hidden: false }; const s = new Sound({}); s.clock = () => 0; s.open(ctx); const body = {}, at = (phase, x) => ({ place: 'work', p: { x: 0, z: 0 }, y: .15, phase: 0, moved: 0, cars: [], people: [{ x, z: 1, y: .15, body, moved: 1.4, phase }] });
  s.tick(.001, at(.2, 1)); let n = made.length; s.tick(.001, at(.6, 1)); assert.equal(made.length, n + 2, 'one footstep is a scuff and a thud'); assert.equal(s.steps, undefined, 'and it is not mine'); n = made.length; s.tick(.001, at(.2, 13)); assert.equal(made.length, n, 'too far to hear');
  s.focus(true); assert.equal(sets.at(-1), .4); s.speaking(true); assert.ok(Math.abs(sets.at(-1) - .12) < 1e-9); s.speaking(false); s.focus(false); assert.equal(sets.at(-1), 1);
  s.set({ on: false }); assert.deepEqual(sets.slice(-3), [0, 0, 0]); n = made.length; for (let i = 0; i < 50; i++) s.tick(5, at(.2, 13)); s.fx('done'); s.press(); assert.equal(made.length, n);
});
test('furniture and bushes are solid, and you can still reach every seat and get up from it', () => {
  for (const q of city.seats) { const s = city.solids.filter(b => b.round && Math.hypot((b.x0 + b.x1) / 2 - q.x, (b.z0 + b.z1) / 2 - q.z) < .05); if (q.x > 430) assert.equal(s.length, 1, `a chair at ${q.x},${q.z} can be walked through`);
    const y = groundAt(q.x, q.z, city.floors), ways = [[0, .62], [0, -.62], [.62, 0], [-.62, 0], [0, .95], [0, -.95]].some(([f, r]) => { const x = q.x + Math.sin(q.turn) * f + Math.cos(q.turn) * r, z = q.z + Math.cos(q.turn) * f - Math.sin(q.turn) * r, p = slide({ x, z }, 0, 0, .3, city.solids, y); return Math.hypot(p.x - x, p.z - z) < .12; }); assert.ok(ways, `no room to stand up at ${q.x},${q.z}`); }
  assert.ok(city.solids.filter(b => b.kind === 'soft').length > 30);
});
test('a round thing turns you aside, a tight corner lets you out again, and no run gets through anything', () => {
  const pot = { x0: -.3, x1: .3, z0: -.3, z1: .3, y0: 0, y1: 1, round: true }, p = { x: -2, z: .1 }; for (let i = 0; i < 80; i++) slide(p, .06, 0, .3, [pot]); assert.ok(p.x > 1, `stuck at ${p.x}`);
  const corner = [{ x0: 0, x1: 1, z0: -5, z1: 5, y0: 0, y1: 3 }, { x0: -5, x1: 1, z0: 0, z1: 1, y0: 0, y1: 3 }, { x0: -.75, x1: -.55, z0: -.75, z1: -.55, y0: 0, y1: 1, round: true }], c = { x: -.31, z: -2 }; for (let i = 0; i < 100; i++) { slide(c, .05, .08, .3, corner); assert.ok(c.x <= -.29 && c.z <= -.29); } for (let i = 0; i < 60; i++) slide(c, -.02, -.08, .3, corner); assert.ok(c.z < -2, `could not leave: ${c.x},${c.z}`);
  let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647, inside = q => city.solids.some(b => !b.round && b.y1 > .9 && b.y0 < 1 && q.x > b.x0 + .02 && q.x < b.x1 - .02 && q.z > b.z0 + .02 && q.z < b.z1 - .02); for (let n = 0; n < 40; n++) { const q = { x: START.x, z: START.z }; let a = r() * 6.28; for (let i = 0; i < 400; i++) { if (r() < .02) a = r() * 6.28; slide(q, Math.sin(a) * .1, Math.cos(a) * .1, .3, city.solids, groundAt(q.x, q.z, city.floors)); assert.ok(!inside(q), `inside something at ${q.x},${q.z}`); } }
});
test('one bump when you walk into something, silence while you lean on it, and nobody is walked through', async () => {
  const { Player } = await import('../game/player.js'), body = { group: { position: { x: 0, y: 0, z: 0, set(x, y, z) { Object.assign(this, { x, y, z }); } }, rotation: { y: 0 } }, update() {} }, heard = [], man = { x0: -.2, x1: .2, z0: -3.2, z1: -2.8, y0: 0, y1: 1.7, round: true, kind: 'person' };
  const p = new Player(body, { x: 0, z: 0, turn: 0 }, { solids: [{ x0: -5, x1: 5, z0: 2, z1: 3, y0: 0, y1: 3 }, { x0: 3, x1: 4, z0: -9, z1: 2, y0: 0, y1: 1, kind: 'soft' }], ground: () => 0 }); p.bumped = (k, v) => heard.push(k); const go = (x, z, s, run) => { for (let i = 0; i < s * 60; i++) p.update(1 / 60, 0, { x, z }, run); };
  go(0, 1, 5, true); assert.deepEqual(heard, ['wall']); go(0, -1, .5); go(1, 0, 4, true); assert.deepEqual(heard, ['wall', 'soft']);
  p.others = () => [man]; p.p.x = .02; p.p.z = 0; heard.length = 0; let closest = 9; for (let i = 0; i < 300; i++) { p.update(1 / 60, 0, { x: 0, z: -1 }, false); closest = Math.min(closest, Math.hypot(p.p.x, p.p.z + 3)); } assert.ok(closest > .49, `${closest}`); assert.deepEqual(heard, ['person']); assert.ok(p.p.z < -4, 'and you go round them');
});
test('the welcome resumes where it stopped, says the same things in both languages, and stays short', async () => {
  const { SAYS, partOf, waits, putOff, DONE, Coach } = await import('../game/meet.js'); assert.deepEqual(Object.keys(SAYS.en).sort(), Object.keys(SAYS.hi).sort());
  for (const p of [1, 2, 3, 4]) { assert.equal(partOf(putOff(p)), p); assert.ok(waits(putOff(p)) && !waits(p)); } assert.equal(partOf(0), 1); assert.equal(partOf(DONE), 1); assert.ok(!waits(DONE));
  for (const T of Object.values(SAYS)) for (const t of [T.hi, `${T.deal('Asha')} ${T.warm}`, `${T.last('')} ${T.pals}`]) assert.ok(t.split(/\s+/).length < 75 && !t.includes('undefined'), t);
  let ended = 0; const li = () => ({ className: '' }), c = Object.assign(Object.create(Coach.prototype), { left: new Set(['walk', 'look', 'use']), rows: { walk: li(), look: li(), use: li() }, far: 0, seen: 0, box: { isConnected: false }, done: () => ended++ }); c.tick(.5, .1); assert.equal(c.left.size, 3); c.tick(2, .6); assert.deepEqual([...c.left], ['use']); assert.equal(c.did('use'), true); assert.equal(c.did('use'), false); clearTimeout(c.wait);
});
test('someone standing in the way is walked round, not waited for all evening, and never walked through', () => {
  const ground = (x, z) => groundAt(x, z, city.floors), ways = new Ways(city.solids), zoya = () => ({ group: { position: { set() {} }, rotation: {} }, meshes: [], update() {} });
  for (const [x, z, tx, tz] of [[-6.6, 50, -6.6, 80], [-6.6, 70, -6.6, 36], [6.6, -40, 6.6, -80], [-66, 5.5, -80, 6.4]]) {
    assert.ok(ways.open(x, z)); const c = new Crowd({ add() {} }, city, ways, ground, { high: true, calm: true, zoya: zoya() }), q = c.zoya; c.list = [q]; Object.assign(q.p, { x, y: ground(x, z), z }); q.path = ways.find(q.p, { x: tx, z: tz }); q.step = 1; q.end = { x: tx, z: tz, turn: 0 }; q.met = 2; const a = q.path[1], d = Math.hypot(a.x - x, a.z - z), you = { x: x + (a.x - x) / d * Math.min(d, 2.2), z: z + (a.z - z) / d * Math.min(d, 2.2) }; q.turn = Math.atan2(a.x - x, a.z - z); let least = 9;
    for (let i = 0; i < 60 * 14; i++) { c.update(1 / 60, i / 60, you); least = Math.min(least, Math.hypot(q.p.x - you.x, q.p.z - you.z)); } assert.ok(least > .45, `through them: ${least}`); assert.ok(Math.hypot(q.p.x - x, q.p.z - z) > 6, `stuck at ${q.p.x}, ${q.p.z}`);
  }
});
