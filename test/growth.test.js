// What finished work adds to the city, the light of the day, and the picture of later.
import test from 'node:test';
import assert from 'node:assert/strict';
import { REWARDS, counts, ahead, earned } from '../game/rules.js';
import { NEWS } from '../game/changes.js';
import { NAMES, futureLines, outdoors, nextLine } from '../game/future.js';
import { lightAt, partOf, hourOf } from '../game/daylight.js';
const items = Object.values(REWARDS).flat().map(r => r[1]);
test('quick taps and marathon days are recorded, but don’t build the city', () => { assert.ok(!counts(5, 0)); assert.ok(counts(60, 3)); assert.ok(!counts(600, 4)); });
test('everything that can be earned has its news and its name, and arrives step by step', () => { for (const x of items) assert.ok(NEWS[x] && NAMES[x], x); assert.equal(new Set(items).size, items.length); assert.deepEqual(ahead({ learn: 2 }).learn, { item: 'learn-garden', more: 1 }); for (let n = 1; n < 9; n++) assert.ok(earned({ home: n }).length - earned({ home: n - 1 }).length <= 2); });
test('later quotes only what they said, and nobody is shamed', () => {
  const life = { goals: [{ title: 'Get fit', why: 'I want to climb stairs', district: 'home' }], missions: [], progress: {}, unlocks: [] }; assert.match(futureLines(life, 'home').why, /I want to climb stairs/); assert.match(futureLines(life, 'work').why, /Nothing started here yet, and that is fine/); assert.equal(nextLine({ home: 1 }, 'home'), '2 more missions there bring flowers outside your building.'); assert.equal(outdoors('home').length, 3);
  assert.doesNotMatch(JSON.stringify([NAMES, NEWS]), /poor|hungry|ugly|\bfat\b|lazy|fail/i);
});
test('the light moves smoothly through the whole day, with lamps by night and none at noon', () => {
  const flat = l => Object.values(l).flat(); for (let h = 0; h < 24; h += .05) { const a = flat(lightAt(h)), b = flat(lightAt(h + .05)); a.forEach((v, i) => { assert.ok(Number.isFinite(v)); assert.ok(Math.abs(v - b[i]) < .45, `${h} jumps`); }); assert.ok(lightAt(h).sun[1] > .1, 'the light always comes from above'); }
  assert.equal(lightAt(12.5).lamps, 0); assert.equal(lightAt(23).lamps, 1); assert.deepEqual(lightAt(24), lightAt(0)); assert.deepEqual([3, 9, 14, 18, 22].map(partOf), ['night', 'morning', 'afternoon', 'evening', 'night']); assert.equal(hourOf(new Date(2026, 0, 1, 18, 30)), 18.5);
});
