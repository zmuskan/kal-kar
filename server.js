import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb, makeStore, today, NEW_USER } from './src/store.js';
import { live, LANGUAGES, Fail, listen, speak, useLedger } from './src/sarvam.js';
import { plan, react, serious, plain, LEVEL3 } from './src/aunty.js';
import { safety, excuseKind, lafdaOf, LAFDE } from './src/safety.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const store = makeStore(await openDb(process.env.DATABASE_URL, process.env.DATA_DIR || path.join(ROOT, '.data')));
useLedger(store.spend);

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const need = (v, code) => { if (!v) throw new Fail(code === 'not_found' ? 404 : 400, code); return v; };

// Spoken lines wait here until the browser asks for the sound, so visitors can
// only make Aunty say things she wrote herself.
const voices = new Map();
function present(result, language) {
  // Library lines are Hindi and English, whatever language is chosen.
  const lang = result.backup || result.fixed ? 'hinglish' : language;
  const clip = say => {
    const key = randomUUID();
    voices.set(key, { say, lang });
    if (voices.size > 300) voices.delete(voices.keys().next().value);
    return `/api/voice/${key}`;
  };
  return {
    mode: result.mode, backup: result.backup, reason: result.reason,
    // voice is a list to play in order. A [beep] is never sent to Bulbul: the app plays its own.
    lines: result.lines.map(({ caption, say, id }) => ({
      caption, say, id,
      voice: live ? say.split(/(\[beep\])/i).map(x => x.trim()).filter(x => /[\p{L}\p{N}]/u.test(x)).map(x => (/^\[beep\]$/i.test(x) ? 'beep' : clip(x))) : null,
    })),
  };
}

const context = async c => {
  const u = await store.user(c.user) || NEW_USER;
  return { ip: c.ip, day: c.day, language: u.language, level: LEVEL3 === 'off' ? Math.min(u.level, 2) : u.level, joking: !u.jokes_off, paused: u.paused, memory: u.memory_on, taste: await store.taste(c.user) };
};
// Real distress: the jokes stay off until the user turns them back on.
const care = async c => {
  await store.ensureUser(c.user);
  await store.setUser(c.user, { jokes_off: true });
  return { mode: 'care', lines: [] };
};
const facts = async (c, task) => {
  const dream = task.dream_id && await store.dream(c.user, task.dream_id);
  return { dream: dream?.text, short: dream?.short || task.title, task: task.title, times_postponed: task.times_moved };
};
const kindsOf = category => (category === 'avoidance' ? LAFDE.avoidance_kinds : [category]);
const openTask = async (c, id) => {
  const t = need(await store.task(c.user, id), 'not_found');
  if (t.status !== 'planned') throw new Fail(409, 'task_closed');
  return t;
};

const routes = {
  'GET /api/me': async c => ({ live, level3: LEVEL3 !== 'off', lafde: LAFDE.lafde, languages: Object.entries(LANGUAGES).map(([id, l]) => ({ id, name: l.name })), now: Date.now(), ...await store.me(c.user, c.day) }),
  'PATCH /api/me': async (c, b) => {
    const has = k => b[k] !== undefined;
    if (has('language')) need(typeof b.language === 'string' && Object.hasOwn(LANGUAGES, b.language), 'bad_language');
    for (const k of ['paused', 'jokes_off', 'memory_on', 'adult']) need(!has(k) || typeof b[k] === 'boolean', 'bad_setting');
    if (has('level')) {
      need([1, 2, 3].includes(b.level), 'bad_level');
      if (b.level === 3) {
        if (LEVEL3 === 'off') throw new Fail(403, 'level3_off');
        if (b.adult !== true && !(await store.user(c.user))?.adult) throw new Fail(403, 'adults_only');
      }
    }
    await store.ensureUser(c.user);
    await store.setUser(c.user, b);
  },
  'DELETE /api/me': async c => { await store.deleteUser(c.user); },

  'POST /api/dreams': async (c, b) => {
    const text = need(str(b.text, 300), 'no_text');
    await store.ensureUser(c.user);
    if ((await store.me(c.user, c.day)).dreams.length >= 12) throw new Fail(400, 'too_many_dreams');
    const ctx = await context(c);
    const p = await plan(ctx, { dream: text });
    if (p.mode === 'care') return care(c);
    const { id } = await store.addDream(c.user, { text, ...p }, c.day);
    return { id, ...present(p, ctx.language) };
  },
  'PATCH /api/dreams/:id': async (c, b, id) => {
    need(b.status === undefined || ['active', 'paused', 'achieved'].includes(b.status), 'bad_status');
    need(await store.updateDream(c.user, id, { short: str(b.short, 60) || null, status: b.status }), 'not_found');
  },
  'DELETE /api/dreams/:id': async (c, b, id) => { need(await store.deleteDream(c.user, id), 'not_found'); },
  'PATCH /api/milestones/:id': async (c, b, id) => {
    const done = typeof b.done === 'boolean' ? b.done : null;
    need(await store.updateMilestone(c.user, id, { title: str(b.title, 100) || null, when: str(b.when, 30) || null, done }), 'not_found');
  },
  'POST /api/dreams/:id/next-task': async (c, b, id) => {
    const d = need(await store.dream(c.user, id), 'not_found');
    const ctx = await context(c);
    const p = await plan(ctx, { dream: d.text, milestones: await store.milestones(id), done: await store.doneTitles(c.user, id) });
    if (p.mode === 'care') return care(c);
    const task = await store.addTask(c.user, { title: p.task, dream: id }, c.day);
    return { task, ...present(p, ctx.language) };
  },

  'POST /api/tasks': async (c, b) => {
    const title = need(str(b.title, 140), 'no_text');
    if (safety(title) === 'care') return care(c);
    await store.ensureUser(c.user);
    if ((await store.counts(c.user, c.day)).open >= 30) throw new Fail(400, 'too_many_tasks');
    if (b.dream_id) need(UUID.test(b.dream_id) && await store.dream(c.user, b.dream_id), 'not_found');
    return { task: await store.addTask(c.user, { title, dream: b.dream_id }, c.day) };
  },
  'PATCH /api/tasks/:id': async (c, b, id) => {
    if (b.today) return void need(await store.pullToToday(c.user, id, c.day), 'not_found');
    if (safety(str(b.title, 140)) === 'care') return care(c);
    need(await store.renameTask(c.user, id, need(str(b.title, 140), 'no_text')), 'not_found');
  },
  'DELETE /api/tasks/:id': async (c, b, id) => { need(await store.deleteTask(c.user, id), 'not_found'); },

  // What is getting in the way. { text } in their words, or { category }, and
  // { answer } once Aunty has asked her one question about it.
  'POST /api/tasks/:id/lafda': async (c, b, id) => {
    const text = str(b.text, 300);
    const picked = b.category === undefined ? null : need(LAFDE.lafde.find(l => l.kind === b.category), 'bad_category');
    need(text || picked, 'no_text');
    // Words of real distress are never saved, counted or sent onward.
    if (safety(text) === 'care') return care(c);
    const task = await openTask(c, id);
    const ctx = await context(c);
    const kind = picked && picked.kind !== 'avoidance' ? picked.kind : excuseKind(text);
    const lafda = lafdaOf(kind);
    const ask = l => ({ ask: { category: l.kind, question: l.question, answers: l.answers.map(({ id, text }) => ({ id, text })) }, lines: [] });

    const answer = b.answer === undefined ? null : need(lafda.answers?.find(a => a.id === b.answer), 'bad_answer');
    if (answer?.stop) return present(serious(ctx, answer.stop), ctx.language);
    if (safety(text) === 'serious') return present(await react(ctx, 'excuse', { excuse: text }), ctx.language);
    if (lafda.private && !answer) return ask(lafda);

    // Nothing is counted or remembered for a relationship or money unless there is a case file for it.
    const file = ctx.memory && (await store.cases(c.user)).find(f => f.category === lafda.kind && f.status === 'active');
    const counts = ctx.memory && kind !== 'other' && (!lafda.private || file);
    const r = await react(ctx, 'excuse', {
      ...await facts(c, task), excuse: text || answer?.text || lafda.name, kind, situation: answer?.text,
      same_excuse_this_week: counts ? await store.sameExcuse(c.user, kind, c.day) + 1 : 1,
      case_file: file ? { pattern: file.pattern, times: file.times + 1 } : undefined,
      older_excuses: ctx.memory && !lafda.private ? (await store.excuses(c.user)).map(e => e.text) : [],
    });
    if (r.mode === 'care') return care(c);
    if (r.stop) return present(r, ctx.language); // illness, grief, money: not an excuse, not saved
    const found = lafdaOf(r.kind || kind);
    if (found.private && !answer) return ask(found); // Sarvam saw a private matter that our list missed

    const known = r.kind || kind;
    const remember = ctx.memory && (!found.private || file);
    await store.addExcuse(c.user, id, { kind: remember ? known : null, text: remember && !found.private ? text || null : null, line: r.lines[0]?.id }, c.day);
    const now = ctx.memory && await store.countCase(c.user, { category: found.kind, pattern: answer?.text || found.name, create: !found.private }, c.day);
    return {
      category: found.kind, name: found.name, action: found.action,
      count: remember && known !== 'other' ? await store.sameExcuse(c.user, known, c.day) : 0, times: now?.times || 0,
      // The app may offer to remember this. It holds one of our own phrases, not their words.
      ask_to_remember: ctx.memory && found.private && !(await store.cases(c.user)).some(f => f.category === found.kind) ? { category: found.kind, answer: answer.id } : undefined,
      ...present(r, ctx.language),
    };
  },

  // "Yes, remember this", for a relationship or money pattern.
  'POST /api/cases': async (c, b) => {
    const lafda = need(LAFDE.lafde.find(l => l.kind === b.category && l.private), 'bad_category');
    const answer = need(lafda.answers.find(a => a.id === b.answer && !a.stop), 'bad_answer');
    need((await store.user(c.user))?.memory_on, 'memory_off');
    if (!(await store.cases(c.user)).some(f => f.category === lafda.kind)) await store.countCase(c.user, { category: lafda.kind, pattern: answer.text, create: true }, c.day);
  },
  'PATCH /api/cases/:id': async (c, b, id) => {
    need(['active', 'muted'].includes(b.status), 'bad_status');
    need(await store.setCase(c.user, id, b.status), 'not_found');
  },
  'DELETE /api/cases/:id': async (c, b, id) => {
    const gone = need(await store.deleteCase(c.user, id), 'not_found');
    await store.forgetExcuses(c.user, kindsOf(gone.category));
  },

  'POST /api/tasks/:id/challenge': async (c, b, id) => {
    await openTask(c, id);
    const task = need(await store.startChallenge(c.user, id, c.day), 'not_found');
    const ctx = await context(c);
    const r = await react(ctx, 'tempt', await facts(c, task));
    if (r.mode === 'care') return { task, now: Date.now(), ...await care(c) };
    return { task, now: Date.now(), ...present(r, ctx.language) };
  },
  'POST /api/tasks/:id/finish': async (c, b, id) => {
    need(['done', 'started', 'postponed', 'rested'].includes(b.outcome), 'bad_outcome');
    const task = need(await store.finish(c.user, id, b.outcome, c.day), 'not_found');
    const ctx = await context(c);
    if (b.outcome === 'rested') {
      return present({ mode: 'serious', fixed: true, lines: ctx.paused ? [] : plain(ctx, 'rested') }, ctx.language);
    }
    const r = await react(ctx, b.outcome, await facts(c, task));
    return r.mode === 'care' ? care(c) : present(r, ctx.language);
  },
  'GET /api/verdict': async c => {
    const counts = await store.counts(c.user, c.day);
    if (!counts.planned) return { counts, mode: 'aunty', lines: [] };
    const ctx = await context(c);
    const dream = (await store.me(c.user, c.day)).dreams.find(d => d.status === 'active');
    const r = await react(ctx, 'verdict', { dream: dream?.text, short: dream?.short, counts });
    return { counts, ...present(r, ctx.language) };
  },

  'POST /api/feedback': async (c, b) => {
    need(['laughed', 'outdated'].includes(b.type), 'bad_type');
    if (await store.user(c.user)) await store.feedback(c.user, b.type, { line: str(b.line_id, 40) || null, text: str(b.text, 300) }, c.day);
  },
};

const readBody = async (req, max) => {
  const parts = [];
  let size = 0;
  for await (const c of req) {
    if ((size += c.length) > max) throw new Fail(413, 'too_big');
    parts.push(c);
  }
  return Buffer.concat(parts);
};
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };

async function api(req, res, url) {
  const ip = String((process.env.TRUST_PROXY && req.headers['x-forwarded-for']) || req.socket.remoteAddress).split(',')[0].trim();
  const json = o => {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(o || { ok: true }));
  };
  if (req.method !== 'GET' && req.headers.origin && URL.parse(req.headers.origin)?.host !== req.headers.host) throw new Fail(403, 'other_site');

  let user = /(?:^|;\s*)kk=([0-9a-f-]{36})/.exec(req.headers.cookie || '')?.[1];
  if (!UUID.test(user || '')) user = randomUUID();
  const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `kk=${user}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${secure}`);

  const voice = url.pathname.match(/^\/api\/voice\/([0-9a-f-]{36})$/);
  if (voice && req.method === 'GET') {
    const v = need(voices.get(voice[1]), 'not_found');
    v.audio ??= speak(ip, v.say, v.lang).catch(e => { v.audio = undefined; throw e; });
    const audio = await v.audio;
    res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Content-Length': audio.length, 'Cache-Control': 'private, max-age=3600' });
    return res.end(audio);
  }
  if (req.method === 'POST' && url.pathname === '/api/listen')
    return json({ text: str(await listen(ip, await readBody(req, 3_000_000), req.headers['content-type'] || 'audio/webm'), 300) });

  const id = url.pathname.split('/')[3];
  const handler = routes[`${req.method} ${id ? url.pathname.replace(id, ':id') : url.pathname}`];
  if (!handler || (id && !UUID.test(id))) throw new Fail(404, 'not_found');
  let body = {};
  if (req.method !== 'GET') {
    try { body = JSON.parse(await readBody(req, 20_000) + '' || '{}'); } catch (e) { throw e instanceof Fail ? e : new Fail(400, 'bad_json'); }
    if (!body || typeof body !== 'object') throw new Fail(400, 'bad_json');
  }
  json(await handler({ user, ip, day: today() }, body, id));
}

const HEADERS = {
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; media-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Permissions-Policy': 'microphone=(self), camera=(), geolocation=()',
};
async function handle(req, res) {
  for (const [k, v] of Object.entries(HEADERS)) res.setHeader(k, v);
  const url = new URL(req.url, 'http://x');
  if (url.pathname.startsWith('/api/')) return api(req, res, url);
  let name;
  try { name = path.normalize(decodeURIComponent(url.pathname)); } catch { throw new Fail(400, 'bad_path'); }
  const file = path.join(PUBLIC, name === '/' ? 'index.html' : name);
  if (!file.startsWith(PUBLIC + path.sep)) throw new Fail(404, 'not_found');
  let data;
  try { data = await readFile(file); } catch { throw new Fail(404, 'not_found'); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': name.startsWith('/fonts') ? 'max-age=604800' : 'no-cache' });
  res.end(data);
}

export const server = http.createServer((req, res) =>
  handle(req, res).catch(e => {
    if (!(e instanceof Fail)) console.error(e);
    if (res.headersSent) return res.end();
    res.writeHead(e instanceof Fail ? e.status : 500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: e instanceof Fail ? e.code : 'server_error' }));
  }));
server.listen(process.env.PORT || 3000, () =>
  console.log(`Kal Kar on http://localhost:${server.address().port} (${live ? 'Sarvam connected' : 'no SARVAM_API_KEY: Aunty uses lines from data/lines.json'})`));
