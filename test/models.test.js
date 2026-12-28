// The models from Blender: the files are what the manifest says, they fit the vehicles the traffic was measured for, and they are looked after once loaded.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import * as THREE from 'three';
import { Models, VEHICLES, NEAR, closeUp, joined } from '../game/models.js';
import { buildCity } from '../game/city.js';
import { listFiles } from '../scripts/build.js';

const ROOT = new URL('../', import.meta.url), at = f => new URL(`public/game/assets/${f}`, ROOT), manifest = JSON.parse(readFileSync(at('manifest.json'))), vehicles = manifest.assets.filter(a => a.type === 'vehicle');
const glb = f => { const b = readFileSync(at(f)); assert.equal(b.toString('latin1', 0, 4), 'glTF'); assert.equal(b.readUInt32LE(8), b.length); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))); };

test('every model in the manifest is there, is the size it says, and has a source and a licence', () => {
  assert.deepEqual(vehicles.map(a => a.id.slice(8, -3)).sort(), Object.keys(VEHICLES).sort()); const said = JSON.parse(readFileSync(new URL('assets/licenses.json', ROOT))).assets.flatMap(a => a.files).join();
  for (const a of vehicles) { assert.equal(readFileSync(at(a.path)).length, a.bytes, a.id); assert.ok(existsSync(new URL(a.blend, ROOT)), a.blend); assert.ok(existsSync(new URL(a.source, ROOT))); for (const d of a.dependencies) assert.ok(existsSync(at(d)), d); assert.ok(said.includes('assets/vehicles/*.glb')); }
  assert.deepEqual(readdirSync(at('vehicles/')).filter(f => f.endsWith('.glb')).sort(), vehicles.map(a => a.path.split('/')[1]).sort()); assert.ok(vehicles.reduce((n, a) => n + a.bytes, 0) < 4e6);
});
test('each has a body, wheels that can turn, a light version, and only the shared materials', () => {
  for (const a of vehicles) {
    const g = glb(a.path), names = g.nodes.map(n => n.name), bike = a.nodes.includes('wheel_f') && a.nodes.includes('wheel_r'), auto = a.id.includes('auto'); for (const n of ['body', 'far', ...(bike ? ['steer', 'stand', 'wheel_f', 'wheel_r'] : auto ? ['steer', 'wheel_f', 'wheel_rl', 'wheel_rr'] : ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'])]) assert.ok(names.includes(n), `${a.id} has no ${n}`);
    assert.ok(g.materials.every(m => ['paint', 'sheet', 'glass', 'front', 'rear'].includes(m.name))); assert.ok(a.triangles.far < a.triangles.near / 5, a.id); assert.ok(a.triangles.near < 30000, a.id); for (const i of g.images) assert.match(i.uri, /^vehicle_sheet_\w+_v001\.webp$/);
    for (const m of g.meshes) for (const p of m.primitives) { const q = g.accessors[p.attributes.POSITION]; assert.ok([...q.min, ...q.max].every(Number.isFinite)); for (const k of ['NORMAL', 'TEXCOORD_0', 'COLOR_0']) assert.ok(k in p.attributes, `${m.name} has no ${k}`); }
  }
});
test('they fit the room the traffic gives them', () => {
  const room = { auto: [1.3, .7], scooter: [.9, .35], motorcycle: [1.1, .4], hatchback: [1.93, .83], sedan: [1.93, .83], van: [1.93, .83] };
  for (const a of vehicles) { const [len, wide] = room[a.id.slice(8, -3)]; assert.ok(Math.abs(a.size[2] / 2 - len) < .13, `${a.id} is ${a.size[2]} m long`); assert.ok(a.size[0] / 2 < wide + .09, `${a.id} is ${a.size[0]} m wide with its mirrors`); }
});
test('a parked vehicle takes up its space without its model, and the offline copy has every file', () => {
  const { kit, solids } = buildCity(), kinds = kit.vehicles.map(v => v.kind); assert.equal(kit.vehicles.length, 18); for (const k of ['auto', 'scooter', 'motorcycle', 'hatchback', 'sedan']) assert.ok(kinds.includes(k), k);
  for (const v of kit.vehicles) { const p = new THREE.Vector3().setFromMatrixPosition(v.m); assert.ok(solids.some(s => p.x > s.x0 && p.x < s.x1 && p.z > s.z0 && p.z < s.z1), `${v.kind} at ${p.x}, ${p.z}`); assert.equal(typeof v.draw, 'function'); }
  if (existsSync(at('../game.js'))) { const kept = listFiles([]).map(f => f[0]); for (const a of vehicles) for (const f of [a.path, ...a.dependencies]) assert.ok(kept.includes(`assets/${f}`), f); }
});

const fake = () => { let asked = 0; const loader = { loadAsync: async () => { asked++; const scene = new THREE.Group(), root = new THREE.Group(), box = (name, mat, at = [0, 0, 0]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ name: mat })); m.name = name; m.position.set(...at); return m; }; root.add(box('body', 'paint'), box('wheel_f', 'sheet', [0, .3, .8]), box('wheel_r', 'sheet', [0, .3, -.6]), box('tail', 'rear'), box('lamp', 'front'), box('far', 'paint')); scene.add(root); return { scene }; } }; return { loader, asked: () => asked }; };
test('a file is fetched once, colours do not leak between copies, and wheels turn with the road', async () => {
  const f = fake(), m = new Models({ quality: 'standard', loader: f.loader }), a = m.drive('scooter', '#ff0000'), b = m.drive('scooter', '#0000ff'); assert.equal(await a.done, true); await b.done; await m.park('scooter', '#ff0000', new THREE.Matrix4().setPosition(5, 0, 0)); assert.equal(f.asked(), 1);
  const body = q => q.group.getObjectByName('body').material; assert.notEqual(body(a), body(b)); assert.equal(body(a).color.getHexString(), 'ff0000'); assert.equal(m.paints.size, 2); assert.equal(a.wheels[0].geometry, b.wheels[0].geometry);
  a.move(.1, 2.4, 0, {}); assert.ok(Math.abs(a.wheels[0].rotation.x - 1) < 1e-9); assert.ok(!b.wheels[0].rotation.x); a.move(.1, 2, 0, { braking: true }); assert.equal(a.tails[0].material.name, 'brake'); assert.equal(b.tails[0].material.name, 'rear'); a.move(.1, 0, 0, { parked: true }); assert.equal(a.tails[0].material.name, 'rear-off');
  a.move(.1, 4, .5, {}); assert.ok(a.tilt < 0, 'a scooter leans into a left turn'); m.update({ x: 60, y: 1, z: 0 }); assert.equal(a.near.visible, false); assert.equal(a.far.visible, true); m.update({ x: 5, y: 1, z: 0 }); assert.equal(a.near.visible, true); m.dispose(); assert.equal(m.placed.length, 0);
});
test('a model that cannot be had is reported, and never leaves a hole without saying so', async () => { const was = console.error; let said = ''; console.error = t => { said = t; }; try { const m = new Models({ loader: { loadAsync: async () => { throw new Error('offline'); } } }), a = m.drive('auto'); assert.equal(await a.done, false); assert.equal(await m.park('auto', '#fff', new THREE.Matrix4()), null); assert.match(said, /auto/); assert.deepEqual(m.count().failed, ['auto']); } finally { console.error = was; } });
test('the change between versions has slack in it, and lighter pictures change sooner', () => { assert.ok(NEAR.low < NEAR.standard && NEAR.standard < NEAR.high); assert.equal(closeUp(true, 16, 15), true); assert.equal(closeUp(false, 14, 15), false); assert.equal(closeUp(true, 17, 15), false); });
test('joining keeps every triangle', () => { const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ name: 'paint' }); for (const x of [0, 2]) { const m = new THREE.Mesh(new THREE.BoxGeometry(), mat); m.position.x = x; g.add(m); } const [[n, q]] = joined(g); assert.equal(n, 'paint'); assert.equal(q.index.count, 72); q.computeBoundingBox(); assert.equal(q.boundingBox.max.x, 2.5); });
