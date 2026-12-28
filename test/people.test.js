// The people: every choice has its models and pictures, every slider reaches a shape that exists, clothes follow the body, and everything has a licence.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { HAIR, TOPS, BOTTOMS, SHOES, EXTRAS, SHAPE, FEATURES, cleanLook, PLAYER, ZOYA } from '../game/looks.js';
import * as W from '../game/people/wardrobe.js';
import { readGLB } from '../game/people/glb.js';
import { model, have, readWith } from '../game/people/library.js';
import { PEOPLE, FACES, prepare, check, weightsOf, pointsFor } from '../game/people/shape.js';
import { rigFor, FINGERS } from '../game/people/rig.js';
import { fit } from '../game/people/cloth.js';
import { used } from '../scripts/assets/used.js';

const ROOT = new URL('../', import.meta.url), at = f => new URL(`public/game/assets/${f}`, ROOT), json = f => JSON.parse(readFileSync(new URL(f, ROOT)));
readWith(async f => { const b = readFileSync(at(f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); });
await model(PEOPLE).ready.then(prepare); const m = have(PEOPLE), body = (look, build) => pointsFor(m, weightsOf(cleanLook(look), build, 0));
const height = P => { let lo = 9, hi = -9; for (let i = 0; i < 13380; i++) { lo = Math.min(lo, P[i * 3 + 1]); hi = Math.max(hi, P[i * 3 + 1]); } return hi - lo; };

test('every choice in the creator has a model, or is one of the clipped cuts drawn on the skin', () => {
  for (const [names, all] of [[TOPS, W.TOPS], [BOTTOMS, W.BOTTOMS], [SHOES, W.SHOES], [EXTRAS, W.EXTRA]]) for (const n of names) assert.ok(all[n]?.file, n);
  for (const n of HAIR) assert.ok(W.HAIRS[n]?.file || ['buzz', 'shaved'].includes(n), n);
});
test('every file they need is there, and no file is there for nothing', () => {
  const { files, pics } = used(); for (const f of files) assert.ok(existsSync(at(f)), f); for (const p of pics) assert.ok(existsSync(at(`textures/${p}.webp`)), p);
  for (const f of readdirSync(at('textures/'))) assert.ok(pics.has(f.replace('.webp', '')), f); for (const d of ['clothing', 'hair', 'face', 'accessories', 'characters']) for (const f of readdirSync(at(d))) assert.ok(files.has(`${d}/${f}`), f);
  const list = Object.values(json('assets/manifests/people.json')); assert.deepEqual(list.map(a => a.path).sort(), [...files].sort()); for (const a of list) assert.equal(readFileSync(at(a.path)).length, a.bytes, a.path);
});
test('no shape the sliders ask for is missing', () => assert.deepEqual([...check(m.shapes)], []));
test('each body and face slider changes the body both ways, and only sensibly', () => {
  for (const b of ['a', 'b']) { const plain = body({ body: b }), move = P => { let d = 0; for (let i = 0; i < 13380 * 3; i++) d = Math.max(d, Math.abs(P[i] - plain[i])); return d; };
    for (const [key, names] of [['shape', SHAPE], ['features', FEATURES.filter(n => n !== 'browThick')]]) for (const n of names) for (const v of n === 'uneven' ? [1] : [-1, 1]) { const d = move(body({ body: b, [key]: { [n]: v } })); assert.ok(d > .0008 && d < .4, `${b} ${n} ${v}: ${d}`); }
    assert.ok(height(body({ body: b, shape: { height: 1 } })) > height(plain) + .05); assert.ok(height(body({ body: b, shape: { height: -1 } })) < height(plain) - .05); }
  assert.equal(new Set(FACES.map(f => JSON.stringify(f))).size, FACES.length);
});
test('the skeleton has jointed fingers and sits inside the body', () => {
  const P = body(PLAYER), { B, f } = rigFor(m, P); for (const s of 'LR') for (const n of FINGERS) for (const j of [1, 2, 3]) assert.ok(B[`${n}${j}${s}`], n); assert.ok(f.eyes > 1.4 && f.eyes < 1.8, `${f.eyes}`);
});
test('clothes stay on a small, a tall, a heavy and a thin body', async () => {
  const P0 = m.points; for (const t of ['tee', 'jacket', 'kurta', 'sari', 'sherwani']) { const file = W.TOPS[t].file; await model(file).ready; const q = have(file), p = q.parts[0];
    for (const shape of [{}, { height: -1 }, { height: 1 }, { weight: 1 }, { weight: -1 }]) { const P = body({ body: 'a', shape }), pos = fit(p, q.extras, P, P0); let far = 0; for (let i = 0; i < p.count; i += 7) { let near = 9; for (let k = 0; k < 3; k++) { const v = p.ref[i * 3 + k] * 3; near = Math.min(near, Math.hypot(pos[i * 3] - P[v], pos[i * 3 + 1] - P[v + 1], pos[i * 3 + 2] - P[v + 2])); } far = Math.max(far, near); } assert.ok(pos.every(Number.isFinite)); assert.ok(far < .35, `${t} ${JSON.stringify(shape)}: ${far}`); } }
});
test('things that cannot be worn together are not', () => {
  const on = l => W.dressing({ ...cleanLook({ ...ZOYA, ...l }) }).map(p => p.name || p.kind); assert.ok(!on({ extras: ['hijab', 'dupatta'] }).includes('dupatta')); assert.ok(!on({ extras: ['hijab'] }).includes('hair')); assert.ok(!on({ top: 'sari' }).includes('bottom')); assert.ok(on({ top: 'kurta', bottom: 'salwar', extras: ['dupatta'] }).includes('dupatta'));
});
test('lighter versions really are lighter', () => { for (const a of Object.values(json('assets/manifests/people.json'))) { assert.ok(a.lods[0] >= a.lods[1] && a.lods[1] >= a.lods[2], a.path); const g = readGLB((b => b.buffer.slice(b.byteOffset, b.byteOffset + b.length))(readFileSync(at(a.path)))); assert.ok(g.parts.length && g.joints.length > 50, a.path); } });
test('every model and picture has an author and a licence that allows this', () => {
  const said = json('assets/licenses.json').assets, all = []; (function walk(d) { for (const e of readdirSync(at(d), { withFileTypes: true })) e.isDirectory() ? walk(`${d}${e.name}/`) : all.push(`public/game/assets/${d}${e.name}`); })('');
  const is = (f, p) => new RegExp(`^${p.replace(/[.]/g, '\\.').replace(/\*/g, '.*')}$`).test(f); for (const f of all) if (!f.endsWith('manifest.json')) assert.ok(said.some(s => s.files.some(p => is(f, p))), f);
  for (const s of said) { assert.ok(s.author && s.source && s.changes, s.title); assert.match(s.licence, /^(CC0 1\.0|CC-BY 4\.0|Same as this repository)$/); assert.equal(s.commercialUse, true); assert.equal(s.shareAlike, false); }
});
