// The game's facts and rules: goals, missions, what may follow what, and what recorded work changes in the city.
import { cleanLook } from '../game/looks.js';
import { NEXT, REWARDS, MAX_OPEN, OPEN } from '../game/rules.js';
import { Fail, live, voiceOn } from './sarvam.js';
import { safety, read, excuseKind, lafdaOf } from './safety.js';
import { talk, draft, cleanGoals, voiceOf } from './guide.js';


const before = to => Object.keys(NEXT).filter(s => NEXT[s].includes(to));
const MISSION = `m.id, m.goal_id, m.title, m.first_step, m.done_when, m.type, m.minutes, m.difficulty, m.status, g.district, m.worked_seconds + CASE WHEN m.status = 'active' THEN extract(epoch FROM now() - m.started_at)::int ELSE 0 END AS seconds`;

export function gameStore(db, store) {
  const all = async (sql, ...p) => (await db.query(sql, p)).rows, one = async (sql, ...p) => (await all(sql, ...p))[0];
  return {
    settings: async user => ({ look: null, lang: 'en', tone: 'dry', sleep_at: null, wake_at: null, ...await one('SELECT look, lang, tone, sleep_at, wake_at FROM worlds WHERE user_id = $1', user) }),
    set: (user, { look, lang, tone }) => all(`INSERT INTO worlds AS w (user_id, look, lang, tone) VALUES ($1, $2::jsonb, coalesce($3, 'en'), coalesce($4, 'dry')) ON CONFLICT (user_id) DO UPDATE SET look = coalesce($2::jsonb, w.look), lang = coalesce($3, w.lang), tone = coalesce($4, w.tone)`, user, look ? JSON.stringify(look) : null, lang ?? null, tone ?? null),
    times: (user, a, b) => all('UPDATE worlds SET sleep_at = $2, wake_at = $3 WHERE user_id = $1', user, a, b),
    upToday: (user, day) => one('UPDATE worlds SET up_on = $2 WHERE user_id = $1 AND up_on IS DISTINCT FROM $2::date RETURNING user_id', user, day),
    goals: user => all(`SELECT id, title, why, district, status FROM goals WHERE user_id = $1 AND status <> 'dropped' ORDER BY created_at, id`, user),
    missions: user => all(`SELECT ${MISSION} FROM missions m JOIN goals g ON g.id = m.goal_id WHERE m.user_id = $1 AND m.status <> 'abandoned' AND g.status <> 'dropped' ORDER BY m.created_at, m.id`, user),
    mission: (user, id) => one(`SELECT ${MISSION} FROM missions m JOIN goals g ON g.id = m.goal_id WHERE m.user_id = $1 AND m.id = $2`, user, id),
    unlocks: async user => (await all('SELECT item FROM unlocks WHERE user_id = $1 ORDER BY event_id', user)).map(r => r.item),
    progress: async user => Object.fromEntries((await all(`SELECT g.district, count(*)::int AS n FROM missions m JOIN goals g ON g.id = m.goal_id WHERE m.user_id = $1 AND m.status = 'completed' GROUP BY 1`, user)).map(r => [r.district, r.n])),
    async addGoal(user, g) {
      const { id } = await one('INSERT INTO goals (user_id, title, why, district) VALUES ($1, $2, $3, $4) RETURNING id', user, g.title, g.why, g.district);
      await this.addMissions(user, id, g.missions); return id;
    },
    async addMissions(user, goal, missions) {
      let last; for (const [i, m] of missions.entries()) last = (await one(`INSERT INTO missions (user_id, goal_id, title, first_step, done_when, type, minutes, difficulty, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,now() + $9 * interval '1 millisecond') RETURNING id`, user, goal, m.title, m.first_step, m.done_when, m.type, m.minutes, m.difficulty, i)).id;
      return last;
    },
    editGoal: (user, id, { title, status }) => one('UPDATE goals SET title = coalesce($3, title), status = coalesce($4, status) WHERE user_id = $1 AND id = $2 RETURNING id', user, id, title || null, status ?? null),
    // What was finished stays in the history, and so does what it changed in the city.
    async dropGoal(user, id) {
      const g = await one("UPDATE goals SET status = 'dropped' WHERE user_id = $1 AND id = $2 RETURNING id", user, id);
      await all("UPDATE missions SET status = 'abandoned', started_at = NULL WHERE user_id = $1 AND goal_id = $2 AND status <> 'completed'", user, id); return g;
    },
    // The change and its record are one statement, and only happen if the mission is still where we think it is.
    move: (user, id, to, progress, day) => one(`WITH old AS (SELECT id, status, started_at FROM missions WHERE user_id = $1 AND id = $2 AND status = ANY($5::text[]) FOR UPDATE),
        m AS (UPDATE missions x SET status = $3, started_at = CASE WHEN $3 = 'active' THEN now() END,
          worked_seconds = x.worked_seconds + CASE WHEN old.status = 'active' THEN least(4 * 3600, extract(epoch FROM now() - old.started_at)::int) ELSE 0 END FROM old WHERE x.id = old.id RETURNING x.id)
      INSERT INTO mission_events (user_id, mission_id, from_state, to_state, progress, day) SELECT $1, old.id, old.status, $3, $4, $6 FROM old JOIN m ON m.id = old.id RETURNING id, from_state`, user, id, to, progress, before(to), day),
    unlock: (user, item, event) => one('INSERT INTO unlocks (user_id, item, event_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING RETURNING item', user, item, event),
    // The older half of the app keeps the history of excuses by task, so a mission in work is also a task.
    async task(user, title, day) { await store.rollover(user, day); return (await one(`SELECT id FROM tasks WHERE user_id = $1 AND title = $2 AND status = 'planned' ORDER BY day LIMIT 1`, user, title) || await store.addTask(user, { title }, day)).id; },
  };
}

export function gameRoutes(db, store, { voice, care, need, str }) {
  const game = gameStore(db, store), chats = new Map();
  const chat = user => { if (!chats.has(user)) { chats.set(user, []); if (chats.size > 500) chats.delete(chats.keys().next().value); } return chats.get(user); };
  const world = async c => { const [s, goals, missions, unlocks, progress, u] = await Promise.all([game.settings(c.user), game.goals(c.user), game.missions(c.user), game.unlocks(c.user), game.progress(c.user), store.user(c.user)]); return { ...s, look: s.look && cleanLook(s.look), goals, missions, unlocks, progress, live, voice: voiceOn, memory_on: u?.memory_on ?? true, chatted: chat(c.user).length > 0 }; };
  // What Zoya may know: the plan, and the last few excuses with what followed, unless memory is off.
  const facts = async c => { const u = await store.user(c.user), past = u?.memory_on === false ? [] : (await store.history(c.user)).filter(p => p.outcome && !lafdaOf(p.kind).private).slice(0, 3); return { goals: (await game.goals(c.user)).map(g => g.title), open_missions: (await game.missions(c.user)).filter(m => m.status !== 'completed').slice(0, 6).map(m => ({ title: m.title, state: m.status })), before: past.map(p => ({ excuse: p.text || p.kind, about: p.task, then: p.outcome })), said_so_far: chat(c.user).slice(-8) }; };
  const speakUp = async (c, w, said, extra) => {
    const r = await talk(c.ip, w, said, { ...await facts(c), ...extra }); if (r.mode === 'care') { chats.delete(c.user); await care(c); return { mode: 'care' }; }
    if (r.mode === 'talk') { if (said) chat(c.user).push({ they: said }); chat(c.user).push({ you: r.say }); chat(c.user).splice(0, Math.max(0, chat(c.user).length - 12)); }
    return { ...r, voice: voice(r.say, voiceOf(w.lang)) };
  };

  const EVERYDAY = { home: 'Home and body', work: 'Work I put off', learn: 'Studies', play: 'Rest and people' };
  const routes = {
    'GET /api/world': world,
    'PATCH /api/world': async (c, b) => {
      need(b.lang === undefined || ['en', 'hi'].includes(b.lang), 'bad_language'); need(b.tone === undefined || ['gentle', 'dry', 'blunt'].includes(b.tone), 'bad_setting'); need(b.look === undefined || (b.look && typeof b.look === 'object'), 'bad_look');
      const time = v => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v); need((b.sleep_at === undefined && b.wake_at === undefined) || (time(b.sleep_at) && time(b.wake_at)), 'bad_time');
      await store.ensureUser(c.user); await game.set(c.user, { lang: b.lang, tone: b.tone, look: b.look && cleanLook(b.look) }); if (b.wake_at) await game.times(c.user, b.sleep_at, b.wake_at);
    },
    'POST /api/talk': async (c, b) => { const said = need(str(b.text, 400), 'no_text'); await store.ensureUser(c.user); return speakUp(c, await game.settings(c.user), said); },
    // A draft from the conversation. Nothing is saved until the person sends it back with PUT.
    'POST /api/blueprint': async c => {
      const said = chat(c.user); need(said.some(x => x.they), 'talk_first'); const d = await draft(c.ip, await game.settings(c.user), await facts(c)); return { goals: cleanGoals(d.goals) };
    },
    'PUT /api/blueprint': async (c, b) => {
      const goals = need(cleanGoals(b.goals), 'bad_goals'); need(goals.length, 'no_text'); if (safety(JSON.stringify(goals)) === 'care') { await care(c); return { mode: 'care' }; }
      await store.ensureUser(c.user); if ((await game.goals(c.user)).length + goals.length > 9) throw new Fail(400, 'too_many_goals'); for (const g of goals) await game.addGoal(c.user, g); return world(c);
    },
    'PATCH /api/goals/:id': async (c, b, id) => { need(b.status === undefined || ['active', 'paused', 'achieved'].includes(b.status), 'bad_status'); need(await game.editGoal(c.user, id, { title: str(b.title, 80), status: b.status }), 'not_found'); return world(c); },
    'DELETE /api/goals/:id': async (c, b, id) => { need(await game.dropGoal(c.user, id), 'not_found'); return world(c); },
    // { to } moves a mission. { to: 'paused', progress: true } means "I did some of it". { reason } says why it was postponed.
    'PATCH /api/missions/:id': async (c, b, id) => {
      need(Object.hasOwn(NEXT, b.to), 'bad_status'); const m = need(await game.mission(c.user, id), 'not_found'), reason = b.to === 'postponed' ? str(b.reason, 200) : '', seen = read(reason);
      if (seen.mode === 'care') { await care(c); return { mode: 'care' }; }
      if (!NEXT[m.status].includes(b.to)) throw new Fail(409, 'wrong_state'); if (['accepted', 'active'].includes(b.to) && !OPEN.includes(m.status) && (await game.missions(c.user)).filter(x => OPEN.includes(x.status)).length >= MAX_OPEN) throw new Fail(409, 'enough_open');
      if (b.to === 'active' && (await game.missions(c.user)).some(x => x.status === 'active')) throw new Fail(409, 'one_at_a_time');
      const did = b.to === 'completed' || (b.to === 'paused' && b.progress === true), e = await game.move(c.user, id, b.to, did, c.day); if (!e) throw new Fail(409, 'wrong_state');
      if (['active', 'completed', 'postponed'].includes(b.to) || did) {
        const task = await game.task(c.user, m.title, c.day), u = await store.user(c.user), kind = excuseKind(reason);
        if (b.to === 'active') await store.startChallenge(c.user, task, c.day);
        else { if (reason && seen.mode === 'aunty') { const keep = u.memory_on && !lafdaOf(kind).private; await store.addExcuse(c.user, task, { kind: keep ? kind : null, text: keep ? reason : null }, c.day); } await store.finish(c.user, task, b.to === 'completed' ? 'done' : did ? 'started' : seen.mode === 'serious' ? 'rested' : 'postponed', c.day); }
      }
      const fresh = []; if (b.to === 'completed') { const n = (await game.progress(c.user))[m.district]; for (const [at, item] of REWARDS[m.district]) if (n >= at && await game.unlock(c.user, item, e.id)) fresh.push(item); }
      return { ...await world(c), fresh, serious: seen.mode === 'serious' || undefined };
    },
    // Zoya's word on something that has just happened. The facts come from the database, not from the page.
    'POST /api/missions/:id/remark': async (c, b, id) => { const m = need(await game.mission(c.user, id), 'not_found'); const reason = m.status === 'postponed' ? str(b.reason, 200) : ''; return speakUp(c, await game.settings(c.user), reason, { just_happened: { mission: m.title, now: m.status, minutes_worked: Math.round(m.seconds / 60), planned_minutes: m.minutes, first_step: m.first_step, new_in_the_city: m.status === 'completed' || undefined } }); },
    // Something you sit down and start straight away. It is a mission like any other, under one everyday goal for that part of the city.
    'POST /api/quick': async (c, b) => {
      const title = need(str(b.title, 90), 'no_text'); need(Object.hasOwn(EVERYDAY, b.district), 'bad_goals'); if (safety(title) === 'care') { await care(c); return { mode: 'care' }; } const [clean] = cleanGoals([{ title: EVERYDAY[b.district], why: '', district: b.district, missions: [{ title, minutes: b.minutes }] }]) || []; need(clean?.missions.length, 'bad_goals');
      await store.ensureUser(c.user); const mine = await game.missions(c.user), goals = await game.goals(c.user), running = mine.find(m => m.status === 'active'); if (mine.filter(m => OPEN.includes(m.status)).length >= MAX_OPEN) throw new Fail(409, 'enough_open'); if (running) await routes['PATCH /api/missions/:id'](c, { to: 'paused' }, running.id);
      const goal = goals.find(g => g.title === clean.title && g.district === b.district); if (!goal && goals.length >= 9) throw new Fail(400, 'too_many_goals'); const id = await game.addMissions(c.user, goal?.id || await game.addGoal(c.user, { ...clean, missions: [] }), clean.missions);
      await routes['PATCH /api/missions/:id'](c, { to: 'accepted' }, id); return routes['PATCH /api/missions/:id'](c, { to: 'active' }, id);
    },
    // Getting up counts once a morning, and only around the time they set themselves.
    'POST /api/up': async c => {
      const { wake_at: at } = await game.settings(c.user); need(at, 'no_time'); const mins = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; }, now = mins(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date())), late = (now - mins(at) + 2160) % 1440 - 720;
      if (late < -45) throw new Fail(409, 'too_early'); if (late > 60) throw new Fail(409, 'too_late'); if (!await game.upToday(c.user, c.day)) throw new Fail(409, 'already_up');
      const w = await routes['POST /api/quick'](c, { title: `Got up at ${at}`, minutes: 5, district: 'home' }); return routes['PATCH /api/missions/:id'](c, { to: 'completed' }, w.missions.find(m => m.status === 'active').id);
    },
  };
  return routes;
}
