// Talks to the server. If the page was opened without one, goals and missions are kept in this browser
// under the same rules, and Zoya stays quiet: she never says made-up lines in place of the real thing.
import { UNSURE_SAYS } from './heavy.js';
import { cleanName, NEXT, MAX_OPEN, OPEN, PLACE, HOUSE, earned, counts } from './rules.js';
import { firstTwo } from './help.js';
import { readTask } from '../src/danger.js';

const PROBLEMS = {
  no_key: 'Zoya can\u2019t answer yet. The Sarvam key isn\u2019t set on this server.', offline: 'Zoya can\u2019t answer on this preview page. You can still start missions.', sarvam_unreachable: 'Zoya can\u2019t hear you right now. Try again in a minute.', sarvam_error: 'Zoya can\u2019t hear you right now. Try again in a minute.', bad_reply: 'That came out wrong. Ask her again.', visitor_limit: 'You\u2019ve used today\u2019s share of conversation. Your missions still work.', daily_limit: 'Zoya has talked enough for today. Your missions still work.', enough_open: 'Three missions are already open. Finish or drop one first.', one_at_a_time: 'You\u2019re already on a mission. Pause it first.', wrong_state: 'That mission has already moved on. The list is up to date now.', too_many_goals: 'Nine goals is the limit. Remove one first.', talk_first: 'Tell Zoya what you want first.', no_audio: 'Nothing was recorded. Try again.', bad_goals: 'One of the lines has words Kal Kar won\u2019t save. Change it and try again.', too_early: 'It\u2019s too early for that. Go back to sleep.', too_late: 'Your wake-up time has passed. Tomorrow is another try.', already_up: 'You\u2019ve already been counted this morning.', no_time: 'Set your wake-up time first.', bad_time: 'Choose both times.', bad_name: 'Use letters only, up to 20, and nothing rude.', records: 'The game\u2019s records can\u2019t be reached.', server_error: 'Kal Kar couldn\u2019t save that. Try again in a minute.', network: 'No connection. Check your internet and try again.',
};
export class Problem extends Error { constructor(code) { super(PROBLEMS[code] || 'Something went wrong. Try again.'); this.code = code; } }

let local = false;
export async function api(method, url, body) {
  if (local) return offline(method, url, body);
  let r; const blob = body instanceof Blob;
  try { r = await fetch(url, { method, headers: body && !blob ? { 'Content-Type': 'application/json' } : blob ? { 'Content-Type': body.type } : {}, body: body && !blob ? JSON.stringify(body) : body }); } catch { throw new Problem('network'); }
  const out = await r.json().catch(() => ({})); if (!r.ok) throw new Problem(out.error); return out;
}
export async function connect() { try { const r = await fetch('/api/world'); const ours = /json/.test(r.headers.get('content-type') || ''); if (r.status >= 500 && ours) throw new Problem('records'); if (!r.ok || !ours) throw 0; return await r.json(); } catch (x) { if (x instanceof Problem) throw x; local = true; return offline('GET', '/api/world'); } }

const read = () => { try { return JSON.parse(localStorage.getItem('kk-plan')) || {}; } catch { return {}; } };
let memory = null;
const heavy = text => { const { mode } = readTask(text); return mode === 'care' ? { mode } : mode === 'unsure' ? { mode, say: UNSURE_SAYS.en.say } : null; };
function offline(method, url, body) {
  const w = memory ??= { goals: [], missions: [], unlocks: [], progress: {}, ...read() }, id = url.split('/')[3], out = () => { try { localStorage.setItem('kk-plan', JSON.stringify(w)); } catch { /* kept until the page closes */ } return structuredClone({ ...w, look: null, lang: 'en', tone: 'dry', live: false, voice: false, local: true, room: w.room || [], name: w.name || null, welcome: w.welcome || 0, last: w.last ? { ...w.last, days_ago: Math.floor((Date.now() - w.last.at) / 864e5) } : null, missions: w.missions.filter(m => m.status !== 'abandoned').map(m => ({ ...m, target: m.target || m.minutes * 60, seconds: Math.round(m.worked + (m.status === 'active' ? (Date.now() - m.since) / 1000 : 0)) })) }); };
  if (url === '/api/world' && method === 'GET') return out();
  if (/^\/api\/missions\/[^/]+\/(time|away)$/.test(url)) { const m = w.missions.find(x => x.id === id); if (!m || (url.endsWith('away') && m.status !== 'active')) throw new Problem('wrong_state'); if (url.endsWith('time')) m.target = body.target; else m.since = Math.min(Date.now(), m.since + body.seconds * 1000); return out(); }
  if (url === '/api/help') return heavy(body.text) || { ...firstTwo(body.text, body.kind), by: 'game' };
  if (url === '/api/blueprint' && method === 'PUT') { if (w.goals.length + body.goals.length > 9) throw new Problem('too_many_goals'); for (const g of body.goals) { const goal = { id: crypto.randomUUID(), title: g.title, why: g.why || '', district: g.district, status: 'active' }; w.goals.push(goal); for (const m of g.missions) w.missions.push({ first_step: '', done_when: '', type: 'side', minutes: 15, difficulty: 1, ...m, id: crypto.randomUUID(), goal_id: goal.id, district: g.district, status: 'proposed', worked: 0 }); } return out(); }
  if (/^\/api\/goals\//.test(url) && method === 'DELETE') { w.goals = w.goals.filter(g => g.id !== id); w.missions = w.missions.filter(m => m.goal_id !== id); return out(); }
  if (url === '/api/move') {
    { const s = heavy(`${body.goal} ${body.title}`); if (s) return s; } const old = w.goals.find(g => g.title.toLowerCase() === body.goal.toLowerCase()), m = old && w.missions.find(x => x.goal_id === old.id && x.title.toLowerCase() === body.title.toLowerCase() && ['proposed', 'postponed', 'accepted', 'paused'].includes(x.status)); if (m) return { ...(NEXT[m.status].includes('accepted') ? offline('PATCH', `/api/missions/${m.id}`, { to: 'accepted' }) : out()), mission: m.id };
    if (w.missions.filter(x => OPEN.includes(x.status)).length >= MAX_OPEN) throw new Problem('enough_open'); if (!old && w.goals.length >= 9) throw new Problem('too_many_goals'); const g = old || { id: crypto.randomUUID(), title: body.goal, why: body.why || '', district: PLACE[body.place], status: 'active' }, id = crypto.randomUUID(); if (!old) w.goals.push(g);
    w.missions.push({ id, goal_id: g.id, title: body.title, first_step: body.first_step || '', done_when: body.done_when || '', type: 'side', minutes: body.minutes, difficulty: 1, place: body.place, district: g.district, status: 'accepted', worked: 0 }); return { ...out(), mission: id };
  }
  if (/^\/api\/missions\/[^/]+\/change$/.test(url)) { const m = w.missions.find(x => x.id === id); if (!m || ['active', 'completed', 'abandoned'].includes(m.status)) throw new Problem('wrong_state'); { const s = heavy(body.title); if (s) return s; } Object.assign(m, { title: body.title, minutes: body.minutes, first_step: body.first_step || '', done_when: body.done_when || '' }); return out(); }
  if (/^\/api\/missions\/[^/]+$/.test(url)) {
    const m = w.missions.find(x => x.id === id), to = body.to, fresh = []; if (!m || !NEXT[m.status].includes(to)) throw new Problem('wrong_state'); if (['accepted', 'active'].includes(to) && !OPEN.includes(m.status) && w.missions.filter(x => OPEN.includes(x.status)).length >= MAX_OPEN) throw new Problem('enough_open'); if (to === 'active' && w.missions.some(x => x.status === 'active')) throw new Problem('one_at_a_time');
    if (to === 'completed' || body.progress) w.last = { title: m.title, goal: w.goals.find(g => g.id === m.goal_id)?.title, finished: to === 'completed', at: Date.now() }; if (m.status === 'active') m.worked += (Date.now() - m.since) / 1000; if (to === 'active') { m.since = Date.now(); if (m.worked >= (m.target || m.minutes * 60)) m.target = m.worked + m.minutes * 60; } m.status = to;
    const day = new Date().toDateString(), n = w.day === day ? w.counted || 0 : 0, slow = to === 'completed' && !body.morning && !counts(m.worked, n) ? (m.worked < 60 ? 'quick' : 'enough_today') : undefined;
    if (to === 'completed' && !slow) { w.day = day; w.counted = n + 1; const k = m.place === 'gym' ? 'gym' : m.district; w.progress[k] = (w.progress[k] || 0) + 1; for (const item of earned(w.progress)) if (!w.unlocks.includes(item)) { w.unlocks.push(item); fresh.push(item); } } return { ...out(), fresh, slow };
  }
  if (url === '/api/world' || url === '/api/quick') {
    if (method === 'PATCH') { if (body.name && !cleanName(body.name)) throw new Problem('bad_name'); for (const k of ['sleep_at', 'wake_at', 'room']) if (body[k]) w[k] = body[k]; if (body.name !== undefined) w.name = cleanName(body.name); if (body.welcome !== undefined) w.welcome = body.welcome; return out(); }
    { const s = heavy(body.title); if (s) return s; } const names = { home: 'Home and body', work: 'Work I put off', learn: 'Studies', play: 'Rest and people' }; if (w.missions.filter(x => OPEN.includes(x.status)).length >= MAX_OPEN) throw new Problem('enough_open'); const on = w.missions.find(x => x.status === 'active'); if (on) offline('PATCH', `/api/missions/${on.id}`, { to: 'paused' });
    let g = w.goals.find(x => x.title === names[body.district]); if (!g) w.goals.push(g = { id: crypto.randomUUID(), title: names[body.district], why: '', district: body.district, status: 'active' }); const m = { id: crypto.randomUUID(), goal_id: g.id, title: body.title, first_step: body.first_step || '', done_when: '', type: 'side', minutes: body.minutes, difficulty: 1, place: body.place || HOUSE[body.district], district: body.district, status: 'accepted', worked: 0 }; w.missions.push(m); return offline('PATCH', `/api/missions/${m.id}`, { to: 'active' });
  }
  if (url === '/api/up') { if (!w.wake_at) throw new Problem('no_time'); const n = new Date(), [h, q] = w.wake_at.split(':').map(Number), late = (n.getHours() * 60 + n.getMinutes() - h * 60 - q + 2160) % 1440 - 720, day = n.toDateString(); if (late < -45) throw new Problem('too_early'); if (late > 60) throw new Problem('too_late'); if (w.up === day) throw new Problem('already_up'); const r = offline('POST', '/api/quick', { title: `Got up at ${w.wake_at}`, minutes: 5, district: 'home' }); w.up = day; return offline('PATCH', `/api/missions/${r.missions.find(x => x.status === 'active').id}`, { to: 'completed', morning: true }); }
  throw new Problem('offline');
}
