import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb, makeStore, today } from './src/store.js';
import { live, LANGUAGES, Fail, listen, speak } from './src/sarvam.js';
import { plan, react, chooseLines } from './src/aunty.js';
import { safety, excuseKind } from './src/safety.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const store = makeStore(await openDb(process.env.DATABASE_URL, process.env.DATA_DIR || path.join(ROOT, '.data')));

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const need = (v, code) => { if (!v) throw new Fail(code === 'not_found' ? 404 : 400, code); return v; };

// Spoken lines wait here until the browser asks for the sound, so visitors can
// only make Aunty say things she wrote herself.
const voices = new Map();
function present(result, language) {
  // Library lines are Hinglish, whatever language is chosen.
  const lang = result.backup ? 'hinglish' : language;
  return {
    mode: result.mode, backup: result.backup, reason: result.reason,
    lines: result.lines.map(({ caption, say, id }) => {
      const key = randomUUID();
      voices.set(key, { say, lang });
      if (voices.size > 300) voices.delete(voices.keys().next().value);
      return { caption, say, id, voice: live ? `/api/voice/${key}` : null };
    }),
  };
}

const context = async c => ({ ip: c.ip, day: c.day, language: (await store.user(c.user))?.language || 'hinglish', taste: await store.taste(c.user) });
const facts = async (c, task) => {
  const dream = task.dream_id && await store.dream(c.user, task.dream_id);
  return { dream: dream?.text, short: dream?.short || task.title, task: task.title, times_postponed: task.times_moved };
};
const openTask = async (c, id) => {
  const t = need(await store.task(c.user, id), 'not_found');
  if (t.status !== 'planned') throw new Fail(409, 'task_closed');
  return t;
};

const routes = {
  'GET /api/me': async c => ({ live, languages: Object.entries(LANGUAGES).map(([id, l]) => ({ id, name: l.name })), now: Date.now(), ...await store.me(c.user, c.day) }),
  'PATCH /api/me': async (c, b) => {
    need(typeof b.language === 'string' && Object.hasOwn(LANGUAGES, b.language), 'bad_language');
    await store.ensureUser(c.user);
    await store.setLanguage(c.user, b.language);
  },
  'DELETE /api/me': async c => { await store.deleteUser(c.user); },

  'POST /api/dreams': async (c, b) => {
    const text = need(str(b.text, 300), 'no_text');
    await store.ensureUser(c.user);
    if ((await store.me(c.user, c.day)).dreams.length >= 12) throw new Fail(400, 'too_many_dreams');
    const ctx = await context(c);
    const p = await plan(ctx, { dream: text });
    if (p.mode === 'care') return { mode: 'care', lines: [] };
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
    if (p.mode === 'care') return { mode: 'care', lines: [] };
    const task = await store.addTask(c.user, { title: p.task, dream: id }, c.day);
    return { task, ...present(p, ctx.language) };
  },

  'POST /api/tasks': async (c, b) => {
    const title = need(str(b.title, 140), 'no_text');
    if (safety(title) === 'care') return { mode: 'care', lines: [] };
    await store.ensureUser(c.user);
    if (b.dream_id) need(UUID.test(b.dream_id) && await store.dream(c.user, b.dream_id), 'not_found');
    return { task: await store.addTask(c.user, { title, dream: b.dream_id }, c.day) };
  },
  'PATCH /api/tasks/:id': async (c, b, id) => {
    if (b.today) return void need(await store.pullToToday(c.user, id, c.day), 'not_found');
    need(await store.renameTask(c.user, id, need(str(b.title, 140), 'no_text')), 'not_found');
  },
  'DELETE /api/tasks/:id': async (c, b, id) => { need(await store.deleteTask(c.user, id), 'not_found'); },

  'POST /api/tasks/:id/excuse': async (c, b, id) => {
    const excuse = need(str(b.text, 300), 'no_text');
    // Words of real distress are never saved, counted or sent onward.
    if (safety(excuse) === 'care') return { mode: 'care', lines: [] };
    const task = await openTask(c, id);
    const ctx = await context(c);
    const kind = excuseKind(excuse);
    const r = await react(ctx, 'excuse', {
      ...await facts(c, task), excuse, kind,
      same_excuse_this_week: kind === 'other' ? 1 : await store.sameExcuse(c.user, kind, c.day) + 1,
      older_excuses: (await store.excuses(c.user)).map(e => e.text),
    });
    if (r.mode === 'care') return { mode: 'care', lines: [] };
    const saved = r.mode === 'serious' ? 'health' : r.kind;
    await store.addExcuse(c.user, id, { text: excuse, kind: saved, line: r.lines[0]?.id }, c.day);
    return { kind: saved, count: saved === 'health' ? 0 : await store.sameExcuse(c.user, saved, c.day), ...present(r, ctx.language) };
  },
  'POST /api/tasks/:id/challenge': async (c, b, id) => {
    await openTask(c, id);
    const task = need(await store.startChallenge(c.user, id, c.day), 'not_found');
    const ctx = await context(c);
    const r = await react(ctx, 'tempt', await facts(c, task));
    return { task, now: Date.now(), ...present(r, ctx.language) };
  },
  'POST /api/tasks/:id/finish': async (c, b, id) => {
    need(['done', 'started', 'postponed', 'rested'].includes(b.outcome), 'bad_outcome');
    const task = need(await store.finish(c.user, id, b.outcome, c.day), 'not_found');
    const ctx = await context(c);
    if (b.outcome === 'rested') {
      return present({ mode: 'serious', backup: true, lines: chooseLines('rested', ctx.taste, c.day, 1) }, ctx.language);
    }
    return present(await react(ctx, b.outcome, await facts(c, task)), ctx.language);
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
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',')[0].trim();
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

async function handle(req, res) {
  const url = new URL(req.url, 'http://x');
  if (url.pathname.startsWith('/api/')) return api(req, res, url);
  let name;
  try { name = path.normalize(decodeURIComponent(url.pathname)); } catch { throw new Fail(400, 'bad_path'); }
  const file = path.join(PUBLIC, name === '/' ? 'index.html' : name);
  if (!file.startsWith(PUBLIC + path.sep)) throw new Fail(404, 'not_found');
  let data;
  try { data = await readFile(file); } catch { throw new Fail(404, 'not_found'); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': name.startsWith('/fonts') ? 'max-age=604800' : 'no-cache' });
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
