// A picture that has not arrived yet must never leave a surface black.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readdirSync } from 'node:fs'; import * as THREE from 'three';
import { loadPicture, plainOf } from '../game/pictures.js';
test('a surface has its average colour until its picture arrives, and then the picture', () => {
  let arrive; const t = new THREE.Texture(), loader = { load: (url, done) => { arrive = image => { t.image = image; t.needsUpdate = true; done(t); }; return t; } }; let let_go = 0, after = 0; t.addEventListener('dispose', () => let_go++);
  assert.equal(loadPicture('/game/assets/textures/skin_m_head.webp', { loader, blank: c => ({ colour: c, width: 1, height: 1 }), after: () => after++ }), t);
  assert.equal(t.image.colour, '#cdc8c7'); assert.ok(t.version > 0, 'the stand-in is sent to the card');
  const seen = t.version; arrive({ width: 1024, height: 1024 }); assert.equal(t.image.width, 1024); assert.ok(t.version > seen); assert.equal(let_go, 1, 'the one-dot texture is let go, because its size cannot change'); assert.equal(after, 1);
});
test('every picture in the game has a stand-in that suits it', () => {
  const all = ['textures', 'surfaces'].flatMap(d => readdirSync(new URL(`../public/game/assets/${d}`, import.meta.url)).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5))); assert.ok(all.length > 90);
  for (const n of all) { const c = plainOf(n), bump = /_n$|_normal$/.test(n); assert.equal(c === '#8080ff', bump, n); if (!/^beard/.test(n)) assert.notEqual(c, '#000000', n); }
});
