import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseApproach } from '../src/approach.js';

let n = 0;
const past = (...rows) => rows.map(([approach, outcome]) => ({ task_id: `t${n++}`, approach, outcome })); // newest first
const pick = (rows, kind = 'mood', level = 2) => chooseApproach(past(...rows), kind, level).approach;

test('a new excuse is teased, and a fear of failing is encouraged', () => {
  assert.equal(pick([]), 'tease');
  assert.equal(pick([], 'scared'), 'encourage');
});

test('what happened last time decides what comes next', () => {
  assert.equal(pick([['tease', 'done']]), 'encourage');
  assert.equal(pick([['tease', 'started']]), 'reverse');
  assert.equal(pick([['tease', 'postponed']]), 'scold');
  assert.equal(pick([['tease', undefined]]), 'scold', 'back again with the task still open');
});

test('an approach that just failed is not repeated, and one that worked before comes back', () => {
  assert.equal(pick([['scold', 'postponed'], ['tease', 'postponed']]), 'reverse');
  assert.equal(pick([['reverse', 'postponed'], ['scold', 'postponed']]), 'savage');
  assert.equal(pick([['scold', 'postponed'], ['savage', 'done']]), 'savage');
});

test('resting is not held against anyone', () => {
  assert.equal(chooseApproach(past(['tease', 'rested']), 'mood', 2).last, undefined);
});

test('relationships and money are never scolded, and Level 1 is never savage', () => {
  const outcomes = ['done', 'started', 'postponed', undefined], used = ['tease', 'scold', 'savage', 'reverse', 'encourage', null];
  for (const a of used) for (const b of used) for (const o of outcomes) for (const q of outcomes) {
    for (const kind of ['situationship', 'shopping', 'draining']) assert.ok(['tease', 'encourage'].includes(pick([[a, o], [b, q]], kind, 3)));
    assert.notEqual(pick([[a, o], [b, q]], 'mood', 1), 'savage');
    assert.ok(pick([[a, o], [b, q]]));
  }
});
