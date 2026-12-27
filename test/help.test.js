// Zoya's first two minutes, and what keeps getting in the way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { firstTwo, kindOf, itemsOf } from '../game/help.js';
import { usable } from '../src/help.js';
import { timesOf, noteFor } from '../game/patterns.js';
import { BLOCKER_IDS } from '../game/blockers.js';

test('each kind of task is recognised', () => {
  for (const [t, k] of [['Email my professor about the extension', 'email'], ['Pay the bill, call mom, clean my room', 'list'], ['Apply for the design internship', 'application'], ['Write my essay on climate change', 'assignment'], ['Read chapter 4 of Sapiens', 'read'], ['Fix my bike', 'other'], ['Reply to my landlord', 'email']]) assert.equal(kindOf(t), k, t);
});
test('the game’s own starting points are useful and invent nothing', () => {
  const mail = firstTwo('I need to email my professor about the extension for my lab report'); assert.match(mail.draft, /^Subject: The extension for my lab report/); assert.match(mail.draft, /\[your name\]/);
  assert.equal(firstTwo('Write my essay about climate change').steps.length, 3); assert.match(firstTwo('Write my essay about climate change').line, /climate change/);
  assert.deepEqual(firstTwo('Apply for the job. They want a CV, cover letter and portfolio').steps, ['CV', 'Cover letter', 'Portfolio']);
  const list = firstTwo('clean room, finish slides due tomorrow, call mom'); assert.deepEqual(list.steps, ['finish slides due tomorrow', 'call mom', 'clean room']); assert.equal(list.start.title, 'Finish slides due tomorrow');
  for (const t of ['x', 'reply to it', '???', 'kaam karna hai']) for (const l of ['en', 'hi']) assert.ok(firstTwo(t, undefined, l).start.title);
});
test('a list keeps the person’s own items, whole', () => assert.deepEqual(itemsOf('1. gym\n2. refill prescription\n3. submit form'), ['gym', 'refill prescription', 'submit form']));
test('a reply from Sarvam is used only if it holds nothing made up', () => {
  const x = (o = {}) => ({ draft: '', steps: [], order: [], line: '', start_title: 'Fill in the date', first_step: 'Read it once', ...o }), said = 'email my professor about an extension on my lab report';
  const good = 'Subject: Extension for lab report\n\nDear Professor [name],\n\nI am writing to ask for an extension on my lab report. Could I submit it by [date]?\n\nThank you,\n[your name]';
  assert.equal(usable(x({ draft: good }), 'email', said).draft, good);
  for (const bad of [good.replace('[date]', '14 January'), `${good}\nCall me on 98765 43210`, `${good}\nhttp://x.co`, good.replace('I am writing to ask', 'I have sent the form and ask')]) assert.equal(usable(x({ draft: bad }), 'email', said), null, bad.slice(-40));
  const tasks = 'gym, call mom, pay rent'; assert.deepEqual(usable(x({ order: [3, 2, 1] }), 'list', tasks).steps, ['pay rent', 'call mom', 'gym']); for (const order of [[1, 2], [1, 1, 2], [1, 2, 4], ['a', 2, 3]]) assert.equal(usable(x({ order }), 'list', tasks), null);
  assert.equal(usable(x({ steps: ['a', 'b'] , line: 'z' }), 'assignment', 'essay'), null);
});
test('the same sitting counts once, and the wording never blames', () => {
  const m = 60e3; assert.equal(timesOf([0, 2 * m, 30 * m, 31 * m, 90 * m]), 3); assert.equal(timesOf([]), 0);
  for (const k of BLOCKER_IDS) for (const l of ['en', 'hi']) assert.doesNotMatch(noteFor(k, 3, l), /always|never|again|lazy|hamesha|phir se/i);
});
