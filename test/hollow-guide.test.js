// The Little Guide and the jump scares, run by hand on every floor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage } from '../game/hollow/stage.js';
import { ANNEX, FLOORS } from '../game/hollow/floors.js';
import { clean, recall } from '../game/hollow/settings.js';
import { Guide, LINES, LOOKS, haunts } from '../game/hollow/guide.js';
import { Leaps, mayLeap, LAST } from '../game/hollow/leaps.js';
import { lift } from '../game/hollow/lift.js';

const ALL = [...FLOORS.filter(f => f.built).map(f => f.n), ANNEX.n], HOUSES = {}; for (const n of ALL) HOUSES[n] = await import(`../game/hollow/${n === ANNEX.n ? 'fears' : `floor${n}`}.js`);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), seeded = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const floor = n => { const settings = clean({}), s = new Stage(n, HOUSES[n].plan({ allows: () => true }), { settings, memory: recall(null).memory }); HOUSES[n].furnish(s); lift(s, { doors: 1 }); return { s, nav: s.plan.nav(s.solids), P: s.plan }; };
// A player who follows him when he is there, and wanders to the next thing when he is not.
function walk(n, o = {}, secs = 240, each = () => {}) {
  const { s, nav, P } = floor(n), own = haunts(n, { plan: P, nav, water: s.water, queue: s.people.map(q => q.at), groups: s.party?.groups }), uses = s.uses.filter(u => u.id !== 'lift' && u.id !== 'shut'), g = new Guide({ n, places: uses.map(u => ({ x: u.x, z: u.z })), rnd: seeded(11 + n), ...o }), p = { ...HOUSES[n].START, y: 0 }, r = { log: [], says: [], looks: new Set(), pops: [], near: 9, dark: 0, own, stood: [], copied: 0 }; let yaw = 0, ui = 0, path = null, stuck = 0; const dt = .05;
  const world = () => { const fx = Math.sin(yaw), fz = Math.cos(yaw), sees = q => P.sees(p.x, p.z, q.x, q.z), wet = q => s.water ? s.water.depth(q) : 0, lift = { x: 31.55, z: 2.5 }; return { p, yaw, speed: 1.4, haunts: own, sees, nav, wet, room: q => P.at(q.x, q.z)?.id, lift: dist(p, { x: 31, z: 3 }) > 5 && !sees(lift) ? lift : null, looked: q => { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); return d < 26 && (dx * fx + dz * fz) / (d || 1) > .66 && sees(q); } }; };
  for (let i = 0; i < secs / dt; i++) {
    const to = g.here ? g.p : uses[ui % uses.length]; if (i % 8 === 0) path = nav.path(p, to); yaw = Math.atan2(to.x - p.x, to.z - p.z); const q = path?.[0], far = dist(p, to); if (q && far > 2) { const d = dist(q, p), v = Math.min(d, .11); if (d < .12) path.shift(); else { p.x += (q.x - p.x) / d * v; p.z += (q.z - p.z) / d * v; } stuck += dt; } if (!g.here && (far <= 2 || !path?.length || stuck > 25)) { ui++; stuck = 0; } if (g.here) stuck = 0;
    const w = world(), was = g.state, at = { ...g.p }, e = g.update(dt, w); each(g, w, i * dt); r.dark += ((e?.dim || 0) - r.dark) * (1 - Math.exp(-dt * (e?.dim ? 14 : 5))); /* as fast as the lamps really go */ if (e?.say) r.says.push(e.say); if (g.look === 'copy') r.copied++; if (g.act) r.looks.add(g.act.k); if (g.here && was !== 'away') r.near = Math.min(r.near, dist(g.p, p));
    if (g.state !== was) { r.log.push(`${was}>${g.state}`); if (g.state === 'stand') r.stood.push({ ...g.p }); if (was === 'away' && w.looked(g.p)) r.pops.push(`came ${i * dt}`); if (g.state === 'away' && w.looked(at) && r.dark < .85) r.pops.push(`went from ${was} ${i * dt}`); } if (g.here) { assert.ok([g.p.x, g.p.z, g.turn, g.pose.yaw, ...g.pose.mood].every(Number.isFinite)); assert.ok(P.open(g.p.x, g.p.z), `floor ${n}: he is in a wall`); }
  } return { ...r, g };
}
test('he turns up on every floor, moves on, and nobody ever sees him arrive or go', () => { for (const n of ALL) { const r = walk(n); if (process.env.SHOW) console.log(n, r.log.length, r.pops, r.near.toFixed(2), [...r.looks].join(), r.says.length); assert.deepEqual(r.pops, [], `floor ${n}`); assert.ok(r.log.length > 8, `floor ${n}: ${r.log}`); assert.ok(r.says.length > 1, `floor ${n} said ${r.says}`); assert.ok(r.near > .7, `floor ${n}: he came within ${r.near}`); } });
test('he looks back a different way each time, kindly first, and only in ways you allow', () => {
  const order = o => { const got = []; let was = null; walk(3, o, 200, g => { if (g.act && g.act !== was) got.push(g.act.k); was = g.act; }); return got; };
  const all = order({}); assert.equal(all[0], 'kind'); assert.ok(new Set(all).size >= 6, all.join()); all.forEach((k, i) => assert.notEqual(k, all[i - 1])); assert.deepEqual(all.slice(0, 3), LOOKS.slice(0, 3));
  for (const k of order({ blood: false })) assert.ok(!['blood', 'choke'].includes(k)); for (const k of order({ gentle: true })) assert.ok(['kind', 'wave', 'tilt'].includes(k));
  const off = walk(1, { often: 'off' }, 30); assert.equal(off.log.length, 0); assert.ok(walk(1, { often: 'rare' }, 120).log.length < walk(1, {}, 120).log.length);
});
test('he warns you, the lights fail, and he is gone before anything comes', () => {
  let warned = 0; walk(1, {}, 90, (g, w) => { if (!warned && g.state === 'stand' && w.looked(g.p) && g.warn(w)) { warned = 1; const seen = []; for (let i = 0; i < 40 && g.here; i++) { const e = g.update(.05, w); seen.push([e?.dim || 0, e?.say]); } assert.ok(seen.some(q => q[1] && LINES.warn.includes(q[1]))); assert.equal(seen.at(-1)[0], 1); assert.equal(g.here, false); assert.ok(g.wait > 1e6, 'he waits until it is over'); g.after(w); assert.equal(g.state, g.here ? 'beckon' : 'away'); } }); assert.equal(warned, 1);
});
test('jump scares: never in the lobby, never back to back, and none at all when they are switched off', () => {
  assert.equal(mayLeap(clean({ off: ['jumps'] })), false); assert.equal(mayLeap(clean({ level: 0 })), false); assert.equal(mayLeap(clean({ creatures: 'none' })), false); assert.equal(mayLeap(clean({})), true);
  const run = (safe, level = 1) => { const L = new Leaps(clean({ level }), seeded(5)), at = []; for (let t = 0; t < 600; t += .05) if (L.tick(.05, { safe, busy: false }) === 'leap') at.push(t); return at; }; assert.equal(run(true).length, 0); const at = run(false); assert.ok(at.length > 6 && at.length < 24, `${at.length}`); at.forEach((t, i) => i && assert.ok(t - at[i - 1] > 20 + LAST)); assert.ok(run(false, 2).length > at.length);
});
test('on floors 3 to 6 he waits in places of his own, and among the fears he does what you do', () => {
  for (const n of [3, 4, 5, 6]) { const r = walk(n), { s, nav, P } = floor(n); assert.ok(r.own.length > 2, `floor ${n} has ${r.own.length} places`); const mine = r.stood.filter(q => r.own.some(h => dist(h, q) < .1)); assert.ok(mine.length > 1, `floor ${n}: ${mine.length} of ${r.stood.length}`); if (process.env.SHOW) console.log(n, r.own.length, mine.length, r.stood.length); for (const h of r.own) { assert.ok(nav.free(h.x, h.z)); if (n === 6) assert.ok(s.water.depth(h) <= .02 && P.open(h.x, h.z)); } }
  for (const n of [7, ANNEX.n]) assert.ok(walk(n).copied > 20, `floor ${n}`); for (const n of [1, 2, 8]) assert.equal(walk(n, {}, 60).copied, 0);
});
