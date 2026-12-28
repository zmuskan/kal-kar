// Weight, footing and the staging of the scares: what can be checked without a picture.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Sway, Beast } from '../game/hollow/beasts.js';
import { Leap, ACTS, ORDER, LAST } from '../game/hollow/leaps.js';
import { MORNING, WINDOW } from '../game/hollow/wake.js';

test('a body leans back when it sets off, pitches on when it stops, and settles', () => {
  const s = new Sway(), c = { p: { x: 0, z: 0 }, turn: 0 }; let back = 0, on = 0; const run = (v, secs, see) => { for (let t = 0; t < secs; t += .02) { c.p.z += v * .02; s.step(.02, c, false); see?.(s.z); } };
  run(0, .3); run(2, 1, z => { back = Math.min(back, z); }); run(2, 2); assert.ok(Math.abs(s.z) < .02, `still swinging: ${s.z}`); run(0, 1, z => { on = Math.max(on, z); }); run(0, 2);
  assert.ok(back < -.03 && back > -.5, `${back}`); assert.ok(on > .03 && on < .5, `${on}`); assert.ok(Math.abs(s.z) < .01); run(0, .02); c.p.z += 30; s.step(.02, c, false); assert.equal(s.z, 0, 'being moved across the room is not a lurch');
  c.p.z += .1; s.step(.02, c, true); assert.equal(s.z, 0, 'and with less movement there is none of it');
});
test('a foot that is on the ground stays where it was put, walking and standing', () => {
  const b = new Beast('watcher', { detail: .3 }), c = { p: { x: 0, y: 0, z: 0 }, turn: 0, shown: 1, moved: 0, look: 0, kind: 'watcher' }, at = s => { b.group.updateMatrixWorld(true); return b.B[`foot${s}`].getWorldPosition(new THREE.Vector3()); };
  for (let i = 0; i < 120; i++) b.update(.02, c, false); const still = at('L'); let most = 0; for (let i = 0; i < 400; i++) { b.update(.02, c, false); most = Math.max(most, at('L').distanceTo(still)); } assert.ok(most < .02, `standing foot slid ${most.toFixed(3)} m`);
  c.moved = 1.1; for (let i = 0; i < 150; i++) { c.p.z += .022; b.update(.02, c, false); } let slid = 0, n = 0, was = null; for (let i = 0; i < 300; i++) { c.p.z += .022; b.update(.02, c, false); const p = at('L'), down = b.p % 1 < .6 && b.p > .04; if (down && was) { slid += Math.abs(p.z - was.z); n++; } was = down ? p : null; } assert.ok(slid / n < .006, `walking foot slid ${(slid / n * 1000).toFixed(1)} mm a frame out of 22`);
});
test('no scare is simply there: each is seen first, waits, arrives once, and goes', () => {
  assert.equal(new Set(ORDER).size, 3); const L = new Leap({ high: false }); L.live = true; L.head.add(new THREE.Object3D());
  for (const act of ORDER) { L.act = act; L.side = 1; L.which = 0; L.lean = 0; L.camera.aspect = 1.7; const { hit } = ACTS[act]; assert.ok(hit > 1 && hit < LAST - 1); L.pose(hit - .05); const far = -L.head.position.z; L.pose(hit + .3); const near = -L.head.position.z; assert.ok(far > near + .2, `${act}: ${far} then ${near}`); assert.ok(near > 1.2, `${act} came through the glass`); L.pose(LAST); assert.ok(L.U.uGone.value >= 1); for (const v of [...L.head.position, ...L.head.rotation]) assert.ok(typeof v === 'string' || Number.isFinite(v)); }
  const C = new Leap({ high: false, calm: true }); C.live = true; C.side = 1; C.which = 0; C.lean = 0; C.pose(0); const z = C.head.position.z; C.pose(1); assert.ok(Math.abs(C.head.position.z - z) < .13, 'with less movement nothing rushes'); assert.equal(C.hit, 0); L.dispose(); C.dispose();
});
test('the morning: he climbs, looks back, leaps, and is gone before the window is shown empty; nobody has to see him', () => {
  const does = MORNING('full').map(s => s.do).filter(Boolean); assert.deepEqual(does, ['open', 'wake', 'turn', 'smile', 'climb', 'glance', 'jump', 'gone', 'up']); assert.deepEqual(MORNING(false).map(s => s.do).filter(Boolean), ['open', 'wake', 'gone', 'up']); assert.ok(WINDOW.y0 > .5);
});
