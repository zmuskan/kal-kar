// The Hollow without a screen: every built floor is laid out and walked, and every creature is run by hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Stage } from '../game/hollow/stage.js';
import { Plan } from '../game/hollow/plan.js';
import { FLOORS, ANNEX, OPEN, openFloors, nextFloor } from '../game/hollow/floors.js';
import { THEMES, DEFAULTS, clean, recall, howMany, lightness } from '../game/hollow/settings.js';
import { TASKS, standing } from '../game/hollow/tasks.js';
import { HOLLOW_WARNING } from '../game/advice.js';
import { Creature, KINDS, SELVES, self } from '../game/hollow/creatures.js';
import { MEMORIES } from '../game/hollow/stories.js';
import { lift } from '../game/hollow/lift.js';
import { Flock } from '../game/hollow/swarm.js';
import { Party } from '../game/hollow/party.js';
import { slide } from '../game/physics.js';

const LIFT = [0, 1, 2, 3, 4, 5, 6, 7, 8], ALL = [...LIFT, ANNEX.n], HOUSES = {}; for (const n of ALL) HOUSES[n] = await import(`../game/hollow/${n === ANNEX.n ? 'fears' : `floor${n}`}.js`); const blank = () => recall(null).memory;
const lay = (n, set = {}, memory = blank()) => { const settings = clean(set), allows = t => !settings.off.includes(t), s = new Stage(n, HOUSES[n].plan({ allows }), { settings, memory }); HOUSES[n].furnish(s); lift(s, { doors: 1 }); return s; };
// Which things can be stood next to, starting from where you come in.
const reach = (s, from) => { const nav = s.plan.nav(s.solids), d = nav.flood(from.x, from.z), got = (x, z) => nav.free(x, z) && d[Math.floor(z) * s.plan.w + Math.floor(x)] >= 0; return { nav, got, use: u => { u.move?.(u); for (let a = -2; a <= 2; a += .5) for (let b = -2; b <= 2; b += .5) if (Math.hypot(a, b) < u.r && got(u.x + a, u.z + b)) return true; return false; } }; };
const hand = s => ({ stage: s, p: { x: 0, y: 0, z: 0 }, memory: s.memory, settings: s.settings, stood: [], fx() {}, choose(a, b, c, go) { go(); }, say(t) { this.stood.push(t); }, note(...a) { this.stood.push(a.join(' ')); }, dust() {}, done(id) { s.memory.done.push(id); }, collect(id) { s.memory.memories.push(id); }, leave() { this.left = true; }, panel() { this.lift = true; }, bring() {}, words: { caption() {} }, steady: 0 });

test('players cannot see the building until it is switched on, and floors that are not built stay shut', () => {
  assert.equal(OPEN, true); assert.equal(FLOORS.length, 9); assert.deepEqual(FLOORS.filter(f => f.built).map(f => f.n), LIFT);
  const m = blank(), s = clean({}); assert.deepEqual(openFloors(m, s), [0, 1]); m.reached = [1]; assert.deepEqual(openFloors(m, s), [0, 1, 2]); assert.deepEqual(openFloors({ ...m, reached: [1, 2] }, s), [0, 1, 2, 3]);
  assert.deepEqual(openFloors(blank(), clean({ skip: [1] })), [0, 2]); assert.equal(nextFloor(0, 1, s), 1); assert.equal(nextFloor(0, 1, clean({ skip: [1] })), 2); assert.equal(nextFloor(LIFT.at(-1), 1, s), null); assert.equal(nextFloor(2, -1, clean({ skip: [1] })), 0);
});
test('everything on every built floor can be walked to, at any comfort setting', () => {
  const SETS = [{}, { level: 0 }, { level: 2 }, { off: Object.keys(THEMES) }, ...Object.keys(THEMES).map(t => ({ off: [t] }))];
  for (const n of ALL) for (const set of SETS) {
    const s = lay(n, set), at = `floor ${n} with ${JSON.stringify(set)}`, h = hand(s); let R = reach(s, HOUSES[n].START);
    // Open whatever says it can be opened, as a player would, until nothing new comes within reach.
    for (let round = 0; round < 6; round++) { let any = false; for (const u of s.uses) for (let k = 0; k < 4; k++) if (/^(shelf|clutter|through|almirah|rival|other|suitcase|knot|open8|curtain|yours|narrow|deep|pump|talk-latha|fear-|spiders-veil)/.test(u.id) && (!u.when || u.when()) && R.use(u)) { u.act(h); any = true; R = reach(s, HOUSES[n].START); if (!u.when || !u.when()) break; } if (!any) break; }
    for (const u of s.uses) if (u.id !== 'mine') assert.ok(R.use(u), `${u.id} is out of reach on ${at}`);
    assert.ok(R.got(31, 3.5) || R.nav.near(31, 3.5, 1), `the lift is out of reach on ${at}`);
  }
});
test('the lift can be reached from the door and from both stairs before anything has been opened', () => {
  for (const n of ALL) { for (const from of [HOUSES[n].START, { x: 20, z: 8.9 }, { x: 23, z: 8.9 }]) { const s = lay(n), { nav, got } = reach(s, from); const spots = nav.ok.reduce((k, v) => k + v, 0); assert.ok(spots > 150, `floor ${n} has ${spots} squares`); assert.ok(s.uses.some(u => u.id === 'lift')); assert.ok(got(31.5, 4) || got(30.5, 4) || got(31.5, 5.5), `lift on ${n} from ${from.x}`); } }
});
test('walls hold: nobody can be pushed out of a room', () => {
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const n of ALL) { const s = lay(n), p = { x: HOUSES[n].START.x, z: HOUSES[n].START.z }; let a = 0; for (let i = 0; i < 6000; i++) { if (i % 25 === 0) a = rnd() * 6.283; const q = slide(p, Math.sin(a) * .2, Math.cos(a) * .2, .28, s.solids, 0); p.x = q.x; p.z = q.z; assert.ok(s.plan.open(p.x, p.z), `floor ${n}: outside at ${p.x.toFixed(2)}, ${p.z.toFixed(2)}`); } }
});
test('a theme that is switched off is left out of every floor', () => {
  const off = t => [1, 2].map(n => lay(n, { off: [t] })); assert.ok(lay(1).beasts.some(b => b.kind === 'ticker')); for (const s of off('spiders')) assert.ok(!s.beasts.some(b => b.kind === 'ticker'));
  assert.ok(lay(2).beasts.some(b => b.kind === 'dummy')); assert.ok(!off('dolls')[1].beasts.some(b => b.kind === 'dummy'));
  const glass = s => s.glass.flatMap(g => g.panels); assert.ok(glass(lay(2)).some(q => q.mode === 'small')); for (const q of glass(off('selves')[1])) { assert.ok(['true', 'absent'].includes(q.mode), q.mode); assert.ok(!q.stretch && !q.crackle); }
  assert.ok(glass(lay(2)).some(q => q.shift?.[0] === 44)); assert.ok(!glass(off('water')[1]).some(q => q.shift?.[0] === 44)); assert.equal(off('water')[1].k.parts.size > 0 && [...off('water')[1].k.parts.keys()].some(k => /water/.test(k)), false);
});
test('creature settings: none, few and gentle', () => {
  for (const n of [1, 2, 3]) { const all = lay(n).beasts.length, few = lay(n, { creatures: 'few' }).beasts.length; assert.equal(lay(n, { creatures: 'none' }).beasts.length, 0); assert.ok(few > 0 && few < all, `${few} of ${all}`); assert.ok(!lay(n, { level: 0 }).beasts.some(b => KINDS[b.kind].sneaks && b.sneaks)); } assert.equal(howMany(clean({ creatures: 'few' }), 6), 2);
});
test('every floor sounds and looks like itself', () => { const a = ALL.map(n => lay(n)); assert.equal(new Set(a.map(s => s.loops.map(l => l.name).sort().join())).size, ALL.length); assert.ok(a[1].hands.length >= 100, 'clocks'); assert.ok(a[2].glass.flatMap(g => g.panels).length >= 20, 'mirrors'); });
test('settings and memory survive a reload, and anything broken falls back to the defaults', () => {
  const box = {}, store = { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = v; } }, a = recall(store); assert.equal(a.known, false); a.settings = clean({ off: ['dolls', 'nonsense'], skip: [2, 99], level: 9, volume: { all: 5, effects: .2 } }); a.memory.reached.push(1); a.memory.memories.push('timer'); a.memory.brought = 'my application'; a.save();
  const b = recall(store); assert.equal(b.known, true); assert.deepEqual(b.settings.off, ['dolls']); assert.deepEqual(b.settings.skip, [2]); assert.equal(b.settings.level, 1); assert.equal(b.settings.volume.all, 1); assert.equal(b.settings.volume.effects, .2); assert.deepEqual(b.memory.reached, [1]); assert.equal(b.memory.brought, 'my application'); b.forget(); assert.equal(recall(store).memory.brought, null); assert.deepEqual(recall(store).settings.off, ['dolls']);
  box['kk-hollow'] = '{broken'; assert.deepEqual(recall(store).settings, clean(DEFAULTS)); assert.deepEqual(recall({ getItem() { throw new Error('no'); } }).memory.done, []); assert.deepEqual(Object.keys(box), ['kk-hollow']);
});
test('what was opened stays open when you come back', () => { const m = blank(); m.done = ['cleared', 'shelf']; const s = lay(1, {}, m), R = reach(s, HOUSES[1].START); assert.ok(R.use(s.uses.find(u => u.id === 'memory-timer'))); assert.ok(!s.layers.some(l => /^block/.test(l.id) && l.shown)); });
test('every keepsake has its words', () => { for (const n of ALL) for (const u of lay(n).uses) if (u.memory) assert.equal(MEMORIES[u.memory]?.length, 2, u.memory); });
test('nothing is taken from your life unless you carry it in', () => { const s = lay(1); assert.ok(!s.uses.find(u => u.id === 'mine')?.when?.()); const files = readdirSync(new URL('../game/hollow/', import.meta.url), { recursive: true }).filter(f => f.endsWith('.js')); assert.ok(files.some(f => /court/.test(f))); for (const f of files) assert.doesNotMatch(readFileSync(new URL(`../game/hollow/${f}`, import.meta.url), 'utf8'), /fetch\(|XMLHttp|\/api\//, `${f} talks to a server`); });

const room = () => { const P = new Plan(40, 40); P.room('a', 2, 2, 38, 38); return P.nav(P.walls()); }, nav = room(), world = o => ({ p: { x: 20, y: 0, z: 20 }, speed: 0, noise: 0, yaw: 0, sees: () => true, looked: () => false, nav, gentle: false, ...o }), run = (c, w, secs, each) => { for (let i = 0; i < secs * 20; i++) { c.update(.05, w); each?.(c); } };
test('no creature ever gets to you, whatever it is and however long you stand there', () => {
  let seed = 3; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const kind of Object.keys(KINDS)) if (kind !== 'ticker') for (const looked of [true, false]) { const c = new Creature(kind, { x: 28, z: 20 }, { rnd, stops: [{ x: 5, z: 20 }, { x: 34, z: 20 }, { x: 20, z: 5 }] }), w = world({ speed: 1.4, noise: .2, looked: () => looked }); run(c, w, 240, q => { if (q.state !== 'gone') assert.ok(q.far > .7, `${kind} came to ${q.far.toFixed(2)} m`); assert.ok(Number.isFinite(q.p.x + q.p.z)); }); }
});
test('each kind behaves in its own way', () => {
  const at = { x: 28, z: 20 }, b = new Creature('bearer', { x: 5, z: 5 }, { stops: [{ x: 30, z: 5 }] }); run(b, world(), 30); assert.ok(b.p.x > 8, 'the bearer walks');
  const c = new Creature('clerk', at); run(c, world(), 2); assert.equal(c.state, 'work'); c.update(.05, world({ noise: 1 })); assert.equal(c.state, 'hush'); run(c, world(), 8); assert.equal(c.state, 'work');
  const e = new Creature('errand', { x: 22, z: 20 }); e.update(.05, world()); assert.equal(e.state, 'gone'); run(e, world(), 2); assert.equal(e.shown, 0);
  const d = new Creature('dummy', at); run(d, world({ looked: () => true }), 10); assert.deepEqual([d.p.x, d.p.z], [28, 20]); run(d, world(), 10); assert.ok(d.p.x < 28 && d.far > 2, 'it creeps, then stops short');
  const l = new Creature('later', { x: 33, z: 20 }); run(l, world({ speed: 1.4 }), 20); assert.ok(l.p.x < 33 && l.far > 5); run(l, world({ looked: () => true }), 5); assert.equal(l.state, 'gone');
  const v = new Creature('watcher', { x: 35, z: 20 }); run(v, world({ looked: () => true }), 7); assert.equal(v.state, 'gone');
  const k = new Creature('peeker', at, { hide: { x: 34, z: 34 } }); run(k, world({ looked: () => true }), 2); assert.equal(k.state, 'flee');
  const t = new Creature('ticker', { x: 5, z: 5 }, { stops: [{ x: 30, z: 5 }] }); let moves = 0, x = t.p.x; run(t, world(), 5, q => { if (q.moved) moves++; }); assert.ok(moves >= 4 && moves <= 6, `${moves} steps in five seconds`); assert.ok(t.p.x > x);
});
test('creatures walk only where there is floor', () => { for (const n of [1, 2, 3]) { const s = lay(n), N = s.plan.nav(s.solids), w = world({ nav: N, p: { x: 31, y: 0, z: 8 }, speed: 1 }); for (const { kind, at, ...o } of s.beasts) { const c = new Creature(kind, at, o); run(c, w, 60, q => assert.ok(kind === 'clerk' || kind === 'errand' || s.plan.at(q.p.x, q.p.z), `${kind} left the building on floor ${n}`)); } } });
test('the double in the glass: every mode, from where you have been', () => {
  const past = Array.from({ length: 41 }, (_, i) => ({ t: i * .05, x: i * .1, z: 5, turn: 1, speed: 2 })), now = 2, of = (m, o) => self(m, past, now, o); assert.equal(of('true').x, 4); assert.ok(of('late').x < 2.6 && of('late').x > 2.2); assert.equal(of('shadow').dark, 1); assert.ok(of('tall').tall > 1.4); assert.ok(of('small').tall < .7); assert.equal(of('many').crowd, true); assert.equal(of('away', { out: 1.57 }).turn, 1.57); assert.equal(of('absent').seen, false);
  assert.equal(of('still', { from: { x: 1, z: 2, turn: 0 } }).x, 1); assert.equal(of('other', { axis: 'z', from: { x: 1, z: 5, turn: 0 } }).x, -2); for (const m of SELVES) assert.ok(Number.isFinite(of(m, { from: past[0] }).x));
});
test('paths: round a corner, and none where there is no way', () => { const P = new Plan(20, 20); P.room('a', 1, 1, 5, 12); P.room('b', 5, 9, 14, 12); P.room('c', 16, 1, 19, 4); const N = P.nav(P.walls()), p = N.path({ x: 2.5, z: 2.5 }, { x: 12.5, z: 10.5 }); assert.ok(p.length >= 2); let q = { x: 2.5, z: 2.5 }; for (const r of p) { assert.ok(P.sees(q.x, q.z, r.x, r.z)); q = r; } assert.equal(N.path({ x: 2.5, z: 2.5 }, { x: 17.5, z: 2.5 }), null); assert.equal(P.sees(2.5, 2.5, 17.5, 2.5), false); });
test('a mirror you have been behind works again when you come round to the front', async () => {
  const THREE = await import('three'), { Glass } = await import('../game/hollow/glass.js'); let drawn = 0; const renderer = { shadowMap: {}, toneMapping: 0, getDrawingBufferSize: v => v.set(320, 180), getRenderTarget: () => null, setRenderTarget() {}, clear() {}, render() { drawn++; } };
  const g = new Glass(renderer, new THREE.Scene(), { high: false }), P = g.wall({ axis: 'x', at: 10, out: 1, panels: [{ a: 0, b: 4, y0: 0, y1: 3, mode: 'true' }] }), cam = new THREE.PerspectiveCamera(56, 1.6, .05, 60), fade = () => P.panels[0].mesh.material.uniforms.fade.value;
  const from = (x, t) => { cam.position.set(x, 1.5, 2); cam.lookAt(10, 1.5, 2); cam.updateMatrixWorld(); g.remember({ x, y: 0, z: 2, turn: 0, speed: 0 }, t); g.draw(cam, { x, z: 2 }, t, .016, () => true); };
  from(13, 1); assert.equal(fade(), 1); assert.equal(drawn, 1); from(7, 2); assert.equal(fade(), 0); assert.equal(drawn, 1); from(13, 3); assert.equal(fade(), 1); assert.equal(drawn, 2);
});
test('Floor 3: the tap asks three times, there is power for two, and joining the lines lights everyone', () => {
  const s = lay(3), h = hand(s), use = id => s.uses.find(u => u.id === id), wet = s.layers.find(l => l.id === 'wet'), lights = s.layers.find(l => l.id === 'strings'); use('tap').act(h); use('tap').act(h); assert.ok(!wet.shown); use('tap').act(h); assert.ok(wet.shown && s.memory.done.includes('water'));
  assert.match(use('switch2').label(), /on/); use('switch2').act(h); assert.match(h.stood.at(-1), /enough for two/); assert.match(use('switch0').label(), /on/); use('join').act(h); assert.ok(!lights.shown, 'not without the wire'); use('wire').act(h); use('join').act(h); assert.ok(lights.shown); assert.ok(use('memory-lamp').when()); assert.ok(!use('switch0').when()); assert.equal(s.drain({ beasts: [] }), 1);
});
test('the people on Floor 3 are neighbours, not creatures, and are there at every setting', () => { const a = lay(3), b = lay(3, { creatures: 'none', off: Object.keys(THEMES) }); assert.ok(a.people.length >= 7); assert.equal(b.people.length, a.people.length); assert.equal(b.beasts.length, 0); for (const q of a.people) assert.ok(!a.beasts.some(c => c.at === q.at) && q.name); });
test('Floor 4: circles close as you come near, nobody ever touches you, and the laugh comes from behind', () => {
  const g = lay(4).party, P = new Party(g.groups, { some: 1, rnd: () => .37 }), gapOf = c => { const a = P.list.filter(q => q.g === c).map(q => Math.atan2(q.x - c.x, q.z - c.z)).sort((x, y) => x - y); return Math.max(...a.map((v, i) => (i ? v - a[i - 1] : v - a.at(-1) + 6.28319))); }, c = P.groups[0]; assert.ok(P.list.length > 150, `${P.list.length} guests`);
  for (let i = 0; i < 60; i++) P.update(.05, { x: -50, z: 0 }); const wide = gapOf(c); let said = []; const you = { x: c.x + c.r + 1, z: c.z }; for (let i = 0; i < 120; i++) said.push(...P.update(.05, you)); assert.ok(gapOf(c) < wide * .8, `${wide.toFixed(2)} to ${gapOf(c).toFixed(2)}`); assert.ok(said.some(e => e.say === 'laugh' && e.behind));
  for (let i = 0; i < 1200; i++) { you.x = 28 + 12 * Math.sin(i * .011); you.z = 33 + 11 * Math.sin(i * .017); P.update(.05, you); if (i > 40) for (const q of P.list) assert.ok(Math.hypot(q.x - you.x, q.z - you.z) > .3, 'nobody walks through you'); } assert.ok(P.thick(you) >= 0 && P.thick({ x: -99, z: 0 }) === 0);
});
test('Floor 4: fewer guests, or none, when creatures are turned down', () => { const n = c => { const g = lay(4, { creatures: c }).party; return g ? new Party(g.groups, { some: g.some }).list.length : 0; }; assert.equal(n('none'), 0); assert.ok(n('few') < n('all') / 2); });
test('Floor 4: three people on their own, and a table with a space', () => {
  const s = lay(4), h = hand(s), seat = s.uses.find(u => u.id === 'memory-space'); assert.equal(s.people.length, 3); assert.ok(!seat.when()); for (const q of s.people) s.uses.find(u => u.id === `talk-${q.id}`).act(h); h.p = { x: 31, y: 0, z: 8 }; for (const f of s.each) f(.05, h); assert.ok(seat.when()); assert.ok(s.people.every(q => Math.hypot(q.at.x - 7.2, q.at.z - 27.6) < 1.6)); assert.ok(reach(s, HOUSES[4].START).use(seat)); const again = lay(4, {}, s.memory); assert.ok(again.uses.find(u => u.id === 'memory-space').when(), 'they are still there next time');
});
test('things that move are drawn where they stand', async () => {
  const THREE = await import('three'), any = new Proxy({}, { get: () => new THREE.MeshBasicMaterial() }); for (const n of ALL) { const s = lay(n); for (const t of s.things) { const g = s.k.thing(any, t.at, t.draw, t.turn), b = new THREE.Box3().setFromObject(g); if (b.isEmpty()) continue; const c = b.getCenter(new THREE.Vector3()); assert.ok(Math.hypot(c.x - t.at.x, c.z - t.at.z) < 1.6, `${t.id} on floor ${n} is drawn ${Math.hypot(c.x - t.at.x, c.z - t.at.z).toFixed(1)} m away`); } }
});
test('Floor 5: the walls come in only while you move, always leave room for you, and let go when you stop', () => {
  for (const level of [0, 1, 2]) { const s = lay(5, { level }), h = hand(s), walls = s.things.filter(t => /^wall/.test(t.id)); h.p = { x: 31, y: 0, z: 28 }; h.player = { moved: 1.5, turn: 0 }; h.chase = { at: { z: 0 } }; const g = { position: {}, rotation: {} }, run = n => { for (let i = 0; i < n; i++) { for (const f of s.each) f(.05, h); for (const w of walls) w.tick(g, .05, h); } return Math.min(...walls.filter(w => w.at.x > 31).map((w, i) => w.solid.x0 - walls.filter(v => v.at.x < 31)[i].solid.x1)); };
    assert.equal(walls.length, 8); h.player.moved = 0; const wide = run(5); h.player.moved = 1.5; const tight = run(600); assert.ok(tight < wide - 1, `${wide} to ${tight}`); assert.ok(tight > .66 + .4, `only ${tight.toFixed(2)} m at level ${level}`); for (let z = 20.5; z < 36; z += .5) { const q = slide({ x: 31, z }, 0, 0, .3, s.solids, 0); assert.ok(Math.abs(q.x - 31) < .01, 'you still fit'); } h.player.moved = 0; assert.ok(run(200) > wide - .01); }
});
test('Floor 5: the tight route is behind a question, and is not there at all when tight spaces are off', () => {
  const s = lay(5), h = hand(s), ask = s.uses.find(u => u.id === 'narrow'); assert.ok(s.gates.every(g => g.shown)); h.choose = () => {}; ask.act(h); assert.ok(s.gates.every(g => g.shown), 'saying no leaves it shut'); assert.ok(!reach(s, HOUSES[5].START).got(21.5, 20.5)); h.choose = (a, b, c, go) => go(); ask.act(h); assert.ok(reach(s, HOUSES[5].START).got(21.5, 20.5) && s.gates.every(g => !g.shown));
  const off = lay(5, { off: ['closed'] }); assert.ok(!off.plan.rooms.some(r => /^narrow/.test(r.id)) && !off.uses.some(u => /^narrow/.test(u.id)) && !off.things.some(t => /^wall/.test(t.id))); for (const r of off.plan.rooms) if (!r.pit && !/way|side|lift|stair|down/.test(r.id)) assert.ok(r.h - (r.low || 0) >= 2.5, `${r.id} is ${r.h} m high`);
});
test('Floor 5: three shutters let the air in, and stay open', () => { const s = lay(5), h = hand(s), end = s.uses.find(u => u.id === 'memory-air'); assert.ok(!end.when()); for (const i of [0, 1, 2]) s.uses.find(u => u.id === `shutter${i}`).act(h); assert.ok(end.when() && s.glad > .4); assert.ok(lay(5, {}, s.memory).uses.find(u => u.id === 'memory-air').when()); assert.ok(s.plan.ground(47, 50) < -1.5); });
test('Floor 6: the pumps bring the water down, and the last one takes two people', () => {
  const s = lay(6), h = hand(s), W = s.water, use = id => s.uses.find(u => u.id === id), run = n => { for (let i = 0; i < n * 20; i++) { W.tick(.05); for (const f of s.each) f(.05, h); } }; h.p = { x: 31, y: 0, z: 24 }; assert.ok(W.depth({ x: 31, z: 24 }) > .4 && W.depth({ x: 31, z: 24 }) < .8, 'never past the waist'); assert.equal(W.depth({ x: 31, z: 8 }), 0); assert.equal(W.depth({ x: 20, z: 40 }), 0, 'the ledge is dry');
  use('pump0').act(h); run(20); const one = W.level; assert.ok(one < -.2); use('pump2').act(h); assert.match(h.stood.at(-1), /two handles/); assert.ok(use('pump2').when()); use('talk-latha').act(h); run(1); use('pump1').act(h); assert.ok(!use('memory-floor').when()); use('pump2').act(h); run(30); assert.equal(W.depth({ x: 31, z: 24 }), 0); assert.ok(use('memory-floor').when()); const again = lay(6, {}, s.memory); assert.ok(again.water.level < -.6 && !again.uses.find(u => u.id === 'pump0').when());
});
test('Floor 6: the drowned stairs are asked for, have two ways out, and there is no water at all when water is off', () => {
  const s = lay(6), h = hand(s), at = () => reach(s, HOUSES[6].START); assert.ok(!at().got(42.5, 63.5)); s.uses.find(u => u.id === 'deep0').act(h); const from = HOUSES[6].START, R = at(); assert.ok(R.got(42.5, 63.5)); for (const x of [37.5, 47.5]) assert.ok(R.nav.path({ x: 42.5, z: 63.5 }, { x, z: 52.5 }) && R.got(x, 54.5)); assert.ok(s.water.under({ x: 42, y: -1.7, z: 66 }) && !s.water.under({ x: 31, y: -.3, z: 24 }) && from);
  const off = lay(6, { off: ['water'] }); assert.equal(off.water, undefined); assert.ok(!off.plan.rooms.some(r => r.wet === 'deep') && !off.uses.some(u => /^deep/.test(u.id)) && !off.beasts.some(b => ['shade', 'drowned'].includes(b.kind)) && !off.loops.some(l => l.name === 'flow')); assert.ok(off.uses.find(u => u.id === 'memory-floor').when());
});
test('the way in always shows the advisory, and it names what the floors are made of', () => { const s = readFileSync(new URL('../game/hollow/ui.js', import.meta.url), 'utf8'), all = HOLLOW_WARNING.paragraphs.join(' '); assert.match(s, /first \? \[\.\.\.HOLLOW_WARNING\.paragraphs\.map/); assert.match(s, /HOLLOW_WARNING\.can\.map/); const words = [null, 'regret', 'distorted faces', 'scarcity', 'loneliness', 'claustrophobic', 'drowning', 'grief', 'creatures']; for (const n of LIFT) if (n) assert.ok(all.includes(words[n]), `floor ${n} is missing from the advisory`); assert.match(all, /ritual violence/); });
test('how a floor stands is one of five things, and never two', () => {
  const memory = { ...blank(), reached: [1, 2, 4], done: ['behind'] }, settings = clean({ skip: [3] }), open = openFloors(memory, settings), at = n => standing(FLOORS[n], { now: 1, open, memory, settings });
  assert.deepEqual([1, 2, 3, 4, 7].map(at), ['here', 'done', 'skipped', 'open', 'locked']);
});
test('everything a floor asks for can be done there with a thing that is really there', () => {
  for (const n of Object.keys(TASKS).map(Number)) { const s = lay(n), src = readFileSync(new URL(`../game/hollow/floor${n}.js`, import.meta.url), 'utf8'); for (const t of TASKS[n]) { assert.ok(s.uses.some(u => u.id === t.use) || s.people.some(p => `talk-${p.id}` === t.use), `floor ${n}: ${t.use}`); assert.ok(src.includes(`'${t.did}'`) || src.includes(`\`${t.did.replace(/\d$|-.*$/, '')}`) || /^(left|felt)-/.test(t.did), `floor ${n}: ${t.did}`); } } assert.equal(TASKS[8].length, 7);
});
test('brightness moves the light both ways and starts in the middle', () => { assert.equal(lightness(clean({})), 1); assert.ok(lightness(clean({ bright: 1 })) > 1.9 && lightness(clean({ bright: 0 })) < .55); assert.equal(clean({}).still, false); });
const PHOBIAS = Object.keys(HOUSES[ANNEX.n].FEARS), fears = (off, seed) => { const settings = clean({ off }), s = new Stage(ANNEX.n, HOUSES[ANNEX.n].plan({ allows: t => !settings.off.includes(t), seed }), { settings, memory: blank() }); HOUSES[ANNEX.n].furnish(s); return s; };
test('The Corridor of Doors: a phobia that is switched off is not built, named, heard or seen, alone or with the rest', () => {
  for (const off of [...PHOBIAS.map(t => [t]), PHOBIAS]) { const s = fears(off, 3); assert.equal(s.plan.slots.length, PHOBIAS.length - off.length); for (const t of off) { assert.ok(!s.plan.rooms.some(r => r.id === t || r.id === `door-${t}`), `${t}: a room`); assert.ok(!s.uses.some(u => u.id.includes(t) || String(typeof u.label === 'function' ? u.label() : u.label).toLowerCase().includes(HOUSES[ANNEX.n].FEARS[t].toLowerCase())), `${t}: a prompt`); assert.ok(!s.beasts.some(b => b.tags?.includes(t)), `${t}: a creature`); assert.ok(!s.swarms.some(q => q.id === t), `${t}: a swarm`); assert.ok(!s.doors[t]); } }
  assert.ok(PHOBIAS.every(t => THEMES[t]), 'each has its own switch');
});
test('The Corridor of Doors: every room asks first, says what is in it, and makes no sound until it is opened', () => {
  const s = fears([], 4), h = hand(s), heard = []; h.ears = { loop: n => heard.push(n) }; assert.equal(s.plan.slots.length, 8);
  for (const S of s.plan.slots) { const id = S.id, ask = s.uses.find(u => u.id === `fear-${id}`), mid = [S.x + Math.sin(S.t) * 1.5, S.z + Math.cos(S.t) * 1.5], got = () => reach(s, HOUSES[ANNEX.n].START).got(...mid); assert.ok(!got(), `${id} starts shut`); let told = ''; h.choose = (a, b) => { told = a + b; }; const n = heard.length; ask.act(h); assert.ok(told.length > 60 && !got() && heard.length === n, `${id}: saying no changes nothing`); h.choose = (a, b, c, go) => go(); ask.act(h); assert.ok(got(), `${id} opens`); assert.equal(heard.length, n + 1); assert.ok(reach(s, { x: mid[0], z: mid[1] }).got(31, 8), `${id} has a way back`); }
});
test('The Corridor of Doors: the doors change places between visits', () => { const at = n => fears([], n).plan.slots.map(S => `${S.id}@${S.x},${S.z}`).join(); assert.equal(at(5), at(5)); assert.ok(new Set([1, 2, 3, 4, 5, 6].map(at)).size >= 5); });
test('The Corridor of Doors: nobody can fall from the walkway, wherever they push', () => {
  for (const seed of [1, 2, 3]) { const s = fears([], seed), S = s.plan.slots.find(q => q.id === 'heights'); s.show(s.doors.heights, false); for (let k = 0; k < 24; k++) { const p = { x: S.x + Math.sin(S.t), y: 0, z: S.z + Math.cos(S.t) }; for (let i = 0; i < 900; i++) { const a = k * .26 + Math.floor(i / 60) * 2.4; const q = slide(p, Math.cos(a) * .15, Math.sin(a) * .15, .28, s.solids, 0); p.x = q.x; p.z = q.z; const r = s.plan.at(p.x, p.z); assert.ok(r && !r.pit, `over the edge at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`); } } }
});
test('The Corridor of Doors: moths leave the lamp when it is turned down, and nothing small ever lands on you', () => {
  const box = { x0: 0, x1: 14, z0: 0, z1: 14, h: 3.2 }, me = { x: 7, y: 0, z: 6 }; assert.ok(new Flock({ kind: 'moth', n: 40, box, lamp: { x: 7, y: 1.9, z: 8 }, seed: 1 }));
  for (const kind of ['moth', 'beetle', 'spider']) { const f = new Flock({ kind, n: 40, box, lamp: { x: 7, y: 1.9, z: 8 }, seed: 1 }); for (let i = 0; i < 1200; i++) { f.update(.05, me, false); } const P = f.list; assert.ok(P?.length === 40, 'swarm keeps its number'); for (const q of P) { assert.ok([q.x, q.y, q.z].every(Number.isFinite)); assert.ok(q.x >= box.x0 - .1 && q.x <= box.x1 + .1 && q.z >= box.z0 - .1 && q.z <= box.z1 + .1, `${kind} left the room`); if (kind !== 'moth' && (q.y || 0) < .3) assert.ok(Math.hypot(q.x - me.x, q.z - me.z) > .3, `${kind} on your shoes`); } }
});

test('no shortcut of the city works while you are inside The Hollow', () => {
  const main = readFileSync(new URL('../game/main.js', import.meta.url), 'utf8'), inside = readFileSync(new URL('../game/hollow/index.js', import.meta.url), 'utf8');
  const held = inside.match(/\['KeyJ'[^\]]*\]/)[0], city = new Set([...main.matchAll(/e\.code === '(Key[A-Z])'/g)].map(m => m[1])); assert.ok(city.size >= 7);
  for (const key of city) assert.ok(held.includes(`'${key}'`), `${key} would open a city panel over The Hollow`);
});
