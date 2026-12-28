// The game's facts and rules: goals, missions, what may follow what, and what recorded work changes in the city.
import { cleanLook, cleanWardrobe } from '../game/looks.js';
import { access } from './access.js';
import { MOST } from '../game/focus.js';
import { NEXT, PLACE, MAX_OPEN, OPEN, earned, counts, cleanName, LINES, LINE_SECONDS, EARN_SECONDS, EARN_A_DAY } from '../game/rules.js';
import { Fail, live, voiceOn } from './sarvam.js';
import { readTask, lafdaOf, allowed, sayable } from './safety.js';
import { BLOCKER_IDS, blockerOf } from '../game/blockers.js';
import { timesOf, noteFor, planFor, DAYS, ASK_AGAIN } from '../game/patterns.js';
import { help, plainHelp } from './help.js';
import { KINDS as HELP } from '../game/help.js';
import { talk, sort, unsure, welcome, draft, cleanGoals, voiceOf, VOICES } from './guide.js';


const before = to => Object.keys(NEXT).filter(s => NEXT[s].includes(to));
const MISSION = `m.id, m.goal_id, m.title, m.first_step, m.done_when, m.type, m.minutes, m.difficulty, m.status, m.place, g.district, m.worked_seconds + CASE WHEN m.status = 'active' THEN extract(epoch FROM now() - m.started_at)::int ELSE 0 END AS seconds, coalesce(m.target_seconds, m.minutes * 60) AS target`;

export function gameStore(db, store) {
  const all = async (sql, ...p) => (await db.query(sql, p)).rows, one = async (sql, ...p) => (await all(sql, ...p))[0];
  return {
    settings: async user => ({ look: null, lang: 'en', tone: 'dry', voice: 'shalini', sleep_at: null, wake_at: null, room: [], name: null, welcome: 0, ...await one('SELECT look, wardrobe, lang, tone, voice, sleep_at, wake_at, room, name, welcome FROM worlds WHERE user_id = $1', user) }),
    set: (user, { look, lang, tone }) => all(`INSERT INTO worlds AS w (user_id, look, lang, tone) VALUES ($1, $2::jsonb, coalesce($3, 'en'), coalesce($4, 'dry')) ON CONFLICT (user_id) DO UPDATE SET look = coalesce($2::jsonb, w.look), lang = coalesce($3, w.lang), tone = coalesce($4, w.tone)`, user, look ? JSON.stringify(look) : null, lang ?? null, tone ?? null),
    setWardrobe: (user, w) => all(`INSERT INTO worlds AS w (user_id, wardrobe) VALUES ($1, $2::jsonb) ON CONFLICT (user_id) DO UPDATE SET wardrobe = $2::jsonb`, user, JSON.stringify(w)),
    access: access(all),
    times: (user, a, b) => all('UPDATE worlds SET sleep_at = $2, wake_at = $3 WHERE user_id = $1', user, a, b),
    setVoice: (user, v) => all('UPDATE worlds SET voice = $2 WHERE user_id = $1', user, v),
    setName: (user, v) => all('UPDATE worlds SET name = $2 WHERE user_id = $1', user, v),
    setWelcome: (user, n) => all('UPDATE worlds SET welcome = $2 WHERE user_id = $1', user, n),
    setChallenge: (user, on) => all('UPDATE worlds SET challenge_at = CASE WHEN $2 THEN coalesce(challenge_at, now()) END WHERE user_id = $1', user, on),
    // How many lines are back since the power cut began, from what was really recorded.
    challenge: async user => { const r = await one(`SELECT (SELECT count(DISTINCT m.id)::int FROM mission_events e JOIN missions m ON m.id = e.mission_id WHERE e.user_id = w.user_id AND e.to_state = 'completed' AND e.at >= w.challenge_at AND m.worked_seconds >= $2) AS lit FROM worlds w WHERE w.user_id = $1 AND w.challenge_at IS NOT NULL`, user, LINE); return r ? { lit: Math.min(LINES, r.lit), of: LINES } : null; },
    chat: async user => (await one(`UPDATE worlds SET chat = CASE WHEN chat_at > now() - interval '7 days' THEN chat END WHERE user_id = $1 RETURNING chat`, user))?.chat || [],
    setChat: (user, list) => all(`INSERT INTO worlds AS w (user_id, chat, chat_at) VALUES ($1, $2::jsonb, now()) ON CONFLICT (user_id) DO UPDATE SET chat = $2::jsonb, chat_at = now()`, user, list?.length ? JSON.stringify(list) : null),
    forget: user => all(`UPDATE events SET kind = NULL, text = NULL, approach = NULL WHERE user_id = $1 AND type = 'excuse'`, user),
    // Obstacles: the moments they told us about, and what they have said about each pattern.
    obstacle: (user, kind, day) => store.addExcuse(user, null, { kind }, day),
    obstacles: user => all(`SELECT kind, extract(epoch FROM at) * 1000 AS at FROM events WHERE user_id = $1 AND type = 'excuse' AND kind = ANY($2::text[]) AND at > now() - $3 * interval '1 day'`, user, BLOCKER_IDS, DAYS),
    notes: user => all(`SELECT kind, note, off, coalesce(asked_at < now() - $2 * interval '1 day', true) AS may_ask FROM pattern_notes WHERE user_id = $1`, user, ASK_AGAIN),
    setNote: (user, kind, { note = null, off = null, asked = false }) => all(`INSERT INTO pattern_notes AS p (user_id, kind, note, off, asked_at) VALUES ($1, $2, $3, coalesce($4, false), CASE WHEN $5 THEN now() END) ON CONFLICT (user_id, kind) DO UPDATE SET note = coalesce($3, p.note), off = coalesce($4, p.off), asked_at = CASE WHEN $5 THEN now() ELSE p.asked_at END`, user, kind, note, off, asked),
    async dropPattern(user, kind) { await store.forgetExcuses(user, [kind]); await all('DELETE FROM pattern_notes WHERE user_id = $1 AND kind = $2', user, kind); await all('DELETE FROM plans WHERE user_id = $1 AND category = $2', user, kind); },
    clearNotes: user => all('DELETE FROM pattern_notes WHERE user_id = $1', user),
    dropPlan: (user, kind) => all('DELETE FROM plans WHERE user_id = $1 AND category = $2', user, kind),
    putAway: (user, list) => all('UPDATE worlds SET room = $2::jsonb WHERE user_id = $1', user, JSON.stringify(list)),
    change: (user, id, m) => one(`UPDATE missions SET title = $3, minutes = $4, first_step = $5, done_when = $6 WHERE user_id = $1 AND id = $2 AND status IN ('proposed', 'accepted', 'paused', 'postponed') RETURNING id`, user, id, m.title, m.minutes, m.first_step, m.done_when),
    // The last thing they really did, and how long ago.
    last: user => one(`SELECT m.title, g.title AS goal, e.to_state = 'completed' AS finished, (now()::date - e.at::date) AS days_ago FROM mission_events e JOIN missions m ON m.id = e.mission_id JOIN goals g ON g.id = m.goal_id WHERE e.user_id = $1 AND e.progress AND g.status <> 'dropped' ORDER BY e.id DESC LIMIT 1`, user),
    upToday: (user, day) => one('UPDATE worlds SET up_on = $2 WHERE user_id = $1 AND up_on IS DISTINCT FROM $2::date RETURNING user_id', user, day),
    goals: user => all(`SELECT id, title, why, district, status FROM goals WHERE user_id = $1 AND status <> 'dropped' ORDER BY created_at, id`, user),
    missions: user => all(`SELECT ${MISSION} FROM missions m JOIN goals g ON g.id = m.goal_id WHERE m.user_id = $1 AND m.status <> 'abandoned' AND g.status <> 'dropped' ORDER BY m.created_at, m.id`, user),
    mission: (user, id) => one(`SELECT ${MISSION} FROM missions m JOIN goals g ON g.id = m.goal_id WHERE m.user_id = $1 AND m.id = $2`, user, id),
    unlocks: async user => (await all('SELECT item FROM unlocks WHERE user_id = $1 ORDER BY event_id', user)).map(r => r.item),
    progress: async user => Object.fromEntries((await all(`SELECT CASE WHEN m.place = 'gym' THEN 'gym' ELSE g.district END AS district, count(*)::int AS n FROM missions m JOIN goals g ON g.id = m.goal_id WHERE m.user_id = $1 AND m.status = 'completed' AND m.counts GROUP BY 1`, user)).map(r => [r.district, r.n])),
    async addGoal(user, g) {
      const { id } = await one('INSERT INTO goals (user_id, title, why, district) VALUES ($1, $2, $3, $4) RETURNING id', user, g.title, g.why, g.district);
      await this.addMissions(user, id, g.missions); return id;
    },
    async addMissions(user, goal, missions) {
      let last; for (const [i, m] of missions.entries()) last = (await one(`INSERT INTO missions (user_id, goal_id, title, first_step, done_when, type, minutes, difficulty, place, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,now() + $10 * interval '1 millisecond') RETURNING id`, user, goal, m.title, m.first_step, m.done_when, m.type, m.minutes, m.difficulty, m.place, i)).id;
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
    // How long this session runs, and time that was not work, taken off the clock. Never more than has passed.
    setTarget: (user, id, seconds) => one(`UPDATE missions SET target_seconds = $3 WHERE user_id = $1 AND id = $2 AND status IN ('accepted', 'active', 'paused') RETURNING id`, user, id, seconds),
    takeOff: (user, id, seconds) => one(`UPDATE missions SET started_at = least(now(), started_at + $3 * interval '1 second') WHERE user_id = $1 AND id = $2 AND status = 'active' RETURNING id`, user, id, seconds),
    notCounted: (user, id) => all('UPDATE missions SET counts = false WHERE user_id = $1 AND id = $2', user, id),
    countedOn: async (user, day, but) => (await one(`SELECT count(DISTINCT m.id)::int AS n FROM mission_events e JOIN missions m ON m.id = e.mission_id WHERE e.user_id = $1 AND e.day = $2 AND e.to_state = 'completed' AND m.counts AND m.id <> $3`, user, day, but)).n,
    unlock: (user, item, event) => one('INSERT INTO unlocks (user_id, item, event_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING RETURNING item', user, item, event),
    // The older half of the app keeps the history of excuses by task, so a mission in work is also a task.
    async task(user, title, day) { await store.rollover(user, day); return (await one(`SELECT id FROM tasks WHERE user_id = $1 AND title = $2 AND status = 'planned' ORDER BY day LIMIT 1`, user, title) || await store.addTask(user, { title }, day)).id; },
  };
}

// What each of her voices says when you try it.
export const SAMPLE = { en: { say: 'Hi, I\u2019m Zoya. Tell me what you\u2019ve been putting off, and we\u2019ll do two minutes of it.', aloud: 'Hi, I\u2019m Zoya. Tell me what you\u2019ve been putting off, and we\u2019ll do two minutes of it.' }, hi: { say: 'Hi, main Zoya. Batao kya taal rahe ho, bas do minute karte hain.', aloud: 'Hi, मैं ज़ोया। बताओ क्या टाल रहे हो, बस दो minute करते हैं।' } };

const LINE = Number(process.env.LINE_SECONDS ?? LINE_SECONDS), LEAST = Number(process.env.EARN_SECONDS ?? EARN_SECONDS), MOST_A_DAY = Number(process.env.EARN_A_DAY ?? EARN_A_DAY);
export function gameRoutes(db, store, { voice, care, need, str }) {
  const game = gameStore(db, store), chats = new Map();
  // The last few turns, so that she can pick up where you left off. Kept for a week, and only while memory is on.
  const recall = async user => { if (chats.has(user)) return; const kept = (await store.user(user))?.memory_on === false ? [] : await game.chat(user); if (!chats.has(user)) chat(user).push(...kept); };
  const remember = async user => game.setChat(user, (await store.user(user))?.memory_on === false ? null : chat(user));
  const chat = user => { if (!chats.has(user)) { chats.set(user, []); if (chats.size > 500) chats.delete(chats.keys().next().value); } return chats.get(user); };
  // What keeps getting in the way. Switched-off patterns are listed for the person, and used by nobody.
  const GAP = Number(process.env.OBSTACLE_GAP_MINUTES || 10) * 60e3;
  const patterns = async user => {
    const [seen, notes, plans, w] = await Promise.all([game.obstacles(user), game.notes(user), store.plans(user), game.settings(user)]);
    return BLOCKER_IDS.map(kind => { const n = notes.find(x => x.kind === kind), times = timesOf(seen.filter(x => x.kind === kind).map(x => x.at), GAP), then = plans.find(p => p.category === kind)?.then_do; return { kind, times, off: !!n?.off, mine: !!n?.note, note: n?.note || (times ? noteFor(kind, times, w.lang) : ''), ...planFor(kind, w.lang), plan: then || null, may_ask: n?.may_ask ?? true }; }).filter(p => p.times || p.plan || p.mine || p.off).sort((a, b) => b.times - a.times);
  };
  // Remembers one obstacle, if they allow it. After a repeat with no plan yet, one plan is offered.
  const met = async (c, kind, already) => {
    if (!BLOCKER_IDS.includes(kind) || (await store.user(c.user))?.memory_on === false || (await game.notes(c.user)).some(n => n.kind === kind && n.off)) return; if (!already) await game.obstacle(c.user, kind, c.day);
    const p = (await patterns(c.user)).find(x => x.kind === kind); if (!p || p.times < 2 || p.plan || !p.may_ask) return; await game.setNote(c.user, kind, { asked: true }); return p;
  };
  const plansOf = async user => Object.fromEntries((await patterns(user)).filter(p => p.plan && !p.off).map(p => [p.kind, p.plan]));
  const world = async c => { await recall(c.user); const [challenge, s, goals, missions, unlocks, progress, u, last, plans] = await Promise.all([game.challenge(c.user), game.settings(c.user), game.goals(c.user), game.missions(c.user), game.unlocks(c.user), game.progress(c.user), store.user(c.user), game.last(c.user), plansOf(c.user)]); return { plans: u?.memory_on === false ? {} : plans, ...s, challenge, speaker: s.voice, last: last || null, look: s.look && cleanLook(s.look), wardrobe: cleanWardrobe(s.wardrobe), features: await game.access.list(c.user), goals, missions, unlocks, progress, live, voice: voiceOn, voices: VOICES, memory_on: u?.memory_on ?? true, chatted: chat(c.user).length > 0 }; };
  // What Zoya may know: the plan, and the last few excuses with what followed, unless memory is off.
  const PLACES = { flat: 'their flat', class: 'the study hall', cowork: 'the co-working space', gym: 'the gym', dhaba: 'the dhaba', home: 'the street where they live', work: 'the career district', learn: 'the library district', play: 'the park district' };
  // Her last line was a question with nothing offered, and they have answered it.
  const asked = list => { const t = list.findLast(x => x.you); return !!t && !t.offered && t.you.includes('?'); };
  const facts = async c => { const u = await store.user(c.user), knows = u?.memory_on !== false, past = !knows ? [] : (await store.history(c.user)).filter(p => p.outcome && !lafdaOf(p.kind).private).slice(0, 3); return { their_name: (await game.settings(c.user)).name || undefined, wants_harder_missions: !!await game.challenge(c.user) || undefined, goals: (await game.goals(c.user)).map(g => g.title), open_missions: (await game.missions(c.user)).filter(m => m.status !== 'completed').slice(0, 6).map(m => ({ title: m.title, state: m.status })), before: past.map(p => ({ excuse: p.text || p.kind, about: p.task, then: p.outcome })), their_own_plans: knows ? (await patterns(c.user)).filter(p => p.plan && !p.off).map(p => `${p.when}, ${p.plan}`) : [], where: Object.hasOwn(PLACES, c.where) ? PLACES[c.where] : undefined, last_time: knows && await game.last(c.user) || undefined, finished_lately: !knows ? [] : (await game.missions(c.user)).filter(m => m.status === 'completed').slice(-5).map(m => m.title), said_so_far: chat(c.user).slice(-8), you_already_asked: asked(chat(c.user)) || undefined }; };
  const speakUp = async (c, w, said, extra) => {
    await recall(c.user);
    const r = await talk(c.ip, w, said, { ...await facts(c), ...extra }); if (r.mode === 'care') { chats.set(c.user, []); await game.setChat(c.user, null); await care(c); return { mode: 'care' }; }
    const pattern = r.blocker || r.mode === 'rescue' ? await met(c, r.blocker || 'phone', !!extra.just_happened) : undefined;
    if (r.mode === 'rescue') { chat(c.user).push({ they: said }); await remember(c.user); return { ...r, pattern }; }
    if (r.mode === 'talk') { if (said) chat(c.user).push({ they: said, reason: r.blocker }); chat(c.user).push({ you: r.say, offered: r.move?.title }); chat(c.user).splice(0, Math.max(0, chat(c.user).length - 12)); await remember(c.user); }
    return { ...r, aloud: undefined, pattern, voice: r.mode === 'unsure' ? null : voice(r.aloud || r.say, voiceOf(w), r.mood === 'serious') };
  };

  // Distress brings care, and heavy words a question. Neither is ever saved as a mission.
  const heavy = async (c, text) => { const { mode } = readTask(text); if (mode === 'care') { await care(c); return { mode: 'care' }; } return mode === 'unsure' ? unsure(await game.settings(c.user)) : null; };
  const EVERYDAY = { home: 'Home and body', work: 'Work I put off', learn: 'Studies', play: 'Rest and people' };
  const routes = {
    'GET /api/world': world,
    'PATCH /api/world': async (c, b) => {
      need(b.lang === undefined || ['en', 'hi'].includes(b.lang), 'bad_language'); need(b.speaker === undefined || VOICES.includes(b.speaker), 'bad_setting'); need(b.tone === undefined || ['gentle', 'dry', 'blunt'].includes(b.tone), 'bad_setting'); need(b.look === undefined || (b.look && typeof b.look === 'object'), 'bad_look'); need(b.wardrobe === undefined || (b.wardrobe && typeof b.wardrobe === 'object'), 'bad_look');
      const name = b.name === undefined || b.name === '' ? '' : need(cleanName(b.name), 'bad_name'); need(!name || sayable(name), 'bad_name'); need(b.welcome === undefined || (Number.isInteger(b.welcome) && b.welcome >= 0 && b.welcome <= 9), 'bad_setting'); need(b.challenge === undefined || typeof b.challenge === 'boolean', 'bad_setting');
      const time = v => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v); need((b.sleep_at === undefined && b.wake_at === undefined) || (time(b.sleep_at) && time(b.wake_at)), 'bad_time'); need(b.room === undefined || (Array.isArray(b.room) && b.room.length <= 20 && b.room.every(x => typeof x === 'string' && x.length < 30)), 'bad_setting');
      await store.ensureUser(c.user); await game.set(c.user, { lang: b.lang, tone: b.tone, look: b.look && cleanLook(b.look) }); if (b.wardrobe) await game.setWardrobe(c.user, cleanWardrobe(b.wardrobe)); if (b.wake_at) await game.times(c.user, b.sleep_at, b.wake_at); if (b.name !== undefined) await game.setName(c.user, name || null); if (b.welcome !== undefined) await game.setWelcome(c.user, b.welcome); if (b.challenge !== undefined) await game.setChallenge(c.user, b.challenge); if (b.speaker) await game.setVoice(c.user, b.speaker); if (b.room) await game.putAway(c.user, [...new Set(b.room.filter(x => x.startsWith('flat-')))]);
    },
    // Exactly what Zoya is told about them, so that they can read it, and a way to make her forget it.
    'GET /api/memory': async c => { await recall(c.user); const f = await facts(c); return { on: (await store.user(c.user))?.memory_on !== false, goals: f.goals, finished: f.finished_lately, excuses: f.before.map(x => ({ about: x.about, said: x.excuse })), chat: chat(c.user).filter(x => x.they).map(x => x.they) }; },
    'DELETE /api/memory': async c => { chats.set(c.user, []); await game.setChat(c.user, null); await game.forget(c.user); await game.clearNotes(c.user); },
    'GET /api/patterns': async c => ({ patterns: await patterns(c.user) }),
    // One pattern at a time: reword it, leave it alone, keep a plan for it, or forget it altogether.
    'POST /api/patterns': async (c, b) => {
      need(BLOCKER_IDS.includes(b.kind), 'bad_setting'); need(b.off === undefined || typeof b.off === 'boolean', 'bad_setting'); const note = str(b.note, 160), then = str(b.then_do, 160); need(allowed(`${note} ${then}`), 'bad_goals'); const stop = await heavy(c, `${note}. ${then}`); if (stop) return stop;
      await store.ensureUser(c.user); if (b.forget === true) await game.dropPattern(c.user, b.kind); else { if (note || b.off !== undefined) await game.setNote(c.user, b.kind, { note: note || null, off: b.off ?? null }); if (then) await store.setPlan(c.user, b.kind, then); else if (b.then_do === '') await game.dropPlan(c.user, b.kind); }
      return { patterns: await patterns(c.user), plans: await plansOf(c.user) };
    },
    // One tap on what is in the way. Only the kind is kept, and only if memory is on.
    'POST /api/obstacle': async (c, b) => { need(BLOCKER_IDS.includes(b.kind), 'bad_setting'); await store.ensureUser(c.user); return { pattern: await met(c, b.kind) }; },
    // The first two minutes of a real task. Nothing is saved and nothing is sent: the person reads it, changes it and uses it.
    'POST /api/help': async (c, b) => {
      const said = need(str(b.text, 1500), 'no_text'), kind = HELP.includes(b.kind) ? b.kind : undefined, stop = await heavy(c, said); if (stop) return stop; const w = await game.settings(c.user), plain = why => ({ ...plainHelp(said, kind, w.lang), by: 'game', why });
      if (!allowed(said)) return plain(); if (!live) return plain('no_key');
      try {
        const sorted = await sort(c.ip, said); if (sorted === 'care') { await care(c); return { mode: 'care' }; } if (['unsure', 'health', 'money', 'hurt'].includes(sorted)) return unsure(w); if (sorted === 'sidestep') return plain();
        return { ...await help(c.ip, { lang: w.lang, said, kind }), by: 'zoya' };
      } catch (x) { if (x instanceof Fail) return plain(x.code); throw x; }
    },
    'POST /api/talk': async (c, b) => { c.where = b.where; const said = need(str(b.text, 400), 'no_text'); await store.ensureUser(c.user); await recall(c.user); const list = chat(c.user), offered = list.findLast(x => x.offered);
      // "Not today" is remembered, so that the same move doesn't come straight back. So is the reason they gave a moment ago.
      if (b.turned_down === true && offered) offered.turned_down = true; const before = list.findLast(x => x.they)?.reason; return speakUp(c, await game.settings(c.user), said, { blocker: BLOCKER_IDS.includes(b.blocker) ? b.blocker : blockerOf(said) || (before === 'phone' ? undefined : before) }); },
    // The first words of a visit. Someone with no goals yet is greeted by the page itself, which costs nothing.
    'POST /api/hello': async (c, b) => { c.where = b.where; need((await game.goals(c.user)).length, 'not_found'); await recall(c.user); const w = await game.settings(c.user), r = await welcome(c.ip, w, await facts(c)); chat(c.user).push({ you: r.say, offered: r.move?.title }); await remember(c.user); return { ...r, aloud: undefined, voice: voice(r.aloud || r.say, voiceOf(w)) }; },
    // One fixed line in any of her voices, to choose by ear. Each is made once and kept, so listening again is free.
    'POST /api/voices': async (c, b) => { need(VOICES.includes(b.speaker), 'bad_setting'); if (!voiceOn) throw new Fail(503, live ? 'voice_off' : 'no_key'); const { lang } = await game.settings(c.user); return { say: SAMPLE[lang].say, voice: voice(SAMPLE[lang].aloud, voiceOf({ lang, voice: b.speaker })) }; },
    // "Let's go": the goal and its one small mission are saved together, already accepted. Pressing it is the approval.
    'POST /api/move': async (c, b) => {
      const place = Object.hasOwn(PLACE, b.place) ? b.place : 'flat', [g] = need(cleanGoals([{ title: b.goal, why: b.why, district: PLACE[place], missions: [{ ...b, place }] }]), 'bad_goals'); need(g?.missions.length, 'bad_goals'); const stop = await heavy(c, JSON.stringify(g)); if (stop) return stop;
      await store.ensureUser(c.user); const goals = await game.goals(c.user);
      const same = goals.find(x => x.title.toLowerCase() === g.title.toLowerCase()), waiting = same && (await game.missions(c.user)).find(m => m.goal_id === same.id && ['proposed', 'postponed', 'accepted', 'paused'].includes(m.status) && m.title.toLowerCase() === g.missions[0].title.toLowerCase());
      if (waiting) return { ...(NEXT[waiting.status].includes('accepted') ? await routes['PATCH /api/missions/:id'](c, { to: 'accepted' }, waiting.id) : await world(c)), mission: waiting.id };
      if ((await game.missions(c.user)).filter(m => OPEN.includes(m.status)).length >= MAX_OPEN) throw new Fail(409, 'enough_open'); if (!same && goals.length >= 9) throw new Fail(400, 'too_many_goals'); const id = await game.addMissions(c.user, same?.id || await game.addGoal(c.user, { ...g, missions: [] }), g.missions);
      return { ...await routes['PATCH /api/missions/:id'](c, { to: 'accepted' }, id), mission: id };
    },
    // A mission can be made smaller or different until it is running.
    'POST /api/missions/:id/change': async (c, b, id) => {
      const m = need(await game.mission(c.user, id), 'not_found'), [g] = need(cleanGoals([{ title: 'x', district: m.district, missions: [{ first_step: '', done_when: '', ...b, minutes: b.minutes ?? m.minutes }] }]), 'bad_goals'); need(g.missions.length, 'no_text'); const stop = await heavy(c, g.missions[0].title); if (stop) return stop;
      if (!await game.change(c.user, id, g.missions[0])) throw new Fail(409, 'wrong_state'); return world(c);
    },
    // A draft from the conversation. Nothing is saved until the person sends it back with PUT.
    'POST /api/blueprint': async c => {
      await recall(c.user); const said = chat(c.user); need(said.some(x => x.they), 'talk_first'); const d = await draft(c.ip, await game.settings(c.user), await facts(c)); return { goals: cleanGoals(d.goals) };
    },
    'PUT /api/blueprint': async (c, b) => {
      const goals = need(cleanGoals(b.goals), 'bad_goals'); need(goals.length, 'no_text'); const stop = await heavy(c, JSON.stringify(goals)); if (stop) return stop;
      await store.ensureUser(c.user); if ((await game.goals(c.user)).length + goals.length > 9) throw new Fail(400, 'too_many_goals'); for (const g of goals) await game.addGoal(c.user, g); return world(c);
    },
    'PATCH /api/goals/:id': async (c, b, id) => { need(b.status === undefined || ['active', 'paused', 'achieved'].includes(b.status), 'bad_status'); need(await game.editGoal(c.user, id, { title: str(b.title, 80), status: b.status }), 'not_found'); return world(c); },
    'DELETE /api/goals/:id': async (c, b, id) => { need(await game.dropGoal(c.user, id), 'not_found'); return world(c); },
    // { to } moves a mission. { to: 'paused', progress: true } means "I did some of it". { reason } says why it was postponed.
    'PATCH /api/missions/:id': async (c, b, id) => {
      need(Object.hasOwn(NEXT, b.to), 'bad_status'); const m = need(await game.mission(c.user, id), 'not_found'), reason = b.to === 'postponed' ? str(b.reason, 200) : '', seen = readTask(reason);
      if (seen.mode === 'care') { await care(c); return { mode: 'care' }; }
      if (!NEXT[m.status].includes(b.to)) throw new Fail(409, 'wrong_state'); if (['accepted', 'active'].includes(b.to) && !OPEN.includes(m.status) && (await game.missions(c.user)).filter(x => OPEN.includes(x.status)).length >= MAX_OPEN) throw new Fail(409, 'enough_open');
      if (b.to === 'active' && (await game.missions(c.user)).some(x => x.status === 'active')) throw new Fail(409, 'one_at_a_time');
      if (b.to === 'active' && m.seconds >= m.target) await game.setTarget(c.user, id, Math.min(MOST, m.seconds + m.minutes * 60)); const did = b.to === 'completed' || (b.to === 'paused' && b.progress === true), e = await game.move(c.user, id, b.to, did, c.day); if (!e) throw new Fail(409, 'wrong_state');
      if (['active', 'completed', 'postponed'].includes(b.to) || did) {
        const task = await game.task(c.user, m.title, c.day), u = await store.user(c.user), kind = blockerOf(reason) || 'other';
        if (b.to === 'active') await store.startChallenge(c.user, task, c.day);
        else { if (reason && seen.mode === 'ok') { const keep = u.memory_on && !lafdaOf(kind).private; await store.addExcuse(c.user, task, { kind: keep ? kind : null, text: keep ? reason : null }, c.day); } await store.finish(c.user, task, b.to === 'completed' ? 'done' : did ? 'started' : seen.mode === 'serious' ? 'rested' : 'postponed', c.day); }
      }
      const pattern = reason && seen.mode === 'ok' ? await met(c, blockerOf(reason), true) : undefined, fresh = []; let slow; if (b.to === 'completed') { if (!c.morning && !counts(m.seconds, await game.countedOn(c.user, c.day, id), LEAST, MOST_A_DAY)) { await game.notCounted(c.user, id); slow = m.seconds < LEAST ? 'quick' : 'enough_today'; } if (!slow) for (const item of earned(await game.progress(c.user))) if (await game.unlock(c.user, item, e.id)) fresh.push(item); }
      return { ...await world(c), fresh, slow, pattern, serious: seen.mode === 'serious' || undefined };
    },
    'POST /api/missions/:id/time': async (c, b, id) => { need(Number.isInteger(b.target) && b.target >= 60 && b.target <= MOST, 'bad_time'); need(await game.mission(c.user, id), 'not_found'); if (!await game.setTarget(c.user, id, b.target)) throw new Fail(409, 'wrong_state'); return world(c); },
    // They came back and said that some of the time was not work.
    'POST /api/missions/:id/away': async (c, b, id) => { need(Number.isInteger(b.seconds) && b.seconds > 0 && b.seconds <= 30 * 86400, 'bad_time'); need(await game.mission(c.user, id), 'not_found'); if (!await game.takeOff(c.user, id, b.seconds)) throw new Fail(409, 'wrong_state'); return world(c); },
    // Zoya's word on something that has just happened. The facts come from the database, not from the page.
    'POST /api/missions/:id/remark': async (c, b, id) => { const m = need(await game.mission(c.user, id), 'not_found'); const reason = m.status === 'postponed' ? str(b.reason, 200) : ''; return speakUp(c, await game.settings(c.user), reason, { just_happened: { mission: m.title, now: m.status, minutes_worked: Math.round(Math.min(m.seconds, m.target) / 60) || undefined, planned_minutes: m.minutes, first_step: m.first_step } }); },
    // Something you sit down and start straight away. It is a mission like any other, under one everyday goal for that part of the city.
    'POST /api/quick': async (c, b) => {
      const title = need(str(b.title, 90), 'no_text'); need(Object.hasOwn(EVERYDAY, b.district), 'bad_goals'); const stop = await heavy(c, title); if (stop) return stop; const [clean] = cleanGoals([{ title: str(b.goal, 80) || EVERYDAY[b.district], why: '', district: b.district, missions: [{ title, first_step: b.first_step, minutes: b.minutes, place: b.place }] }]) || []; need(clean?.missions.length, 'bad_goals');
      await store.ensureUser(c.user); const mine = await game.missions(c.user), goals = await game.goals(c.user), running = mine.find(m => m.status === 'active'); if (mine.filter(m => OPEN.includes(m.status)).length >= MAX_OPEN) throw new Fail(409, 'enough_open'); if (running) await routes['PATCH /api/missions/:id'](c, { to: 'paused' }, running.id);
      const goal = goals.find(g => g.title === clean.title && g.district === b.district); if (!goal && goals.length >= 9) throw new Fail(400, 'too_many_goals'); const id = await game.addMissions(c.user, goal?.id || await game.addGoal(c.user, { ...clean, missions: [] }), clean.missions);
      await routes['PATCH /api/missions/:id'](c, { to: 'accepted' }, id); return routes['PATCH /api/missions/:id'](c, { to: 'active' }, id);
    },
    // Getting up counts once a morning, and only around the time they set themselves.
    'POST /api/up': async c => {
      const { wake_at: at } = await game.settings(c.user); need(at, 'no_time'); const mins = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; }, now = mins(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date())), late = (now - mins(at) + 2160) % 1440 - 720;
      if (late < -45) throw new Fail(409, 'too_early'); if (late > 60) throw new Fail(409, 'too_late'); if (!await game.upToday(c.user, c.day)) throw new Fail(409, 'already_up');
      const w = await routes['POST /api/quick'](c, { title: `Got up at ${at}`, minutes: 5, district: 'home' }); return routes['PATCH /api/missions/:id']({ ...c, morning: true }, { to: 'completed' }, w.missions.find(m => m.status === 'active').id);
    },
  };
  return routes;
}
