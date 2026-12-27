// Everything the app knows as fact: dreams, tasks, progress, excuses, counts.
// There is no AI in this file.
import { readFile } from 'node:fs/promises';

export const today = (now = Date.now()) => new Date(now + 5.5 * 3600e3).toISOString().slice(0, 10); // date in India
const addDays = (day, n) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);

export async function openDb(url, dir) {
  const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  if (url) {
    const { default: pg } = await import('pg');
    const pool = new pg.Pool({ connectionString: url, max: 5, connectionTimeoutMillis: 15_000, keepAlive: true });
    pool.on('error', e => console.error('database', e.code || e.name));
    // A hosted database can be asleep or restarting when the game starts, so it gets a minute to answer.
    for (let left = 6; ; left--) {
      try { await pool.query(schema); return pool; }
      catch (e) { if (left < 1 || !(/^(ECONN|ENOTFOUND|EAI_AGAIN|ETIMEDOUT|57P|08)/.test(e.code || '') || /timeout|terminated/i.test(e.message))) throw e; console.error('database not ready', e.code || e.name); await new Promise(r => setTimeout(r, 5000)); }
    }
  }
  const { PGlite } = await import('@electric-sql/pglite');
  const db = new PGlite(dir);
  await db.exec(schema);
  return db;
}

const TASK = `id, dream_id, title, day::text AS day, status, times_moved, minutes,
  (extract(epoch FROM challenge_paused_at) * 1000)::float8 AS challenge_paused_at,
  (extract(epoch FROM challenge_started_at) * 1000)::float8 AS challenge_started_at`;

export const NEW_USER = { language: 'hinglish', level: 2, adult: false, paused: false, jokes_off: false, memory_on: true };

export function makeStore(db) {
  const all = async (sql, ...params) => (await db.query(sql, params)).rows;
  const one = async (sql, ...params) => (await all(sql, ...params))[0];

  const log = (user, type, day, { task = null, kind = null, text = null, line = null, approach = null } = {}) =>
    all(`INSERT INTO events (user_id, task_id, type, kind, text, line_id, day, approach) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      user, task, type, kind, text, line, day, approach);

  const store = {
    user: id => one(`SELECT id, language, level, paused, jokes_off, memory_on, adult_ok_at IS NOT NULL AS adult FROM users WHERE id = $1`, id),
    ensureUser: id => all(`INSERT INTO users (id) VALUES ($1) ON CONFLICT DO NOTHING`, id),
    // Only what is given changes.
    setUser: (id, { language, level, adult, paused, jokes_off, memory_on }) => all(
      `UPDATE users SET language = coalesce($2, language), level = coalesce($3, level), paused = coalesce($4, paused),
         jokes_off = coalesce($5, jokes_off), memory_on = coalesce($6, memory_on),
         adult_ok_at = CASE WHEN $7::boolean THEN coalesce(adult_ok_at, now()) ELSE adult_ok_at END WHERE id = $1`,
      id, language ?? null, level ?? null, paused ?? null, jokes_off ?? null, memory_on ?? null, adult === true),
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
    updateDream: (user, id, { short, status, outcome }) => one(
      `UPDATE dreams SET short = coalesce($3, short), status = coalesce($4, status), outcome = coalesce($5, outcome) WHERE user_id = $1 AND id = $2 RETURNING id`,
      user, id, short ?? null, status ?? null, outcome ?? null),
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
    // A smaller challenge is still a challenge.
    setMinutes: (user, id, minutes) => one(`UPDATE tasks SET minutes = $3 WHERE user_id = $1 AND id = $2 AND status = 'planned' RETURNING id`, user, id, minutes),
    // While paused the clock stands still. Carrying on moves the start forward by the length of the pause.
    pauseChallenge: (user, id, paused) => one(
      paused
        ? `UPDATE tasks SET challenge_paused_at = coalesce(challenge_paused_at, now()) WHERE user_id = $1 AND id = $2 AND status = 'planned' AND challenge_started_at IS NOT NULL RETURNING ${TASK}`
        : `UPDATE tasks SET challenge_started_at = challenge_started_at + (now() - coalesce(challenge_paused_at, now())), challenge_paused_at = NULL
           WHERE user_id = $1 AND id = $2 AND status = 'planned' AND challenge_started_at IS NOT NULL RETURNING ${TASK}`, user, id),
    // "Do it today instead", for a task waiting tomorrow.
    pullToToday: (user, id, day) => one(
      `UPDATE tasks SET day = $3 WHERE user_id = $1 AND id = $2 AND status = 'planned' AND day > $3 RETURNING id`, user, id, day),
    deleteTask: (user, id) => one(`DELETE FROM tasks WHERE user_id = $1 AND id = $2 RETURNING id`, user, id),
    doneTitles: async (user, dream) => (await all(
      `SELECT title FROM tasks WHERE user_id = $1 AND dream_id = $2 AND status = 'done' ORDER BY created_at DESC LIMIT 8`, user, dream)).map(r => r.title),

    async startChallenge(user, id, day) {
      const t = await one(
        `UPDATE tasks SET challenge_started_at = now(), challenge_paused_at = NULL WHERE user_id = $1 AND id = $2 AND status = 'planned' RETURNING ${TASK}`, user, id);
      if (t) await log(user, 'defied', day, { task: id });
      return t;
    },

    // outcome: done | started (worked, not finished) | postponed | rested
    async finish(user, id, outcome, day) {
      const t = outcome === 'started'
        ? await one(`UPDATE tasks SET challenge_started_at = NULL, challenge_paused_at = NULL WHERE user_id = $1 AND id = $2 AND status = 'planned' RETURNING ${TASK}`, user, id)
        : await one(`UPDATE tasks SET status = $3, challenge_started_at = NULL, challenge_paused_at = NULL WHERE user_id = $1 AND id = $2 AND status = 'planned' RETURNING ${TASK}`, user, id, outcome);
      if (!t) return;
      await log(user, outcome, day, { task: id });
      if (outcome === 'postponed' || outcome === 'rested')
        await all(`INSERT INTO tasks (user_id, dream_id, title, day, times_moved, minutes) VALUES ($1, $2, $3, $4, $5, $6)`,
          user, t.dream_id, t.title, addDays(day, 1), t.times_moved + (outcome === 'postponed' ? 1 : 0), t.minutes);
      return t;
    },

    // Tasks left untouched on an earlier day were postponed, whether or not anyone said so.
    rollover: (user, day) => all(
      `WITH old AS (UPDATE tasks SET status = 'postponed', challenge_started_at = NULL, challenge_paused_at = NULL
         WHERE user_id = $1 AND status = 'planned' AND day < $2 RETURNING id, dream_id, title, day, times_moved, minutes),
       e AS (INSERT INTO events (user_id, task_id, type, day) SELECT $1, id, 'postponed', day FROM old)
       INSERT INTO tasks (user_id, dream_id, title, day, times_moved, minutes) SELECT $1, dream_id, title, $2, times_moved + 1, minutes FROM old`, user, day),

    // An excuse with no kind and no text only records that she begged.
    addExcuse: (user, task, { text, kind, line, approach }, day) => log(user, 'excuse', day, { task, text, kind, line, approach }),
    // Every remembered excuse, newest first, with what became of its task: done, else started
    // (worked on it), else postponed or rested. No outcome means the task is still open.
    // tried: they began the 10 minutes after giving it.
    history: user => all(
      `SELECT e.task_id, t.title AS task, e.kind, e.text, e.approach, e.day::text AS day, o.type AS outcome,
         EXISTS (SELECT 1 FROM events d WHERE d.user_id = $1 AND d.task_id = e.task_id AND d.type = 'defied' AND d.id > e.id) AS tried
       FROM events e LEFT JOIN tasks t ON t.id = e.task_id LEFT JOIN LATERAL (
         SELECT type FROM events n WHERE n.user_id = $1 AND n.task_id = e.task_id AND n.id > e.id
           AND n.type IN ('done', 'started', 'postponed', 'rested')
         ORDER BY n.type = 'done' DESC, n.type = 'started' DESC, n.id LIMIT 1) o ON true
       WHERE e.user_id = $1 AND e.type = 'excuse' AND e.kind IS NOT NULL ORDER BY e.id DESC LIMIT 100`, user),
    sameExcuse: async (user, kind, day) => (await one(
      `SELECT count(*)::int AS n FROM events WHERE user_id = $1 AND type = 'excuse' AND kind = $2 AND day > $3::date - 7`, user, kind, day)).n,

    cases: user => all(`SELECT id, category, pattern, times, last_day::text AS last_day, status FROM case_files WHERE user_id = $1 ORDER BY times DESC, category`, user),
    // Opens a case, or counts one more. create = false only counts a case that exists. Muted cases stand still.
    countCase: (user, { category, pattern, create }, day) => one(
      create
        ? `INSERT INTO case_files AS c (user_id, category, pattern, last_day) VALUES ($1, $2, $3, $4)
           ON CONFLICT (user_id, category) DO UPDATE SET times = c.times + 1, pattern = excluded.pattern, last_day = excluded.last_day
           WHERE c.status = 'active' RETURNING pattern, times`
        : `UPDATE case_files SET times = times + 1, pattern = $3, last_day = $4
           WHERE user_id = $1 AND category = $2 AND status = 'active' RETURNING pattern, times`, user, category, pattern, day),
    setCase: (user, id, status) => one(`UPDATE case_files SET status = $3 WHERE user_id = $1 AND id = $2 RETURNING id`, user, id, status),
    deleteCase: (user, id) => one(`DELETE FROM case_files WHERE user_id = $1 AND id = $2 RETURNING category`, user, id),
    // Forget what was said about these kinds. That she begged stays, without the reason.
    forgetExcuses: (user, kinds) => all(
      `UPDATE events SET kind = NULL, text = NULL, approach = NULL WHERE user_id = $1 AND type = 'excuse' AND kind = ANY($2::text[])`, user, kinds),

    plans: user => all(`SELECT id, category, then_do FROM plans WHERE user_id = $1 ORDER BY category`, user),
    setPlan: (user, category, then_do) => one(
      `INSERT INTO plans (user_id, category, then_do) VALUES ($1, $2, $3) ON CONFLICT (user_id, category) DO UPDATE SET then_do = excluded.then_do RETURNING id, category, then_do`, user, category, then_do),
    deletePlan: (user, id) => one(`DELETE FROM plans WHERE user_id = $1 AND id = $2 RETURNING id`, user, id),

    // What really happened on each of the last 7 days: finished, tried (started the clock), or neither.
    week: (user, day) => all(
      `SELECT d::date::text AS day, count(e.id) FILTER (WHERE e.type = 'done')::int AS done, count(e.id) FILTER (WHERE e.type = 'defied')::int AS tried
       FROM generate_series($2::date - 6, $2::date, interval '1 day') d LEFT JOIN events e ON e.user_id = $1 AND e.day = d::date AND e.type IN ('done', 'defied')
       GROUP BY d ORDER BY d`, user, day),
    // Everything ever finished or tried, as proof on a bad day.
    proof: user => one(
      `SELECT count(*) FILTER (WHERE type = 'done')::int AS done, count(*) FILTER (WHERE type = 'defied')::int AS tried,
         (max(day) FILTER (WHERE type IN ('done', 'defied', 'excuse')))::text AS last_day FROM events WHERE user_id = $1`, user),

    // Adds to today's bill, or returns nothing if that would pass the limit.
    spend: (day, rupees, limit) => one(
      `INSERT INTO api_spend AS s (day, rupees) SELECT $1::date, $2::float8 WHERE $2::float8 <= $3::float8
       ON CONFLICT (day) DO UPDATE SET rupees = s.rupees + excluded.rupees WHERE s.rupees + excluded.rupees <= $3::float8
       RETURNING rupees`, day, rupees, limit),

    feedback: (user, type, { line }, day) => log(user, type, day, { line }),
    hear: (user, lines) => all(
      `INSERT INTO heard AS h (user_id, line_id) SELECT u.id, l FROM users u, unnest($2::text[]) l WHERE u.id = $1
       ON CONFLICT (user_id, line_id) DO UPDATE SET times = h.times + 1`, user, lines),
    async taste(user) {
      const rows = await all(
        `SELECT type, line_id FROM events WHERE user_id = $1 AND line_id IS NOT NULL AND type IN ('laughed', 'outdated') ORDER BY id DESC LIMIT 200`, user);
      const ids = type => rows.filter(r => r.type === type).map(r => r.line_id);
      return { laughed: ids('laughed'), outdated: ids('outdated'), heard: Object.fromEntries((await all('SELECT line_id, times FROM heard WHERE user_id = $1', user)).map(r => [r.line_id, r.times])) };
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
         FROM (SELECT task_id, min(id) AS first FROM events WHERE user_id = $1 AND type = 'excuse' AND task_id IS NOT NULL GROUP BY task_id) x`, user);
      return { ...t, ...s };
    },

    async me(user, day) {
      const u = await store.user(user);
      if (!u) return { ...NEW_USER, day, dreams: [], tasks: [], tomorrow: [], cases: [], plans: [], week: [], proof: { done: 0, tried: 0, last_day: null }, counts: null };
      await store.rollover(user, day);
      const dreams = await all(`SELECT id, text, short, status, outcome FROM dreams WHERE user_id = $1 ORDER BY created_at`, user);
      for (const d of dreams) d.milestones = await store.milestones(d.id);
      return {
        ...u, id: undefined, day, dreams, cases: await store.cases(user), plans: await store.plans(user), week: await store.week(user, day), proof: await store.proof(user),
        tasks: await all(`SELECT ${TASK} FROM tasks WHERE user_id = $1 AND day = $2 ORDER BY created_at`, user, day),
        tomorrow: await all(`SELECT ${TASK} FROM tasks WHERE user_id = $1 AND day > $2 ORDER BY created_at`, user, day),
        counts: await store.counts(user, day),
      };
    },
  };
  return store;
}
