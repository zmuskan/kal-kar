// Doors are one step that can't be started twice, and on a phone the camera keeps you in the picture in every room.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Passage } from '../game/passage.js';
import { ChaseCamera } from '../game/camera.js';
import { buildCity } from '../game/city.js';
import { ROOMS, roomAt, inside } from '../game/rooms.js';
import { HOME, HOME_IN } from '../game/home.js';
import { slide } from '../game/physics.js';
import { RADIUS } from '../game/player.js';

const city = buildCity(), size = id => (id === 'flat' ? HOME : ROOMS[id]), all = ['flat', ...Object.keys(ROOMS)], arrive = id => (id === 'flat' ? HOME_IN : inside(id));
const fake = () => { const log = [], input = { on: true, held: false, release() { log.push('release'); }, action: { hold: v => { input.held = v; } } }; let lift; const p = new Passage({ input, cover: () => new Promise(r => { lift = r; }), arrive: to => log.push(`at ${to.x}`), open: () => log.push('open') }); return { p, log, input, lift: () => lift() }; };
test('a door is one step: a second tap joins the first, and the controls come back at the end', async () => {
  const { p, log, input, lift } = fake(), a = p.go({ x: 1, z: 0 }, true), b = p.go({ x: 2, z: 0 }, true); assert.equal(a, b); assert.ok(!input.on && input.held); await Promise.resolve(); lift(); await a; assert.deepEqual(log, ['release', 'at 1', 'release', 'open']); assert.ok(input.on && !input.held && !p.now);
  const c = p.go({ x: 3, z: 0 }); await Promise.resolve(); lift(); await c; assert.ok(log.includes('at 3'), 'and the next one works');
});
test('if arriving fails, you still get the controls back', async () => { const { p, input, lift } = fake(); p.arrive = () => { throw new Error('no'); }; const a = p.go({ x: 1, z: 0 }); lift(); await assert.rejects(a); assert.ok(input.on && !input.held && !p.now); });
test('the door behind you is not offered until you take a step', async () => { const { p, lift } = fake(), a = p.go({ x: 0, z: 0 }, true); lift(); await a; const door = { id: 'out-kirana' }; assert.ok(p.behind(door, { x: .1, z: 0 })); assert.ok(!p.behind({ id: 'kirana-till' }, { x: .1, z: 0 })); assert.ok(!p.behind(door, { x: .7, z: 0 })); assert.ok(!p.behind(door, { x: 0, z: 0 }), 'once you have moved it stays offered'); });
test('you arrive inside the right room, clear of the furniture and out of reach of the way out', () => { for (const id of all) { const a = arrive(id), r = size(id), q = slide({ x: a.x, z: a.z }, 0, 0, RADIUS, city.solids), out = city.spots.find(s => s.id === (id === 'flat' ? 'leave' : `out-${id}`)); assert.equal(roomAt(a.x, a.z), id); assert.ok(Math.abs(a.x - r.x) < r.w / 2 && Math.abs(a.z - (r.z || 0)) < r.d / 2, id); assert.ok(Math.hypot(q.x - a.x, q.z - a.z) < .02, `${id}: standing in something`); assert.ok(Math.hypot(out.x - a.x, out.z - a.z) > out.r, `${id}: the way out is in reach`); } });

const camera = () => { const c = { aspect: .46, fov: 62, position: { x: 0, y: 0, z: 0, copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }, addScaledVector(v, s) { this.x += v.x * s; this.y += v.y * s; this.z += v.z * s; return this; }, set() {} }, lookAt() {}, updateProjectionMatrix() {} }; return c; };
const views = function* (id) { const r = size(id); for (let x = r.x - r.w / 2 + .5; x < r.x + r.w / 2 - .4; x += .9) for (let z = -r.d / 2 + .5; z < r.d / 2 - .4; z += .9) { const q = slide({ x, z }, 0, 0, RADIUS, city.solids); if (Math.hypot(q.x - x, q.z - z) > .02 || city.solids.some(b => b.y1 - b.y0 > 2 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)) continue; for (let t = 0; t < 6.2; t += .785) yield [x, z, t]; } };
const look = (keep, x, z, t) => { const c = camera(), k = new ChaseCamera(c, city.solids), P = { p: { x, y: 0, z }, moved: 0, turn: t, body: { group: { visible: true } } }; k.keep = keep; k.yaw = t; k.pitch = .14; for (let i = 0; i < 3; i++) k.update(.03, P, true); return { d: Math.hypot(c.position.x - x, c.position.y - 1.42, c.position.z - z), seen: P.body.group.visible, y: c.position.y, x: c.position.x, z: c.position.z }; };
test('on a phone, wherever you stand and look in any room, the camera is behind you, in the room, and you are in sight', () => { for (const id of all) { const r = size(id); let n = 0; for (const v of views(id)) { const q = look(true, ...v); n++; assert.ok(q.seen && q.d > 1.2, `${id} ${v}: ${q.d.toFixed(2)} m`); assert.ok(q.y < r.h && Math.abs(q.x - r.x) < r.w / 2 && Math.abs(q.z) < r.d / 2, `${id} ${v}: the camera left the room`); } assert.ok(n > 100, `${id}: only ${n} views`); } });
test('on a computer the camera is exactly as it was', () => { const k = new ChaseCamera(camera(), city.solids); assert.equal(k.keep, false); for (const v of [...views('kirana')].slice(0, 80)) { k.keep = false; const P = { p: { x: v[0], y: 0, z: v[1] }, moved: 0, turn: v[2], body: { group: {} } }; k.first = true; k.yaw = v[2]; k.pitch = .14; k.update(.03, P, true); assert.deepEqual(k.bend, [0, 0]); } });
