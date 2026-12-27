// Sitting and lying: the body has to meet the furniture, whatever its height, and get up again the same way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { seated, kindOf, Perch, exitsOf, UNDER } from '../game/anchors.js';
import { ACTIVITIES, choicesAt, drift, feed, lowest, START_NEEDS } from '../game/activities.js';
import { Kit } from '../game/kit.js';
import { buildHome, HOME, DOORS, partAt } from '../game/home.js';

const frames = [{ hip: .93, knee: .49, ankle: .08 }, { hip: .86, knee: .455, ankle: .075 }], kinds = ['chair', 'desk', 'bench', 'stool', 'sofa', 'edge'];
const flat = () => { const k = new Kit(), city = { kit: k, solids: k.solids, floors: k.floors, lamps: [], spots: [], seats: k.seats, boards: {} }; buildHome(city); return city; };

test('on seats from 35 to 60 cm the hips rest on the seat, the feet on the floor and the knees bend', () => {
  for (const f of frames) for (const name of kinds) for (let y = .35; y <= .6; y += .05) {
    const s = seated(f, y, kindOf({ kind: name })), thigh = Math.hypot(s.knee.y - s.hip, s.knee.z), shin = Math.hypot(s.knee.y - s.ankle.y, s.knee.z - s.ankle.z), at = `${name} ${y.toFixed(2)}`;
    assert.ok(Math.abs(s.hip - y - UNDER) < .02, `${at}: hips off the seat by ${s.hip - y - UNDER}`); assert.ok(s.ankle.y >= f.ankle - 1e-6 && s.ankle.y < f.ankle + .06, `${at}: feet at ${s.ankle.y}`);
    assert.ok(Math.abs(thigh - (f.hip - f.knee)) < .02, `${at}: the thigh changes length`); assert.ok(shin <= f.knee - f.ankle + .02, `${at}: the shin is stretched`); assert.ok(s.knee.z > .2, `${at}: the knees are not in front`);
  }
});
test('you walk to the seat, turn, go down, and come back up on your feet beside it', () => {
  const a = { x: 2, z: 3, y: .45, turn: 1, kind: 'chair' }, p = new Perch(a, { x: 3.4, z: 4, turn: 0 }), seen = []; let last = { ...p.at }, jump = 0;
  const go = done => { for (let i = 0; i < 900 && !done(); i++) { p.step(1 / 60); if (seen.at(-1) !== p.phase) seen.push(p.phase); jump = Math.max(jump, Math.hypot(p.at.x - last.x, p.at.z - last.z)); last = { ...p.at }; } };
  go(() => p.settled); assert.ok(p.settled && p.down === 1); assert.ok(Math.hypot(p.at.x - 2, p.at.z - 3) < .02 && Math.cos(p.at.turn - 1) > .998);
  p.leave(exitsOf(a)[0]); go(() => p.phase === 'done'); assert.equal(p.phase, 'done'); assert.equal(p.down, 0); assert.ok(jump < .07, `it jumped ${jump} m in one frame`); for (const s of ['down', 'on', 'up']) assert.ok(seen.includes(s), `never went through ${s}`);
});
test('the flat has four rooms, two doors and every fixture', () => {
  const c = flat(), parts = Object.fromEntries(Object.entries(c.anchors).map(([id, a]) => [id, partAt(a.x, a.z)])); for (const id of ['toilet', 'basin', 'shower']) assert.equal(parts[id], 'bathroom', id); for (const id of ['stove', 'sink', 'fridge', 'water']) assert.equal(parts[id], 'kitchen', id); assert.equal(partAt(c.bed.x, c.bed.z), 'bedroom');
  assert.equal(Object.keys(DOORS).length, 2); assert.ok(c.tv && c.homeDesk?.desk && c.seats.some(s => s.kind === 'sofa')); for (const a of [...Object.values(c.anchors), ...c.seats]) assert.ok(Math.abs(a.x - HOME.x) < HOME.w / 2 && Math.abs(a.z - HOME.z) < HOME.d / 2);
});
test('at the desk you face the desk', () => { const s = flat().homeDesk; assert.ok(Math.sin(s.turn) * (s.desk.x - s.x) + Math.cos(s.turn) * (s.desk.z - s.z) > .25); });
test('every activity ends, and says what it was', () => { const ids = new Set(); for (const a of Object.values(ACTIVITIES)) { assert.ok(a.id && !ids.has(a.id)); ids.add(a.id); assert.ok(a.seconds > 0 && a.seconds <= 60 && a.label && a.done, a.id); } });
test('a meal is cooked before it is eaten', () => { const has = (t, h) => choicesAt(t, h).some(a => a.id === 'eat'); assert.equal(has(['dining'], {}), false); assert.equal(has(['dining'], { meal: 'thali' }), true); });
test('needs drift down, never punish an absence, and never leave 0 to 1', () => {
  const month = drift(START_NEEDS, 30 * 86400); for (const n in month) assert.ok(month[n] >= .3 && month[n] <= 1, `${n} is ${month[n]}`); const day = drift(START_NEEDS, 1800); for (const n in day) assert.ok(day[n] < START_NEEDS[n]); assert.ok(feed({ hunger: .9 }, { hunger: .5 }).hunger === 1); assert.equal(lowest({ ...START_NEEDS, thirst: .05 }), 'thirst'); assert.ok(Object.values(drift({ hunger: NaN, thirst: 9 }, 5)).every(v => v >= 0 && v <= 1));
});
