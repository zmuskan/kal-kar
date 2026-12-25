import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { openDb, makeStore, today } from '../src/store.js';

const db = await openDb();
const s = makeStore(db);
const plan = { text: 'I want to be an AI engineer', short: 'AI engineer', task: 'Open one notebook',
  milestones: [{ title: 'Learn', when: 'Month 1' }, { title: 'Build', when: 'Month 2' }, { title: 'Apply', when: 'Month 3' }] };
const D1 = '2026-12-25', D2 = '2026-12-26', D3 = '2026-12-28';
async function start() {
  const u = randomUUID();
  await s.ensureUser(u);
  await s.addDream(u, plan, D1);
  return u;
}

test('the day changes at midnight in India', () => {
  assert.equal(today(Date.parse('2026-12-25T18:29:00Z')), D1);
  assert.equal(today(Date.parse('2026-12-25T18:31:00Z')), D2);
});

test('a dream is saved with its roadmap in order and a first task', async () => {
  const me = await s.me(await start(), D1);
  assert.deepEqual(me.dreams[0].milestones.map(m => m.title), ['Learn', 'Build', 'Apply']);
  assert.equal(me.tasks[0].title, 'Open one notebook');
});

test('postponing keeps today and moves the task to tomorrow', async () => {
  const u = await start();
  const { tasks: [t] } = await s.me(u, D1);
  await s.finish(u, t.id, 'postponed', D1);
  assert.equal(await s.finish(u, t.id, 'done', D1), undefined, 'a closed task cannot be closed again');
  let me = await s.me(u, D1);
  assert.equal(me.counts.postponed, 1);
  assert.equal(me.tomorrow.length, 1);
  await s.pullToToday(u, me.tomorrow[0].id, D1);
  me = await s.me(u, D1);
  assert.deepEqual([me.tasks.length, me.tomorrow.length], [2, 0]);
});

test('an ignored task rolls over once, even after several days', async () => {
  const u = await start();
  await Promise.all([s.me(u, D3), s.me(u, D3)]);
  const me = await s.me(u, D3);
  assert.equal(me.tasks.length, 1);
  assert.equal(me.tasks[0].times_moved, 1);
  assert.equal((await s.counts(u, D1)).postponed, 1);
});

test('rest is not counted as postponing', async () => {
  const u = await start();
  const { tasks: [t] } = await s.me(u, D1);
  await s.finish(u, t.id, 'rested', D1);
  const me = await s.me(u, D1);
  assert.deepEqual([me.counts.rested, me.counts.postponed, me.tomorrow[0].times_moved], [1, 0, 0]);
});

test('excuses are remembered for a week, and one with no reason only counts as begging', async () => {
  const u = await start();
  const { tasks: [t] } = await s.me(u, D1);
  await s.addExcuse(u, t.id, { text: 'old', kind: 'tired' }, '2026-12-18');
  await s.addExcuse(u, t.id, { text: 'thak gayi', kind: 'tired' }, D1);
  await s.addExcuse(u, t.id, {}, D1);
  assert.equal(await s.sameExcuse(u, 'tired', D1), 1);
  assert.deepEqual((await s.history(u)).map(e => e.text), ['thak gayi', 'old']);
  await s.forgetExcuses(u, ['tired']);
  assert.deepEqual([(await s.history(u)).length, (await s.counts(u, D1)).begged], [0, 1]);
});

test('defiance counts only tasks started after she begged', async () => {
  const u = await start();
  const { tasks: [t] } = await s.me(u, D1);
  const other = await s.addTask(u, { title: 'Second' }, D1);
  await s.startChallenge(u, other.id, D1);
  await s.addExcuse(u, t.id, { text: 'x', kind: 'mood' }, D1);
  await s.addExcuse(u, t.id, { text: 'y', kind: 'mood' }, D1);
  assert.deepEqual([(await s.counts(u, D1)).begged, (await s.counts(u, D1)).defied], [1, 0]);
  await s.startChallenge(u, t.id, D1);
  assert.equal((await s.counts(u, D1)).defied, 1);
});

test("nobody can read or change another person's data", async () => {
  const a = await start(), b = await start();
  const me = await s.me(a, D1);
  assert.equal(await s.task(b, me.tasks[0].id), undefined);
  assert.equal(await s.finish(b, me.tasks[0].id, 'done', D1), undefined);
  assert.equal(await s.updateMilestone(b, me.dreams[0].milestones[0].id, { done: true }), undefined);
  assert.equal(await s.deleteDream(b, me.dreams[0].id), undefined);
});

test('ticking and unticking a milestone, and deleting everything', async () => {
  const u = await start();
  const id = (await s.me(u, D1)).dreams[0].milestones[0].id;
  await s.updateMilestone(u, id, { done: true });
  await s.updateMilestone(u, id, { title: 'Learn Python' });
  assert.deepEqual((await s.milestones((await s.me(u, D1)).dreams[0].id))[0], { id, title: 'Learn Python', when: 'Month 1', done: true });
  await s.updateMilestone(u, id, { done: false });
  assert.equal((await s.me(u, D1)).dreams[0].milestones[0].done, false);
  await s.deleteUser(u);
  assert.equal((await db.query('SELECT 1 FROM events WHERE user_id = $1', [u])).rows.length, 0);
});

test('the spending limit is kept in the database and cannot be passed', async () => {
  const day = '2030-01-01', got = await Promise.all(Array.from({ length: 10 }, () => s.spend(day, 3, 10)));
  assert.equal(got.filter(Boolean).length, 3);
  assert.equal(await s.spend('2030-01-02', 11, 10), undefined);
});

test('an older database keeps its data when the new columns arrive', async () => {
  const { readFile } = await import('node:fs/promises');
  const schema = await readFile(new URL('../src/schema.sql', import.meta.url), 'utf8');
  const u = await start();
  await db.exec('ALTER TABLE users DROP COLUMN level, DROP COLUMN paused, DROP COLUMN jokes_off, DROP COLUMN memory_on, DROP COLUMN adult_ok_at; DROP TABLE case_files; DROP TABLE api_spend');
  await db.exec(schema);
  await db.exec(schema);
  const me = await s.me(u, D1);
  assert.deepEqual([me.dreams.length, me.level, me.memory_on], [1, 2, true]);
});

test('a paused challenge does not lose time, and a smaller one stays small tomorrow', async () => {
  const u = await start();
  const { tasks: [t] } = await s.me(u, D1);
  await s.setMinutes(u, t.id, 2);
  await s.startChallenge(u, t.id, D1);
  await db.query(`UPDATE tasks SET challenge_started_at = now() - interval '60 seconds' WHERE id = $1`, [t.id]);
  await s.pauseChallenge(u, t.id, true);
  await db.query(`UPDATE tasks SET challenge_paused_at = challenge_paused_at - interval '30 seconds' WHERE id = $1`, [t.id]);
  const on = await s.pauseChallenge(u, t.id, false);
  assert.equal(on.challenge_paused_at, null);
  assert.ok(Math.abs(Date.now() - on.challenge_started_at - 30_000) < 3000, '30 seconds were used, not 60');
  await s.finish(u, t.id, 'postponed', D1);
  assert.equal((await s.me(u, D1)).tomorrow[0].minutes, 2);
  assert.equal(await s.pauseChallenge(u, t.id, true), undefined, 'a closed task has no clock');
});

test('the week and the proof count only what really happened', async () => {
  const u = await start();
  const { tasks: [t] } = await s.me(u, D1);
  await s.startChallenge(u, t.id, D1);
  await s.finish(u, t.id, 'done', D1);
  const me = await s.me(u, D3);
  assert.equal(me.week.length, 7);
  assert.deepEqual(me.week.find(d => d.day === D1), { day: D1, done: 1, tried: 1 });
  assert.deepEqual(me.week.at(-1), { day: D3, done: 0, tried: 0 }, 'a missed day is only empty');
  assert.deepEqual(me.proof, { done: 1, tried: 1, last_day: D1 });
});
