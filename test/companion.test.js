import test from 'node:test';
import assert from 'node:assert/strict';
import { restingPlace } from '../prototype/companion/companion.js';
import { LINES, lineFor } from '../prototype/companion/lines.js';
import { CAST } from '../prototype/companion/cast.js';
import { VOICES } from '../prototype/companion/voices.js';
import { draw, FACES } from '../prototype/companion/rig.js';

const box = (l, t, r, b) => ({ l, t, r, b });
const phone = { w: 150, h: 240, W: 390, H: 800, top: 64, bottom: 12 };

test('a dropped companion goes to the nearer edge and stays where it was dropped when nothing is in the way', () => {
  assert.deepEqual((({ side, x, y }) => ({ side, x, y }))(restingPlace({ ...phone, x: 40, y: 300, keep: [] })), { side: 'left', x: 8, y: 300 });
  assert.equal(restingPlace({ ...phone, x: 200, y: 300, keep: [] }).side, 'right');
});
test('it moves off anything the person needs to press', () => {
  const keep = [box(16, 64, 380, 350)];
  const p = restingPlace({ ...phone, x: 220, y: 90, keep });
  assert.equal(p.hit, 0); assert.ok(p.y >= 350);
});
test('it never leaves the screen, even when dropped outside it', () => {
  for (const [x, y] of [[-500, -500], [900, 2000]]) { const p = restingPlace({ ...phone, x, y, keep: [] }); assert.ok(p.x >= 0 && p.x + 150 <= 390 && p.y >= 64 && p.y + 240 <= 788); }
});
test('there are exactly two languages, with every moment written in all three tones', () => {
  assert.deepEqual(Object.keys(LINES), ['en', 'hi']);
  for (const lang of ['en', 'hi']) for (const [m, l] of Object.entries(LINES[lang])) if (m !== 'serious') for (const tone of ['playful', 'sarcastic', 'savage']) {
    assert.ok(l[tone], `${lang} ${m} ${tone}`);
    assert.doesNotMatch(l[tone], /\b(nakko|kaiku|hau|mereku|tereku|baigan|beta|aunty)\b/i, 'no Dakhni and no Aunty');
    assert.doesNotMatch(lineFor(m, { lang, tone, n: 3 }), /[{}]/);
  }
});
test('male characters never use feminine Hindi endings about themselves', () => {
  for (const m of Object.keys(LINES.hi)) for (const tone of ['playful', 'sarcastic', 'savage']) assert.doesNotMatch(lineFor(m, { lang: 'hi', tone, male: true, n: 3 }), /\b(\w+ungi|baithi|rahi hoon|deti hoon)\b/);
});
test('six adults, every one drawable in every expression, starting on a voice that exists', () => {
  assert.equal(CAST.length, 6);
  for (const c of CAST) {
    assert.ok(c.age >= 22 && c.age <= 30); assert.ok(VOICES.some(v => v.id === c.voice));
    const svg = draw(c); assert.doesNotMatch(svg, /undefined|NaN/);
    for (const f of Object.values(FACES)) { assert.ok(svg.includes(`data-mouth="${f.mouth}"`)); f.eyes.forEach(e => assert.ok(svg.includes(`data-lid="${e}"`))); }
  }
});
