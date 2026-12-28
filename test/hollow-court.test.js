// The Court behind the great door: what is said, who is there, how they behave, and whether you can walk through all of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DOOR, RITUAL, COURT, Film, clashes, lasts } from '../game/hollow/court/script.js';
import { MORNING } from '../game/hollow/wake.js';
import { avenue, crowds, AVENUE, ground as roadGround } from '../game/hollow/court/avenue.js';
import { hall, gather, HALL, ground as hallGround } from '../game/hollow/court/hall.js';
import { Assembly, FORMS } from '../game/hollow/court/courtiers.js';
import { DEFAULTS, recall } from '../game/hollow/settings.js';
import { slide } from '../game/physics.js';
import { seeded } from '../game/kit.js';
import { readFileSync } from 'node:fs';
import { FLOORS, THRONES } from '../game/hollow/floors.js';
import { NOTES } from '../game/hollow/stories.js';

const run = (film, dt = .1) => { let n = 0; while (!film.over && n++ < 1e5) film.tick(dt); return n * dt; };
const court = () => { const s = new Assembly(seeded(5)); s.at.queen = { ...HALL.queen }; const hooded = gather(s, { n: 1, r: seeded(77) }); return { s, hooded, of: k => s.list.filter(m => m.rank === k) }; };
const settle = (s, secs, you) => { for (let i = 0; i < secs * 20; i++) s.update(.05, you); };

test('the great door, the ritual and the throne play through in order, and end by themselves', () => {
  for (const steps of [DOOR, RITUAL, COURT]) { const seen = []; let ends = 0; const f = new Film(steps, { begin: s => seen.push(s), done: k => { ends++; assert.equal(k, false); } }); const t = run(f); assert.equal(seen.length, steps.length); assert.equal(ends, 1); assert.ok(Math.abs(t - f.length) < 1); for (const s of steps) if (s.say) assert.ok(lasts(s) > s.say.length * .05, `time to read: ${s.say}`); }
});
test('any film can be skipped at any moment, and says so once', () => { for (let at = 0; at < 60; at += 7) { let n = 0; const f = new Film(COURT, { begin() {}, done: k => { n++; assert.equal(k, true); } }); for (let t = 0; t < at; t += .1) f.tick(.1); f.skip(); f.skip(); f.tick(1); assert.equal(n, 1); } });
test('what they say is kept word for word, in order', () => {
  const said = [...DOOR, ...COURT].filter(s => s.say).map(s => `${s.who}: ${s.say}`.replace(/\u2019/g, "'")), order = ["child: Well. You finally made it.", "child: They have been waiting for you.", "child: You kept asking me where we were going.", "child: I told you. Home.", "king: Look at what you have walked through.", "queen: Every floor is a part of a life.", "child: And some by waiting.", "king: Time does not stop because you are afraid.", "queen: Do not mistake their silence for laziness.", "king: But do not mistake endless waiting for living.", "child: Some doors only open when you move.", "queen: Your life is not a performance for the people watching you.", "queen: Nor is it a race against the lives reflected in another person's mirror.", "king: But you can decide whether you take the next step.", "child: And tomorrow is not a place. It is another chance that has to be reached.", "child: You thought I was showing you where you would end up.", "child: But I was showing you what you don't have to stay in.", "king: Remember this place, if you must. But do not build your home here.", "child: Come on. You're going to be late."]; let i = -1; for (const line of order) { const k = said.indexOf(line); assert.ok(k > i, line); i = k; }
});
test('the ritual is stopped before anything happens, and the gentle one never raises the blade', () => {
  const at = k => RITUAL.findIndex(s => s.do === k); assert.ok(at('raise') < at('hand') && at('hand') < at('lower') && at('lower') < at('release')); assert.equal(RITUAL[at('hand')].mood, 'halt'); const f = new Film(RITUAL, { has: { gentle: true }, begin() {}, done() {} }); assert.ok(!f.steps.some(s => s.do === 'raise')); assert.ok(f.steps.some(s => s.do === 'release'));
});
test('the court is a hierarchy of different bodies', () => {
  const { s, of } = court(), kinds = r => new Set(of(r).map(m => m.kind)).size; assert.equal(kinds('counsellor'), 6); assert.equal(kinds('minister'), 10); assert.ok(of('priest').length >= 12 && kinds('priest') >= 5); assert.ok(of('executioner').length >= 4 && of('executioner').length <= 6); assert.ok(of('guard').length >= 2 && of('watch').length >= 8); assert.ok(of('servant').length >= 24); assert.ok(of('crowd').length > 250); assert.ok(Object.keys(FORMS).length >= 30); assert.equal(s.list.filter(m => m.blade).length, 1);
});
test('everybody stops for the King, and turns to the Queen', () => {
  const { s, of } = court(); settle(s, 6, { x: 0, z: 10 }); assert.ok(of('servant').some(m => m.walk > .5)); const seated = of('minister').filter(m => m.seated); assert.ok(seated.every(m => m.low > .8)); s.signal('king'); settle(s, 6); assert.ok(seated.every(m => m.low < .1), 'ministers stand'); assert.ok(s.list.every(m => m.walk < .05), 'nobody walks'); assert.ok(of('guard').every(m => m.bow > .2), 'guards lower their heads'); const was = s.list.map(m => [m.x, m.z]); settle(s, 2); assert.ok(s.list.every((m, i) => m.x === was[i][0] && m.z === was[i][1]));
  s.signal('queen'); settle(s, 6); for (const m of [...of('counsellor'), ...of('minister')]) { const want = Math.atan2(HALL.queen.x - m.x, HALL.queen.z - m.z); let d = (want - m.turn - m.yaw) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; assert.ok(Math.abs(d) < .5, `${m.kind} looks at her`); }
  s.at.child = { x: 2, z: 150 }; s.signal('child'); settle(s, 2); assert.ok(of('counsellor').filter(m => m.arm > .4).length >= 2, 'some are shocked'); assert.ok(s.list.find(m => m.kind === 'mregret').bow > .7, 'one minister lowers their head'); assert.ok(of('priest').some(m => m.bow > .5)); s.signal('court'); settle(s, 8); assert.ok(of('servant').some(m => m.walk > .5), 'life goes on');
});
test('the one on the altar walks away', () => { const { s, hooded } = court(); hooded.route = [{ x: 6, z: 50, y: 0 }, { x: 15, z: 36, y: 0, wait: 1e9 }]; settle(s, 60); assert.ok(Math.hypot(hooded.x - 15, hooded.z - 36) < .1); assert.ok(hooded.y < .05); });

// Walks everywhere a person can walk, in half-metre steps, with the game's own collision.
const flood = (solids, ground, start, box) => { const key = (x, z) => `${Math.round(x * 2)},${Math.round(z * 2)}`, seen = new Set([key(start.x, start.z)]), list = [[start.x, start.z]]; for (let i = 0; i < list.length; i++) { const [x, z] = list[i]; for (const [a, b] of [[.5, 0], [-.5, 0], [0, .5], [0, -.5]]) { const X = x + a, Z = z + b, k = key(X, Z); if (seen.has(k) || X < box[0] || X > box[1] || Z < box[2] || Z > box[3]) continue; const p = slide({ x, z }, a, b, .3, solids, ground(x, z)); if (Math.hypot(p.x - X, p.z - Z) > .06) continue; if (Math.abs(ground(X, Z) - ground(x, z)) > .75) continue; seen.add(k); list.push([X, Z]); } } return (x, z) => seen.has(key(x, z)); };
test('the avenue can be walked from the great door to the palace, and only once the door is open', () => { const a = avenue({ fine: .5 }), B = [-30, 30, -4, 152], shut = flood(a.solids, roadGround, AVENUE.start, B); assert.ok(!shut(0, 30)); const open = flood(a.solids.filter(s => s !== a.shut), roadGround, AVENUE.start, B); for (const [x, z] of [[0, 30], [0, 80], [0, 112], [0, 130], [0, 148]]) assert.ok(open(x, z), `${x},${z}`); assert.ok(!open(20, 60)); });
test('the hall can be walked: aisle, altar, both terraces and the royal stairs, with no way out of the world', () => { const h = hall({ fine: .5 }), ok = flood(h.solids, hallGround, HALL.start, [-60, 60, -8, 200]); for (const [x, z] of [[0, 40], [0, 100], [11, 62], [-11, 62], [40, 30], [-40, 30], [40, 80], [-40, 80], [0, 125], [0, 138]]) assert.ok(ok(x, z), `${x},${z}`); for (const [x, z] of [[0, 62], [0, 160], [23, 31], [52, 80], [-52, 80], [0, -5], [0, 190]]) assert.ok(!ok(x, z), `${x},${z} should be closed`); });
test('the street lines up along the road and nobody stands in it', () => { const s = new Assembly(seeded(1)); crowds(s, { many: 1, r: seeded(77) }); assert.ok(s.list.length > 200); for (const m of s.list) if (!m.route && m.y < 1) assert.ok(Math.abs(m.x) > 4.5, m.kind); });

test('whoever switched off what the Court is made of is offered the way round', () => { assert.deepEqual(clashes(DEFAULTS), []); for (const k of ['giants', 'eyes', 'dolls', 'unknown']) assert.equal(clashes({ ...DEFAULTS, off: [k] }).length, 1, k); assert.equal(clashes({ ...DEFAULTS, creatures: 'none' }).length, 1); assert.equal(clashes({ ...DEFAULTS, guide: 'off' }).length, 1); assert.ok(!MORNING(false).some(s => s.cam === 'boy')); assert.ok(MORNING(true).some(s => s.do === 'jump')); });
test('having seen the ending is remembered, and can be forgotten', () => { const box = {}, store = { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = v; } }; let k = recall(store); assert.equal(k.memory.ending, 0); k.memory.ending = 1; k.save(); k = recall(store); assert.equal(k.memory.ending, 1); k.forget(); assert.equal(recall(store).memory.ending, 0); });
test('the lift has a button for the King and the Queen from the very first visit', () => {
  const at = readFileSync(new URL('../game/hollow/ui.js', import.meta.url), 'utf8'), all = readFileSync(new URL('../game/hollow/index.js', import.meta.url), 'utf8'); assert.equal(THRONES.name, 'The King and the Queen'); assert.ok(!FLOORS.some(f => f.id === THRONES.id), 'it is not a ninth floor');
  const row = at.split('\n').find(l => l.includes("className: 'thrones'")); assert.ok(row && !row.includes('disabled'), 'never shut'); assert.match(all, /n === THRONES\.id\) this\.court\(false, true\)/);
  assert.match(NOTES.thrones[1], /stopped before anyone is hurt/); assert.match(NOTES.thrones[1], /skip any scene/); assert.match(NOTES.gate, /the lift goes there too/);
});
