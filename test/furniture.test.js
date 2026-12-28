// The furniture: every file is what the manifest says, everything has a source and a free licence, and a room is whole with or without its models.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import * as THREE from 'three';
import { Furnishing, FURNITURE } from '../game/models.js';
import { Kit } from '../game/kit.js';
import { buildCity } from '../game/city.js';
import { listFiles } from '../scripts/build.js';

const ROOT = new URL('../', import.meta.url), at = f => new URL(`public/game/assets/${f}`, ROOT), json = f => JSON.parse(readFileSync(new URL(f, ROOT))), list = json('public/game/assets/manifest.json').assets.filter(a => a.type === 'interior'), city = buildCity();

test('every piece is there in both versions, with its pictures, author, source and licence', () => {
  assert.deepEqual(list.map(a => a.id.slice(9)).sort(), [...FURNITURE].sort()); const said = json('assets/licenses.json').assets, used = new Set();
  for (const a of list) { const l = said.find(s => s.source === a.source); assert.ok(l, a.id); assert.equal(l.licence, 'CC0 1.0'); assert.equal(l.author, a.author); assert.match(a.source, /^https:\/\/polyhaven\.com\/a\/\w+$/); assert.ok(l.title && l.changes && l.commercialUse && l.redistribution);
    for (const q of ['full', 'lite']) { const b = readFileSync(at(a[q].path)), g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))); assert.equal(b.length, a[q].bytes, a.id); assert.equal(b.readUInt32LE(8), b.length); assert.deepEqual(g.extensionsRequired, ['KHR_mesh_quantization']); assert.deepEqual((g.images || []).map(i => `interiors/${i.uri}`).sort(), [...a[q].dependencies].sort()); for (const f of [a[q].path, ...a[q].dependencies]) { assert.ok(existsSync(at(f)), f); used.add(f.slice(10)); } }
    assert.ok(a.lite.triangles <= a.full.triangles && a.full.triangles <= 5000, a.id); }
  assert.deepEqual(readdirSync(at('interiors/')).sort(), [...used].sort());
});
test('all of it together stays under four megabytes, and the offline copy has every file', () => {
  const files = readdirSync(at('interiors/')), size = files.reduce((n, f) => n + readFileSync(at(`interiors/${f}`)).length, 0); assert.ok(size < 4e6, `${size}`); assert.ok(files.filter(f => f.includes('-lite')).reduce((n, f) => n + readFileSync(at(`interiors/${f}`)).length, 0) < 1e6);
  if (existsSync(at('../game.js'))) { const kept = listFiles([]).map(f => f[0]); for (const f of files) assert.ok(kept.includes(`assets/interiors/${f}`), f); }
});
test('every seat indoors has a chair or a sofa under it, at the height people sit', () => {
  const size = Object.fromEntries(list.map(a => [a.id.slice(9), a.full.size])), top = { sofa: .4, dining_chair: .45, school_chair: .503, plastic_chair: .444 }, p = new THREE.Vector3(), s = new THREE.Vector3(), q = new THREE.Quaternion();
  const seats = city.seats.filter(c => c.zone?.startsWith('room')); assert.ok(seats.length > 40);
  for (const seat of seats) { const under = city.kit.pieces.filter(k => top[k.kind]).find(k => { k.m.decompose(p, q, s); return Math.hypot(p.x - seat.x, p.z - seat.z) < size[k.kind][0] * s.x / 2 + .02 && Math.abs(top[k.kind] * s.y - seat.y) < .035; }); assert.ok(under, `${seat.zone} ${seat.x.toFixed(1)}, ${seat.z.toFixed(1)} at ${seat.y}`); }
});
test('everything that is placed is a kind there is, stands in a room, and has something to draw without its model', () => {
  for (const p of city.kit.pieces) { assert.ok(FURNITURE.includes(p.kind), p.kind); assert.match(p.zone, /^room(-\w+)?$/); assert.equal(typeof p.draw, 'function'); assert.ok(p.m.elements.every(Number.isFinite)); assert.ok(p.m.determinant() > 0); }
});

const setup = loadAsync => { const scene = new THREE.Scene(), meshes = [], drawn = []; return { scene, meshes, drawn, f: new Furnishing(city.kit.pieces, { scene, meshes, quality: 'low', loader: { loadAsync }, visible: z => z === 'room', draw: (zone, l) => { drawn.push(...l); const k = new Kit(); k.zone = zone; for (const p of l) { k.m.copy(p.at); p.draw(k); } return k.build(new Proxy({}, { get: () => new THREE.MeshBasicMaterial() }), scene); } }) }; };
test('a room draws each kind once, fetches each file once, and shows only when you are in it', async () => {
  const asked = [], s = setup(async f => { asked.push(f); const scene = new THREE.Group(); for (let i = 0; i < 6; i++) scene.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial())); return { scene }; });
  await Promise.all([s.f.room('room'), s.f.room('room')]); const before = s.meshes.length; await s.f.room('room'); assert.equal(s.meshes.length, before); await s.f.room('room-dhaba'); assert.equal(new Set(asked).size, asked.length); assert.ok(asked.every(f => f.includes('-lite_')));
  assert.ok(s.meshes.filter(m => m.name.startsWith('room|')).every(m => m.visible)); assert.ok(s.meshes.filter(m => m.name.startsWith('room-dhaba|')).every(m => !m.visible)); assert.equal(s.meshes.find(m => m.name === 'room-dhaba|furniture plastic_chair').count, 8); assert.equal(s.drawn.length, 0);
});
test('when no model can be had, every piece is drawn the old way and the console says so', async () => {
  const was = console.error; let said = 0; console.error = () => { said++; }; try { const s = setup(async () => { throw new Error('offline'); }); await s.f.all(); assert.equal(s.drawn.length, city.kit.pieces.length); assert.ok(said > 0 && said <= FURNITURE.length); assert.ok(s.meshes.length > 10); } finally { console.error = was; }
});
