// Floor 8: seven things left undone, one great door, and always a way out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage } from '../game/hollow/stage.js';
import { clean, recall, THEMES } from '../game/hollow/settings.js';
import { lift } from '../game/hollow/lift.js';
import { Creature } from '../game/hollow/creatures.js';
import * as F8 from '../game/hollow/floor8.js';

const lay = (set = {}, memory = recall(null).memory) => { const settings = clean(set), s = new Stage(8, F8.plan({ allows: t => !settings.off.includes(t) }), { settings, memory }); F8.furnish(s); lift(s, { doors: 1 }); return s; };
const hand = s => ({ court() { this.went = (this.went || 0) + 1; }, stage: s, n: 8, t: 0, p: { x: 31, y: 0, z: 8 }, notes: [], fx() {}, choose(a, b, c, go) { go(); }, say(t) { this.notes.push(t); }, note(...a) { this.notes.push(a.join(' ')); }, done(id) { if (!s.memory.done.includes(id)) s.memory.done.push(id); }, collect(id) { s.memory.memories.push(id); }, leave() { this.left = true; }, visit(n) { this.to = n; }, slip(at) { this.at = at; }, words: { caption() {} } });
const find = (s, id) => { const u = s.uses.find(q => q.id === id); assert.ok(u, id); return u; };
const reached = (s, u, from = F8.START) => { const p = s.plan.nav(s.solids).path(from, u); return !!p && Math.hypot(p.at(-1).x - u.x, p.at(-1).z - u.z) < u.r; };

test('each of the seven takes one chain off the great door, in any order, and it is remembered', () => {
  for (const order of [F8.LEFT, [...F8.LEFT].reverse()]) { const s = lay(), h = hand(s), gate = find(s, 'gate'); for (const [i, id] of order.entries()) { gate.act(h); assert.match(h.notes.at(-1), i === 6 ? /One chain/ : /chains are/); const u = find(s, `left-${id}`); assert.ok(reached(s, u), `${id} out of reach`); u.act(h); u.act(h); assert.equal(s.memory.done.filter(q => q.startsWith('left-')).length, i + 1); } gate.act(h); assert.equal(h.went, 1, 'the great door opens on the ending'); const again = lay({}, s.memory), h2 = hand(again); find(again, 'gate').act(h2); assert.equal(h2.went, 1); }
});
test('every place has a way back to the lift, whatever is switched off', () => {
  for (const off of [[], ['heights'], ['closed', 'water', 'slime'], Object.keys(THEMES)]) { const s = lay({ off }), nav = s.plan.nav(s.solids); for (const r of s.plan.rooms) { if (r.pit || r.id === 'up') continue; const from = nav.near((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, 6); assert.ok(from && nav.path(from, { x: 31, z: 4 }), `${r.id} is cut off without ${off}`); } for (const u of s.uses) if (u.id !== 'shut') assert.ok(reached(s, u), `${u.id} without ${off}`); }
});
test('the Door Eater always leaves one of the two ways open, and never moves while you are near or looking', () => {
  const s = lay(), h = hand(s), ways = () => { const nav = s.plan.nav(s.solids); return [23, 31].map(z => { const a = nav.near(19, z, 1), b = nav.near(15, z, 1), p = a && b && nav.path(a, b); return !!p && p.length < 40 && p.every(q => q.x < 20.5 && Math.abs(q.z - z) < 3); }); }; let looks = false, moves = 0, last = ways().join(); assert.equal(ways().filter(Boolean).length, 1); h.world = () => ({ looked: () => looks }); h.nav = s.plan.nav(s.solids); h.beasts = [];
  const run = secs => { for (let i = 0; i < secs * 5; i++) for (const f of s.each) f(.2, h); const now = ways().join(); if (now !== last) moves++; last = now; assert.equal(ways().filter(Boolean).length, 1); }; h.p = { x: 17, y: 4, z: 23 }; run(40); assert.equal(moves, 0, 'near'); h.p = { x: 30, y: 0, z: 48 }; looks = true; run(40); assert.equal(moves, 0, 'watched'); looks = false; run(12); assert.equal(moves, 1); assert.ok(reached(s, find(s, 'left-glass'))); run(30); assert.equal(moves, 2);
});
test('what is switched off is not there', () => {
  const s = lay({ off: ['eyes', 'slime', 'selves', 'water', 'giants', 'dolls'] }); assert.equal(s.eyes.length, 0); assert.equal(s.drips.length, 0); assert.equal(s.water, null); assert.ok(!s.plan.rooms.some(r => r.floor === 'ooze' || r.wet)); assert.ok(!s.beasts.some(b => ['twin', 'bent', 'choir', 'collector', 'above', 'clockless'].includes(b.kind)), s.beasts.map(b => b.kind).join()); assert.ok(s.glass.flatMap(g => g.panels).every(q => q.mode === 'true')); assert.equal(lay({ creatures: 'none' }).beasts.length, 0); assert.ok(new Set(lay().beasts.map(b => b.kind)).size >= 13);
});
test('pulling the plug lets the water down and sends the choir home', () => { const s = lay(), h = hand(s); h.beasts = s.beasts.filter(b => b.kind === 'choir').map(b => ({ c: new Creature('choir', b.homes?.[0] || { x: 3, z: 39 }, {}) })); assert.ok(h.beasts.length); find(s, 'left-water').act(h); assert.ok(s.water.want < -.5); assert.ok(h.beasts.every(b => b.c.state === 'gone' || b.c.hidden || b.c.state === 'away'), h.beasts[0]?.c.state); assert.ok(!lay({}, s.memory).beasts.some(b => b.kind === 'choir')); });
test('the doors you have been through before put you down on real floor', () => { for (const off of [[], ['heights']]) { const s = lay({ off }), h = hand(s), nav = s.plan.nav(s.solids); for (const id of ['back0', 'back1']) { find(s, id).act(h); assert.ok(nav.path(h.at, { x: 31, z: 4 }), id); } } });
