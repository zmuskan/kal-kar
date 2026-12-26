// Stands in for src/store.js in the review copy. Same functions, but everything lives in this
// browser tab: no database. It starts with one dream and one task, and no excuses.
export const today = (now = Date.now()) => new Date(now + 5.5 * 3600e3).toISOString().slice(0, 10);
const add = (day, n) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);
export const NEW_USER = { language: 'hinglish', level: 2, adult: false, paused: false, jokes_off: false, memory_on: true };
export const openDb = async () => null;
export function makeStore() {
  const id = () => crypto.randomUUID(), dreamId = id(), OPEN = { challenge_started_at: null, challenge_paused_at: null };
  let n = 0, user = { ...NEW_USER }, events = [], cases = [], heard = {};
  let plans = [{ id: id(), category: 'avoidance', then_do: 'do only the first 2 minutes' }];
  let tasks = [{ id: id(), dream_id: dreamId, title: 'Open one free tutorial video right now and watch the first 10 minutes', day: today(), status: 'planned', times_moved: 0, minutes: 10, ...OPEN }];
  const dream = { id: dreamId, text: 'I want to become an AI engineer in six months', short: 'AI engineer', status: 'active', outcome: 'My own salary, my own rules' };
  const task = i => tasks.find(t => t.id === i), open = i => { const t = task(i); return t?.status === 'planned' ? t : undefined; };
  const log = (type, day, more = {}) => events.push({ id: ++n, type, day, ...more });
  const s = {
    user: async () => user, ensureUser: async () => {}, spend: async () => true,
    setUser: async (_, set) => { for (const k of ['language', 'level', 'paused', 'jokes_off', 'memory_on']) if (set[k] !== undefined) user[k] = set[k]; if (set.adult) user.adult = true; },
    dream: async (_, i) => (i === dreamId ? dream : undefined), plans: async () => plans, cases: async () => cases.map(c => ({ ...c })),
    task: async (_, i) => task(i) && { ...task(i) },
    setMinutes: async (_, i, minutes) => open(i) && Object.assign(open(i), { minutes }),
    pullToToday: async (_, i, day) => open(i) && open(i).day > day && Object.assign(open(i), { day }),
    startChallenge: async (_, i, day) => { const t = open(i); if (!t) return; Object.assign(t, OPEN, { challenge_started_at: Date.now() }); log('defied', day, { task_id: i }); return { ...t }; },
    pauseChallenge: async (_, i, paused) => {
      const t = open(i); if (!t?.challenge_started_at) return;
      if (paused) t.challenge_paused_at ??= Date.now(); else { t.challenge_started_at += Date.now() - (t.challenge_paused_at ?? Date.now()); t.challenge_paused_at = null; }
      return { ...t };
    },
    finish: async (_, i, outcome, day) => {
      const t = open(i); if (!t) return;
      Object.assign(t, OPEN); if (outcome !== 'started') t.status = outcome;
      log(outcome, day, { task_id: i });
      if (['postponed', 'rested'].includes(outcome)) tasks.push({ ...t, id: id(), day: add(day, 1), status: 'planned', times_moved: t.times_moved + (outcome === 'postponed') });
      return { ...t };
    },
    addExcuse: async (_, task_id, e, day) => log('excuse', day, { task_id, ...e }),
    history: async () => events.filter(e => e.type === 'excuse' && e.kind).reverse().map(e => {
      const after = events.filter(o => o.task_id === e.task_id && o.id > e.id);
      return { task_id: e.task_id, task: task(e.task_id)?.title, kind: e.kind, text: e.text, approach: e.approach, day: e.day, tried: after.some(o => o.type === 'defied'),
        outcome: ['done', 'started'].find(k => after.some(o => o.type === k)) || after.find(o => ['postponed', 'rested'].includes(o.type))?.type || null };
    }),
    sameExcuse: async (_, kind, day) => events.filter(e => e.type === 'excuse' && e.kind === kind && e.day > add(day, -7)).length,
    countCase: async (_, { category, pattern, create }, day) => {
      let c = cases.find(x => x.category === category);
      if (!c) { if (!create) return; cases.push(c = { id: id(), category, times: 0, status: 'active' }); }
      if (c.status !== 'active') return;
      return Object.assign(c, { times: c.times + 1, pattern, last_day: day });
    },
    feedback: async (_, type, { line }, day) => log(type, day, { line_id: line }),
    hear: async (_, ids) => ids.forEach(i => { heard[i] = (heard[i] || 0) + 1; }),
    taste: async () => ({ laughed: events.filter(e => e.type === 'laughed').map(e => e.line_id), outdated: events.filter(e => e.type === 'outdated').map(e => e.line_id), heard }),
    counts: async (_, day) => {
      const t = tasks.filter(x => x.day === day), of = k => t.filter(x => x.status === k).length;
      const begged = [...new Set(events.filter(e => e.type === 'excuse').map(e => e.task_id))];
      return { planned: t.length, done: of('done'), postponed: of('postponed'), rested: of('rested'), open: of('planned'), begged: begged.length, defied: begged.filter(i => events.some(e => e.type === 'defied' && e.task_id === i)).length };
    },
    me: async (_, day) => ({ ...user, day, dreams: [{ ...dream, milestones: [] }], cases: await s.cases(), plans, week: [],
      proof: { done: events.filter(e => e.type === 'done').length, tried: events.filter(e => e.type === 'defied').length, last_day: day },
      tasks: tasks.filter(t => t.day === day).map(t => ({ ...t })), tomorrow: tasks.filter(t => t.day > day).map(t => ({ ...t })), counts: await s.counts(_, day) }),
  };
  return s;
}
