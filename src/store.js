// Everything the app knows as fact: dreams, tasks, progress, excuses, counts.
// There is no AI in this file.
import { readFile } from 'node:fs/promises';

export const today = (now = Date.now()) => new Date(now + 5.5 * 3600e3).toISOString().slice(0, 10); // date in India
const addDays = (day, n) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);

export async function openDb(url, dir) {
  const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  if (url) {
    const { default: pg } = await import('pg');
    const pool = new pg.Pool({ connectionString: url, max: 5 });
    pool.on('error', e => console.error('database', e.message));
    await pool.query(schema);
    return pool;
  }
  const { PGlite } = await import('@electric-sql/pglite');
  const db = new PGlite(dir);
  await db.exec(schema);
  return db;
}

const TASK = `id, dream_id, title, day::text AS day, status, times_moved,
  (extract(epoch FROM challenge_started_at) * 1000)::float8 AS challenge_started_at`;

export function makeStore(db) {
  const all = async (sql, ...params) => (await db.query(sql, params)).rows;
  const one = async (sql, ...params) => (await all(sql, ...params))[0];

  const log = (user, type, day, { task = null, kind = null, text = null, line = null } = {}) =>
    all(`INSERT INTO events (user_id, task_id, type, kind, text, line_id, day) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      user, task, type, kind, text, line, day);

  const store = {
    user: id => one(`SELECT id, language FROM users WHERE id = $1`, id),
    ensureUser: id => all(`INSERT INTO users (id) VALUES ($1) ON CONFLICT DO NOTHING`, id),
    setLanguage: (id, language) => all(`UPDATE users SET language = $2 WHERE id = $1`, id, language),
    deleteUser: id => all(`DELETE FROM users WHERE id = $1`, id),

    // One statement, so a dream never exists with half a roadmap.
    addDream: (user, { text, short, milestones, task }, day) => one(
      `WITH d AS (INSERT INTO dreams (user_id, text, short) VALUES ($1, $2, $3) RETURNING id),
        m AS (INSERT INTO milestones (dream_id, position, title, when_label)
          SELECT d.id, x.n, x.t, x.w FROM d, unnest($4::text[], $5::text[]) WITH ORDINALITY AS x(t, w, n)),
        t AS (INSERT INTO tasks (user_id, dream_id, title, day) SELECT $1, d.id, $6, $7 FROM d)
      SELECT id FROM d`,
      user, text, short, milestones.map(m => m.title), milestones.map(m => m.when), task, day),
    dream: (user, id) => one(`SELECT id, text, short, status FROM dreams WHERE user_id = $1 AND id = $2`, user, id),
    milestones: dream => all(`SELECT id, title, when_label AS when, done_at IS NOT NULL AS done FROM milestones WHERE dream_id = $1 ORDER BY position`, dream),
    updateDream: (user, id, { short, status }) => one(
      `UPDATE dreams SET short = coalesce($3, short), status = coalesce($4, status) WHERE user_id = $1 AND id = $2 RETURNING id`,
      user, id, short ?? null, status ?? null),
    deleteDream: (user, id) => one(`DELETE FROM dreams WHERE user_id = $1 AND id = $2 RETURNING id`, user, id),
    updateMilestone: (user, id, { title, when, done }) => one(
      `UPDATE milestones m SET title = coalesce($3, m.title), when_label = coalesce($4, m.when_label),
         done_at = CASE WHEN $5::boolean IS NULL THEN m.done_at WHEN $5 THEN coalesce(m.done_at, now()) END
       FROM dreams d WHERE d.id = m.dream_id AND d.user_id = $1 AND m.id = $2 RETURNING m.id`,
      user, id, title ?? null, when ?? null, done ?? null),

    task: (user, id) => one(`SELECT ${TASK} FROM tasks WHERE user_id = $1 AND id = $2`, user, id),
    addTask: (user, { title, dream }, day) => one(
      `INSERT INTO tasks (user_id, dream_id, title, day) VALUES ($1, $2, $3, $4) RETURNING ${TASK}`, user, dream ?? null, title, day),
    renameTask: (user, id, title) => one(`UPDATE tasks SET title = $3 WHERE user_id = $1 AND id = $2 RETURNING id`, user, id, title),
    // "Do it today instead", for a task waiting tomorrow.
    pullToToday: (user, id, day) => one(
      `UPDATE tasks SET day = $3 WHERE user_id = $1 AND id = $2 AND status = 'planned' AND day > $3 RETURNING id`, user, id, day),
    deleteTask: (user, id) => one(`DELETE FROM tasks WHERE user_id = $1 AND id = $2 RETURNING id`, user, id),
    doneTitles: async (user, dream) => (await all(
      `SELECT title FROM tasks WHERE user_id = $1 AND dream_id = $2 AND status = 'done' ORDER BY created_at DESC LIMIT 8`, user, dream)).map(r => r.title),

    async startChallenge(user, id, day) {
      const t = await one(
        `UPDATE tasks SET challenge_started_at = now() WHERE user_id = $1 AND id = $2 AND status = 'planned' RETURNING ${TASK}`, user, id);
      if (t) await log(user, 'defied', day, { task: id });
      return t;
    },

    // outcome: done | started (worked, not finished) | postponed | rested
    async finish(user, id, outcome, day) {
      const t = outcome === 'started'
        ? await one(`UPDATE tasks SET challenge_started_at = NULL WHERE user_id = $1 AND id = $2 AND status = 'planned' RETURNING ${TASK}`, user, id)
        : await one(`UPDATE tasks SET status = $3, challenge_started_at = NULL WHERE user_id = $1 AND id = $2 AND status = 'planned' RETURNING ${TASK}`, user, id, outcome);
      if (!t) return;
      await log(user, outcome, day, { task: id });
      if (outcome === 'postponed' || outcome === 'rested')
        await all(`INSERT INTO tasks (user_id, dream_id, title, day, times_moved) VALUES ($1, $2, $3, $4, $5)`,
          user, t.dream_id, t.title, addDays(day, 1), t.times_moved + (outcome === 'postponed' ? 1 : 0));
      return t;
    },

    // Tasks left untouched on an earlier day were postponed, whether or not anyone said so.
    rollover: (user, day) => all(
      `WITH old AS (UPDATE tasks SET status = 'postponed', challenge_started_at = NULL
         WHERE user_id = $1 AND status = 'planned' AND day < $2 RETURNING id, dream_id, title, day, times_moved),
       e AS (INSERT INTO events (user_id, task_id, type, day) SELECT $1, id, 'postponed', day FROM old)
       INSERT INTO tasks (user_id, dream_id, title, day, times_moved) SELECT $1, dream_id, title, $2, times_moved + 1 FROM old`, user, day),

    addExcuse: (user, task, { text, kind, line }, day) => log(user, 'excuse', day, { task, text, kind, line }),
    // Health reasons are never counted or brought up again.
    excuses: user => all(
      `SELECT text, kind, day::text AS day FROM events WHERE user_id = $1 AND type = 'excuse' AND kind <> 'health' ORDER BY id DESC LIMIT 8`, user),
    sameExcuse: async (user, kind, day) => (await one(
      `SELECT count(*)::int AS n FROM events WHERE user_id = $1 AND type = 'excuse' AND kind = $2 AND day > $3::date - 7`, user, kind, day)).n,

    feedback: (user, type, { line, text }, day) => log(user, type, day, { line, text }),
    async taste(user) {
      const rows = await all(
        `SELECT type, line_id FROM events WHERE user_id = $1 AND line_id IS NOT NULL AND type IN ('laughed', 'outdated', 'excuse') ORDER BY id DESC LIMIT 200`, user);
      const ids = type => rows.filter(r => r.type === type).map(r => r.line_id);
      return { laughed: ids('laughed'), outdated: ids('outdated'), recent: ids('excuse').slice(0, 5) };
    },

    async counts(user, day) {
      const t = await one(
        `SELECT count(*)::int AS planned, count(*) FILTER (WHERE status = 'done')::int AS done,
           count(*) FILTER (WHERE status = 'postponed')::int AS postponed,
           count(*) FILTER (WHERE status = 'rested')::int AS rested,
           count(*) FILTER (WHERE status = 'planned')::int AS open
         FROM tasks WHERE user_id = $1 AND day = $2`, user, day);
      // Of the tasks she begged them to drop, how many did they start afterwards?
      const s = await one(
        `SELECT count(*)::int AS begged, count(*) FILTER (WHERE EXISTS (
             SELECT 1 FROM events d WHERE d.user_id = $1 AND d.task_id = x.task_id AND d.type = 'defied' AND d.id > x.first))::int AS defied
         FROM (SELECT task_id, min(id) AS first FROM events WHERE user_id = $1 AND type = 'excuse' AND kind <> 'health' AND task_id IS NOT NULL GROUP BY task_id) x`, user);
      return { ...t, ...s };
    },

    async me(user, day) {
      const u = await store.user(user);
      if (!u) return { language: 'hinglish', day, dreams: [], tasks: [], tomorrow: [], counts: null };
      await store.rollover(user, day);
      const dreams = await all(`SELECT id, text, short, status FROM dreams WHERE user_id = $1 ORDER BY created_at`, user);
      for (const d of dreams) d.milestones = await store.milestones(d.id);
      return {
        language: u.language, day, dreams,
        tasks: await all(`SELECT ${TASK} FROM tasks WHERE user_id = $1 AND day = $2 ORDER BY created_at`, user, day),
        tomorrow: await all(`SELECT ${TASK} FROM tasks WHERE user_id = $1 AND day > $2 ORDER BY created_at`, user, day),
        counts: await store.counts(user, day),
      };
    },
  };
  return store;
}
