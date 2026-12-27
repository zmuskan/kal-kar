// Focus sessions: the arithmetic, the bell and the server's side of pausing, extending and being away.
import test from 'node:test';
import assert from 'node:assert/strict';
import { clockText, leftOf, absence, notWorked, titleFor, awayText, MODES } from '../game/focus.js';
import { MINUTES } from '../game/rules.js';
import { Sound } from '../game/sound.js';

const m = o => ({ status: 'active', minutes: 10, seconds: 60, ...o });
test('the time left follows the wall clock, so a hidden or sleeping page is right when it returns', () => {
  assert.equal(leftOf(m(), 0, 0), 540); assert.equal(leftOf(m(), 0, 300e3), 240); assert.equal(leftOf(m(), 0, 3600e3), -3060); assert.equal(leftOf(m({ status: 'paused' }), 0, 3600e3), 540); assert.equal(leftOf(m({ target: 1200 }), 0, 0), 1140);
  assert.equal(clockText(59.2), '1:00'); assert.equal(clockText(-4), '0:00'); assert.equal(titleFor(125), '2:05 · Kal Kar'); assert.match(titleFor(0), /Time’s up/); assert.match(titleFor(9, true), /Paused/); assert.ok(MODES.every(n => MINUTES.includes(n)));
});
test('a short look away is not questioned, a long one is, and only the answer changes the clock', () => {
  assert.equal(absence(0, 60e3), 0); assert.equal(absence(0, 1400e3), 1400); assert.deepEqual(['all', 'some', 'none'].map(a => notWorked(1000, a)), [0, 500, 1000]); assert.equal(awayText(1400), '23 minutes'); assert.equal(awayText(7300), 'about 2 hours');
});
test('the bell keeps the sound awake behind a hidden tab, and only while a session runs', () => {
  const did = [], node = () => ({ gain: { value: 1, cancelScheduledValues() {}, setTargetAtTime() {} }, connect() {}, disconnect() { did.push('called off'); } }), s = new Sound({}); let rung = [];
  s.ctx = { currentTime: 100, state: 'running', createGain: node, suspend: () => did.push('asleep'), resume: () => did.push('awake') }; s.bus = { place: node(), effects: node() }; s.$time = (_, later) => rung.push(later);
  s.hidden(true); assert.equal(did.at(-1), 'asleep'); s.hidden(false); s.bell(120); assert.deepEqual(rung, [120]); s.hidden(true); assert.equal(did.at(-1), 'awake'); s.ctx.currentTime = 221; s.ring(); assert.equal(rung.length, 1, 'it rang on its own');
  s.bell(60); s.ring(); assert.equal(rung.length, 3, 'it was late, so it rings now'); assert.ok(did.includes('called off')); s.bell(0); s.hidden(true); assert.equal(did.at(-1), 'asleep');
});
test('a reminder is a real calendar event with an alarm, and awkward titles can’t break the file', async () => {
  const { calendarFile, TIMES } = await import('../game/remind.js'), at = new Date('2026-12-28T04:30:00Z'), f = calendarFile({ title: 'Email, sir; then\nEND:VCALENDAR ' + 'नमस्ते '.repeat(12), minutes: 10 }, at, at, 'id');
  assert.match(f, /DTSTART:20261228T043000Z\r\n/); assert.match(f, /TRIGGER:PT0M/); assert.equal(f.match(/^END:VCALENDAR/gm).length, 1); assert.ok(f.split('\r\n').every(l => Buffer.byteLength(l) <= 75)); assert.equal(TIMES.tomorrow(+at).getHours(), 10); assert.equal(TIMES.hour(0).getTime(), 3600e3);
});
