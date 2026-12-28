import test from 'node:test';
import assert from 'node:assert/strict';
import { ADVISORY, CONFIRM, CONTACT, GROUPS, HOLLOW_WARNING, SUPPORT, advisoryPage, reach, tel } from '../game/advice.js';
import { agree, agreed } from '../game/consent.js';
import { THEMES, DEFAULTS } from '../game/hollow/settings.js';

const shop = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m }; };
test('the notice is asked once, keeps nothing about the player, and survives a browser that keeps nothing', () => {
  const s = shop(); assert.equal(agreed(s), false); agree(s); assert.equal(agreed(s), true); assert.deepEqual(JSON.parse([...s.m.values()][0]), { v: 1 });
  s.setItem('kk-notice', 'rubbish'); assert.equal(agreed(s), false); assert.equal(agreed(null), false); assert.doesNotThrow(() => agree(null));
});
test('the advisory says whose recommendation it is and claims no rating or approval', () => {
  const all = advisoryPage(); assert.match(ADVISORY.age, /16\+/); assert.match(ADVISORY.own, /not an official/); assert.match(CONFIRM.text, /16 years of age or older/);
  assert.ok(!/U\/A|CBFC|IARC|PEGI|certified|government.approved/i.test(all)); assert.match(all, /does not check your age/);
});
test('India’s support numbers are right and can be dialled', () => { assert.deepEqual(SUPPORT.flatMap(s => s.numbers).map(tel), ['tel:14416', 'tel:18008914416', 'tel:112']); assert.ok(SUPPORT.every(s => /^https:\/\/[^/]+\.gov\.in\//.test(s.url))); });
test('the contact is real or said to be missing, never invented', () => { assert.match(reach(null), /no contact/); assert.match(reach({ email: 'a@b.c' }), /a@b\.c/); assert.ok(!CONTACT || /^[^@\s]+@[^@\s]+\.\w+$/.test(CONTACT.email) || CONTACT.url); });
test('groups are described as they work: no moderator, no recording, no blocking', () => { const t = GROUPS.join(' '); assert.match(t, /hear your live voice/); assert.match(t, /not recorded/); assert.match(t, /No moderator/); assert.match(t, /no way to block/); });
test('everything The Hollow’s warning promises is a setting that exists', () => { const t = HOLLOW_WARNING.can.join(' '); for (const k of ['dark', 'closed', 'water']) assert.ok(k in THEMES); for (const k of ['level', 'creatures', 'flicker', 'captions', 'skip', 'volume']) assert.ok(k in DEFAULTS, k); assert.match(t, /Skip any floor/); });
