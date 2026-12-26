// The scene prototype's rules: what can follow what, and what Aunty does about it. No browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { TABLE, next, perform, FACE } from '../public/next/machine.js';
import { APPROACHES } from '../src/approach.js';

const walk = events => events.reduce((s, e) => { const to = next(s, e); assert.ok(to, `${e} is not allowed while ${s}`); return to; }, 'loading');

test('scene: first excuse, postponed, the same excuse again, then finished', () => {
  assert.equal(walk(['SCENE_OPENED', 'EXCUSE_SUBMITTED', 'AUNTY_RESPONSE_READY', 'TASK_POSTPONED', 'TASK_RETURNED', 'EXCUSE_SUBMITTED', 'CASE_RECALLED', 'AUNTY_RESPONSE_READY',
    'CHALLENGE_STARTED', 'CHALLENGE_PAUSED', 'CHALLENGE_RESUMED', 'TASK_COMPLETED', 'VERDICT_READY']), 'verdict');
});

test('scene: an event that makes no sense now changes nothing', () => {
  assert.equal(next('listening', 'TASK_COMPLETED'), null);
  assert.equal(next('completed', 'TASK_COMPLETED'), null, 'a double tap');
  assert.equal(next('recalled', 'CHALLENGE_STARTED'), null, 'nothing starts while she is still reacting');
  assert.equal(next('nowhere', 'LEFT'), null);
});

test('scene: every state is performed, can be reached, and leads only to real states', () => {
  const reached = new Set(['loading', ...Object.values(TABLE).flatMap(Object.values)]);
  for (const s of Object.keys(TABLE)) { assert.ok(perform(s).shot, s); assert.ok(reached.has(s), `${s} cannot be reached`); }
  for (const s of reached) assert.ok(TABLE[s], s);
});

test('scene: her face follows the approach the server chose, with a picture for each', () => {
  for (const a of Object.keys(APPROACHES)) {
    assert.equal(perform('answered', { approach: a }).face, FACE[a]);
    assert.ok(existsSync(new URL(`../public/aunty/${FACE[a]}.webp`, import.meta.url)), a);
  }
  assert.equal(perform('recalled').cue, 'sting');
  assert.ok(!Object.keys(TABLE).some(s => s !== 'recalled' && perform(s).cue === 'sting'), 'the big reaction is kept for a real repeat');
});

test('scene: with the jokes off she never makes a face, and in distress she leaves', () => {
  for (const s of Object.keys(TABLE)) assert.ok([null, 'neutral'].includes(perform(s, { joking: false, approach: 'scold' }).face), s);
  assert.deepEqual([perform('care').face, perform('care').cue], [null, undefined]);
  assert.equal(perform('weighing', { joking: false }).cue, undefined);
});
