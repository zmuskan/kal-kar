// Skipping what walls hide: nothing you could see is ever put away, and everything comes back afterwards.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FLOORS } from '../game/hollow/floors.js';
import { Sight } from '../game/hollow/sight.js';

test('whatever a straight line reaches is drawn, on every floor', async () => {
  for (const { n } of FLOORS.filter(f => f.built)) {
    const P = (await import(`../game/hollow/floor${n}.js`)).plan({ allows: () => true }), s = new Sight(P), open = []; for (let z = 0; z < P.d; z++) for (let x = 0; x < P.w; x++) if (P.at(x, z)) open.push([x + .5, z + .5]);
    let hid = 0, all = 0; for (let i = 7; i < open.length; i += Math.ceil(open.length / 25)) { const [x, z] = open[i]; s.look(x, z); for (const [a, b] of open) { all++; const over = s.over(a - 1.6, b - 1.6, a + 1.6, b + 1.6); if (P.sees(x, z, a, b)) assert.ok(over, `floor ${n}: ${a},${b} from ${x},${z}`); if (!over) hid++; } }
    if (n) assert.ok(hid / all > .15, `floor ${n} hides ${(hid / all).toFixed(2)}`);
  }
});
test('what was put away comes back, and what was already hidden stays hidden', () => {
  const P = { w: 20, d: 5, at: (x, z) => z >= 1 && z < 4 && x >= 1 && x < 19 && !(x >= 9 && x < 11) ? { id: 'r' } : null }, s = new Sight(P), root = new THREE.Group(), cube = x => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)); m.position.set(x, 0, 2.5); root.add(m); return m; }, a = cube(4), b = cube(16), c = cube(17); c.visible = false; s.add(root);
  s.look(5, 2.5); const boy = new THREE.Group(); s.hide([{ o: boy, x: 16, z: 2, r: 1 }]); assert.deepEqual([a.visible, b.visible, c.visible, boy.visible], [true, false, false, false]); s.show(); assert.deepEqual([a.visible, b.visible, c.visible, boy.visible], [true, true, false, true]);
});
test('the camera is kept out of the heap in the passage and the pipes down below', async () => {
  const { Stage } = await import('../game/hollow/stage.js'), { clean, recall } = await import('../game/hollow/settings.js'), big = b => b.y1 - b.y0 > 1.7 && Math.max(b.x1 - b.x0, b.z1 - b.z0) > .9, at = (s, x, y, z) => s.solids.some(b => big(b) && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && y > b.y0 && y < b.y1), make = async n => { const F = await import(`../game/hollow/floor${n}.js`), s = new Stage(n, F.plan({ allows: () => true }), { settings: clean({}), memory: recall(null).memory }); F.furnish(s); return s; };
  const one = await make(1); assert.ok(at(one, 31.85, 1.5, 34.4)); for (const l of one.layers.filter(l => /^block/.test(l.id))) one.show(l, false); assert.ok(!at(one, 31.85, 1.5, 34.4), 'and nothing is left there once it is cleared');
  assert.ok(at(await make(5), 48.84, -.15, 50.69));
});
