// Floor 7: eight emotions, each with one thing to do, and nothing you have switched off.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage } from '../game/hollow/stage.js';
import { clean, recall } from '../game/hollow/settings.js';
import { lift } from '../game/hollow/lift.js';
import { Creature } from '../game/hollow/creatures.js';
import * as F7 from '../game/hollow/floor7.js';
import { readFileSync } from 'node:fs';

const lay = (set = {}, memory = recall(null).memory) => { const settings = clean(set), s = new Stage(7, F7.plan({ allows: t => !settings.off.includes(t) }), { settings, memory }); F7.furnish(s); lift(s, { doors: 1 }); return s; };
const hand = s => ({ stage: s, n: 7, t: 0, p: { x: 31, y: 0, z: 8 }, notes: [], fx() {}, choose(a, b, c, go) { this.asked = [a, b, c]; go(); }, say(t) { this.notes.push(t); }, note(...a) { this.notes.push(a.join(' ')); }, done(id) { s.memory.done.push(id); }, collect(id) { s.memory.memories.push(id); }, leave() { this.left = true; }, visit(n) { this.to = n; }, words: { caption() {} } });
const use = (s, h, id) => { const u = s.uses.find(q => q.id === id); assert.ok(u, id); assert.ok(!u.when || u.when(), `${id} is not ready`); u.act(h); };
const reached = (s, u) => { const nav = s.plan.nav(s.solids), p = nav.path(F7.START, u); return !!p && Math.hypot(p.at(-1).x - u.x, p.at(-1).z - u.z) < u.r; };
const DO = { jealousy: ['rival0', 'rival1', 'rival2', 'rival3', 'rival4', 'cup'], envy: ['mine', 'mine', 'mine'], grief: ['leftlight'], regret: ['other0', 'other2', 'other4', 'letter'], shame: ['bow'], rejection: ['suitcase'], anger: ['valve0', 'valve1', 'valve2'], dread: ['open8', 'nothing'] };
test('each emotion can be let go in any order, and only then does the knot open', () => {
  for (const order of [F7.FELT, [...F7.FELT].reverse()]) { const s = lay(), h = hand(s), key = s.uses.find(u => u.id === 'memory-heart'); for (const id of order) { assert.ok(!key.when(), `open before ${id}`); for (const q of DO[id]) { assert.ok(reached(s, s.uses.find(u => u.id === q)), `${q} out of reach`); use(s, h, q); } assert.ok(s.memory.done.includes(`felt-${id}`), id); } assert.ok(key.when()); assert.ok(reached(s, key)); const again = lay({}, s.memory); assert.ok(again.uses.find(u => u.id === 'memory-heart').when()); }
});
test('there is a way out of every territory without doing anything at all', () => { const s = lay(), nav = s.plan.nav(s.solids); for (const r of s.plan.rooms) { if (r.id === 'up' && s.uses.some(u => u.id === 'shut')) continue; if (r.pit || ['track', 'far', 'before', 'beforedoor'].includes(r.id)) continue; const from = nav.near((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, 5); assert.ok(from && nav.path(from, { x: 31, z: 4 }), `${r.id} has no way to the lift`); } const h = hand(s); use(s, h, 'leave7'); assert.ok(h.left); use(s, h, 'doors9'); assert.equal(h.to, 9); });
test('blood, eyes, sticky floors, dummies, reflections and creatures all stay away when they are switched off', () => {
  const parts = s => [...s.k.parts.keys(), ...s.layers.flatMap(l => [...l.k.parts.keys()])]; const s = lay({ off: ['blood', 'eyes', 'slime', 'selves', 'dolls'] }); assert.equal(s.eyes.length, 0); assert.equal(s.stares, false); assert.equal(s.drips.length, 0); assert.ok(!s.plan.rooms.some(r => r.floor === 'ooze')); assert.ok(!s.beasts.some(b => ['almost', 'clockless'].includes(b.kind))); assert.ok(s.glass.flatMap(g => g.panels).every(q => q.mode === 'true')); assert.ok(parts(s).length); assert.ok(lay().eyes.length > 40); assert.equal(lay({ creatures: 'none' }).beasts.length, 0); assert.equal(lay({ creatures: 'none' }).heads.length, 0);
});
test('eight different walls, five different beds', () => { const P = lay().plan, look = id => { const r = P.rooms.find(q => q.id === id); return `${r.wall}|${r.goo}`; }; assert.equal(new Set(['heart', 'jealousy', 'envy', 'griefroom', 'regret', 'shame', 'station', 'anger', 'dread1', 'or0', 'or1', 'or2', 'or3', 'or4'].map(look)).size, 14); });
test('the Almost walks where you walked, later, and never into you', () => { const c = new Creature('almost', { x: 18, z: 77.5 }, { late2: 2 }), w = { p: { x: 10, z: 77 }, sees: () => true, looked: () => true, nav: null, speed: 1, noise: 0 }, past = []; for (let i = 0; i < 400; i++) { w.p.x = 10 + 8 * Math.sin(i * .02); past.push(w.p.x); c.update(.05, w); if (i > 60 && c.state === 'walk') assert.ok(Math.abs(c.p.x - past[Math.max(0, i - 40)]) < .5, `${c.p.x} ${past[i - 40]}`); assert.ok(Number.isFinite(c.p.x)); } });
test('nothing on the floor tells you that you are worth less', () => { const s = readFileSync(new URL('../game/hollow/stories.js', import.meta.url), 'utf8') + readFileSync(new URL('../game/hollow/guide.js', import.meta.url), 'utf8') + readFileSync(new URL('../game/hollow/floor7.js', import.meta.url), 'utf8'); assert.doesNotMatch(s, /worthless|you are lazy|you.re lazy|you are ugly|you deserve|pathetic|you are a failure/i); });
